// Context-group hints (`_meta.mint`, the mcp-host context-groups contract),
// asserted against the REGISTERED tool list for every tool TOOL_REGISTRARS
// registers, plus the `view: 'brief'` answer of each canonical read. The
// contract rules themselves are the shared kit's (`expectMintHintContract`);
// this file keeps the repo's decisions: the intent table and the canonicals.
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { createTestHarness, expectMintHintContract, listRegisteredTools, mintHintReport } from '@chrischall/mcp-utils/test';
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
async function enveloped(name: string): Promise<Envelope> {
  const text = await withHarness(async (h) => {
    const res = await h.client.callTool({ name, arguments: { view: 'brief' } });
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
async function brief(name: string): Promise<string[]> {
  return (await enveloped(name)).data;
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
    expect(tools.length).toBeGreaterThanOrEqual(77);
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
            // 01:30Z on the 18th is the evening of the 17th where the event is.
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
    expect(lines[1]).toBe('After Party — 2026-10-17 — not collecting rsvps');
    expect(lines[2]).toBe('Welcome Drinks — no date — not collecting rsvps');
    for (const l of lines) {
      expect(l.length, l).toBeLessThanOrEqual(120);
      expect(l).toMatch(BRIEF_LINE);
    }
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
