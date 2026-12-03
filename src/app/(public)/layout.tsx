import type { ReactNode } from "react";
import { PublicShell } from "@/features/site";

export default function PublicLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <PublicShell>{children}</PublicShell>;
}
