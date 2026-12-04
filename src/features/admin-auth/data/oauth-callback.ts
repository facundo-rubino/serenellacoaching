import "server-only";

import { type NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/shared/supabase/server";
import { getSiteUrl } from "@/shared/lib/site-url";

// Behind Hostinger's proxy request.url is http://0.0.0.0:3000: use the site's public URL.
function baseUrl(request: NextRequest) {
  return process.env.NODE_ENV === "production" ? getSiteUrl() : request.nextUrl.origin;
}

/** Google sends the admin back here: open the session only for a Google owner/admin. */
export async function handleOAuthCallback(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const loginUrl = new URL("/admin/login", baseUrl(request));
  const fail = (reason: string) => {
    loginUrl.searchParams.set("error", reason);
    return NextResponse.redirect(loginUrl);
  };

  if (!code) return fail("oauth");

  const supabase = await createSupabaseServerClient();
  if (!supabase) return fail("config");

  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
  if (exchangeError) return fail("oauth");

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  const providers = Array.isArray(user?.app_metadata.providers) ? user.app_metadata.providers : [];

  if (userError || !user || !providers.includes("google")) {
    await supabase.auth.signOut();
    return fail("google_required");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single<{ role: string }>();

  if (profileError || !["owner", "admin"].includes(profile?.role ?? "")) {
    await supabase.auth.signOut();
    return fail("unauthorized");
  }

  return NextResponse.redirect(new URL("/admin", baseUrl(request)));
}
