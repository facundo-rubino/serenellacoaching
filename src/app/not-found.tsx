import { NotFoundPage, PublicShell } from "@/features/site";

// Root 404 renders outside the (public) layout, so it adds the shell itself.
export default function NotFound() {
  return (
    <PublicShell>
      <NotFoundPage />
    </PublicShell>
  );
}
