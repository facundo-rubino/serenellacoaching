"use client";

import { Toaster } from "sonner";

export function AdminToaster() {
  return (
    <Toaster
      position="top-right"
      theme="system"
      richColors
      closeButton
      visibleToasts={4}
      mobileOffset={16}
      toastOptions={{ duration: 4500, style: { fontFamily: "inherit" } }}
    />
  );
}
