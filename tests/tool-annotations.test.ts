// Invariant: every tool says what it is. The generic rules (explicit boolean
// readOnlyHint/openWorldHint, an explicit destructiveHint on every write, no
// destructive or non-idempotent reads) are the shared kit's
// `annotationProblems`; this file keeps this server's decisions. It reads the
// REGISTERED config off TOOL_REGISTRARS (the list src/index.ts serves), so a
// new tool is covered the moment it is registered.
//
// The rule that decides destructive (fleet "inverse test"): `false` only when a
// later call in THIS tool set restores the prior state. The fleet lint
// (audit-annotations --strict) checks the same thing on the built server.
import { describe, it, expect } from 'vitest';
import { annotationProblems, listRegisteredTools, type ListedTool } from '@chrischall/mcp-utils/test';
import { client } from '../src/client.js';
import { TOOL_REGISTRARS } from '../src/tools/index.js';

interface Ann {
  readOnlyHint?: unknown;
  idempotentHint?: unknown;
  destructiveHint?: unknown;
  openWorldHint?: unknown;
}

const listed: ListedTool[] = await listRegisteredTools(
  TOOL_REGISTRARS.map((register) => (server) => register(server, client)),
);
const tools: Record<string, Ann | undefined> = Object.fromEntries(listed.map((t) => [t.name, t.annotations as Ann | undefined]));

const isWrite = (a: Ann | undefined) => a?.readOnlyHint !== true;

describe('tool annotations', () => {
  it('covers the full served surface (guards against a registrar going missing)', () => {
    expect(listed.length).toBeGreaterThanOrEqual(78);
  });

  it('meets the fleet annotation rules', () => {
    expect(annotationProblems(listed)).toEqual([]);
  });

  it('declares every tool open-world (each one calls Zola)', () => {
    const notOpen = Object.entries(tools)
      .filter(([, a]) => a?.openWorldHint !== true)
      .map(([name]) => name);
    expect(notOpen).toEqual([]);
  });

  // Writes with no inverse in this tool set. Each would otherwise read as
  // "a write the owner can undo", which it is not.
  it.each([
    // No tool marks a conversation unread again.
    'mark_inquiry_read',
    // No tool unseats a guest, so a guest seated from list_unseated_guests
    // cannot be returned to unseated.
    'assign_seat',
    // No tool deletes a card project.
    'create_card_project',
  ])('%s is destructive (no inverse here)', (name) => {
    expect(tools[name]?.destructiveHint).toBe(true);
  });

  // Every update_* tool overwrites the stored value in place (FAQ answer,
  // hotel booking code, vendor booking, guest address, theme). The MCP spec
  // reserves destructiveHint:false for ADDITIVE updates, so a client that
  // auto-approves "non-destructive" tools must not treat these as such. They
  // are idempotent: the same call twice leaves the same state.
  it('marks every in-place update_* overwrite destructive and idempotent', () => {
    const updates = Object.keys(tools).filter((n) => n.startsWith('update_'));
    expect(updates.length).toBeGreaterThanOrEqual(13);
    const wrong = updates.filter(
      (n) => tools[n]?.destructiveHint !== true || tools[n]?.idempotentHint !== true
    );
    expect(wrong).toEqual([]);
  });

  it('holds the destructive write set at its measured size', () => {
    // A tripwire: growing this set should be a decision, not a side effect.
    const destructive = Object.entries(tools)
      .filter(([, a]) => isWrite(a) && a?.destructiveHint === true)
      .map(([name]) => name)
      .sort();
    expect(destructive).toEqual([
      'assign_seat',
      'create_card_project',
      'mark_inquiry_read',
      'remove_event_invitation',
      'remove_faq',
      'remove_guest',
      'remove_home_section',
      'remove_poi',
      'remove_registry_item',
      'remove_travel_item',
      'remove_vendor',
      'set_event_guests',
      'set_event_rsvps',
      'update_budget_item',
      'update_current_theme',
      'update_event',
      'update_faq',
      'update_guest',
      'update_guest_address',
      'update_home_section',
      'update_page',
      'update_poi',
      'update_registry_item',
      'update_travel_item',
      'update_vendor',
      'update_website_customization',
      'update_wedding_settings',
    ]);
  });
});
