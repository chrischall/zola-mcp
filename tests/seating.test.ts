import { textOf } from '@chrischall/mcp-utils/test';
import { describe, it, expect, vi, beforeEach, afterEach, type MockInstance } from 'vitest';
import { client } from '../src/client.js';
import { listSeatingCharts, getSeatingChart, listUnseatedGuests, assignSeat } from '../src/tools/seating.js';
import { setupClientMocks } from './_fixtures.js';

const MOCK_SUMMARIES = [
  { uuid: 'chart-uuid-1', name: 'Reception', event_id: 2000001 },
];

const MOCK_SEAT_EMPTY = {
  uuid: 'seat-uuid-1',
  table_uuid: 'table-uuid-1',
  seating_chart_uuid: 'chart-uuid-1',
  occupant: null,
  color: null,
};

const MOCK_SEAT_OCCUPIED = {
  uuid: 'seat-uuid-2',
  table_uuid: 'table-uuid-1',
  seating_chart_uuid: 'chart-uuid-1',
  occupant: {
    display_name: 'Pat Morgan',
    initials: "PM",
    affiliation: 'PRIMARY_FRIEND',
    relationship_type: 'PRIMARY',
    rsvp_type: 'NO_RESPONSE',
    guest_uuid: 'guest-uuid-1',
    guest_group_id: 3000001,
  },
  color: null,
};

const MOCK_CHART = {
  uuid: 'chart-uuid-1',
  name: 'Reception',
  event_id: 2000001,
  width: 3000,
  height: 3000,
  tables: [
    {
      uuid: 'table-uuid-1',
      seating_chart_uuid: 'chart-uuid-1',
      shape: 'CIRCLE',
      name: 'Table 1',
      color: 'FDAA9A',
      num_seats: 2,
      seats: [MOCK_SEAT_EMPTY, MOCK_SEAT_OCCUPIED],
      x: 1434,
      y: 1289,
    },
  ],
  objects: [],
};

// The live GET /v3/seating-charts/{uuid} answer: an envelope whose `guest_list`
// holds every guest on the chart, contact details included.
const chartGuest = (n: number, extra: Record<string, unknown> = {}) => ({
  guest: {
    guest_id: 4000000 + n,
    uuid: `guest-uuid-${n}`,
    wedding_account_id: 1000001,
    guest_group_id: 3000001,
    relationship_type: 'PARTNER',
    first_name: 'Sam',
    family_name: 'Morgan',
    rsvp: 'NO_RESPONSE',
    email_address: 'sam@example.com',
    phone_number: '555-0100',
  },
  rsvp_type: 'ATTENDING',
  display_name: 'Sam Morgan',
  secondary_display_name: "Pat Morgan's +1",
  table_uuid: null,
  seat_uuid: null,
  tag: null,
  ...extra,
});

const MOCK_LIVE_CHART = {
  status: 'success',
  data: {
    ...MOCK_CHART,
    event_name: 'Reception',
    objects: [{ uuid: 'object-uuid-1', type: 'DANCE_FLOOR' }],
    guest_list: {
      guest_groups: [
        {
          guest_group_id: 3000001,
          guest_affiliation: 'PRIMARY_FRIEND',
          guests: [
            // Seated according to the table's seat, though its own seat_uuid is null.
            chartGuest(1, { display_name: 'Pat Morgan' }),
            chartGuest(2),
            // Seated according to its own seat_uuid.
            chartGuest(3, { display_name: 'Robin Example', seat_uuid: 'seat-uuid-9', table_uuid: 'table-uuid-1' }),
          ],
        },
      ],
    },
  },
};

const UNSEATED_SAM = {
  guest_uuid: 'guest-uuid-2',
  guest_group_id: 3000001,
  name: 'Sam Morgan',
  first_name: 'Sam',
  family_name: 'Morgan',
  secondary_name: "Pat Morgan's +1",
  relationship_type: 'PARTNER',
  rsvp: 'ATTENDING',
};

describe('seating tools', () => {
  let reqSpy: MockInstance<typeof client.requestMobile>;

  beforeEach(() => {
    reqSpy = setupClientMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('listSeatingCharts: GETs summaries and returns array', async () => {
    reqSpy.mockResolvedValueOnce(MOCK_SUMMARIES as never);

    const result = await listSeatingCharts(client);

    expect(reqSpy).toHaveBeenCalledWith('GET', '/v3/seating-charts/summaries');
    const parsed = JSON.parse(textOf(result));
    expect(parsed).toHaveLength(1);
    expect(parsed[0].name).toBe('Reception');
  });

  it('getSeatingChart: GETs by uuid and returns chart with seats', async () => {
    reqSpy.mockResolvedValueOnce(MOCK_CHART as never);

    const result = await getSeatingChart(client, { uuid: 'chart-uuid-1' });

    expect(reqSpy).toHaveBeenCalledWith('GET', '/v3/seating-charts/chart-uuid-1');
    const parsed = JSON.parse(textOf(result));
    expect(parsed.name).toBe('Reception');
    expect(parsed.tables).toHaveLength(1);
    expect(parsed.tables[0].seats[1].occupant.display_name).toBe('Pat Morgan');
  });

  it('getSeatingChart: leaves out emails and phone numbers by default', async () => {
    reqSpy.mockResolvedValueOnce(MOCK_LIVE_CHART as never);
    const text = textOf(await getSeatingChart(client, { uuid: 'chart-uuid-1' }));
    for (const leaked of ['sam@example.com', '555-0100', 'email_address', 'phone_number']) {
      expect(text).not.toContain(leaked);
    }
    const parsed = JSON.parse(text);
    expect(parsed.uuid).toBe('chart-uuid-1');
    expect(parsed.event_name).toBe('Reception');
    expect(parsed.tables[0].seats[0]).toEqual({ uuid: 'seat-uuid-1', occupant: null });
    expect(parsed.tables[0].uuid).toBe('table-uuid-1');
    expect(parsed.tables[0].seats[1].occupant).toMatchObject({ guest_uuid: 'guest-uuid-1', display_name: 'Pat Morgan', rsvp_type: 'NO_RESPONSE' });
    expect(parsed.guests).toHaveLength(3);
    expect(parsed.guests[1]).toEqual({ ...UNSEATED_SAM, tag: null, table_uuid: null, seat_uuid: null });
  });

  it('getSeatingChart: view "full" returns the chart as Zola sends it', async () => {
    reqSpy.mockResolvedValueOnce(MOCK_LIVE_CHART as never);
    const parsed = JSON.parse(textOf(await getSeatingChart(client, { uuid: 'chart-uuid-1', view: 'full' })));
    expect(parsed).toEqual(MOCK_LIVE_CHART.data);
  });

  it('listUnseatedGuests: reads the only chart and returns guests in no seat, with their UUIDs', async () => {
    reqSpy.mockResolvedValueOnce({ data: MOCK_SUMMARIES.map(({ uuid, ...c }) => ({ seating_chart_uuid: uuid, ...c })) } as never);
    reqSpy.mockResolvedValueOnce(MOCK_LIVE_CHART as never);

    const result = await listUnseatedGuests(client);

    expect(reqSpy).toHaveBeenNthCalledWith(1, 'GET', '/v3/seating-charts/summaries');
    expect(reqSpy).toHaveBeenNthCalledWith(2, 'GET', '/v3/seating-charts/chart-uuid-1');
    expect(JSON.parse(textOf(result))).toEqual([UNSEATED_SAM]);
  });

  it('listUnseatedGuests: a given chart is read without listing the charts', async () => {
    reqSpy.mockResolvedValueOnce(MOCK_LIVE_CHART as never);
    await listUnseatedGuests(client, { seating_chart_uuid: 'chart-uuid-1' });
    expect(reqSpy).toHaveBeenCalledTimes(1);
    expect(reqSpy).toHaveBeenCalledWith('GET', '/v3/seating-charts/chart-uuid-1');
  });

  it('listUnseatedGuests: asks which chart when there are several, and says so when there is none', async () => {
    reqSpy.mockResolvedValueOnce({ data: [
      { seating_chart_uuid: 'chart-uuid-1', name: 'Reception' },
      { seating_chart_uuid: 'chart-uuid-2', name: 'Rehearsal' },
    ] } as never);
    await expect(listUnseatedGuests(client)).rejects.toThrow(/seating_chart_uuid.*Reception \(chart-uuid-1\).*Rehearsal \(chart-uuid-2\)/);
    reqSpy.mockResolvedValueOnce({ data: [] } as never);
    await expect(listUnseatedGuests(client)).rejects.toThrow(/no seating chart/i);
  });

  it('listUnseatedGuests: an answer with no guest list is an error, not "everyone is seated"', async () => {
    reqSpy.mockResolvedValueOnce({ data: MOCK_CHART } as never);
    await expect(listUnseatedGuests(client, { seating_chart_uuid: 'chart-uuid-1' })).rejects.toThrow(/guest list/);
  });

  it('assignSeat: the returned chart carries no contact details', async () => {
    reqSpy.mockResolvedValueOnce(MOCK_LIVE_CHART as never);
    const text = textOf(await assignSeat(client, {
      guest_uuid: 'guest-uuid-2', seat_uuid: 'seat-uuid-1', table_uuid: 'table-uuid-1', seating_chart_uuid: 'chart-uuid-1',
    }));
    expect(text).not.toContain('sam@example.com');
    expect(text).not.toContain('555-0100');
  });

  it('assignSeat: PUTs correct body and returns confirmation', async () => {
    reqSpy.mockResolvedValueOnce(MOCK_CHART as never);

    const result = await assignSeat(client, {
      guest_uuid: 'guest-uuid-2',
      seat_uuid: 'seat-uuid-1',
      table_uuid: 'table-uuid-1',
      seating_chart_uuid: 'chart-uuid-1',
    });

    expect(reqSpy).toHaveBeenCalledWith('PUT', '/v3/seating-charts/seats', {
      guest_uuid: 'guest-uuid-2',
      seat_uuid: 'seat-uuid-1',
      table_uuid: 'table-uuid-1',
      seating_chart_uuid: 'chart-uuid-1',
    });
    expect(textOf(result)).toContain('chart-uuid-1');
    expect(textOf(result)).toContain('Reception');
  });
});
