import { notFound, redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { getMovieById, listCategories, listOttPlatforms } from "@/lib/store";
import MovieForm from "../../MovieForm";

export const dynamic = "force-dynamic";

export default async function EditMoviePage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) redirect("/admin/login");
  const { id } = await params;
  const [movie, categories, platforms] = await Promise.all([getMovieById(id), listCategories(), listOttPlatforms()]);
  if (!movie) notFound();
  return (
    <div>
      <h1 className="mb-5 text-2xl font-black">✏️ Edit: {movie.title}</h1>
      <MovieForm initial={movie} categories={categories} platforms={platforms} />
    </div>
  );
}
