"use client";

import { useState } from "react";
import type { Session } from "next-auth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  Heart,
  LogOut,
  Mail,
  Menu,
  Package,
  Phone,
  Search,
  ShoppingCart,
  User,
  UserPlus,
  UserRound,
} from "lucide-react";
import { signOutAction } from "@/app/(auth)/actions";
import { mainNavigation } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { useCart } from "@/providers/cart-provider";
import { useWishlist } from "@/providers/wishlist-provider";

import type { StoreSettings } from "@/lib/admin/settings-service";

export function MobileMenu({
  session,
  settings,
}: {
  session?: Session | null;
  settings?: StoreSettings;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const { itemCount, hydrated: cartHydrated } = useCart();
  const { items: wishlistItems, hydrated: wishlistHydrated } = useWishlist();

  const user = session?.user;

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (searchQuery.trim()) {
      setOpen(false);
      router.push(`/plants?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery("");
    }
  }

  return (
    <>
      <button
        type="button"
        aria-label="Open main menu"
        className="grid size-10 place-items-center rounded-xl text-[var(--text)] hover:bg-[var(--muted-surface)] hover:text-[var(--primary)] active:scale-90 transition lg:hidden"
        onClick={() => setOpen(true)}
      >
        <Menu size={22} />
      </button>
      <Drawer open={open} title="Menu & Navigation" onClose={() => setOpen(false)}>
        <div className="space-y-4">
          {/* Mobile Search Bar */}
          <form onSubmit={handleSearch} className="relative">
            <Search
              size={17}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]"
            />
            <Input
              type="search"
              placeholder="Search plants, seeds, pots..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-11 rounded-xl bg-[var(--background)] pl-10 pr-4 text-sm border-[var(--border)] focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
            />
          </form>

          {/* User Status / Account Header Block */}
          {user ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--muted-surface)] p-3.5 space-y-3">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-[var(--primary)] text-white font-bold text-base shadow-xs shrink-0">
                  {(user.name ?? "U").charAt(0).toUpperCase()}
                </span>
                <div className="truncate min-w-0">
                  <p className="font-bold text-[var(--text)] truncate">{user.name ?? "Customer"}</p>
                  {user.email && <p className="text-xs text-[var(--muted)] truncate">{user.email}</p>}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--border)]/60 text-sm font-semibold">
                <Link
                  href="/account"
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-center gap-2 rounded-xl bg-white p-2.5 text-[var(--text)] border border-[var(--border)] hover:bg-[var(--primary)] hover:text-white transition active:scale-95"
                >
                  <User size={16} /> My Account
                </Link>
                <Link
                  href="/account/orders"
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-center gap-2 rounded-xl bg-white p-2.5 text-[var(--text)] border border-[var(--border)] hover:bg-[var(--primary)] hover:text-white transition active:scale-95"
                >
                  <Package size={16} /> Orders
                </Link>
              </div>

              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  void signOutAction();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 p-2.5 text-sm font-semibold text-red-600 hover:bg-red-100 transition active:scale-95"
              >
                <LogOut size={16} /> Sign out
              </button>
            </div>
          ) : (
            // Guest Options in Mobile Navigation
            <div className="grid grid-cols-2 gap-2">
              <Link
                className="flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-white px-3 py-2.5 text-sm font-semibold text-[var(--text)] hover:bg-[var(--muted-surface)] hover:text-[var(--primary)] transition active:scale-95"
                href="/login"
                onClick={() => setOpen(false)}
              >
                <UserRound size={16} /> Sign in
              </Link>
              <Link
                className="flex items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-3 py-2.5 text-sm font-semibold text-white hover:bg-[var(--primary-hover)] transition active:scale-95 shadow-xs"
                href="/register"
                onClick={() => setOpen(false)}
              >
                <UserPlus size={16} /> Join Free
              </Link>
            </div>
          )}

          {/* Quick Shortcuts */}
          <div className="grid grid-cols-2 gap-2 text-sm font-medium">
            <Link
              className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-white px-3.5 py-2.5 hover:bg-[var(--muted-surface)] hover:text-[var(--primary)] transition"
              href="/cart"
              onClick={() => setOpen(false)}
            >
              <span className="flex items-center gap-2">
                <ShoppingCart size={17} className="text-[var(--primary)]" />
                Cart
              </span>
              {cartHydrated && itemCount > 0 && (
                <span className="grid min-w-5 h-5 place-items-center rounded-full bg-[var(--accent)] px-1 text-[11px] font-bold text-white">
                  {itemCount}
                </span>
              )}
            </Link>

            <Link
              className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-white px-3.5 py-2.5 hover:bg-[var(--muted-surface)] hover:text-[var(--primary)] transition"
              href="/wishlist"
              onClick={() => setOpen(false)}
            >
              <span className="flex items-center gap-2">
                <Heart size={17} className="text-[var(--primary)]" />
                Wishlist
              </span>
              {wishlistHydrated && wishlistItems.length > 0 && (
                <span className="grid min-w-5 h-5 place-items-center rounded-full bg-[var(--accent)] px-1 text-[11px] font-bold text-white">
                  {wishlistItems.length}
                </span>
              )}
            </Link>
          </div>

          <div className="border-t border-[var(--border)]" />

          {/* Main Navigation Links */}
          <nav className="grid gap-1.5" aria-label="Mobile navigation">
            {mainNavigation.map((item) =>
              item.children ? (
                <details
                  key={item.href}
                  className="group rounded-xl border border-[var(--border)] bg-white/70 overflow-hidden"
                >
                  <summary className="flex cursor-pointer items-center justify-between px-3.5 py-3 text-sm font-semibold text-[var(--text)] transition-colors hover:bg-[var(--muted-surface)] hover:text-[var(--primary)]">
                    <span>{item.label}</span>
                    <ChevronDown
                      size={16}
                      className="shrink-0 transition-transform duration-200 group-open:rotate-180 text-[var(--muted)]"
                    />
                  </summary>
                  <div className="space-y-1 p-2 pt-0 border-t border-[var(--border)]/40 bg-[var(--background)]/50">
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className="block rounded-lg px-3 py-2 text-xs font-bold text-[var(--primary)] hover:bg-[var(--muted-surface)]"
                    >
                      All Categories →
                    </Link>
                    {item.children.map((child) => (
                      <Link
                        key={child.href}
                        href={child.href}
                        onClick={() => setOpen(false)}
                        className="block rounded-lg px-3 py-2 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--muted-surface)] hover:text-[var(--primary)]"
                      >
                        {child.label}
                      </Link>
                    ))}
                  </div>
                </details>
              ) : (
                <Link
                  className="rounded-xl px-3.5 py-3 text-sm font-medium text-[var(--text)] hover:bg-[var(--muted-surface)] hover:text-[var(--primary)] transition flex items-center justify-between"
                  href={item.href}
                  key={item.href}
                  onClick={() => setOpen(false)}
                >
                  <span>{item.label}</span>
                </Link>
              )
            )}
          </nav>

          {/* Fast Contact & Support info for mobile */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--muted-surface)]/60 p-3.5 space-y-2 pt-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--primary)]">
              Need Help with Plants?
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <a
                href={`tel:${(settings?.supportPhone || siteConfig.phone).replace(/\s+/g, "")}`}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-white p-2 font-semibold text-[var(--text)] hover:text-[var(--primary)]"
              >
                <Phone size={14} className="text-[var(--primary)]" /> Call
              </a>
              <a
                href={`mailto:${settings?.supportEmail || siteConfig.email}`}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-white p-2 font-semibold text-[var(--text)] hover:text-[var(--primary)]"
              >
                <Mail size={14} className="text-[var(--primary)]" /> Email
              </a>
            </div>
          </div>
        </div>
      </Drawer>
    </>
  );
}
