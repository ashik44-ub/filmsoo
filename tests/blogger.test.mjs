// Tests for the pure Blogger post builder (src/lib/blogger-core.ts).
// Run from the project root:  node --test tests/blogger.test.mjs
// Node >= 22.6 strips the types from the .ts import (no build step,
// no extra dependencies). blogger-core.ts has no imports of its own,
// which is what makes this possible.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  escapeHtml,
  safeHttpUrl,
  bloggerLabels,
  buildBloggerPost,
} from "../src/lib/blogger-core.ts";

const movie = {
  title: 'Evil <script>alert("x")</script> Movie',
  slug: "evil-movie",
  type: "movie",
  poster: "https://img.example.com/poster.jpg?a=1&b=2",
  year: 2026,
  rating: 7.4,
  duration: "124 min",
  quality: "HD [Bangla Dubbed]",
  language: "Bangla Dubbed",
  platform: "netflix",
  categories: ["bangla-dubbed", "horror"],
  synopsis: "First line.\nSecond line.\n\nNew paragraph <b>bold?</b>",
  director: "Dir <Ector>",
  cast: "A, B",
  trailerUrl: "https://youtube.com/watch?v=abc",
  watchUrl: "https://watch.example.com/embed/1",
  downloads: [
    { label: "1080p", note: "Full HD", size: "2.1 GB", url: "https://dl.example.com/1080" },
    { label: "720p", note: "", size: "1.1 GB", url: "#" },
    { label: "480p", note: "Uploading Soon", size: "", url: "javascript:alert(1)" },
  ],
  screenshots: ["https://img.example.com/s1.jpg", "javascript:alert(1)", ""],
};

test("escapeHtml escapes XSS payloads", () => {
  assert.equal(
    escapeHtml('<script>alert("x")</script> & \'y\''),
    "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;y&#39;"
  );
  assert.equal(escapeHtml(null), "");
  assert.equal(escapeHtml(undefined), "");
});

test("safeHttpUrl allows only http/https", () => {
  assert.equal(safeHttpUrl("https://example.com/a?b=1"), "https://example.com/a?b=1");
  assert.equal(safeHttpUrl("http://example.com"), "http://example.com/");
  assert.equal(safeHttpUrl("javascript:alert(1)"), "");
  assert.equal(safeHttpUrl("data:text/html,<script>"), "");
  assert.equal(safeHttpUrl("#"), "");
  assert.equal(safeHttpUrl(""), "");
  assert.equal(safeHttpUrl("not a url"), "");
  assert.equal(safeHttpUrl(undefined), "");
});

test("bloggerLabels dedups case-insensitively, strips commas, caps at 20", () => {
  const labels = bloggerLabels(
    { ...movie, categories: ["horror", "Horror", "action, thriller"], language: "horror" },
    { horror: "Horror", "action, thriller": "Action, Thriller" },
    "Netflix"
  );
  assert.deepEqual(labels, ["Horror", "Action Thriller", "Netflix", "2026", "Movie"]);

  const many = bloggerLabels({
    title: "x",
    categories: Array.from({ length: 30 }, (_, i) => `cat-${i}`),
  });
  assert.equal(many.length, 20);
  assert.ok(many.every((l) => l && !l.includes(",")));
});

test("buildBloggerPost title gets (Year) once", () => {
  const { title } = buildBloggerPost(movie);
  assert.ok(title.endsWith("(2026)"));
  const again = buildBloggerPost({ ...movie, title: "Some Movie (2026) Bangla Dubbed" });
  assert.equal(again.title, "Some Movie (2026) Bangla Dubbed");
  const noYear = buildBloggerPost({ ...movie, year: 0 });
  assert.ok(!noYear.title.includes("(0)"));
});

test("buildBloggerPost escapes title/synopsis/director in content", () => {
  const { content } = buildBloggerPost(movie, {
    categoryNames: { "bangla-dubbed": "Bangla Dubbed", horror: "Horror" },
    platformName: "Netflix",
    siteUrl: "https://filmsoo.vercel.app/",
  });
  assert.ok(!content.includes("<script>"), "raw script tag leaked");
  assert.ok(content.includes("&lt;script&gt;"));
  assert.ok(!content.includes("<b>bold?</b>"));
  assert.ok(content.includes("Dir &lt;Ector&gt;"));
  assert.ok(content.includes("First line.<br />Second line."));
  assert.ok(content.includes("<p>New paragraph"));
  // details list
  assert.ok(content.includes("<strong>Rating:</strong> 7.4/10"));
  assert.ok(content.includes("<strong>Platform:</strong> Netflix"));
  assert.ok(content.includes("<strong>Genres:</strong> Bangla Dubbed, Horror"));
  // poster img with escaped ampersand in URL
  assert.ok(content.includes('src="https://img.example.com/poster.jpg?a=1&amp;b=2"'));
});

test("watch/trailer/more links present, downloads: link only for safe URLs", () => {
  const { content } = buildBloggerPost(movie, { siteUrl: "https://filmsoo.vercel.app" });
  assert.ok(content.includes('href="https://watch.example.com/embed/1"'));
  assert.ok(content.includes("Watch Online"));
  assert.ok(content.includes('href="https://youtube.com/watch?v=abc"'));
  assert.ok(content.includes('href="https://filmsoo.vercel.app/movie/evil-movie"'));
  assert.ok(content.includes("More on FilmSoo"));

  assert.ok(content.includes('href="https://dl.example.com/1080"'));
  assert.ok(content.includes("Download 1080p 2.1 GB"));
  // "#" download: plain text, no link
  assert.ok(content.includes("720p 1.1 GB — Uploading Soon"));
  assert.ok(!content.includes('href="#"'));
  // javascript: download: plain text, URL never emitted
  assert.ok(!content.includes("javascript:"));
  assert.ok(content.includes("480p — Uploading Soon"));
  // screenshots: only the safe one
  assert.ok(content.includes("https://img.example.com/s1.jpg"));
  assert.equal((content.match(/screenshot/g) || []).length >= 1, true);
});

test("empty fields are omitted, labels still sane", () => {
  const { content, labels } = buildBloggerPost({
    title: "Bare",
    slug: "bare",
    type: "series",
    year: 0,
    rating: 0,
    downloads: [],
    screenshots: [],
  });
  assert.ok(!content.includes("Rating"));
  assert.ok(!content.includes("Watch Online"));
  assert.ok(!content.includes("<h3>Download</h3>"));
  assert.ok(content.includes("<strong>Type:</strong> Series"));
  assert.deepEqual(labels, ["Series"]);
});
