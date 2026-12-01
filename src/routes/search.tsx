import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { ProductCard } from "@/components/ProductCard";
import { ProductGridSkeleton } from "@/components/ProductGridSkeleton";
import { LoadMoreProducts } from "@/components/LoadMoreProducts";
import { refreshCatalog, useStore } from "@/lib/store";

export const Route = createFileRoute("/search")({
  validateSearch: (search: Record<string, unknown>) => ({ q: String(search["q"] ?? "") }),
  head: () => ({
    meta: [
      { title: "Search Products — Remo Collections" },
      { name: "description", content: "Search shirts, kurtis, dresses and kids wear at Remo Collections." },
      { property: "og:title", content: "Search Products — Remo Collections" },
      { property: "og:description", content: "Find your next favourite outfit at Remo Collections." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SearchPage,
});

function SearchPage() {
  const { q } = Route.useSearch();
  const { products, loading, hasMoreProducts, catalogLoaded } = useStore();
  useEffect(() => {
    if (!loading && !catalogLoaded) void refreshCatalog();
  }, [catalogLoaded, loading]);
  const term = q.trim().toLowerCase();
  const items = term
    ? products.filter(
        (p) =>
          p.title.toLowerCase().includes(term) ||
          p.description.toLowerCase().includes(term) ||
          p.category.toLowerCase().includes(term),
      )
    : products;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="font-display text-2xl font-bold">
        {term ? `Results for “${q}”` : "All products"}
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">{items.length} products shown</p>
      {loading && products.length === 0 ? (
        <div className="mt-6"><ProductGridSkeleton className="grid-cols-2 gap-4 md:grid-cols-4" /></div>
      ) : items.length === 0 && !hasMoreProducts ? (
        <p className="mt-10 text-muted-foreground">No products matched your search.</p>
      ) : items.length === 0 ? (
        <p className="mt-10 text-muted-foreground">No matches in the products loaded so far. Load more to continue searching.</p>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
          {items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
      {!loading && products.length > 0 && <LoadMoreProducts />}
    </div>
  );
}
