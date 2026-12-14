import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { listCategories, listOttPlatforms } from "@/lib/store";
import MovieForm from "../../MovieForm";

export const dynamic = "force-dynamic";

export default async function NewMoviePage() {
  if (!(await isAdmin())) redirect("/admin/login");
  const [categories, platforms] = await Promise.all([listCategories(), listOttPlatforms()]);
  return (
    <div>
      <h1 className="mb-5 text-2xl font-black">➕ Add Movie / Series</h1>
      <MovieForm categories={categories} platforms={platforms} />
    </div>
  );
}
