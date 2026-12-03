import { notFound } from "next/navigation";

// Unknown /admin URLs would otherwise hit the root 404, which wraps the public header and footer.
export default function AdminMissingPage() {
  notFound();
}
