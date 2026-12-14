import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { listMovies, listOttPlatforms } from "@/lib/store";
import OttClient from "./OttClient";

export const dynamic = "force-dynamic";

export default async function AdminOttPage() {
  if (!(await isAdmin())) redirect("/admin/login");
  const platforms = await listOttPlatforms();
  const withCounts = await Promise.all(
    platforms.map(async (p) => ({
      ...p,
      count: (await listMovies({ publishedOnly: true, platform: p.slug, limit: 1 })).total,
    }))
  );
  return <OttClient initial={withCounts} />;
}
