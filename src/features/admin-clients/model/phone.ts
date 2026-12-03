// ponytail: numbers without country code are assumed Uruguayan (598); store "+54 …" for others.
// Mirrored in SQL by public.wa_phone() (migration 202611300001): keep both in sync.
export function waPhone(phone: string | null) {
  let digits = phone?.replace(/\D/g, "") ?? "";
  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (digits.startsWith("0")) digits = `598${digits.slice(1)}`;
  else if (digits.length === 8) digits = `598${digits}`;
  return digits || null;
}

export function whatsappUrl(phone: string | null, text?: string) {
  const digits = waPhone(phone);
  return digits
    ? `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`
    : null;
}
