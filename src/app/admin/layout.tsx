import type { Metadata } from "next";
import { headers } from "next/headers";

import { AdminThemeRoot, AdminToaster } from "@/features/admin-shell";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <AdminThemeRoot nonce={nonce}>
      {children}
      <AdminToaster />
    </AdminThemeRoot>
  );
}
