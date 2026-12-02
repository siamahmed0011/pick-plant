"use client";

import { useState } from "react";
import { Check, Heart, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/formatters";
import { useCart } from "@/providers/cart-provider";
import { useWishlist } from "@/providers/wishlist-provider";
import type { Product } from "@/types";

export function ProductMobileActions({
  product,
  price,
  name,
}: {
  product?: Product;
  price: number;
  name: string;
}) {
  const [added, setAdded] = useState(false);
  const { addItem } = useCart();
  const { has, toggle, hydrated: wishlistHydrated } = useWishlist();

  const isWished = product && wishlistHydrated ? has(product.id) : false;
  const isOutOfStock = Boolean(product && product.stock <= 0);

  const handleAddToCart = () => {
    if (!product || isOutOfStock) return;
    addItem(product);
    setAdded(true);
    setTimeout(() => {
      setAdded(false);
    }, 1500);
  };

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-md px-4 pt-3 shadow-[0_-8px_24px_rgba(31,45,34,0.08)] lg:hidden"
      style={{ paddingBottom: "max(12px, calc(env(safe-area-inset-bottom, 0px) + 8px))" }}
    >
      <div className="flex items-center gap-3">
        <div className="mr-auto min-w-0">
          <p className="truncate text-xs text-[var(--muted)]">{name}</p>
          <strong className="text-lg font-bold text-[var(--primary)]">
            {formatCurrency(price)}
          </strong>
        </div>

        <button
          type="button"
          aria-label={isWished ? `Remove ${name} from wishlist` : `Add ${name} to wishlist`}
          aria-pressed={isWished}
          onClick={() => product && toggle(product)}
          className={`grid size-11 shrink-0 place-items-center rounded-xl border transition active:scale-95 ${
            isWished
              ? "border-red-200 bg-red-50 text-red-600"
              : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--muted-surface)]"
          }`}
        >
          <Heart
            size={20}
            fill={isWished ? "currentColor" : "none"}
            className={isWished ? "text-red-600" : "text-[var(--text)]"}
          />
        </button>

        <Button
          size="md"
          className="h-11 min-w-[130px] rounded-xl font-semibold active:scale-95 transition-transform"
          disabled={isOutOfStock || added}
          onClick={handleAddToCart}
        >
          {added ? (
            <span className="flex items-center gap-1.5 text-white">
              <Check size={16} /> Added
            </span>
          ) : isOutOfStock ? (
            "Out of Stock"
          ) : (
            <span className="flex items-center gap-1.5">
              <ShoppingBag size={16} /> Add to Cart
            </span>
          )}
        </Button>
      </div>
    </div>
  );
}
