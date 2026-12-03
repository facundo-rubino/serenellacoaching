import { type NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/shared/supabase/server";
import { getSiteUrl } from "@/shared/lib/site-url";

// Detrás del proxy de Hostinger request.url es http://0.0.0.0:3000: se usa la URL pública del sitio.
function baseUrl(request: NextRequest) {
  return process.env.NODE_ENV === "production" ? getSiteUrl() : request.nextUrl.origin;
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const loginUrl = new URL("/admin/login", baseUrl(request));

  if (!code) {
    loginUrl.searchParams.set("error", "oauth");
    return NextResponse.redirect(loginUrl);
  }

  const supabase = await createSupabaseServerClient();

  if (!supabase) {
    loginUrl.searchParams.set("error", "config");
    return NextResponse.redirect(loginUrl);
  }

  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

  if (exchangeError) {
    loginUrl.searchParams.set("error", "oauth");
    return NextResponse.redirect(loginUrl);
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  const providers = Array.isArray(user?.app_metadata.providers) ? user.app_metadata.providers : [];

  if (userError || !user || !providers.includes("google")) {
    await supabase.auth.signOut();
    loginUrl.searchParams.set("error", "google_required");
    return NextResponse.redirect(loginUrl);
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single<{ role: string }>();

  if (profileError || !["owner", "admin"].includes(profile?.role ?? "")) {
    await supabase.auth.signOut();
    loginUrl.searchParams.set("error", "unauthorized");
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.redirect(new URL("/admin", baseUrl(request)));
}
