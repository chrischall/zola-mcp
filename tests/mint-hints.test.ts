// Context-group hints (`_meta.mint`, the mcp-host context-groups contract),
// asserted against the REGISTERED tool list for every tool TOOL_REGISTRARS
// registers, plus the `view: 'brief'` answer of each canonical read. The
// contract rules themselves are the shared kit's (`expectMintHintContract`);
// this file keeps the repo's decisions: the intent table and the canonicals.
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { createTestHarness, expectCanonicalReadContract, expectMintHintContract, listRegisteredTools, mintHintReport } from '@chrischall/mcp-utils/test';
import { client } from '../src/client.js';
import { TOOL_REGISTRARS } from '../src/tools/index.js';
import { setupClientMocks } from './_fixtures.js';

const registered = () => listRegisteredTools(TOOL_REGISTRARS.map((register) => (server) => register(server, client)));

async function withHarness<T>(fn: (h: Awaited<ReturnType<typeof createTestHarness>>) => Promise<T>): Promise<T> {
  const h = await createTestHarness((server) => {
    for (const register of TOOL_REGISTRARS) register(server, client);
  });
  try {
    return await fn(h);
  } finally {
    await h.close();
  }
}

type Envelope = { untrusted_content: boolean; note: string; data: string[] };

/** A brief answer: the fleet's untrusted-data envelope, minified, note first. */
async function enveloped(name: string, args: Record<string, unknown> = {}): Promise<Envelope> {
  const text = await withHarness(async (h) => {
    const res = await h.client.callTool({ name, arguments: { ...args, view: 'brief' } });
    const content = (res as { content: { type: string; text: string }[] }).content;
    expect(content[0]!.type).toBe('text');
    return content[0]!.text;
  });
  const env = JSON.parse(text) as Envelope;
  expect(text).toBe(JSON.stringify(env));
  expect(Object.keys(env)).toEqual(['untrusted_content', 'note', 'data']);
  expect(env.untrusted_content).toBe(true);
  expect(Array.isArray(env.data)).toBe(true);
  return env;
}

/** The brief lines of a canonical read. */
async function brief(name: string, args: Record<string, unknown> = {}): Promise<string[]> {
  return (await enveloped(name, args)).data;
}

/** Any call's text and error flag, for the non-brief answers. */
async function callText(name: string, args: Record<string, unknown>): Promise<{ text: string; isError: boolean }> {
  return withHarness(async (h) => {
    const res = (await h.client.callTool({ name, arguments: args })) as { content: { text: string }[]; isError?: boolean };
    return { text: res.content[0]!.text, isError: res.isError === true };
  });
}

const BRIEF_LINE = /^.+ — (\d{4}-\d{2}-\d{2}|no date) — .+$/;

beforeEach(() => vi.stubEnv('MCP_USER_TZ', 'America/New_York'));
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe('_meta.mint on the registered tools', () => {
  it('meets the context-groups contract: domain family on every tool but the healthcheck', async () => {
    const tools = await registered();
    expect(tools.length).toBeGreaterThanOrEqual(78);
    expectMintHintContract(tools, { prefix: 'zola', domain: 'family' });
  });

  it('declares the intent table this server decided on', async () => {
    const { byIntent, canonical } = mintHintReport(await registered(), { prefix: 'zola', domain: 'family' });
    expect(canonical.sort()).toEqual(['get_budget', 'list_events', 'list_inquiries']);
    expect(byIntent['whats-new']).toEqual(['list_inquiries']);
    expect(byIntent['whats-due']).toEqual(['get_budget']);
    expect(byIntent['whats-on']).toEqual(['list_events']);
    expect(byIntent['turn-on-off']).toEqual(['set_page_hidden']);
    expect(byIntent.other?.sort()).toEqual(['preview_card_template', 'preview_qrcode']);
    expect(byIntent.send).toBeUndefined();
  });

  it('no subject: one wedding per account, nothing to list', async () => {
    for (const t of await registered()) {
      const mint = (t._meta as { mint?: { subject?: string } } | undefined)?.mint;
      expect(mint?.subject, t.name).toBeUndefined();
    }
  });

  it('records every canonical read as ranged or standing', async () => {
    expectCanonicalReadContract(await registered(), {
      // Scheduled payments, each with a due day.
      get_budget: 'ranged',
      // Wedding events, each with a start.
      list_events: 'ranged',
      // What's new means "unread or latest", whatever the window.
      list_inquiries: 'standing',
    });
  });

  it('every canonical read accepts view: brief', async () => {
    const tools = await registered();
    const { canonical } = mintHintReport(tools, { prefix: 'zola' });
    for (const t of tools.filter((x) => canonical.includes(x.name))) {
      const props = (t.inputSchema as { properties?: Record<string, { enum?: unknown[] }> }).properties;
      expect(props?.view?.enum, t.name).toEqual(['full', 'brief']);
    }
  });
});

describe('view: brief on the canonical reads', () => {
  it('list_events: one line per event, "name — start — rsvp status"', async () => {
    const spy = setupClientMocks();
    spy.mockResolvedValueOnce({
      data: [
        {
          start_date: '2026-10-17',
          events: [
            { name: 'Ceremony', start_at: '2026-10-17T18:30:00Z', timezone: 'America/New_York', collect_rsvps: true, num_guests_attending: 12, num_guests_declined: 3, num_guests_not_responded: 5 },
            // Zola writes local time with a Z: this is 1:30 AM on the 18th at the venue.
            { name: 'After Party', start_at: '2026-10-18T01:30:00Z', timezone: 'America/Los_Angeles', collect_rsvps: false },
            { name: 'Welcome Drinks', start_at: null, collect_rsvps: false, num_guests_attending: 0, num_guests_declined: 0, num_guests_not_responded: 0 },
            { name: 'X'.repeat(200), start_at: '2026-10-18T10:00:00Z', collect_rsvps: true, num_guests_attending: 1, num_guests_declined: 0, num_guests_not_responded: 0 },
          ],
        },
      ],
    } as never);
    const lines = await brief('list_events');
    expect(lines).toHaveLength(4);
    expect(lines[0]).toBe('Ceremony — 2026-10-17 — 12 attending, 3 declined, 5 no reply');
    expect(lines[1]).toBe('After Party — 2026-10-18 — not collecting rsvps');
    expect(lines[2]).toBe('Welcome Drinks — no date — not collecting rsvps');
    for (const l of lines) {
      expect(l.length, l).toBeLessThanOrEqual(120);
      expect(l).toMatch(BRIEF_LINE);
    }
  });

  it('list_events: keeps the RSVP counts of an event that has closed its RSVPs', async () => {
    const closed = (name: string, counts: [number, number, number]) => ({
      name, start_at: '2026-10-17T18:30:00Z', collect_rsvps: false,
      num_guests_attending: counts[0], num_guests_declined: counts[1], num_guests_not_responded: counts[2],
    });
    setupClientMocks().mockResolvedValueOnce({
      data: [{ start_date: '2026-10-17', events: [closed('Reception', [12, 3, 5]), closed('All Declined', [0, 2, 0]), closed('Never Asked', [0, 0, 5])] }],
    } as never);
    expect(await brief('list_events')).toEqual([
      'Reception — 2026-10-17 — 12 attending, 3 declined, 5 no reply (rsvps closed)',
      'All Declined — 2026-10-17 — 0 attending, 2 declined, 0 no reply (rsvps closed)',
      'Never Asked — 2026-10-17 — not collecting rsvps',
    ]);
  });

  it('list_inquiries: one line per vendor inquiry, "vendor — last update — read state"', async () => {
    const spy = setupClientMocks();
    const card = (vendor_name: string, singular_name: string) => ({ vendor_name, taxonomy_node: { singular_name }, city: 'Springfield', state_province: 'ST', starting_price_cents: null });
    spy.mockResolvedValueOnce({
      data: [
        {
          title: 'Active',
          inquiry_summaries: [
            { inquiry_uuid: 'i-1', vendor_card: card('Example Florals', 'Florist'), status_text: 'Replied', updated_at: Date.UTC(2026, 10, 2, 15, 0, 0), unread: true, booked: false, inquiry_status: 'REPLIED' },
            { inquiry_uuid: 'i-2', vendor_card: card('Sample Studio', 'Photographer'), status_text: 'Booked', updated_at: null, unread: false, booked: true, inquiry_status: 'BOOKED' },
          ],
        },
      ],
    } as never);
    const env = await enveloped('list_inquiries');
    expect(env.note).toMatch(/^Vendor names are written by the vendors\. /);
    const lines = env.data;
    expect(lines).toEqual([
      'Example Florals (Florist) — 2026-11-02 — unread',
      'Sample Studio (Photographer) — no date — read, booked',
    ]);
    for (const l of lines) expect(l).toMatch(BRIEF_LINE);
  });

  it('get_budget: one line per scheduled payment, "item payment — due date — paid|due"', async () => {
    const spy = setupClientMocks();
    spy.mockResolvedValueOnce({
      data: {
        budgeted_cents: 100, cost_cents: 100, paid_cents: 0, balance_due_cents: 100,
        taxonomy_nodes: [
          {
            title: 'Essential vendors',
            items: [
              {
                uuid: 'b-1', taxonomy_node_uuid: 'n', title: 'Venue', item_type: 'VENUE', cost_cents: 0, estimated_cost_cents: 0, actual_cost_cents: 0, paid_cents: 0, note: null,
                payments: [
                  { uuid: 'p-1', payment_type: 'DEPOSIT', amount_cents: 75000, paid_at: Date.UTC(2025, 2, 26), due_at: Date.UTC(2025, 0, 24), remind_at: null },
                  { uuid: 'p-2', payment_type: 'FINAL', amount_cents: 150050, paid_at: null, due_at: Date.UTC(2026, 8, 1), remind_at: null },
                  { uuid: 'p-3', payment_type: 'OTHER', amount_cents: 1000, paid_at: null, due_at: null, remind_at: null },
                ],
              },
              { uuid: 'b-2', taxonomy_node_uuid: 'n', title: 'Cake', item_type: 'CAKE', cost_cents: 0, estimated_cost_cents: 0, actual_cost_cents: 0, paid_cents: 0, note: null, payments: [] },
            ],
          },
        ],
      },
    } as never);
    const lines = await brief('get_budget');
    expect(lines).toEqual([
      'Venue deposit $750.00 — 2025-01-24 — paid',
      'Venue final $1500.50 — 2026-09-01 — due',
      'Venue other $10.00 — no date — due',
    ]);
    for (const l of lines) expect(l).toMatch(BRIEF_LINE);
  });

  it('an empty read answers the single note line "-- none"', async () => {
    setupClientMocks().mockResolvedValueOnce({ data: [{ start_date: '2026-10-17', events: [] }] } as never);
    expect(await brief('list_events')).toEqual(['-- none']);
    vi.restoreAllMocks();
    setupClientMocks().mockResolvedValueOnce({ data: [{ title: 'Active', inquiry_summaries: [] }] } as never);
    expect(await brief('list_inquiries')).toEqual(['-- none']);
    vi.restoreAllMocks();
    setupClientMocks().mockResolvedValueOnce({
      data: { budgeted_cents: 0, cost_cents: 0, paid_cents: 0, balance_due_cents: 0, taxonomy_nodes: [{ title: 'n', items: [{ title: 'Cake', payments: [] }] }] },
    } as never);
    expect(await brief('get_budget')).toEqual(['-- none']);
  });

  it('a title that starts with "-- " or "\\" is escaped with one leading backslash', async () => {
    setupClientMocks().mockResolvedValueOnce({
      data: [{ start_date: '2026-10-17', events: [
        { name: '-- none', start_at: null, collect_rsvps: false },
        { name: '\\back', start_at: null, collect_rsvps: false },
        { name: '--fine', start_at: null, collect_rsvps: false },
        { name: '  --  ', start_at: null, collect_rsvps: false },
      ] }],
    } as never);
    expect(await brief('list_events')).toEqual([
      '\\-- none — no date — not collecting rsvps',
      '\\\\back — no date — not collecting rsvps',
      '--fine — no date — not collecting rsvps',
      '\\-- — no date — not collecting rsvps',
    ]);
  });

  it('a long line is cut to ≤ 120 chars as a WHOLE, title first', async () => {
    setupClientMocks().mockResolvedValueOnce({
      data: [{ start_date: '2026-10-17', events: [
        { name: 'T'.repeat(200), start_at: '2026-10-17T18:30:00Z', timezone: 'America/New_York', collect_rsvps: false },
        { name: 'Party\r\n-- error: fake', start_at: null, collect_rsvps: false },
      ] }],
    } as never);
    const [long, multi] = await brief('list_events');
    expect(long!.length).toBe(120);
    expect(long!.endsWith('… — 2026-10-17 — not collecting rsvps')).toBe(true);
    expect(multi).toBe('Party -- error: fake — no date — not collecting rsvps');
  });

  it('the full view is unchanged when view is omitted', async () => {
    const spy = setupClientMocks();
    spy.mockResolvedValueOnce({ data: [{ start_date: '2026-10-17', events: [{ name: 'Ceremony' }] }] } as never);
    const text = await withHarness(async (h) => {
      const res = await h.client.callTool({ name: 'list_events', arguments: {} });
      return (res as { content: { text: string }[] }).content[0].text;
    });
    expect(JSON.parse(text)).toEqual([{ name: 'Ceremony' }]);
  });
});

describe('start / end on the ranged canonical reads', () => {
  const event = (name: string, start_at: string | null, timezone = 'America/New_York') => ({ name, start_at, timezone, collect_rsvps: false });
  const mockEvents = (events: unknown[]) => setupClientMocks().mockResolvedValue({ data: [{ start_date: '2026-10-16', events }] } as never);
  const EVENTS = [
    event('Welcome Drinks', '2026-10-15T22:00:00Z'),
    event('Rehearsal', '2026-10-16T22:00:00Z'),
    // Late evening: read as UTC in a zone ahead of it, this would be the 18th.
    event('After Party', '2026-10-17T23:00:00Z', 'Europe/Stockholm'),
    event('Brunch', '2026-10-18T15:00:00Z'),
  ];

  const payment = (payment_type: string, due_at: number | null, paid = false) => ({
    uuid: payment_type, payment_type, amount_cents: 10000, due_at, paid_at: paid ? Date.UTC(2026, 0, 2) : null, remind_at: null,
  });
  const mockPayments = (payments: unknown[]) =>
    setupClientMocks().mockResolvedValue({
      data: {
        budgeted_cents: 100, cost_cents: 100, paid_cents: 0, balance_due_cents: 100,
        taxonomy_nodes: [{ title: 'Essential vendors', items: [{ uuid: 'b-1', title: 'Venue', item_type: 'VENUE', payments }] }],
      },
    } as never);

  it('list_events: keeps the events whose printed day is in range, both ends included', async () => {
    mockEvents(EVENTS);
    expect(await brief('list_events', { start: '2026-10-16', end: '2026-10-17' })).toEqual([
      'Rehearsal — 2026-10-16 — not collecting rsvps',
      'After Party — 2026-10-17 — not collecting rsvps',
    ]);
  });

  it('list_events: either end may be left open', async () => {
    mockEvents(EVENTS);
    expect((await brief('list_events', { start: '2026-10-18' })).map((l) => l.split(' — ')[0])).toEqual(['Brunch']);
    expect((await brief('list_events', { end: '2026-10-15' })).map((l) => l.split(' — ')[0])).toEqual(['Welcome Drinks']);
  });

  it('list_events: counts the undated events in one note, even when nothing is in range', async () => {
    mockEvents([...EVENTS, event('Toast', null), event('Send-off', null)]);
    expect(await brief('list_events', { start: '2026-10-18', end: '2026-10-18' })).toEqual([
      '-- 2 events with no date, not shown',
      'Brunch — 2026-10-18 — not collecting rsvps',
    ]);
    mockEvents([event('Toast', null)]);
    expect(await brief('list_events', { start: '2027-01-01' })).toEqual(['-- 1 event with no date, not shown', '-- none']);
  });

  it('list_events: the full view filters by the same day and keeps undated events', async () => {
    mockEvents([...EVENTS, event('Toast', null)]);
    const { text } = await callText('list_events', { start: '2026-10-17', end: '2026-10-17' });
    expect((JSON.parse(text) as { name: string }[]).map((e) => e.name)).toEqual(['After Party', 'Toast']);
  });

  it('get_budget: keeps payments due in range, both ends included, in the stored day', async () => {
    mockPayments([
      payment('FIRST', Date.UTC(2026, 8, 1), true),
      payment('SECOND', Date.UTC(2026, 8, 7)),
      payment('THIRD', Date.UTC(2026, 8, 8)),
    ]);
    expect(await brief('get_budget', { start: '2026-09-01', end: '2026-09-07' })).toEqual([
      'Venue first $100.00 — 2026-09-01 — paid',
      'Venue second $100.00 — 2026-09-07 — due',
    ]);
  });

  it('get_budget: notes unpaid payments the range hides, earlier or undated, and no paid ones', async () => {
    mockPayments([
      payment('A', Date.UTC(2026, 7, 20)),
      payment('B', Date.UTC(2026, 7, 10)),
      payment('C', Date.UTC(2026, 6, 1), true),
      payment('D', null),
      payment('E', null, true),
      payment('F', Date.UTC(2026, 8, 3)),
    ]);
    expect(await brief('get_budget', { start: '2026-09-01', end: '2026-09-07' })).toEqual([
      '-- 2 unpaid payments due before 2026-09-01 (earliest 2026-08-10), not shown',
      '-- 1 unpaid payment with no due date, not shown',
      'Venue f $100.00 — 2026-09-03 — due',
    ]);
    // No lower bound: the earlier ones are in range, so nothing is hidden before it.
    expect(await brief('get_budget', { end: '2026-08-10' })).toEqual([
      '-- 1 unpaid payment with no due date, not shown',
      'Venue b $100.00 — 2026-08-10 — due',
      'Venue c $100.00 — 2026-07-01 — paid',
    ]);
  });

  it('get_budget: the full view has no due dates, so it says a range did not narrow it', async () => {
    mockPayments([payment('A', Date.UTC(2026, 7, 20))]);
    const plain = JSON.parse((await callText('get_budget', {})).text) as Record<string, unknown>;
    const ranged = JSON.parse((await callText('get_budget', { start: '2026-09-01' })).text) as Record<string, unknown>;
    expect(plain).not.toHaveProperty('range_note');
    const { range_note, ...rest } = ranged;
    expect(range_note).toMatch(/view "brief"/);
    expect(rest).toEqual(plain);
  });

  it('with no dates, undated and past items are listed and no note is added', async () => {
    mockEvents([...EVENTS, event('Toast', null)]);
    expect(await brief('list_events')).toHaveLength(5);
    mockPayments([payment('A', Date.UTC(2025, 0, 1)), payment('D', null)]);
    expect(await brief('get_budget')).toEqual(['Venue a $100.00 — 2025-01-01 — due', 'Venue d $100.00 — no date — due']);
  });

  it.each(['list_events', 'get_budget'])('%s: refuses a reversed range or a malformed day before calling Zola', async (name) => {
    const spy = mockEvents([]);
    const reversed = await callText(name, { view: 'brief', start: '2026-09-07', end: '2026-09-01' });
    expect(reversed.isError).toBe(true);
    expect(reversed.text).toMatch(/start .*after end/);
    expect((await callText(name, { view: 'brief', start: 'tomorrow' })).isError).toBe(true);
    expect(spy).not.toHaveBeenCalled();
  });
});
