import { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import type { ZolaClient } from '../client.js';
import { pathSegment } from '../path.js';
import { MobileEnvelope, ToolResult, jsonResult } from '../types.js';
import { familyMeta } from './hints.js';

interface SeatOccupant {
  display_name: string;
  initials: string;
  affiliation: string;
  relationship_type: string;
  rsvp_type: string;
  guest_uuid: string;
  guest_group_id: number;
}

interface Seat {
  uuid: string;
  table_uuid: string;
  seating_chart_uuid: string;
  occupant: SeatOccupant | null;
  color: string | null;
}

interface Table {
  uuid: string;
  seating_chart_uuid: string;
  shape: string;
  name: string;
  color: string;
  num_seats: number;
  seats: Seat[];
  x: number;
  y: number;
}

interface SeatingChart {
  uuid: string;
  name: string;
  event_id: number;
  width: number;
  height: number;
  tables: Table[];
  objects: unknown[];
}

interface SeatingChartSummary {
  uuid: string;
  name: string;
  event_id: number;
}

// The live /v3/guestlists/directory response returns a FLAT guest shape:
// fields sit directly on each guest object, with no `{ guest: {...} }` wrapper
// (docs/zola-api-quirks.md §5 — the same shape guests.ts reads).
interface DirectoryGuest {
  guest_id: number;
  uuid: string;
  first_name: string;
  family_name: string;
  relationship_type: string;
  rsvp: string;
  seating_chart_seat?: { seat_uuid: string; table_name: string } | null;
}

interface GuestGroup {
  guest_group_id: number;
  guests: DirectoryGuest[];
}

interface DirectoryResponse {
  num_invited_guests: number;
  guest_groups: GuestGroup[];
}

export async function listSeatingCharts(client: ZolaClient): Promise<ToolResult> {
  const charts = await client.requestMobile<SeatingChartSummary[]>('GET', '/v3/seating-charts/summaries');
  return jsonResult(charts);
}

export async function getSeatingChart(client: ZolaClient, args: { uuid: string }): Promise<ToolResult> {
  const chart = await client.requestMobile<SeatingChart>('GET', `/v3/seating-charts/${pathSegment(args.uuid)}`);
  return jsonResult(chart);
}

export async function listUnseatedGuests(client: ZolaClient): Promise<ToolResult> {
  const { weddingAccountId } = await client.getContext();
  const response = await client.requestMobile<MobileEnvelope<DirectoryResponse>>(
    'POST',
    `/v3/guestlists/directory/wedding-accounts/${weddingAccountId}`,
    { sort_by_name_asc: true }
  );
  const unseated = response.data.guest_groups
    .flatMap((g) => g.guests)
    // A missing seat is unseated too, not only an explicit null.
    .filter((g) => g.seating_chart_seat == null)
    .map((g) => ({
      guest_uuid: g.uuid,
      first_name: g.first_name,
      family_name: g.family_name,
      relationship_type: g.relationship_type,
      rsvp: g.rsvp,
    }));
  return jsonResult(unseated);
}

export async function assignSeat(client: ZolaClient, args: {
  guest_uuid: string;
  seat_uuid: string;
  table_uuid: string;
  seating_chart_uuid: string;
}): Promise<ToolResult> {
  const chart = await client.requestMobile<SeatingChart>('PUT', '/v3/seating-charts/seats', {
    guest_uuid: args.guest_uuid,
    seat_uuid: args.seat_uuid,
    table_uuid: args.table_uuid,
    seating_chart_uuid: args.seating_chart_uuid,
  });
  return jsonResult(chart);
}

export function registerSeatingTools(server: McpServer, client: ZolaClient): void {
  server.registerTool('list_seating_charts', {
    description: 'List all seating charts with their UUID and event name',
    annotations: { readOnlyHint: true, openWorldHint: true },
    _meta: familyMeta('lookup'),
  }, () => listSeatingCharts(client));

  server.registerTool('get_seating_chart', {
    description: 'Get full seating chart with all tables, seats, and current occupants',
    inputSchema: z.object({ uuid: z.string().describe('Seating chart UUID from list_seating_charts') }),
    annotations: { readOnlyHint: true, openWorldHint: true },
    _meta: familyMeta('lookup', { aliases: ['seating chart', 'tables', 'seating'] }),
  }, (args) => getSeatingChart(client, args));

  server.registerTool('list_unseated_guests', {
    description: 'List all guests who have not yet been assigned a seat',
    annotations: { readOnlyHint: true, openWorldHint: true },
    _meta: familyMeta('lookup', { aliases: ['unseated guests'] }),
  }, () => listUnseatedGuests(client));

  server.registerTool('assign_seat', {
    description: 'Assign a guest to a specific seat in a seating chart. A guest can be moved to another seat later, but there is no tool to unseat them again.',
    inputSchema: z.object({
      guest_uuid: z.string().describe('Guest UUID from list_unseated_guests'),
      seat_uuid: z.string().describe('Seat UUID from get_seating_chart'),
      table_uuid: z.string().describe('Table UUID from get_seating_chart'),
      seating_chart_uuid: z.string().describe('Seating chart UUID from list_seating_charts'),
    }),
    annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: true },
    _meta: familyMeta('change'),
  }, (args) => assignSeat(client, args));
}
