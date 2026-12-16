import { permanentRedirect } from "next/navigation";

export default function LegacyBlogProjectPage() {
  // Keep the historical URL; the adjacent test checks the destination and section against the project catalog.
  permanentRedirect("/projects/4#blog");
}
