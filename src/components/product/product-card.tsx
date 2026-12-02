"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Droplets, Eye, Heart, ShoppingBag, Sun, Package } from "lucide-react";
import type { Product } from "@/types";
import { Button } from "@/components/ui/button";
import { ProductImage } from "./product-image";
import { ProductPrice } from "./product-price";
import { ProductQuickView } from "./product-quick-view";
import { useCart } from "@/providers/cart-provider";
import { useWishlist } from "@/providers/wishlist-provider";

export function ProductCard({ product }: { product: Product }) {
  const [quickView, setQuickView] = useState(false);
  const [addFeedback, setAddFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [showAddedState, setShowAddedState] = useState(false);
  const addLockedRef = useRef(false);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { addItem, items } = useCart();
  const { toggle, has, hydrated: wishlistHydrated } = useWishlist();
  const discount = product.salePrice
    ? Math.round((1 - product.salePrice / product.regularPrice) * 100)
    : 0;

  const isOutOfStock = product.stock <= 0;

  useEffect(
    () => () => {
      if (feedbackTimerRef.current) {
        clearTimeout(feedbackTimerRef.current);
      }
    },
    [],
  );

  const clearFeedbackTimer = () => {
    if (feedbackTimerRef.current) {
      clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = null;
    }
  };

  const handleAddToCart = (e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    if (showAddedState || isOutOfStock) return;

    clearFeedbackTimer();
    const existingItem = items.find(
      (item) =>
        item.productId === product.id &&
        item.selectedSize === "Medium" &&
        item.selectedPot === "Nursery Pot",
    );

    try {
      addItem(product);
      setShowAddedState(true);
      setAddFeedback({
        type: "success",
        message: existingItem
          ? `Quantity increased for ${product.name}.`
          : `${product.name} added to cart.`,
      });
      feedbackTimerRef.current = setTimeout(() => {
        setShowAddedState(false);
        setAddFeedback(null);
        feedbackTimerRef.current = null;
      }, 1500);
    } catch {
      setShowAddedState(false);
      setAddFeedback({
        type: "error",
        message: "Could not add this item. Please try again.",
      });
      feedbackTimerRef.current = setTimeout(() => {
        setAddFeedback(null);
        feedbackTimerRef.current = null;
      }, 3000);
    }
  };

  const isWished = wishlistHydrated && has(product.id);

  return (
    <>
      <article className="group surface flex h-full min-w-0 flex-col overflow-hidden p-2 sm:p-3 transition duration-200 hover:-translate-y-1 rounded-2xl">
        {/* Image + Badges */}
        <div className="relative shrink-0 overflow-hidden rounded-xl">
          <ProductImage src={product.image} alt={`${product.bengaliName ?? product.name} plant`} />
          <button
            type="button"
            aria-label={`${isWished ? "Remove" : "Add"} ${product.name} from wishlist`}
            aria-pressed={isWished}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggle(product);
            }}
            className="icon-button absolute right-2 top-2 size-8 sm:size-10 shadow-sm active:scale-90 transition-transform"
          >
            <Heart fill={isWished ? "currentColor" : "none"} size={15} className="sm:size-[18px]" />
          </button>
          {discount > 0 && (
            <span
              aria-label={`${discount}% off`}
              className="absolute left-2 top-2 rounded-full bg-[var(--accent)] px-2 py-0.5 sm:px-3 sm:py-1 text-[10px] sm:text-xs font-bold text-white"
            >
              -{discount}%
            </span>
          )}
          {isOutOfStock && (
            <span
              aria-label="Out of stock"
              className="absolute bottom-2 left-2 rounded-full bg-black/60 px-2 py-0.5 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-sm"
            >
              Out of Stock
            </span>
          )}
        </div>

        {/* Card body — flex-col so CTA sticks to bottom */}
        <div className="flex flex-1 flex-col p-1 sm:p-2 pt-2.5 sm:pt-4">
          {/* Category + Difficulty badge */}
          <div className="flex items-center justify-between text-xs text-[var(--muted)]">
            <span className="font-semibold text-[var(--primary)] uppercase tracking-wider text-[10px] sm:text-[11px] truncate">
              {product.category.name}
            </span>
            <span className="rounded-md bg-[var(--muted-surface)] px-1.5 py-0.5 text-[9px] sm:text-[10px] font-bold text-[var(--text-secondary)] shrink-0">
              {product.difficulty}
            </span>
          </div>

          {/* Product name — 2 line clamp, min-h to keep cards aligned */}
          <Link
            className="mt-1 sm:mt-2 line-clamp-2 min-h-[2.4rem] sm:min-h-[3.25rem] text-xs sm:text-base font-bold leading-snug hover:text-[var(--primary)] focus-visible:underline"
            href={`/plants/${product.slug}`}
          >
            {product.name}
          </Link>

          {/* Bengali name — min-h so absent values don't collapse card */}
          <p
            className="line-clamp-1 min-h-[1.1rem] sm:min-h-[1.4rem] text-[11px] sm:text-sm text-[var(--muted)] font-bengali-system"
            lang="bn"
          >
            {product.bengaliName || ""}
          </p>

          {/* Price */}
          <div className="mt-1.5 sm:mt-3 shrink-0">
            <ProductPrice regularPrice={product.regularPrice} salePrice={product.salePrice} />
          </div>

          {/* Care attributes — compact 2x2 grid */}
          <div className="mt-2.5 sm:mt-4 grid grid-cols-2 gap-1 sm:gap-2 border-y py-2 sm:py-3 text-[10px] sm:text-xs text-[var(--muted)]">
            <span className="flex items-center gap-1 truncate" title={product.lightRequirement}>
              <Sun size={12} className="shrink-0 text-amber-500 sm:size-[13px]" aria-hidden="true" />
              <span className="truncate">{product.lightRequirement}</span>
            </span>
            <span className="flex items-center gap-1 truncate" title={product.wateringFrequency}>
              <Droplets size={12} className="shrink-0 text-blue-500 sm:size-[13px]" aria-hidden="true" />
              <span className="truncate">{product.wateringFrequency}</span>
            </span>
            <span className="flex items-center gap-1 truncate">
              <Package size={12} className="shrink-0 sm:size-[13px]" aria-hidden="true" />
              <span className="truncate">{product.difficulty} care</span>
            </span>
            <span
              className={`flex items-center gap-1 font-semibold truncate ${
                isOutOfStock ? "text-[var(--danger)]" : "text-[var(--primary)]"
              }`}
              aria-label={isOutOfStock ? "Out of stock" : "In stock"}
            >
              <span
                aria-hidden="true"
                className={`inline-block size-1.5 sm:size-2 shrink-0 rounded-full ${
                  isOutOfStock ? "bg-[var(--danger)]" : "bg-[var(--primary)]"
                }`}
              />
              <span className="truncate">{isOutOfStock ? "Out" : "In stock"}</span>
            </span>
          </div>

          {/* CTA — always at the bottom of the card */}
          <div className="mt-auto grid grid-cols-[1fr_auto] gap-1.5 sm:gap-2 pt-2.5 sm:pt-4">
            <Button
              onClick={handleAddToCart}
              className={`w-full h-10 sm:min-h-[44px] px-2 sm:px-3 text-xs sm:text-sm rounded-xl font-semibold active:scale-95 transition-all shadow-xs ${
                showAddedState
                  ? "bg-emerald-600 text-white hover:bg-emerald-700"
                  : ""
              }`}
              size="sm"
              disabled={showAddedState || isOutOfStock}
              aria-label={
                isOutOfStock
                  ? `${product.name} is out of stock`
                  : showAddedState
                  ? `${product.name} added to cart`
                  : `Add ${product.name} to cart`
              }
            >
              <ShoppingBag size={15} className="shrink-0 sm:size-[16px]" aria-hidden="true" />
              <span className="whitespace-nowrap font-bold">
                {isOutOfStock ? (
                  <span className="text-[10px] sm:text-xs">Out of Stock</span>
                ) : showAddedState ? (
                  "Added ✓"
                ) : (
                  <>
                    <span className="hidden min-[400px]:inline">Add to Cart</span>
                    <span className="min-[400px]:hidden">Add</span>
                  </>
                )}
              </span>
            </Button>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setQuickView(true);
              }}
              aria-label={`Quick view ${product.name}`}
              className="icon-button size-10 sm:min-h-[44px] sm:w-[44px] rounded-xl shrink-0 active:scale-90 transition-transform shadow-xs"
            >
              <Eye size={17} className="sm:size-[18px]" aria-hidden="true" />
            </button>
          </div>

          {/* Feedback message */}
          <p
            aria-live="polite"
            aria-atomic="true"
            role="status"
            className={`min-h-4 pt-1 sm:pt-2 text-[10px] sm:text-xs font-medium truncate ${
              addFeedback?.type === "error"
                ? "text-[var(--danger)]"
                : "text-[var(--primary)]"
            }`}
          >
            {addFeedback?.message ?? ""}
          </p>
        </div>
      </article>
      <ProductQuickView product={product} open={quickView} onClose={() => setQuickView(false)} />
    </>
  );
}
