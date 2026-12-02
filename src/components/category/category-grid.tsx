import type { CategoryWithCount } from "./category-card";
import { CategoryCard } from "./category-card";

export function CategoryGrid({ items }: { items: CategoryWithCount[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5">
      {items.map((item) => (
        <CategoryCard category={item} key={item.id} />
      ))}
    </div>
  );
}
