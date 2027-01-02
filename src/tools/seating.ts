import { McpServer } from '@modelcontextprotocol/server';
import { resolveView, viewParam } from '@chrischall/mcp-utils';
import { z } from 'zod';
import type { ZolaClient } from '../client.js';
import { pathSegment } from '../path.js';
import { MobileEnvelope, ToolResult, jsonResult } from '../types.js';
import { familyMeta } from './hints.js';

interface SeatOccupant {
  display_name?: string;
  relationship_type?: string;
  rsvp_type?: string;
  guest_uuid?: string;
  guest_group_id?: number;
}

interface Seat {
  uuid: string;
  occupant?: SeatOccupant | null;
}

interface Table {
  uuid: string;
  shape: string;
  name: string;
  num_seats: number;
  seats?: Seat[];
}

/** A guest on the chart. Their email and phone sit on the nested `guest`. */
interface ChartGuest {
  guest?: {
    uuid?: string;
    guest_group_id?: number;
    relationship_type?: string;
    first_name?: string | null;
    family_name?: string | null;
  };
  display_name?: string;
  secondary_display_name?: string | null;
  rsvp_type?: string;
  table_uuid?: string | null;
  seat_uuid?: string | null;
  tag?: unknown;
}

interface SeatingChart {
  uuid: string;
  name: string;
  event_id: number;
  event_name?: string;
  tables?: Table[];
  guest_list?: { guest_groups?: { guests?: ChartGuest[] }[] };
}

interface SeatingChartSummary {
  seating_chart_uuid: string;
  name: string;
}

/**
 * Like `list_guests`, the default leaves out contact details: the chart carries
 * the email and phone of every guest on it, and "who sits where" must not put
 * them in the transcript.
 */
const CHART_VIEWS = ['compact', 'full'] as const;

const CHART_VIEW_NOTE =
  'compact keeps tables, seats and, for each guest, name, UUID, RSVP, tag and seat; it leaves out emails, phone ' +
  'numbers and the floor-plan layout. Ask for "full" only when you need those.';

const chartGuests = (chart: SeatingChart): ChartGuest[] =>
  (chart.guest_list?.guest_groups ?? []).flatMap((g) => g.guests ?? []);

function guestIdentity(g: ChartGuest) {
  return {
    guest_uuid: g.guest?.uuid,
    guest_group_id: g.guest?.guest_group_id,
    // A plus-one with no name yet has only this one.
    name: g.display_name,
    first_name: g.guest?.first_name,
    family_name: g.guest?.family_name,
    secondary_name: g.secondary_display_name,
    relationship_type: g.guest?.relationship_type,
    // The nested guest's own `rsvp` reads NO_RESPONSE even for guests who replied.
    rsvp: g.rsvp_type,
  };
}

/** The chart under Zola's own field names, so both views read alike. */
function compactChart(chart: SeatingChart) {
  return {
    uuid: chart.uuid,
    name: chart.name,
    event_id: chart.event_id,
    event_name: chart.event_name,
    tables: (chart.tables ?? []).map((t) => ({
      uuid: t.uuid,
      name: t.name,
      shape: t.shape,
      num_seats: t.num_seats,
      seats: (t.seats ?? []).map((seat) => ({
        uuid: seat.uuid,
        occupant: seat.occupant
          ? {
              guest_uuid: seat.occupant.guest_uuid,
              guest_group_id: seat.occupant.guest_group_id,
              display_name: seat.occupant.display_name,
              relationship_type: seat.occupant.relationship_type,
              rsvp_type: seat.occupant.rsvp_type,
            }
          : null,
      })),
    })),
    guests: chartGuests(chart).map((g) => ({
      ...guestIdentity(g),
      tag: g.tag ?? null,
      table_uuid: g.table_uuid ?? null,
      seat_uuid: g.seat_uuid ?? null,
    })),
  };
}

/** The payload of a mobile API answer, whether or not it came in an envelope. */
function unwrap<T>(response: MobileEnvelope<T> | T): T {
  return (response as MobileEnvelope<T>).data ?? (response as T);
}

async function fetchChart(client: ZolaClient, uuid: string): Promise<SeatingChart> {
  return unwrap(
    await client.requestMobile<MobileEnvelope<SeatingChart>>('GET', `/v3/seating-charts/${pathSegment(uuid)}`)
  );
}

export async function listSeatingCharts(client: ZolaClient): Promise<ToolResult> {
  const charts = await client.requestMobile<SeatingChartSummary[]>('GET', '/v3/seating-charts/summaries');
  return jsonResult(charts);
}

export async function getSeatingChart(client: ZolaClient, args: { uuid: string; view?: string }): Promise<ToolResult> {
  const chart = await fetchChart(client, args.uuid);
  return jsonResult(resolveView(args.view, CHART_VIEWS) === 'full' ? chart : compactChart(chart));
}

/** The chart to read when the caller names none: the only one there is. */
async function onlyChartUuid(client: ZolaClient): Promise<string> {
  const charts = unwrap(
    await client.requestMobile<MobileEnvelope<SeatingChartSummary[]>>('GET', '/v3/seating-charts/summaries')
  );
  if (charts.length === 1) return charts[0]!.seating_chart_uuid;
  if (charts.length === 0) throw new Error('There is no seating chart yet; create one in Zola first.');
  const names = charts.map((c) => `${c.name} (${c.seating_chart_uuid})`).join(', ');
  throw new Error(`There are ${charts.length} seating charts; pass seating_chart_uuid for one of: ${names}.`);
}

/**
 * Guests on a chart who sit in none of its seats.
 *
 * Read from the chart, not the guest directory: directory guests carry no
 * `uuid` and no seat, so the directory can neither tell who is seated nor give
 * `assign_seat` the id it needs (docs/zola-api-quirks.md §7).
 */
export async function listUnseatedGuests(
  client: ZolaClient,
  args: { seating_chart_uuid?: string } = {}
): Promise<ToolResult> {
  const chart = await fetchChart(client, args.seating_chart_uuid ?? (await onlyChartUuid(client)));
  if (!Array.isArray(chart.guest_list?.guest_groups)) {
    throw new Error('Zola returned the seating chart without its guest list, so who is unseated is unknown.');
  }
  const seated = new Set(
    (chart.tables ?? []).flatMap((t) => t.seats ?? []).flatMap((seat) => seat.occupant?.guest_uuid ?? [])
  );
  return jsonResult(
    chartGuests(chart)
      .filter((g) => !g.seat_uuid && !(g.guest?.uuid && seated.has(g.guest.uuid)))
      .map(guestIdentity)
  );
}

export async function assignSeat(client: ZolaClient, args: {
  guest_uuid: string;
  seat_uuid: string;
  table_uuid: string;
  seating_chart_uuid: string;
}): Promise<ToolResult> {
  const response = await client.requestMobile<MobileEnvelope<SeatingChart>>('PUT', '/v3/seating-charts/seats', {
    guest_uuid: args.guest_uuid,
    seat_uuid: args.seat_uuid,
    table_uuid: args.table_uuid,
    seating_chart_uuid: args.seating_chart_uuid,
  });
  return jsonResult(compactChart(unwrap(response)));
}

export function registerSeatingTools(server: McpServer, client: ZolaClient): void {
  server.registerTool('list_seating_charts', {
    description: 'List all seating charts with their UUID and event name',
    annotations: { readOnlyHint: true, openWorldHint: true },
    _meta: familyMeta('lookup'),
  }, () => listSeatingCharts(client));

  server.registerTool('get_seating_chart', {
    description: 
      'Get a seating chart: its tables, seats and occupants, and every guest on it with RSVP and seat. ' +
      'No contact details by default; pass view:"full" for them.',
    inputSchema: z.object({
      uuid: z.string().describe('Seating chart UUID from list_seating_charts'),
      view: viewParam(CHART_VIEWS, { note: CHART_VIEW_NOTE }),
    }),
    annotations: { readOnlyHint: true, openWorldHint: true },
    _meta: familyMeta('lookup', { aliases: ['seating chart', 'tables', 'seating'] }),
  }, (args) => getSeatingChart(client, args));

  server.registerTool('list_unseated_guests', {
    description: 'List the guests on a seating chart who have no seat yet, with the guest_uuid assign_seat needs and their RSVP',
    inputSchema: z.object({
      seating_chart_uuid: z.string().optional().describe('Seating chart UUID from list_seating_charts. May be omitted when there is only one chart.'),
    }),
    annotations: { readOnlyHint: true, openWorldHint: true },
    _meta: familyMeta('lookup', { aliases: ['unseated guests'] }),
  }, (args) => listUnseatedGuests(client, args));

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
