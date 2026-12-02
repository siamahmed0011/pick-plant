"use client";
import { useState } from "react";
import Link from "next/link";
import { Check, Droplets, Package, ShoppingBag, Sun } from "lucide-react";
import type { Product } from "@/types";
import { Modal } from "@/components/ui/modal";
import { ProductImage } from "./product-image";
import { ProductPrice } from "./product-price";
import { QuantitySelector } from "./quantity-selector";
import { Button } from "@/components/ui/button";
import { useCart } from "@/providers/cart-provider";

export function ProductQuickView({
  product,
  open,
  onClose,
}: {
  product: Product;
  open: boolean;
  onClose: () => void;
}) {
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  const isOutOfStock = product.stock <= 0;

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    addItem(product, quantity);
    setAdded(true);
    setTimeout(() => {
      setAdded(false);
    }, 1800);
  };

  return (
    <Modal open={open} onClose={onClose} title="Quick View">
      <div className="grid gap-5 sm:grid-cols-2 sm:gap-6">
        <div className="relative overflow-hidden rounded-2xl bg-[var(--muted-surface)]">
          <ProductImage src={product.image} alt={`${product.bengaliName ?? product.name} plant`} />
          {product.category?.name && (
            <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-[var(--primary)] backdrop-blur-xs shadow-xs">
              {product.category.name}
            </span>
          )}
        </div>

        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-[var(--muted-surface)] px-2 py-0.5 text-xs font-semibold text-[var(--text-secondary)]">
              {product.difficulty} care
            </span>
            <span
              className={`text-xs font-semibold ${
                isOutOfStock ? "text-[var(--danger)]" : "text-[var(--primary)]"
              }`}
            >
              ● {isOutOfStock ? "Out of Stock" : `${product.stock} available`}
            </span>
          </div>

          <h3 className="mt-2 text-xl sm:text-2xl font-bold text-[var(--text)] leading-tight">
            {product.name}
          </h3>
          {product.bengaliName && (
            <p className="text-sm font-medium text-[var(--muted)] font-bengali-system">
              {product.bengaliName}
            </p>
          )}

          <div className="mt-3">
            <ProductPrice regularPrice={product.regularPrice} salePrice={product.salePrice} />
          </div>

          <p className="mt-3 line-clamp-3 text-xs sm:text-sm leading-relaxed text-[var(--muted)]">
            {product.shortDescription}
          </p>

          <dl className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--muted-surface)]/50 p-3 text-xs">
            <div className="flex items-center gap-2">
              <Sun size={15} className="shrink-0 text-amber-500" />
              <div className="truncate">
                <dt className="text-[10px] uppercase text-[var(--muted)]">Light</dt>
                <dd className="font-semibold text-[var(--text)] truncate">{product.lightRequirement}</dd>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Droplets size={15} className="shrink-0 text-blue-500" />
              <div className="truncate">
                <dt className="text-[10px] uppercase text-[var(--muted)]">Water</dt>
                <dd className="font-semibold text-[var(--text)] truncate">{product.wateringFrequency}</dd>
              </div>
            </div>
          </dl>

          {!isOutOfStock && (
            <div className="mt-4">
              <QuantitySelector stock={product.stock} value={quantity} onChange={setQuantity} />
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-3 pt-2 border-t border-[var(--border)]">
            <Button
              size="md"
              disabled={isOutOfStock || added}
              onClick={handleAddToCart}
              className="flex-1 min-w-[140px] rounded-xl font-semibold active:scale-95 transition-transform"
            >
              {added ? (
                <span className="flex items-center gap-1.5 text-white">
                  <Check size={16} /> Added ✓
                </span>
              ) : isOutOfStock ? (
                "Out of Stock"
              ) : (
                <span className="flex items-center gap-1.5">
                  <ShoppingBag size={16} /> Add to Cart
                </span>
              )}
            </Button>

            <Link
              onClick={onClose}
              href={`/plants/${product.slug}`}
              className="inline-flex h-11 items-center justify-center rounded-xl border border-[var(--border)] px-4 text-xs sm:text-sm font-semibold text-[var(--text)] hover:bg-[var(--muted-surface)] hover:text-[var(--primary)] transition active:scale-95"
            >
              Full Details →
            </Link>
          </div>
        </div>
      </div>
    </Modal>
  );
}
