// set_event_rsvps, add_partner and the list_guests filters, against a stateful
// fake directory: the bulk PUT replaces households and the next read serves them.
import { textOf } from '@chrischall/mcp-utils/test';
import { describe, it, expect, vi, beforeEach, afterEach, type MockInstance } from 'vitest';
import { client } from '../src/client.js';
import { setEventRsvps } from '../src/tools/event-invitations.js';
import { addPartner, listGuests } from '../src/tools/guests.js';
import { setupClientMocks } from './_fixtures.js';

const CEREMONY = 2000002;
const RECEPTION = 2000001;

type Guest = Record<string, any>;
type Household = { guest_group_id: number; guests: Guest[]; [k: string]: any };

const inv = (id: number, event_id: number, rsvp_type = 'NO_RESPONSE') => ({
  id, event_id, meal_option_id: 7, rsvp_type, rsvp_at: null,
});

function guest(guest_id: number, first_name: string, relationship_type: string, over: Guest = {}): Guest {
  return {
    guest_id, first_name, family_name: 'Morgan', relationship_type,
    email_address: null, mobile_phone: null, address1: null, address2: null,
    city: null, state_province: null, postal_code: null, country_code: null,
    affiliation: 'PRIMARY_FRIEND', tier: 'B', rsvp: 'NO_RESPONSE',
    event_invitations: [], tags: [{ uuid: 't', name: 'Shuttle', color: '#fff' }],
    ...over,
  };
}

const household = (guest_group_id: number, envelope_recipient: string, guests: Guest[]): Household => ({
  guest_group_id, guest_group_uuid: `uuid-${guest_group_id}`, wedding_account_id: 1000001, envelope_recipient,
  addressing_style: 'SEMI_FORMAL', guest_group_affiliation: 'PRIMARY_FRIEND', guest_group_tier: 'B',
  invited: true, invitation_sent: false, save_the_date_sent: false, guests,
});

const seed = (): Household[] => [
  household(3000001, 'Pat and Sam Morgan', [
    guest(1, 'Pat', 'PRIMARY', {
      email_address: 'pat@example.com', address1: '123 Example Street', city: 'Springfield',
      state_province: 'IL', postal_code: '62701', country_code: 'US',
      event_invitations: [inv(11, CEREMONY, 'ATTENDING'), inv(12, RECEPTION)],
    }),
    guest(2, 'Sam', 'PARTNER', { event_invitations: [inv(21, CEREMONY), inv(22, RECEPTION)] }),
    guest(3, 'Kit', 'CHILD', { event_invitations: [inv(31, CEREMONY)] }),
  ]),
  household(3000002, 'Lee Rivera', [
    guest(4, 'Lee', 'PRIMARY', {
      family_name: 'Rivera', mobile_phone: '555-0100', address1: '9 Sample Rd',
      event_invitations: [inv(41, RECEPTION, 'DECLINED')],
    }),
  ]),
  household(3000003, 'Ari Chen', [guest(5, 'Ari', 'PRIMARY', { family_name: 'Chen' })]),
];

let groups: Household[];
let reqSpy: MockInstance<typeof client.requestMobile>;

/** `store` says what Zola keeps of a written household. */
function serve(store: (written: Household) => Household = (w) => w) {
  reqSpy.mockImplementation((async (method: string, path: string, body: any) => {
    if (method === 'GET' && path.includes('/websites/events/')) {
      return { data: [{ events: [
        { event_entity_id: CEREMONY, name: 'Ceremony' }, { event_entity_id: RECEPTION, name: 'Reception' },
      ] }] };
    }
    if (method === 'POST' && path.includes('/guestlists/directory/')) {
      return structuredClone({ data: { num_invited_guests: 5, num_guests: 5, num_addresses_missing: 3, guest_groups: groups } });
    }
    if (method === 'PUT' && path.includes('/bulk/directory')) {
      for (const w of structuredClone(body.updated_guest_groups) as Household[]) {
        const kept = store(w);
        kept.guests.forEach((g, i) => { g.guest_id ??= 9000 + i; });
        groups = groups.map((g) => (g.guest_group_id === kept.guest_group_id ? kept : g));
      }
      return { data: {} };
    }
    throw new Error(`unexpected request ${method} ${path}`);
  }) as never);
}

const puts = () => reqSpy.mock.calls.filter(([m]) => m === 'PUT');
const written = () => (puts()[0][2] as unknown as { updated_guest_groups: Household[] }).updated_guest_groups;
const json = (r: unknown) => JSON.parse(textOf(r as never));

beforeEach(() => {
  reqSpy = setupClientMocks();
  groups = seed();
  serve();
});
afterEach(() => vi.restoreAllMocks());

describe('setEventRsvps', () => {
  it('sets a whole household, skipping members not invited to the event', async () => {
    const out = json(await setEventRsvps(client, {
      event_id: RECEPTION, rsvps: [{ guest_group_id: 3000001, rsvp: 'ATTENDING' }],
    }));
    const [g] = written();
    expect(g.guests.map((x) => x.event_invitations.find((e: any) => e.event_id === RECEPTION)?.rsvp_type))
      .toEqual(['ATTENDING', 'ATTENDING', undefined]);
    expect(out.guests_changed).toBe(2);
    expect(out.skipped_not_invited).toEqual([{ guest_id: 3, name: 'Kit Morgan' }]);
  });

  it('changes only rsvp_type on that one event; everything else goes back as read', async () => {
    const want = seed()[0];
    want.guests[1].event_invitations[1].rsvp_type = 'DECLINED';
    await setEventRsvps(client, { event_id: RECEPTION, rsvps: [{ guest_id: 2, rsvp: 'DECLINED' }] });
    expect(written()).toHaveLength(1);
    expect(written()[0].guests).toEqual(want.guests);
  });

  it('reports the reply it replaced', async () => {
    const out = json(await setEventRsvps(client, { event_id: RECEPTION, rsvps: [{ guest_id: 4, rsvp: 'NO_RESPONSE' }] }));
    expect(out.guests).toEqual([
      { guest_group_id: 3000002, guest_id: 4, name: 'Lee Rivera', previous: 'DECLINED', rsvp: 'NO_RESPONSE' },
    ]);
  });

  it('writes several households in one PUT, and two guests of one household once', async () => {
    await setEventRsvps(client, { event_id: RECEPTION, rsvps: [
      { guest_id: 1, rsvp: 'ATTENDING' }, { guest_id: 2, rsvp: 'DECLINED' }, { guest_id: 4, rsvp: 'ATTENDING' },
    ] });
    expect(puts()).toHaveLength(1);
    expect(written().map((g) => g.guest_group_id)).toEqual([3000001, 3000002]);
  });

  it('does not write when every guest already has that reply', async () => {
    const out = json(await setEventRsvps(client, { event_id: CEREMONY, rsvps: [{ guest_id: 1, rsvp: 'ATTENDING' }] }));
    expect(out.guests_changed).toBe(0);
    expect(puts()).toHaveLength(0);
  });

  it.each([
    ['an unknown event', { event_id: 1, rsvps: [{ guest_id: 1, rsvp: 'ATTENDING' }] }, /Event with ID 1 not found/],
    ['an unknown guest', { event_id: RECEPTION, rsvps: [{ guest_id: 99, rsvp: 'ATTENDING' }] }, /Guest with ID 99 not found/],
    ['an unknown household', { event_id: RECEPTION, rsvps: [{ guest_group_id: 99, rsvp: 'ATTENDING' }] }, /Guest group with ID 99 not found/],
    ['a guest not invited', { event_id: RECEPTION, rsvps: [{ guest_id: 3, rsvp: 'ATTENDING' }] }, /Kit Morgan.*not invited/],
    ['a household with nobody invited', { event_id: RECEPTION, rsvps: [{ guest_group_id: 3000003, rsvp: 'ATTENDING' }] }, /Ari Chen.*not invited/],
    ['both ids in one entry', { event_id: RECEPTION, rsvps: [{ guest_id: 1, guest_group_id: 3000001, rsvp: 'ATTENDING' }] }, /exactly one/],
    ['neither id', { event_id: RECEPTION, rsvps: [{ rsvp: 'ATTENDING' }] }, /exactly one/],
    ['a guest listed twice', { event_id: RECEPTION, rsvps: [{ guest_group_id: 3000001, rsvp: 'ATTENDING' }, { guest_id: 2, rsvp: 'DECLINED' }] }, /Sam Morgan.*more than once/],
  ])('refuses %s without writing', async (_n, args, error) => {
    await expect(setEventRsvps(client, args as never)).rejects.toThrow(error);
    expect(puts()).toHaveLength(0);
  });

  it('fails when the re-read does not show the reply', async () => {
    serve((w) => seed().find((g) => g.guest_group_id === w.guest_group_id)!);
    await expect(setEventRsvps(client, { event_id: RECEPTION, rsvps: [{ guest_id: 1, rsvp: 'ATTENDING' }] }))
      .rejects.toThrow(/did not save.*Pat Morgan/);
  });
});

describe('addPartner', () => {
  it('adds the partner with the household address and the same events, unanswered', async () => {
    groups[0].guests = [groups[0].guests[0]];
    const before = structuredClone(groups[0].guests[0]);
    const out = json(await addPartner(client, { guest_group_id: 3000001, first_name: ' Sam ' }));
    const [primary, partner] = written()[0].guests;
    expect(primary).toEqual(before);
    expect(partner).toMatchObject({
      first_name: 'Sam', family_name: 'Morgan', relationship_type: 'PARTNER', address1: '123 Example Street',
      affiliation: 'PRIMARY_FRIEND', tier: 'B', tags: [],
      event_invitations: [CEREMONY, RECEPTION].map((event_id) => ({ id: null, event_id, rsvp_type: 'NO_RESPONSE' })),
    });
    expect(Object.values(partner)).not.toContain('');
    expect(partner).not.toHaveProperty('email_address');
    expect(out).toMatchObject({ guest_group_id: 3000001, guest_id: 9001, name: 'Sam Morgan' });
  });

  it('takes another surname and explicit events', async () => {
    await addPartner(client, { guest_group_id: 3000003, first_name: 'Jo', last_name: 'Park', event_ids: [CEREMONY] });
    const partner = written()[0].guests[1];
    expect(partner.family_name).toBe('Park');
    expect(partner.event_invitations).toEqual([{ id: null, event_id: CEREMONY, rsvp_type: 'NO_RESPONSE' }]);
  });

  it.each([
    ['a household that has a partner', { guest_group_id: 3000001, first_name: 'Jo' }, /already has a partner/],
    ['an unknown household', { guest_group_id: 99, first_name: 'Jo' }, /not found/],
    ['a blank name', { guest_group_id: 3000003, first_name: ' ' }, /first_name/],
  ])('refuses %s without writing', async (_n, args, error) => {
    await expect(addPartner(client, args)).rejects.toThrow(error);
    expect(puts()).toHaveLength(0);
  });

  it('fails when the re-read shows no partner', async () => {
    serve((w) => ({ ...w, guests: w.guests.slice(0, 1) }));
    await expect(addPartner(client, { guest_group_id: 3000003, first_name: 'Jo' })).rejects.toThrow(/did not save/);
  });
});

describe('listGuests filters', () => {
  const ids = async (args: Parameters<typeof listGuests>[1]) =>
    json(await listGuests(client, args)).guest_groups.map((g: Household) => g.guest_group_id);

  it.each([
    ['guest_group_ids', { guest_group_ids: [3000003, 3000001] }, [3000001, 3000003]],
    ['name: any person, any case', { name: 'sAM' }, [3000001]],
    ['name: words across first and last', { name: 'lee rivera' }, [3000002]],
    ['event_id', { event_id: CEREMONY }, [3000001]],
    ['event_id + rsvp', { event_id: RECEPTION, rsvp: 'DECLINED' as const }, [3000002]],
    ['missing email (primary guest)', { missing: ['email' as const] }, [3000002, 3000003]],
    ['missing any of several', { missing: ['phone' as const, 'address' as const] }, [3000001, 3000003]],
    ['filters combine', { event_id: RECEPTION, missing: ['email' as const] }, [3000002]],
  ])('%s', async (_n, args, want) => expect(await ids(args)).toEqual(want));

  it('missing address means no street line, even when has_address is true', async () => {
    Object.assign(groups[1].guests[0], { address1: null, city: 'Springfield' });
    const out = json(await listGuests(client, { missing: ['address'], guest_group_ids: [3000002] }));
    expect(out.guest_groups[0].guests[0].has_address).toBe(true);
  });

  it('matches event and rsvp on the same invitation', async () => {
    expect(await ids({ event_id: RECEPTION, rsvp: 'ATTENDING' })).toEqual([]);
  });

  it('keeps whole-list stats, says how many matched, and still hides contact details', async () => {
    const result = await listGuests(client, { missing: ['phone'] });
    expect(json(result)).toMatchObject({ stats: { num_guests: 5 }, matched_groups: 2 });
    expect(textOf(result as never)).not.toMatch(/pat@example|123 Example/);
  });

  it('adds no matched_groups without a filter', async () => {
    expect(json(await listGuests(client))).not.toHaveProperty('matched_groups');
  });

  it('refuses rsvp without event_id', async () => {
    await expect(listGuests(client, { rsvp: 'ATTENDING' })).rejects.toThrow(/event_id/);
  });
});
