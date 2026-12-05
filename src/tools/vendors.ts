import { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import type { ZolaClient } from '../client.js';
import { MobileEnvelope, ToolResult, jsonResult } from '../types.js';
import { familyMeta } from './hints.js';

interface VendorCard {
  id: number | null;
  storefront_id: number | null;
  storefront_uuid: string | null;
  vendor_name: string;
  taxonomy_node: { key: string; label: string; singular_name: string } | null;
  city: string | null;
  state_province: string | null;
  email: string | null;
  /** Not seen in captured payloads; carried through on update when present. */
  phone?: string | null;
  starting_price_cents: number | null;
}

interface BookedVendor {
  id: number;
  uuid: string;
  account_id: number;
  vendor_type: string;
  vendor_name: string;
  vendor_card: VendorCard | null;
  booked: boolean;
  price_cents: number | null;
  event_date: number | null;
}

interface BookedListResponse {
  booked_vendors: BookedVendor[];
}

interface TypeaheadResult {
  id: number;
  name: string;
  phone: string | null;
  email: string | null;
  address: { city: string | null; state_province_region: string | null } | null;
}

/**
 * Turn the `event_date` argument into the epoch-ms value Zola stores.
 *
 * - An unparseable string throws: `new Date('Oct 17th').getTime()` is NaN,
 *   which JSON-serialises to `null` and would silently erase the stored date.
 * - A date-only `YYYY-MM-DD` maps to 12:00 UTC, not midnight UTC. Midnight
 *   UTC is the previous evening across the Americas, so the vendor's date
 *   would display a day early; noon UTC is the same calendar day from
 *   UTC-11 to UTC+11.
 */
export function parseEventDate(value: string): number {
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  const ms = dateOnly
    ? Date.UTC(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]), 12)
    : Date.parse(value);
  if (Number.isNaN(ms) || (dateOnly && new Date(ms).getUTCDate() !== Number(dateOnly[3]))) {
    throw new Error(
      `Invalid event_date "${value}": use an ISO 8601 date (YYYY-MM-DD) or timestamp`
    );
  }
  return ms;
}

export async function listVendors(client: ZolaClient): Promise<ToolResult> {
  const response = await client.requestMobile<MobileEnvelope<BookedListResponse>>(
    'POST',
    '/v3/account-vendors/booked-list',
    {}
  );
  return jsonResult(response.data.booked_vendors);
}

export async function searchVendors(client: ZolaClient, args: {
  query: string;
  taxonomy_key?: string;
}): Promise<ToolResult> {
  const results = await client.requestMobile<MobileEnvelope<TypeaheadResult[]>>(
    'POST',
    '/v3/reference-vendors/typeahead-taxonomy',
    {
      query: args.query,
      taxonomy_key: args.taxonomy_key ?? 'wedding-venues',
    }
  );
  return jsonResult(results.data);
}

export async function addVendor(client: ZolaClient, args: {
  vendor_type: string;
  name: string;
  city: string;
  state_province: string;
  email?: string;
  phone?: string;
  price_cents?: number;
  event_date?: string;
  reference_vendor_id?: number;
}): Promise<ToolResult> {
  const eventDate = args.event_date ? parseEventDate(args.event_date) : null;
  const listResponse = await client.requestMobile<MobileEnvelope<BookedListResponse>>(
    'POST',
    '/v3/account-vendors/booked-list',
    {}
  );
  const slot = listResponse.data.booked_vendors.find(
    (v) => v.vendor_type === args.vendor_type && !v.booked
  );
  if (!slot) {
    throw new Error(`No unbooked slot for vendor type "${args.vendor_type}"`);
  }

  const body = {
    uuid: slot.uuid,
    id: 0,
    vendor_type: args.vendor_type,
    booked: true,
    booking_source: 'BOOKED_VENDORS',
    price_cents: args.price_cents ?? 0,
    event_date: eventDate,
    sync_with_budget_tool_enabled: true,
    facet_keys: [],
    reference_vendor_request: {
      id: args.reference_vendor_id ?? null,
      name: args.name,
      email: args.email ?? null,
      phone: args.phone ?? null,
      address: {
        city: args.city,
        state_province_region: args.state_province,
      },
    },
  };

  const result = await client.requestMobile<MobileEnvelope<unknown>>(
    'PUT',
    '/v5/account-vendors/vendor',
    body
  );
  return jsonResult(result.data);
}

export async function updateVendor(client: ZolaClient, args: {
  uuid: string;
  name?: string;
  city?: string;
  state_province?: string;
  email?: string;
  phone?: string;
  price_cents?: number;
  event_date?: string;
}): Promise<ToolResult> {
  const eventDate = args.event_date ? parseEventDate(args.event_date) : undefined;
  const listResponse = await client.requestMobile<MobileEnvelope<BookedListResponse>>(
    'POST',
    '/v3/account-vendors/booked-list',
    {}
  );
  const current = listResponse.data.booked_vendors.find((v) => v.uuid === args.uuid);
  if (!current) {
    throw new Error(`Vendor with UUID "${args.uuid}" not found`);
  }

  // Only send phone when we know it: the vendor card the list returns has not
  // been seen to carry one, and sending `phone: null` would risk wiping it.
  const phone = args.phone ?? current.vendor_card?.phone ?? undefined;

  const body = {
    uuid: args.uuid,
    id: current.id,
    vendor_type: current.vendor_type,
    booked: current.booked,
    booking_source: 'BOOKED_VENDORS',
    price_cents: args.price_cents ?? current.price_cents ?? 0,
    event_date: eventDate ?? current.event_date,
    sync_with_budget_tool_enabled: true,
    facet_keys: [],
    reference_vendor_request: {
      id: current.vendor_card?.id ?? null,
      name: args.name ?? current.vendor_name,
      email: args.email ?? current.vendor_card?.email ?? null,
      ...(phone ? { phone } : {}),
      address: {
        city: args.city ?? current.vendor_card?.city ?? null,
        state_province_region: args.state_province ?? current.vendor_card?.state_province ?? null,
      },
    },
  };

  const result = await client.requestMobile<MobileEnvelope<unknown>>(
    'PUT',
    '/v5/account-vendors/vendor',
    body
  );
  return jsonResult(result.data);
}

export async function removeVendor(client: ZolaClient, args: { uuid: string }): Promise<ToolResult> {
  await client.requestMobile(
    'POST',
    '/v3/account-vendors/vendor/unbook',
    { uuid: args.uuid }
  );
  return { content: [{ type: 'text', text: `Unbooked vendor ${args.uuid}` }] };
}

export function registerVendorTools(server: McpServer, client: ZolaClient): void {
  server.registerTool('list_vendors', {
    description: 'List all booked vendors with details',
    annotations: { readOnlyHint: true, openWorldHint: true },
    _meta: familyMeta('lookup', { aliases: ['wedding vendors', 'vendors', 'booked vendors'] }),
  }, () => listVendors(client));

  server.registerTool('search_vendors', {
    description: 'Search for vendors by name (typeahead) within a vendor category',
    inputSchema: z.object({
      query: z.string().describe('Vendor name to search for'),
      taxonomy_key: z.string().optional().describe('Vendor category key (e.g. wedding-venues, wedding-photographers, wedding-planners, wedding-bands-djs). Default: wedding-venues'),
    }),
    annotations: { readOnlyHint: true, openWorldHint: true },
    _meta: familyMeta('lookup'),
  }, (args) => searchVendors(client, args));

  server.registerTool('add_vendor', {
    description: 'Book a new vendor',
    inputSchema: z.object({
      vendor_type: z.string().describe('Vendor type (VENUE, PHOTOGRAPHER, FLORIST, MUSICIAN_DJ, PLANNER, VIDEOGRAPHER, HAIR_MAKEUP, CAKES_DESSERTS)'),
      name: z.string().describe('Vendor business name'),
      city: z.string().describe('City'),
      state_province: z.string().describe('State abbreviation (e.g. NC)'),
      email: z.string().optional().describe('Vendor email'),
      phone: z.string().optional().describe('Vendor phone'),
      price_cents: z.number().optional().describe('Total price in cents'),
      event_date: z.string().optional().describe('Event date, ISO 8601 (YYYY-MM-DD) or timestamp; an unparseable value is rejected'),
      reference_vendor_id: z.number().optional().describe('Reference vendor ID from search_vendors'),
    }),
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    _meta: familyMeta('change', { aliases: ['book a vendor'] }),
  }, (args) => addVendor(client, args));

  server.registerTool('update_vendor', {
    description: 'Update a booked vendor\'s details',
    inputSchema: z.object({
      uuid: z.string().describe('Vendor UUID from list_vendors'),
      name: z.string().optional(),
      city: z.string().optional(),
      state_province: z.string().optional(),
      email: z.string().optional(),
      phone: z.string().optional().describe('Vendor phone'),
      price_cents: z.number().optional(),
      event_date: z.string().optional().describe('ISO 8601 date (YYYY-MM-DD) or timestamp; an unparseable value is rejected'),
    }),
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: true },
    _meta: familyMeta('change'),
  }, (args) => updateVendor(client, args));

  server.registerTool('remove_vendor', {
    description: 'Unbook a vendor',
    inputSchema: z.object({ uuid: z.string().describe('Vendor UUID from list_vendors') }),
    annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: true },
    _meta: familyMeta('change'),
  }, (args) => removeVendor(client, args));
}
