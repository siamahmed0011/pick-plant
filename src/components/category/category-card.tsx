import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Category } from "@/types";

export type CategoryWithCount = Category & { productCount?: number };

export function CategoryCard({ category, count }: { category: CategoryWithCount; count?: number }) {
  const displayCount = count !== undefined ? count : category.productCount;

  return (
    <Link
      href={`/categories/${category.slug}`}
      className="group surface block h-full overflow-hidden transition duration-300 hover:-translate-y-1"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-[var(--muted-surface)]">
        <Image
          src={category.image}
          alt={`${category.bengaliName} category`}
          fill
          className="object-cover transition duration-200 group-hover:scale-[1.03]"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[color:var(--primary)]/15 to-transparent" />
      </div>
      <div className="p-3 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold sm:text-base lg:text-lg leading-snug">{category.name}</h3>
            {displayCount !== undefined && (
              <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--primary)] sm:text-xs">
                {displayCount} {displayCount === 1 ? "product" : "products"}
              </p>
            )}
          </div>
          <ArrowUpRight
            className="shrink-0 text-[var(--muted)] transition group-hover:text-[var(--primary)] size-4 sm:size-5"
          />
        </div>
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--muted)] sm:mt-3 sm:text-sm sm:leading-6">
          {category.description}
        </p>
      </div>
    </Link>
  );
}
