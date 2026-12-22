import { maskString } from "../lib/pii";
import {
  renderPaymentReminderEmail,
  renderQuoteEmail,
} from "./templates";
import type {
  OmnichannelAdapter,
  OutboundMessage,
  PaymentReminderPayload,
  QuotePayload,
  SendResult,
} from "./types";

// Email adapter (#21) implementing the shared OmnichannelAdapter contract.
// Callers never see SMTP/nodemailer details (AC-1). Transport failures are
// wrapped in ChannelDeliveryError carrying only the correlation ID — the
// underlying error text is PII/credential-masked before surfacing (AC-3).

export type MailEnvelope = { to: string; subject: string; text: string; html: string };

export type MailTransport = {
  send(mail: MailEnvelope): Promise<{ messageId?: string }>;
};

export class ChannelDeliveryError extends Error {
  readonly correlationId: string;
  readonly causeName: string;
  constructor(correlationId: string, cause: unknown) {
    const causeName = cause instanceof Error ? cause.name : "UnknownError";
    super(
      `Email delivery failed (correlationId=${correlationId}, cause=${causeName}).`,
    );
    this.name = "ChannelDeliveryError";
    this.correlationId = correlationId;
    this.causeName = causeName;
  }
}

function newCorrelationId(): string {
  return globalThis.crypto?.randomUUID
    ? globalThis.crypto.randomUUID()
    : `email-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function maskRecipient(to: string): string {
  return maskString(to);
}

export class EmailOmnichannelAdapter implements OmnichannelAdapter {
  readonly channel = "EMAIL" as const;
  private readonly transport: MailTransport;
  private readonly from?: { name: string; email: string };

  constructor(
    transport: MailTransport,
    opts: { from?: { name: string; email: string } } = {},
  ) {
    this.transport = transport;
    this.from = opts.from;
  }

  async sendMessage(message: OutboundMessage): Promise<SendResult> {
    const correlationId = message.correlationId ?? newCorrelationId();
    try {
      const sent = await this.transport.send({
        to: message.to,
        subject: message.subject ?? "TripFlow",
        text: message.text,
        html: message.html ?? message.text,
      });
      return { correlationId, messageId: sent.messageId };
    } catch (err) {
      throw new ChannelDeliveryError(correlationId, err);
    }
  }

  async sendQuote(quote: QuotePayload): Promise<SendResult> {
    const rendered = renderQuoteEmail(quote);
    return this.sendMessage({
      to: quote.to,
      subject: rendered.subject,
      text: rendered.text,
      html: rendered.html,
    });
  }

  async sendPaymentReminder(
    reminder: PaymentReminderPayload,
  ): Promise<SendResult> {
    const rendered = renderPaymentReminderEmail(reminder);
    return this.sendMessage({
      to: reminder.to,
      subject: rendered.subject,
      text: rendered.text,
      html: rendered.html,
    });
  }

  normalizeInbound(raw: unknown) {
    if (raw === null || typeof raw !== "object") return null;
    const record = raw as Record<string, unknown>;
    const from = typeof record.from === "string" ? record.from : "";
    const text = typeof record.text === "string" ? record.text : "";
    if (text.trim() === "") return null;
    return {
      channel: "EMAIL" as const,
      // Opaque session key from the sender identity (hashed by caller if persisted).
      externalSessionId: `email:${maskRecipient(from)}`,
      text,
      customerContact: from || undefined,
      receivedAt:
        typeof record.receivedAt === "string"
          ? record.receivedAt
          : new Date().toISOString(),
    };
  }
}
