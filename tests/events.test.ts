import { textOf } from '@chrischall/mcp-utils/test';
import { describe, it, expect, vi, beforeEach, afterEach, type MockInstance } from 'vitest';
import { client } from '../src/client.js';
import { listEvents, trackRsvps, getGiftTracker, getRegistry, updateEvent } from '../src/tools/events.js';
import { setupClientMocks } from './_fixtures.js';
import { NO_ELICIT_CTX, confirmed } from './_confirm-helpers.js';

const MOCK_EVENT = {
  event_entity_id: 2000001,
  uuid: 'event-uuid-1',
  wedding_account_id: 1000001,
  type: 'RECEPTION',
  name: 'Reception',
  venue_name: 'Rooftop 230',
  city: 'Charlotte',
  state_province: 'NC',
  start_at: '2026-10-17T18:30:00Z',
  end_at: '2026-10-17T23:00:00Z',
  timezone: 'America/New_York',
  collect_rsvps: true,
  num_guests_attending: 50,
  num_guests_declined: 10,
  num_guests_not_responded: 133,
  meal_options: [],
  public: false,
};

const MOCK_EVENTS_RESPONSE = {
  data: [
    {
      start_date: '2026-10-17T00:00:00Z',
      events: [MOCK_EVENT],
    },
  ],
};

const MOCK_RSVP_MODULE = {
  event_id: 2000001,
  event_name: 'Reception',
  event_start_date: '2026-10-17T18:30:00Z',
  num_guests_attending: 50,
  num_guests_declined: 10,
  num_guests_not_responded: 133,
  items: [],
  type: 'EVENT_RSVP_SUMMARY',
};

const MOCK_RSVPS_RESPONSE = {
  data: {
    rsvp_page_hidden: false,
    modules: [MOCK_RSVP_MODULE],
  },
};

const MOCK_GIFT_TRACKER_RESPONSE = {
  data: {
    gifts_available_to_send: 0,
    cash_available_to_transfer_cents: 0,
    total_gifts_received: 3,
    total_gift_value: 15000,
    surprise_gift_count: 0,
    info_modules: [],
    gifts: [
      {
        type: 'REGISTRY_ITEM',
        title: 'Le Creuset Dutch Oven',
        price_cents: 15000,
        quantity: 1,
        gifter_name: 'Pat Morgan',
        thank_you_note_status: 'NOT_STARTED',
      },
    ],
  },
};

describe('events & wedding tools', () => {
  let reqSpy: MockInstance<typeof client.requestMobile>;

  beforeEach(() => {
    reqSpy = setupClientMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('listEvents: GETs event groups and flattens to event list', async () => {
    reqSpy.mockResolvedValueOnce(MOCK_EVENTS_RESPONSE as never);

    const result = await listEvents(client);

    expect(reqSpy).toHaveBeenCalledWith('GET', '/v3/websites/events/wedding-accounts/1000001/groups');
    const parsed = JSON.parse(textOf(result));
    expect(parsed).toHaveLength(1);
    expect(parsed[0].name).toBe('Reception');
    expect(parsed[0].type).toBe('RECEPTION');
    expect(parsed[0].num_guests_attending).toBe(50);
  });

  it('trackRsvps: GETs RSVP tracking per event', async () => {
    reqSpy.mockResolvedValueOnce(MOCK_RSVPS_RESPONSE as never);

    const result = await trackRsvps(client);

    expect(reqSpy).toHaveBeenCalledWith('GET', '/v3/websites/events/track-rsvps');
    const parsed = JSON.parse(textOf(result));
    expect(parsed).toHaveLength(1);
    expect(parsed[0].event_name).toBe('Reception');
    expect(parsed[0].num_guests_attending).toBe(50);
    expect(parsed[0].num_guests_declined).toBe(10);
  });

  it('getGiftTracker: GETs gift tracking summary and gifts', async () => {
    reqSpy.mockResolvedValueOnce(MOCK_GIFT_TRACKER_RESPONSE as never);

    const result = await getGiftTracker(client);

    expect(reqSpy).toHaveBeenCalledWith('GET', '/v3/gift_tracker/registry-1');
    const parsed = JSON.parse(textOf(result));
    expect(parsed.total_gifts_received).toBe(3);
    expect(parsed.gifts).toHaveLength(1);
    expect(parsed.gifts[0].title).toBe('Le Creuset Dutch Oven');
  });

  it('getRegistry: no longer calls the shop-browse endpoint that never returned items', async () => {
    // GET /v4/shop/registry returns 200 + ~4MB of Shop browse content with zero
    // registry items; the registry now comes from the collection reader.
    reqSpy.mockResolvedValue({ data: { key: null, public: true } } as never);

    await expect(getRegistry(client)).rejects.toThrow(/no public key/);

    for (const [, path] of reqSpy.mock.calls as unknown as [string, string][]) {
      expect(path).not.toContain('/v4/shop/registry');
    }
  });

  it('updateEvent: throws when event_id not found', async () => {
    // Return an empty group array — no events at all
    reqSpy.mockResolvedValueOnce({ data: [] } as never);

    await expect(updateEvent(client, { event_id: 999, name: 'X' }, NO_ELICIT_CTX)).rejects.toThrow(
      'Event with ID 999 not found'
    );
  });

  it('updateEvent: loads current event, merges fields, PUTs update', async () => {
    // Each confirm phase lists events to get the current data; phase 2 then PUTs.
    reqSpy.mockResolvedValueOnce(MOCK_EVENTS_RESPONSE as never);
    reqSpy.mockResolvedValueOnce(MOCK_EVENTS_RESPONSE as never);
    const updatedEvent = { ...MOCK_EVENT, name: 'Updated Reception' };
    reqSpy.mockResolvedValueOnce({ data: updatedEvent } as never);

    const result = await confirmed((ctx, confirmToken) =>
      updateEvent(client, { event_id: 2000001, name: 'Updated Reception', confirmToken }, ctx)
    );

    expect(reqSpy).toHaveBeenCalledTimes(3);
    expect(reqSpy).toHaveBeenNthCalledWith(1, 'GET', '/v3/websites/events/wedding-accounts/1000001/groups');
    expect(reqSpy).toHaveBeenNthCalledWith(2, 'GET', '/v3/websites/events/wedding-accounts/1000001/groups');
    expect(reqSpy).toHaveBeenNthCalledWith(
      3,
      'PUT',
      '/v3/websites/events/2000001',
      expect.objectContaining({
        event_entity_id: 2000001,
        name: 'Updated Reception',
        start_at: '2026-10-17T18:30:00Z',
      })
    );
    const parsed = JSON.parse(textOf(result));
    expect(parsed.name).toBe('Updated Reception');
  });

  it('updateEvent: round-trips every field the caller did not change (no wipe)', async () => {
    // The PUT is a full replace. A rename must not blank the dress code, notes,
    // street line 2, custom RSVP questions or display order the event already has.
    const rsvpQuestions = [{ id: 77, question: 'Any dietary restrictions?', type: 'TEXT' }];
    const fullEvent = {
      ...MOCK_EVENT,
      address1: '230 Example Ave',
      address2: 'Floor 12',
      postal_code: '00000',
      country_code: 'US',
      note: 'Shuttle leaves the hotel at 6pm',
      attire: 'Black tie optional',
      display_order: 3,
      rsvp_questions: rsvpQuestions,
      some_future_field: 'kept',
    };
    reqSpy.mockResolvedValueOnce({ data: [{ start_date: 'x', events: [fullEvent] }] } as never);
    reqSpy.mockResolvedValueOnce({ data: [{ start_date: 'x', events: [fullEvent] }] } as never);
    reqSpy.mockResolvedValueOnce({ data: fullEvent } as never);

    await confirmed((ctx, confirmToken) =>
      updateEvent(client, { event_id: 2000001, name: 'Dinner & Dancing', confirmToken }, ctx)
    );

    const body = reqSpy.mock.calls[2][2] as Record<string, unknown>;
    expect(body.name).toBe('Dinner & Dancing');
    expect(body.note).toBe('Shuttle leaves the hotel at 6pm');
    expect(body.attire).toBe('Black tie optional');
    expect(body.address2).toBe('Floor 12');
    expect(body.display_order).toBe(3);
    expect(body.rsvp_questions).toEqual(rsvpQuestions);
    expect(body.some_future_field).toBe('kept');
  });

  it('updateEvent: provided args still override the current values', async () => {
    const fullEvent = { ...MOCK_EVENT, note: 'old note', attire: 'old attire' };
    reqSpy.mockResolvedValueOnce({ data: [{ start_date: 'x', events: [fullEvent] }] } as never);
    reqSpy.mockResolvedValueOnce({ data: [{ start_date: 'x', events: [fullEvent] }] } as never);
    reqSpy.mockResolvedValueOnce({ data: fullEvent } as never);

    await confirmed((ctx, confirmToken) =>
      updateEvent(client, { event_id: 2000001, note: 'new note', attire: '', confirmToken }, ctx)
    );

    const body = reqSpy.mock.calls[2][2] as Record<string, unknown>;
    expect(body.note).toBe('new note');
    expect(body.attire).toBe('');
  });
});
