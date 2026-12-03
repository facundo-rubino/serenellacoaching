export type InquiryRow = {
  id: string;
  kind: "contacto" | "curso" | "whatsapp";
  course_label: string | null;
  full_name: string;
  phone: string | null;
  email: string | null;
  message: string | null;
  client_id: string | null;
  handled_at: string | null;
  created_at: string;
};
