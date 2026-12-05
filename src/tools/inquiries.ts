import { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import type { ZolaClient } from '../client.js';
import { pathSegment } from '../path.js';
import { ToolResult, jsonResult } from '../types.js';
import { briefDate, briefLine, briefResult, briefViewParam, isBriefView } from '@chrischall/mcp-utils';
import { familyMeta } from './hints.js';

interface VendorCard {
  storefront_id: number;
  storefront_uuid: string;
  vendor_name: string;
  taxonomy_node: {
    key: string;
    label: string;
    singular_name: string;
  };
  city: string;
  state_province: string;
  starting_price_cents: number | null;
  recommendations: number;
  average_reviews_rate: number | null;
  quick_responder: boolean;
}

interface InquirySummary {
  inquiry_uuid: string;
  vendor_card: VendorCard;
  status_text: string;
  updated_at: number;
  unread: boolean;
  booked: boolean;
  inquiry_status: string;
}

interface UnifiedSection {
  title: string;
  inquiry_summaries: InquirySummary[];
}

interface UnifiedResponse {
  data: UnifiedSection[];
}

interface Participant {
  key: string;
  type: string;
  name: string;
  first_name: string | null;
  last_name: string | null;
}

interface Message {
  type: string;
  body: string;
  sent_by_participant_key: string;
  sent_at: number;
  new_message: boolean;
}

interface ConversationResponse {
  data: {
    inquiry_summary: {
      inquiry_uuid: string;
      vendor_card: VendorCard;
      couple: unknown;
      summary_items: { title: string; value: string }[];
      message: string;
      inquired_at: number;
    };
    inquiry_status: string;
    participants: Participant[];
    messages: Message[];
  };
}

export async function listInquiries(client: ZolaClient, args: { view?: string } = {}): Promise<ToolResult> {
  const response = await client.requestMobile<UnifiedResponse>(
    'POST',
    '/v3/inquiries/unified-inquiries',
    {}
  );
  const inquiries = response.data.flatMap((section) =>
    (section.inquiry_summaries ?? []).map((inq) => ({
      inquiry_uuid: inq.inquiry_uuid,
      vendor_name: inq.vendor_card.vendor_name,
      vendor_type: inq.vendor_card.taxonomy_node.singular_name,
      city: inq.vendor_card.city,
      state_province: inq.vendor_card.state_province,
      starting_price_cents: inq.vendor_card.starting_price_cents,
      status_text: inq.status_text,
      inquiry_status: inq.inquiry_status,
      unread: inq.unread,
      booked: inq.booked,
      updated_at: inq.updated_at,
    }))
  );
  if (isBriefView(args.view)) {
    return briefResult(
      inquiries.map((i) =>
        briefLine({
          title: i.vendor_type ? `${i.vendor_name} (${i.vendor_type})` : i.vendor_name,
          date: briefDate(i.updated_at),
          status: `${i.unread ? 'unread' : 'read'}${i.booked ? ', booked' : ''}`,
        }),
      ),
      { whoWrote: 'Vendor names are written by the vendors.' },
    );
  }
  return jsonResult(inquiries);
}

export async function getInquiryConversation(client: ZolaClient, args: { uuid: string }): Promise<ToolResult> {
  const response = await client.requestMobile<ConversationResponse>(
    'GET',
    `/v3/inquiries/${pathSegment(args.uuid)}/conversation`
  );
  return jsonResult(response.data);
}

export async function markInquiryRead(client: ZolaClient, args: { uuid: string }): Promise<ToolResult> {
  await client.requestMobile('PUT', `/v3/inquiries/${pathSegment(args.uuid)}/conversation/read`);
  return {
    content: [{ type: 'text', text: `Marked inquiry ${args.uuid} as read` }],
  };
}

export function registerInquiryTools(server: McpServer, client: ZolaClient): void {
  server.registerTool('list_inquiries', {
    description: 'List all vendor inquiries with status, vendor name, and unread flag',
    inputSchema: z.object({
      view: briefViewParam(['full'], 'The date is the last update; status is read/unread (and booked).'),
    }),
    annotations: { readOnlyHint: true, openWorldHint: true },
    _meta: familyMeta('whats-new', { canonical: true, aliases: ['vendor messages', 'inquiries', 'vendor replies', 'wedding messages'] }),
  }, (args) => listInquiries(client, args));

  server.registerTool('get_inquiry_conversation', {
    description: 'Get full conversation for a vendor inquiry including messages and inquiry details',
    inputSchema: z.object({ uuid: z.string().describe('Inquiry UUID from list_inquiries') }),
    annotations: { readOnlyHint: true, openWorldHint: true },
    _meta: familyMeta('lookup'),
  }, (args) => getInquiryConversation(client, args));

  server.registerTool('mark_inquiry_read', {
    description: 'Mark a vendor inquiry conversation as read. There is no tool to mark it unread again.',
    inputSchema: z.object({ uuid: z.string().describe('Inquiry UUID from list_inquiries') }),
    annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: true },
    _meta: familyMeta('change'),
  }, (args) => markInquiryRead(client, args));
}
