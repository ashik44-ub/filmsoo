import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { listCategories } from "@/lib/store";
import CategoriesClient from "./CategoriesClient";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  if (!(await isAdmin())) redirect("/admin/login");
  return <CategoriesClient initial={await listCategories()} />;
}
