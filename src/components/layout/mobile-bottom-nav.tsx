"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Home, ShoppingBag, Sprout, User } from "lucide-react";
import { useCart } from "@/providers/cart-provider";
import { useWishlist } from "@/providers/wishlist-provider";

export function MobileBottomNav({
  isLoggedIn,
}: {
  isLoggedIn?: boolean;
}) {
  const pathname = usePathname();
  const { itemCount, hydrated: cartHydrated } = useCart();
  const { items: wishlistItems, hydrated: wishlistHydrated } = useWishlist();

  // Hide bottom nav on pages with dedicated bottom actions or checkout
  if (
    (pathname.startsWith("/plants/") && pathname !== "/plants") ||
    pathname === "/checkout"
  ) {
    return null;
  }

  const navItems = [
    {
      label: "Home",
      href: "/",
      icon: Home,
      isActive: pathname === "/",
    },
    {
      label: "Plants",
      href: "/plants",
      icon: Sprout,
      isActive: pathname === "/plants" || pathname.startsWith("/categories"),
    },
    {
      label: "Wishlist",
      href: "/wishlist",
      icon: Heart,
      badge: wishlistHydrated ? wishlistItems.length : 0,
      isActive: pathname === "/wishlist",
    },
    {
      label: "Cart",
      href: "/cart",
      icon: ShoppingBag,
      badge: cartHydrated ? itemCount : 0,
      isActive: pathname === "/cart",
    },
    {
      label: "Account",
      href: isLoggedIn ? "/account" : "/login",
      icon: User,
      isActive: pathname.startsWith("/account") || pathname === "/login" || pathname === "/register",
    },
  ];

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-lg shadow-[0_-4px_20px_rgba(31,45,34,0.06)] md:hidden"
      style={{ paddingBottom: "max(6px, env(safe-area-inset-bottom, 0px))" }}
    >
      <div className="grid grid-cols-5 h-14">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = item.isActive;
          return (
            <Link
              key={item.label}
              href={item.href}
              className={`relative flex flex-col items-center justify-center gap-0.5 transition-colors active:scale-95 ${
                active
                  ? "text-[var(--primary)] font-bold"
                  : "text-[var(--muted)] hover:text-[var(--text)] font-medium"
              }`}
            >
              <div className="relative">
                <Icon
                  size={20}
                  strokeWidth={active ? 2.4 : 2}
                  className={`transition-transform duration-150 ${active ? "scale-105" : ""}`}
                />
                {Boolean(item.badge && item.badge > 0) && (
                  <span className="absolute -right-2.5 -top-1 grid min-w-4 h-4 place-items-center rounded-full bg-[var(--accent)] px-1 text-[9px] font-bold text-white shadow-xs">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] tracking-tight">{item.label}</span>
              {active && (
                <span className="absolute bottom-1 size-1 rounded-full bg-[var(--primary)]" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
