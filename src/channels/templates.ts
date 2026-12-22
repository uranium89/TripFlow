import { vi } from "../i18n/vi";
import type { PaymentReminderPayload, QuotePayload } from "./types";

// Vietnamese email templates (#21). Every interpolated user/tour string is
// HTML-escaped (AC-2: `<script>` in a title renders inert). Amounts are
// integer VND formatted vi-VN.

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

const vndFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

export function formatVnd(amountVnd: number): string {
  return vndFormatter.format(Math.trunc(amountVnd));
}

function htmlDoc(title: string, bodyHtml: string): string {
  return `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title></head><body style="font-family:sans-serif">${bodyHtml}</body></html>`;
}

export function renderQuoteEmail(quote: QuotePayload): {
  subject: string;
  text: string;
  html: string;
} {
  const subject = `${vi.email.quoteSubject} — ${quote.tourTitle}`;
  const lines = [
    `${vi.email.hello} ${quote.customerName},`,
    `${vi.email.quoteIntro}`,
    `${vi.email.tour}: ${quote.tourTitle}`,
    `${vi.email.departure}: ${quote.departureDate}`,
    `${vi.email.adults}: ${quote.adults} · ${vi.email.children}: ${quote.children}`,
    `${vi.email.total}: ${formatVnd(quote.totalVnd)}`,
    ...(quote.depositVnd !== undefined
      ? [`${vi.email.depositDue}: ${formatVnd(quote.depositVnd)} (${vi.email.holdNote})`]
      : []),
    ...(quote.bookingCode ? [`${vi.email.bookingCode}: ${quote.bookingCode}`] : []),
    ...(quote.referenceCode
      ? [`${vi.email.transferMemo}: ${quote.referenceCode}`]
      : []),
  ];
  const text = lines.join("\n");
  const html = htmlDoc(
    subject,
    `<p>${escapeHtml(`${vi.email.hello} ${quote.customerName},`)}</p>
     <p>${escapeHtml(vi.email.quoteIntro)}</p>
     <ul>
       <li>${escapeHtml(vi.email.tour)}: <strong>${escapeHtml(quote.tourTitle)}</strong></li>
       <li>${escapeHtml(vi.email.departure)}: ${escapeHtml(quote.departureDate)}</li>
       <li>${escapeHtml(vi.email.adults)}: ${quote.adults} · ${escapeHtml(vi.email.children)}: ${quote.children}</li>
       <li>${escapeHtml(vi.email.total)}: <strong>${formatVnd(quote.totalVnd)}</strong></li>
       ${quote.depositVnd !== undefined ? `<li>${escapeHtml(vi.email.depositDue)}: ${formatVnd(quote.depositVnd)}</li>` : ""}
       ${quote.bookingCode ? `<li>${escapeHtml(vi.email.bookingCode)}: ${escapeHtml(quote.bookingCode)}</li>` : ""}
       ${quote.referenceCode ? `<li>${escapeHtml(vi.email.transferMemo)}: ${escapeHtml(quote.referenceCode)}</li>` : ""}
     </ul>
     <p>${escapeHtml(vi.email.paymentInstruction)}</p>`,
  );
  return { subject, text, html };
}

export function renderPaymentReminderEmail(reminder: PaymentReminderPayload): {
  subject: string;
  text: string;
  html: string;
} {
  const subject = `${vi.email.reminderSubject} — ${reminder.tourTitle}`;
  const text = [
    `${vi.email.hello} ${reminder.customerName},`,
    `${vi.email.reminderIntro} (T-${reminder.offsetDays})`,
    `${vi.email.tour}: ${reminder.tourTitle}`,
    `${vi.email.departure}: ${reminder.departureDate}`,
    `${vi.email.amountDue}: ${formatVnd(reminder.amountDueVnd)}`,
    `${vi.email.bookingCode}: ${reminder.bookingCode}`,
    `${vi.email.transferMemo}: ${reminder.referenceCode}`,
  ].join("\n");
  const html = htmlDoc(
    subject,
    `<p>${escapeHtml(`${vi.email.hello} ${reminder.customerName},`)}</p>
     <p>${escapeHtml(`${vi.email.reminderIntro} (T-${reminder.offsetDays})`)}</p>
     <ul>
       <li>${escapeHtml(vi.email.tour)}: <strong>${escapeHtml(reminder.tourTitle)}</strong></li>
       <li>${escapeHtml(vi.email.departure)}: ${escapeHtml(reminder.departureDate)}</li>
       <li>${escapeHtml(vi.email.amountDue)}: <strong>${formatVnd(reminder.amountDueVnd)}</strong></li>
       <li>${escapeHtml(vi.email.bookingCode)}: ${escapeHtml(reminder.bookingCode)}</li>
       <li>${escapeHtml(vi.email.transferMemo)}: ${escapeHtml(reminder.referenceCode)}</li>
     </ul>
     <p>${escapeHtml(vi.email.paymentInstruction)}</p>`,
  );
  return { subject, text, html };
}
