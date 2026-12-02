import type { Product } from "@/types";
import { ProductCard } from "./product-card";
export function ProductGrid({ items }: { items: Product[] }) {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:gap-4 md:gap-5 lg:grid-cols-4">
      {items.map((item) => (
        <ProductCard product={item} key={item.id} />
      ))}
    </div>
  );
}
