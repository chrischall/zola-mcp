import { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import type { ZolaClient } from '../client.js';
import { pathSegment } from '../path.js';

import { MobileEnvelope, ToolResult, jsonResult } from '../types.js';
import { familyMeta } from './hints.js';

interface DashboardItem {
  title?: string | null;
  subtitle?: string | null;
  unread?: boolean;
}

interface DashboardGroup {
  type: string;
  title: string;
  items?: DashboardItem[] | null;
  tag_display_string?: string;
  has_published_website?: boolean;
  has_onboarded_guestlist?: boolean;
  booked_vendors?: { uuid?: string; vendor_name?: string; vendor_type?: string }[];
}

interface Dashboard {
  modules?: { title?: string; subtitle?: string; items?: DashboardItem[] | null }[] | null;
  groups?: DashboardGroup[] | null;
}

const dashboardItems = (items: DashboardItem[] | null | undefined) =>
  (items ?? []).map(({ title, subtitle, unread }) => ({ title, subtitle, unread }));

/**
 * The dashboard's progress lines, without what it repeats from other tools.
 *
 * Its WEBSITE group embeds the entire wedding website (~136 KB of a ~163 KB
 * answer, Jan 2027), which `list_pages` and the page tools return, and each
 * booked vendor embeds a storefront card, which `list_vendors` covers. The rest
 * of the bulk is artwork and app links.
 */
function projectDashboard(dashboard: Dashboard) {
  return {
    modules: (dashboard.modules ?? []).map((m) => ({
      title: m.title,
      subtitle: m.subtitle,
      items: dashboardItems(m.items),
    })),
    groups: (dashboard.groups ?? []).map((g) => ({
      type: g.type,
      title: g.title,
      tag_display_string: g.tag_display_string,
      has_published_website: g.has_published_website,
      has_onboarded_guestlist: g.has_onboarded_guestlist,
      items: dashboardItems(g.items),
      booked_vendors: g.booked_vendors?.map(({ uuid, vendor_name, vendor_type }) => ({ uuid, vendor_name, vendor_type })),
    })),
  };
}

export async function getWeddingDashboard(client: ZolaClient): Promise<ToolResult> {
  const response = await client.requestMobile<MobileEnvelope<Dashboard>>(
    'GET',
    '/v4/your-wedding'
  );
  return jsonResult(projectDashboard(response.data));
}

export async function searchStorefronts(client: ZolaClient, args: {
  taxonomy_node_id: number;
  city: string;
  state_province: string;
  limit?: number;
  offset?: number;
}): Promise<ToolResult> {
  const body = {
    taxonomy_node_id: args.taxonomy_node_id,
    city: args.city,
    state: args.state_province,
    limit: args.limit ?? 24,
    offset: args.offset ?? 0,
    facets: {},
    metro_types: ['HOME', 'HOME_SERVICE', 'AWAY'],
    metros: [],
    exclude_inquired_storefronts: false,
    exclude_booked_storefronts: false,
    boost_featured_storefronts: false,
    suggested_vendors_for_inquiry_limit: 12,
  };
  const response = await client.requestMobile<MobileEnvelope<unknown>>(
    'POST',
    '/v3/storefronts/search',
    body
  );
  return jsonResult(response.data);
}

export async function getStorefront(client: ZolaClient, args: { uuid: string }): Promise<ToolResult> {
  const response = await client.requestMobile<MobileEnvelope<unknown>>(
    'GET',
    `/v3/storefronts/${pathSegment(args.uuid)}`
  );
  return jsonResult(response.data);
}

export async function listFavorites(client: ZolaClient): Promise<ToolResult> {
  const response = await client.requestMobile<MobileEnvelope<unknown>>(
    'GET',
    '/v3/favorites/'
  );
  return jsonResult(response.data);
}

export function registerDiscoverTools(server: McpServer, client: ZolaClient): void {
  server.registerTool('get_wedding_dashboard', {
    description: 'Get the wedding planning dashboard overview (registry, invites, vendors, guest list, website, budget and checklist progress). For website content use list_pages; for vendor details use list_vendors.',
    annotations: { readOnlyHint: true, openWorldHint: true },
    _meta: familyMeta('lookup', { aliases: ['wedding planning', 'wedding checklist'] }),
  }, () => getWeddingDashboard(client));

  server.registerTool('search_storefronts', {
    description: 'Search Zola vendor marketplace by category and location (1=Venues, 2=Photographers, 3=Florists, 7=Planners, 9=Bands/DJs)',
    inputSchema: z.object({
      taxonomy_node_id: z.number().describe('Vendor category ID (1=Venues, 2=Photographers, 3=Florists, 7=Planners, 9=Bands/DJs)'),
      city: z.string().describe('City name (e.g. Charlotte)'),
      state_province: z.string().describe('State abbreviation (e.g. NC)'),
      limit: z.number().optional().describe('Results per page (default 24)'),
      offset: z.number().optional().describe('Pagination offset (default 0)'),
    }),
    annotations: { readOnlyHint: true, openWorldHint: true },
    _meta: familyMeta('lookup'),
  }, (args) => searchStorefronts(client, args));

  server.registerTool('get_storefront', {
    description: 'Get full details for a vendor storefront (pricing, reviews, photos, about, FAQs)',
    inputSchema: z.object({ uuid: z.string().describe('Storefront UUID from search_storefronts or list_favorites') }),
    annotations: { readOnlyHint: true, openWorldHint: true },
    _meta: familyMeta('lookup'),
  }, (args) => getStorefront(client, args));

  server.registerTool('list_favorites', {
    description: 'List all favorited/saved vendors',
    annotations: { readOnlyHint: true, openWorldHint: true },
    _meta: familyMeta('lookup', { aliases: ['saved vendors'] }),
  }, () => listFavorites(client));
}
