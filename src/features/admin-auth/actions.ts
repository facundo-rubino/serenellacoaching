"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { formString } from "@/features/admin-shell";
import { requireSupabaseServerClient } from "@/shared/supabase/server";
import { getSiteUrl } from "@/shared/lib/site-url";
import { requireAdmin } from "./data/require-admin";
import type { AuthFormState, MfaEnrollState } from "./model/types";

// Sign-in server actions (spec 009).

const codeSchema = z.string().regex(/^\d{6}$/);

export async function loginAdminWithGoogleAction() {
  const supabase = await requireSupabaseServerClient();
  const requestHeaders = await headers();
  const origin =
    process.env.NODE_ENV === "production"
      ? getSiteUrl()
      : (requestHeaders.get("origin") ?? getSiteUrl());
  const redirectTo = new URL("/admin/auth/callback", origin).toString();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo, queryParams: { prompt: "select_account" } },
  });

  if (error || !data.url) {
    redirect("/admin/login?error=oauth");
  }

  redirect(data.url);
}

export async function signOutAdminAction() {
  const supabase = await requireSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

export async function startMfaEnrollmentAction(
  _state: MfaEnrollState,
  _formData: FormData,
): Promise<MfaEnrollState> {
  const { supabase } = await requireAdmin({ requireMfa: false });
  const { data: factors } = await supabase.auth.mfa.listFactors();

  for (const factor of factors?.all ?? []) {
    if (factor.factor_type === "totp" && factor.status === "unverified") {
      await supabase.auth.mfa.unenroll({ factorId: factor.id });
    }
  }

  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: "Serenella admin",
    issuer: "SerenellaCoaching",
  });

  if (error) {
    return { error: "No se pudo crear el código QR. Probá de nuevo." };
  }

  const svg = data.totp.qr_code.replace(/^data:image\/svg\+xml(?:;utf-8)?,/, "");
  const qrCode = `data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}`;

  return {
    factorId: data.id,
    qrCode,
    secret: data.totp.secret,
    message: "Escaneá el QR con la app y escribí el código que te muestra.",
  };
}

export async function verifyMfaEnrollmentAction(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const { supabase } = await requireAdmin({ requireMfa: false });
  const factorId = z.string().uuid().safeParse(formString(formData, "factorId"));
  const code = codeSchema.safeParse(formString(formData, "code"));

  if (!factorId.success || !code.success) {
    return { error: "Escribí el código de 6 números." };
  }

  const { error } = await supabase.auth.mfa.challengeAndVerify({
    factorId: factorId.data,
    code: code.data,
  });

  if (error) {
    return { error: "El código no es correcto o ya venció. Probá con el siguiente." };
  }

  redirect("/admin");
}

export async function verifyMfaChallengeAction(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const { supabase } = await requireAdmin({ requireMfa: false });
  const code = codeSchema.safeParse(formString(formData, "code"));

  if (!code.success) {
    return { error: "Escribí el código de 6 números." };
  }

  const { data: factors, error: factorError } = await supabase.auth.mfa.listFactors();
  const factor = factors?.totp[0];

  if (factorError || !factor) {
    redirect("/admin/mfa/enroll");
  }

  const { error } = await supabase.auth.mfa.challengeAndVerify({
    factorId: factor.id,
    code: code.data,
  });

  if (error) {
    return { error: "El código no es correcto o ya venció. Probá con el siguiente." };
  }

  redirect("/admin");
}
