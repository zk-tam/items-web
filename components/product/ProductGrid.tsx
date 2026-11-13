import { AlignedCardGrid } from "@/components/ui/AlignedCardGrid";
import type { CatalogItem as Product } from "@/lib/catalog/types";
import { ProductCard } from "@/components/product/ProductCard";

type ProductGridProps = {
  products: Product[];
};

export function ProductGrid({ products }: ProductGridProps) {
  return (
    <AlignedCardGrid label="Product catalog" compact={false}>
      {products.map((product, index) => (
        <div key={product.slug} className="min-w-0 break-words">
          <ProductCard product={product} priority={index < 4} />
        </div>
      ))}
    </AlignedCardGrid>
  );
}
