import { emailSender } from "wasp/server/email";
import { EmailOmnichannelAdapter, type MailTransport } from "./email";

// Production transport wiring (#21): Wasp's configured emailSender
// (provider SMTP via env, see #14) behind the adapter contract.
// Server-only (imports wasp/server/email) — used by jobs/operations.

export const waspMailTransport: MailTransport = {
  async send(mail) {
    const info = await emailSender.send({
      to: mail.to,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
    });
    return { messageId: info.messageId };
  },
};

export function createEmailAdapter(): EmailOmnichannelAdapter {
  return new EmailOmnichannelAdapter(waspMailTransport);
}
