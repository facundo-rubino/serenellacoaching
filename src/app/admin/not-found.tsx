import { NotFoundPage } from "@/features/site";

// Inside /admin a 404 must not show the public header and footer.
export default function AdminNotFound() {
  return <NotFoundPage />;
}
