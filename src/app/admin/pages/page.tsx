import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { listPages } from "@/lib/store";
import PagesClient from "./PagesClient";

export const dynamic = "force-dynamic";

export default async function AdminPagesPage() {
  if (!(await isAdmin())) redirect("/admin/login");
  return <PagesClient initial={await listPages()} />;
}
