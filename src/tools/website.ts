import { McpServer } from '@modelcontextprotocol/server';
import { resolveView, viewParam } from '@chrischall/mcp-utils';
import { z } from 'zod';
import type { ZolaClient } from '../client.js';
import { MobileEnvelope, ToolResult, jsonResult, pickDefined } from '../types.js';
import { CONFIRM_NOTE, confirmTokenParam, confirmWrite, diffFields, type GatedResult, type ServerContext } from './_confirm.js';
import { familyMeta } from './hints.js';

const PAGE_VIEWS = ['compact', 'full'] as const;

const PAGE_VIEW_NOTE =
  'compact keeps each page\'s ids, titles, intro text, order and visibility, and counts its content (faqs_count, ' +
  'photos_count, …) instead of returning it. Ask for "full" only for content no other tool lists, such as photos or ' +
  'the wedding party; it is very large.';

/** Settings of a page that are worth a line; its content has its own tools. */
const PAGE_FIELDS = [
  'page_id', 'type', 'menu_title', 'nav_title', 'title', 'description', 'intro_copy', 'slug', 'hidden', 'display_order',
] as const;

function compactPage(page: Record<string, unknown>) {
  const settings = PAGE_FIELDS.filter((k) => page[k] != null).map((k) => [k, page[k]]);
  const counts = Object.entries(page)
    .filter(([, v]) => Array.isArray(v) && v.length > 0)
    .map(([k, v]) => [`${k}_count`, (v as unknown[]).length]);
  return Object.fromEntries([...settings, ...counts]) as Record<string, unknown>;
}

/** The site's pages and theme, without the page content, fonts and app promos. */
function compactSite(site: Record<string, unknown>) {
  const pages = Object.entries(site).filter(
    ([, v]) => v !== null && typeof v === 'object' && 'page_id' in v
  ) as [string, Record<string, unknown>][];
  return {
    theme_v2: site.theme_v2,
    ordered_page_ids: site.ordered_page_ids,
    ...Object.fromEntries(pages.map(([k, page]) => [k, compactPage(page)])),
  };
}

export async function listPages(client: ZolaClient, args: { view?: string } = {}): Promise<ToolResult> {
  const response = await client.requestMobile<MobileEnvelope<Record<string, unknown>>>(
    'GET',
    '/v3/websites/pages/wedding-accounts/full'
  );
  return jsonResult(resolveView(args.view, PAGE_VIEWS) === 'full' ? response.data : compactSite(response.data));
}

export async function setPageHidden(client: ZolaClient, args: {
  page_id: number;
  hidden: boolean;
}): Promise<ToolResult> {
  const response = await client.requestMobile<MobileEnvelope<unknown>>(
    'PUT',
    `/v3/websites/pages/${args.page_id}/hidden/${args.hidden}`
  );
  return jsonResult(response.data);
}

export async function reorderPages(client: ZolaClient, args: { page_ids: number[] }): Promise<ToolResult> {
  const { weddingAccountId } = await client.getContext();
  const response = await client.requestMobile<MobileEnvelope<unknown>>(
    'PUT',
    `/v3/websites/pages/wedding-accounts/${weddingAccountId}/reorder`,
    { ids: args.page_ids }
  );
  return jsonResult(response.data);
}

export async function updatePage(client: ZolaClient, args: {
  page_id: number;
  title?: string;
  nav_title?: string;
  menu_title?: string;
  intro_copy?: string;
  description?: string;
  hidden?: boolean;
  customization?: unknown;
}): Promise<ToolResult> {
  const body = pickDefined({ page_id: args.page_id }, args, [
    'title', 'nav_title', 'menu_title', 'intro_copy', 'description', 'hidden', 'customization',
  ] as const);

  const response = await client.requestMobile<MobileEnvelope<unknown>>(
    'PUT',
    `/v3/websites/pages-v2/${args.page_id}`,
    body
  );
  return jsonResult(response.data);
}

interface WeddingFields {
  wedding_id: number;
  account_id: number;
  slug: string;
  owner_first_name: string | null;
  owner_last_name: string | null;
  partner_first_name: string | null;
  partner_last_name: string | null;
  title: string;
  wedding_date: string | null;
  hashtag: string | null;
  enable_search_engine: boolean;
  enable_search_zola: boolean;
  city: string | null;
  state_province: string | null;
  guest_count: number | null;
}

interface UserContextResponse {
  data: {
    wedding: WeddingFields;
  };
}

async function fetchWeddingFields(client: ZolaClient): Promise<WeddingFields> {
  const response = await client.requestMobile<UserContextResponse>('GET', '/v3/users/me/context');
  return response.data.wedding;
}

export async function getWeddingSettings(client: ZolaClient): Promise<ToolResult> {
  const wedding = await fetchWeddingFields(client);
  return jsonResult(wedding);
}

export async function updateWeddingSettings(client: ZolaClient, args: {
  title?: string;
  slug?: string;
  owner_first_name?: string;
  owner_last_name?: string;
  partner_first_name?: string;
  partner_last_name?: string;
  wedding_date?: string;
  city?: string;
  state_province?: string;
  hashtag?: string;
  guest_count?: number;
  enable_search_engine?: boolean;
  enable_search_zola?: boolean;
  confirmToken?: string;
}, ctx: ServerContext): Promise<GatedResult> {
  const current = await fetchWeddingFields(client);
  const body = {
    wedding_id: current.wedding_id,
    account_id: current.account_id,
    slug: args.slug ?? current.slug,
    owner_first_name: args.owner_first_name ?? current.owner_first_name,
    owner_last_name: args.owner_last_name ?? current.owner_last_name,
    partner_first_name: args.partner_first_name ?? current.partner_first_name,
    partner_last_name: args.partner_last_name ?? current.partner_last_name,
    title: args.title ?? current.title,
    wedding_date: args.wedding_date ?? current.wedding_date,
    hashtag: args.hashtag ?? current.hashtag ?? '',
    enable_search_engine: args.enable_search_engine ?? current.enable_search_engine,
    enable_search_zola: args.enable_search_zola ?? current.enable_search_zola,
    city: args.city ?? current.city,
    state_province: args.state_province ?? current.state_province,
    guest_count: args.guest_count ?? current.guest_count,
  };

  // Preview only what the caller asked to change, old -> new, so the user sees
  // the slug they are about to break every printed link with, not a wall of
  // unchanged fields.
  const supplied = (Object.keys(args) as Array<keyof typeof args>).filter(
    (k) => k !== 'confirmToken' && args[k] !== undefined
  );
  const changes = diffFields(
    current as unknown as Record<string, unknown>,
    body as unknown as Record<string, unknown>,
    supplied
  );
  const path = `/v3/weddings/${current.wedding_id}`;
  const changed = Object.keys(changes);
  const gate = await confirmWrite(ctx, {
    tool: 'update_wedding_settings',
    action: 'zola.wedding.update_settings',
    label: `Update wedding settings for "${current.title}"` + (changed.length > 0 ? `: ${changed.join(', ')}` : ' (no field changes)'),
    method: 'PUT',
    path,
    target: String(current.wedding_id),
    current,
    body,
    showBody: false,
    about: {
      wedding: current.title,
      changes,
      ...('slug' in changes
        ? {
            warning:
              `The public website URL changes from zola.com/wedding/${current.slug} to zola.com/wedding/${body.slug}. ` +
              'Every link and QR code already shared or printed with the old URL stops working.',
          }
        : {}),
      ...('enable_search_engine' in changes || 'enable_search_zola' in changes
        ? { note: 'Search visibility changes who can find the website.' }
        : {}),
    },
    args,
    confirmToken: args.confirmToken,
  });
  if (gate) return gate;

  const response = await client.requestMobile<MobileEnvelope<WeddingFields>>('PUT', path, body);
  return jsonResult(response.data);
}

export function registerWebsiteTools(server: McpServer, client: ZolaClient): void {
  server.registerTool('list_pages', {
    description: 'List all wedding-website pages with their IDs, types, display order, visibility, and theme info',
    inputSchema: z.object({ view: viewParam(PAGE_VIEWS, { note: PAGE_VIEW_NOTE }) }),
    annotations: { readOnlyHint: true, openWorldHint: true },
    _meta: familyMeta('lookup'),
  }, (args) => listPages(client, args));

  server.registerTool('set_page_hidden', {
    description: 'Show or hide a page on the wedding website (e.g., hide the RSVP page until invites go out)',
    inputSchema: z.object({
      page_id: z.number().describe('Page ID from list_pages'),
      hidden: z.boolean().describe('true to hide the page, false to show it'),
    }),
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    _meta: familyMeta('turn-on-off'),
  }, (args) => setPageHidden(client, args));

  server.registerTool('reorder_pages', {
    description: 'Reorder pages in the website navigation. Pass the complete ordered list of page IDs.',
    inputSchema: z.object({
      page_ids: z.array(z.number()).describe('Full ordered list of page IDs in desired nav order'),
    }),
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    _meta: familyMeta('change'),
  }, (args) => reorderPages(client, args));

  server.registerTool('update_page', {
    description: 'Update page-level metadata (title, intro copy, nav title, visibility, layout customization)',
    inputSchema: z.object({
      page_id: z.number().describe('Page ID from list_pages'),
      title: z.string().optional().describe('On-page title'),
      nav_title: z.string().optional().describe('Title shown in nav bar'),
      menu_title: z.string().optional().describe('Title shown in mobile menu'),
      intro_copy: z.string().optional().describe('Introductory paragraph on the page'),
      description: z.string().optional().describe('Page description'),
      hidden: z.boolean().optional().describe('Hide the page from the public site'),
      customization: z.unknown().optional().describe('Layout customization object (see list_pages for shape)'),
    }),
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: true },
    _meta: familyMeta('change'),
  }, (args) => updatePage(client, args));

  server.registerTool('get_wedding_settings', {
    description: 'Get top-level wedding settings: title, URL slug, partner names, date, city, hashtag, guest count, search visibility',
    annotations: { readOnlyHint: true, openWorldHint: true },
    _meta: familyMeta('lookup', { aliases: ['wedding date', 'wedding website'] }),
  }, () => getWeddingSettings(client));

  server.registerTool('update_wedding_settings', {
    description: `Update top-level wedding settings. Provide only the fields you want to change; the rest are preserved. ${CONFIRM_NOTE}`,
    inputSchema: z.object({
      title: z.string().optional().describe('Wedding title (e.g., "Alex & Jordan")'),
      slug: z.string().optional().describe('URL slug — appears in the public website URL. Changing it breaks every link and QR code already shared or printed with the old URL'),
      owner_first_name: z.string().optional(),
      owner_last_name: z.string().optional(),
      partner_first_name: z.string().optional(),
      partner_last_name: z.string().optional(),
      wedding_date: z.string().optional().describe('YYYY-MM-DD'),
      city: z.string().optional(),
      state_province: z.string().optional(),
      hashtag: z.string().optional().describe('e.g. #alexjordan2026 — empty string clears it'),
      guest_count: z.number().optional(),
      enable_search_engine: z.boolean().optional().describe('Allow search engines (Google, etc.) to index the site'),
      enable_search_zola: z.boolean().optional().describe('Allow Zola search to find the site'),
      confirmToken: confirmTokenParam,
    }),
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: true },
    _meta: familyMeta('change'),
  }, (args, ctx) => updateWeddingSettings(client, args, ctx));
}
