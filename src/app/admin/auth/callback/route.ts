import type { NextRequest } from "next/server";
import { handleOAuthCallback } from "@/features/admin-auth";

export function GET(request: NextRequest) {
  return handleOAuthCallback(request);
}
