import { useStore, loadMoreProducts } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { loadCategoryProducts, type Category } from "@/lib/store";

export function LoadMoreProducts({ category }: { category?: Category }) {
  const { hasMoreProducts, loading, loadingMoreProducts, categoryPages } = useStore();
  const page = category ? categoryPages[category] : undefined;
  const hasMore = category ? page?.hasMoreProducts ?? false : hasMoreProducts;
  const isLoading = category ? page?.loadingMoreProducts ?? false : loadingMoreProducts;

  if ((category ? !page || page.loading : loading) || !hasMore) return null;

  async function handleLoadMore() {
    try {
      if (category) await loadCategoryProducts(category, page?.error && !page.products.length ? false : true);
      else await loadMoreProducts();
    } catch {
      toast.error("Could not load more products. Please try again.");
    }
  }

  return (
    <div className="mt-8 flex justify-center">
      <Button type="button" variant="outline" onClick={handleLoadMore} disabled={isLoading}>
        {isLoading && <LoaderCircle className="animate-spin" aria-hidden="true" />}
        {isLoading ? "Loading products…" : page?.error && !page.products.length ? "Try again" : "Load more products"}
      </Button>
    </div>
  );
}