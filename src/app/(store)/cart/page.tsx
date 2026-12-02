"use client";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { useCart } from "@/providers/cart-provider";
import { Container } from "@/components/shared/container";
import { EmptyState } from "@/components/shared/empty-state";
import { ProductImage } from "@/components/product/product-image";
import { formatCurrency } from "@/lib/formatters";
export default function CartPage() {
  const { items, removeItem, updateQuantity, clearCart, subtotal } = useCart();
  if (!items.length)
    return (
      <main className="py-14">
        <Container>
          <EmptyState
            title="Your cart is empty"
            description="আপনার পছন্দের গাছ যোগ করলে এখানে দেখা যাবে।"
          />
          <Link
            className="mt-6 inline-flex rounded-xl bg-[var(--primary)] px-5 py-3 font-semibold text-white"
            href="/plants"
          >
            Continue Shopping
          </Link>
        </Container>
      </main>
    );
  return (
    <main className="py-10">
      <Container>
        <h1 className="text-4xl font-bold">Shopping Cart</h1>
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_20rem]">
          <section className="grid gap-4">
            {items.map((item) => (
              <article
                className="surface flex flex-col sm:grid sm:grid-cols-[7rem_1fr_auto] gap-4 p-4 sm:items-center"
                key={item.id}
              >
                <div className="flex gap-3 sm:block">
                  <div className="size-20 sm:size-auto shrink-0 overflow-hidden rounded-xl bg-[var(--muted-surface)]">
                    <ProductImage src={item.image} alt={item.bengaliName} />
                  </div>
                  <div className="min-w-0 flex-1 sm:hidden">
                    <h2 className="font-bold text-base leading-snug truncate">{item.name}</h2>
                    <p className="text-xs text-[var(--muted)]">
                      {item.bengaliName} · {item.selectedSize}
                    </p>
                    <p className="mt-1 font-bold text-[var(--primary)]">
                      {formatCurrency(item.price)}
                    </p>
                  </div>
                </div>

                <div className="hidden sm:block">
                  <h2 className="font-bold">{item.name}</h2>
                  <p className="text-sm text-[var(--muted)]">
                    {item.bengaliName} · {item.selectedSize} · {item.selectedPot}
                  </p>
                  <p className="mt-2 font-semibold text-[var(--primary)]">
                    {formatCurrency(item.price)}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-[var(--border)]">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[var(--muted)] sm:hidden">Qty:</span>
                    <input
                      aria-label={`Quantity for ${item.name}`}
                      className="h-9 w-14 rounded-lg border text-center font-bold p-1 text-sm bg-white"
                      type="number"
                      min="1"
                      max={item.stock}
                      value={item.quantity}
                      onChange={(event) => updateQuantity(item.id, Number(event.target.value))}
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-[var(--primary)] sm:hidden">
                      {formatCurrency(item.price * item.quantity)}
                    </span>
                    <button
                      type="button"
                      aria-label={`Remove ${item.name}`}
                      onClick={() => removeItem(item.id)}
                      className="p-2 text-red-500 hover:text-red-700 transition"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </section>
          <aside className="surface h-fit p-5">
            <h2 className="text-xl font-bold">Order Summary</h2>
            <p className="mt-5 flex justify-between">
              <span>Subtotal</span>
              <strong>{formatCurrency(subtotal)}</strong>
            </p>
            <p className="mt-2 flex justify-between text-sm text-[var(--muted)]">
              <span>Delivery</span>
              <span>Calculated later</span>
            </p>
            <Link
              href="/checkout"
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary)] h-11 px-5 font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[var(--primary-hover)] hover:shadow-md"
            >
              Checkout
            </Link>
            <button
              type="button"
              onClick={clearCart}
              className="mt-4 w-full text-sm text-[var(--muted)] hover:underline"
            >
              Clear Cart
            </button>
          </aside>
        </div>
      </Container>
    </main>
  );
}
