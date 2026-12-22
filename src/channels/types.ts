// Omnichannel contract (#21). Callers (agent, reminder cron) depend only on
// this interface; M1 ships Email, M2 adds Zalo OA / Messenger / IG adapters
// behind the same seam without touching callers.

export type ChannelName = "EMAIL" | "WEB" | "ZALO" | "MESSENGER";

export type OutboundMessage = {
  to: string;
  subject?: string;
  text: string;
  html?: string;
  correlationId?: string;
};

export type SendResult = {
  correlationId: string;
  messageId?: string;
};

export type QuotePayload = {
  to: string;
  customerName: string;
  tourTitle: string;
  departureDate: string;
  adults: number;
  children: number;
  totalVnd: number;
  bookingCode?: string;
  depositVnd?: number;
  balanceVnd?: number;
  referenceCode?: string;
  qrPayload?: string;
};

export type PaymentReminderPayload = {
  to: string;
  customerName: string;
  tourTitle: string;
  departureDate: string;
  amountDueVnd: number;
  referenceCode: string;
  qrPayload?: string;
  offsetDays: number;
  bookingCode: string;
};

export type InboundMessage = {
  channel: ChannelName;
  externalSessionId: string;
  text: string;
  customerName?: string;
  customerContact?: string;
  receivedAt: string;
};

export interface OmnichannelAdapter {
  readonly channel: ChannelName;
  sendMessage(message: OutboundMessage): Promise<SendResult>;
  sendQuote(quote: QuotePayload): Promise<SendResult>;
  sendPaymentReminder(reminder: PaymentReminderPayload): Promise<SendResult>;
  normalizeInbound(raw: unknown): InboundMessage | null;
}
