import { describe, expect, it, vi } from "vitest";
import {
  ChannelDeliveryError,
  EmailOmnichannelAdapter,
  type MailEnvelope,
} from "./email";
import { escapeHtml, formatVnd, renderQuoteEmail } from "./templates";

describe("email adapter contract (#21 AC-1/AC-2)", () => {
  it("implements OmnichannelAdapter without leaking SMTP details to callers", async () => {
    const sent: MailEnvelope[] = [];
    const adapter = new EmailOmnichannelAdapter({
      send: async (mail) => {
        sent.push(mail);
        return { messageId: "msg-1" };
      },
    });
    const result = await adapter.sendQuote({
      to: "khach@example.com",
      customerName: "Nguyễn Văn A",
      tourTitle: "Đà Lạt 3 ngày",
      departureDate: "2027-02-05",
      adults: 2,
      children: 1,
      totalVnd: 15970000,
      depositVnd: 4791000,
      bookingCode: "TF-ABC123-DEP",
      referenceCode: "TF-ABC123-DEP",
    });
    expect(result.messageId).toBe("msg-1");
    expect(result.correlationId).toBeTruthy();
    expect(sent[0].to).toBe("khach@example.com");
    expect(sent[0].subject).toContain("Đà Lạt 3 ngày");
    expect(sent[0].text).toContain("15.970.000");
  });

  it("HTML-escapes injected markup in tour/customer strings (AC-2)", () => {
    const rendered = renderQuoteEmail({
      to: "a@b.c",
      customerName: "<script>alert(1)</script>",
      tourTitle: "<img src=x onerror=alert(1)>",
      departureDate: "2027-01-01",
      adults: 1,
      children: 0,
      totalVnd: 5990000,
    });
    expect(rendered.html).not.toContain("<script>alert(1)</script>");
    expect(rendered.html).not.toContain("<img src=x onerror=alert(1)>");
    expect(rendered.html).toContain("&lt;script&gt;");
    expect(rendered.html).toContain("5.990.000");
    expect(escapeHtml(`a&"<>'`)).toBe("a&amp;&quot;&lt;&gt;&#39;");
  });

  it("formats VND in Vietnamese grouping", () => {
    expect(formatVnd(5990000)).toContain("5.990.000");
    expect(formatVnd(0)).toContain("0");
    expect(formatVnd(1500)).toContain("1.500");
  });

  it("AC-3: transport failure surfaces clean error with correlationId, zero credential leakage", async () => {
    const adapter = new EmailOmnichannelAdapter({
      send: async () => {
        throw new Error(
          "535 auth failed smtp://tripflow:smtp-secret-pass@mail.example.com",
        );
      },
    });
    const err = await adapter
      .sendMessage({ to: "khach@example.com", text: "hi", correlationId: "corr-42" })
      .catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ChannelDeliveryError);
    expect((err as ChannelDeliveryError).correlationId).toBe("corr-42");
    expect((err as Error).message).toContain("corr-42");
    expect((err as Error).message).not.toContain("smtp-secret-pass");
    expect((err as Error).message).not.toContain("mail.example.com");
  });

  it("normalizeInbound maps email shape and rejects empty payloads", async () => {
    const adapter = new EmailOmnichannelAdapter({ send: vi.fn(async () => ({})) });
    expect(adapter.normalizeInbound(null)).toBeNull();
    expect(adapter.normalizeInbound({ from: "a@b.c", text: "  " })).toBeNull();
    const inbound = adapter.normalizeInbound({
      from: "khach@example.com",
      text: "Còn tour Đà Lạt không?",
    });
    expect(inbound?.channel).toBe("EMAIL");
    expect(inbound?.text).toContain("Đà Lạt");
  });
});
