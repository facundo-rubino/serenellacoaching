"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/features/admin-auth";
import { formString } from "@/features/admin-shell";

// Server actions of the inquiries screen (spec 009: moved from src/lib/admin/actions.ts as is).

const idSchema = z.string().uuid();

export async function convertInquiryToClientAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = idSchema.parse(formString(formData, "id"));
  const { data: inquiry, error: readError } = await supabase
    .from("inquiries")
    .select("full_name,phone,email,message,course_label,client_id")
    .eq("id", id)
    .single<{
      full_name: string;
      phone: string | null;
      email: string | null;
      message: string | null;
      course_label: string | null;
      client_id: string | null;
    }>();
  if (readError) throw readError;
  if (inquiry.client_id) redirect(`/admin/clientes/${inquiry.client_id}`);

  const note = [
    inquiry.course_label ? `Consultó por ${inquiry.course_label}.` : null,
    inquiry.message,
  ]
    .filter(Boolean)
    .join("\n");
  const { data: client, error } = await supabase
    .from("clients")
    .insert({
      full_name: inquiry.full_name,
      phone: inquiry.phone,
      email: inquiry.email,
      referral_source: "sitio_web",
      notes: note || null,
    })
    .select("id")
    .single<{ id: string }>();
  if (error) throw error;

  const { error: linkError } = await supabase
    .from("inquiries")
    .update({ client_id: client.id, handled_at: new Date().toISOString() })
    .eq("id", id);
  if (linkError) throw linkError;
  revalidatePath("/admin", "layout");
  redirect(`/admin/clientes/${client.id}`);
}

export async function setInquiryHandledAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = idSchema.parse(formString(formData, "id"));
  const handled = formString(formData, "handled") !== "false";
  const { error } = await supabase
    .from("inquiries")
    .update({ handled_at: handled ? new Date().toISOString() : null })
    .eq("id", id);
  if (error) throw error;
  revalidatePath("/admin", "layout");
}
