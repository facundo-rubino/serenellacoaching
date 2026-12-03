import { formatShortDate, localDate } from "@/shared/lib/dates";
import type { InquiryRow } from "./types";

/** "3 de diciembre · Curso: Reiki nivel 1 · Te escribió por WhatsApp", with Uruguay's date. */
export function inquiryContext(inquiry: InquiryRow) {
  return [
    formatShortDate(localDate(new Date(inquiry.created_at))),
    inquiry.course_label ? `Curso: ${inquiry.course_label}` : null,
    inquiry.kind === "whatsapp" ? "Te escribió por WhatsApp" : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** Pending and answered inquiries, each keeping the order they came in. */
export function splitInquiries(inquiries: InquiryRow[]) {
  return {
    pending: inquiries.filter((inquiry) => !inquiry.handled_at),
    handled: inquiries.filter((inquiry) => inquiry.handled_at),
  };
}
