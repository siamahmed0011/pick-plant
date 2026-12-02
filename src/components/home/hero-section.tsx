"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, HeartPulse, Leaf, PackageCheck, ShieldCheck, UserPlus } from "lucide-react";
import { Container } from "@/components/shared/container";

const trustItems = [
  { label: "Healthy Plants", Icon: HeartPulse },
  { label: "Safe Delivery", Icon: PackageCheck },
  { label: "Care Support", Icon: ShieldCheck },
];

export function HeroSection({
  user,
}: {
  user?: { name?: string | null; email?: string | null; image?: string | null; role?: string } | null;
}) {
  return (
    <section className="overflow-hidden py-4 sm:py-10 lg:py-16">
      <Container>
        <div className="relative grid overflow-hidden rounded-2xl sm:rounded-[var(--radius)] bg-[var(--primary)] shadow-[0_24px_70px_rgb(30_90_58_/_0.18)] lg:grid-cols-[1.08fr_.92fr]">
          <div className="relative z-10 px-5 py-8 text-white sm:px-10 sm:py-14 lg:px-14 lg:py-20">
            
            {/* Top Badge with Tasteful Guest vs Authenticated Context */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs sm:text-sm font-medium">
                <Leaf size={15} /> Thoughtfully grown in Bangladesh
              </span>

              {!user && (
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)]/40 bg-[var(--accent)]/20 px-3 py-1 text-xs font-semibold text-white hover:bg-[var(--accent)]/30 transition"
                >
                  <UserPlus size={13} /> Member Perks & Wishlist
                </Link>
              )}
            </div>

            <h1 className="mt-5 max-w-xl text-3xl font-bold leading-[1.12] sm:text-5xl lg:text-6xl">
              Bring Nature Closer
            </h1>

            <p className="mt-3.5 max-w-xl text-sm leading-relaxed text-white/85 sm:mt-5 sm:text-lg sm:leading-8">
              {
                "আপনার ঘর, বারান্দা, অফিস কিংবা বাগানের জন্য খুঁজে নিন স্বাস্থ্যবান গাছ, সুন্দর টব এবং প্রয়োজনীয় গার্ডেনিং উপকরণ।"
              }
            </p>

            <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <Link
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 font-semibold text-[var(--primary)] transition hover:-translate-y-0.5 shadow-md active:scale-95 text-center"
                href="/plants"
              >
                Shop Plants <ArrowRight size={18} />
              </Link>

              <Link
                className="inline-flex h-12 items-center justify-center rounded-xl border border-white/35 px-6 font-semibold transition hover:bg-white/10 active:scale-95 text-center"
                href="/plant-finder"
              >
                Find My Plant
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-3 gap-2 border-t border-white/15 pt-5 sm:mt-10 sm:gap-3 sm:pt-6">
              {trustItems.map(({ label, Icon }) => (
                <div
                  className="flex flex-col items-center sm:items-start gap-1.5 text-center sm:text-left text-[11px] text-white/80 sm:flex-row sm:text-sm"
                  key={label}
                >
                  <Icon size={16} className="shrink-0 text-white" />
                  <span className="leading-tight">{label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="relative min-h-64 bg-[var(--secondary)] sm:min-h-80 lg:min-h-full">
            <div className="absolute -right-16 -top-16 size-72 rounded-full border-[40px] border-white/15" />
            <div className="absolute inset-8 rounded-full bg-white/20" />
            <Image
              src="/images/brand/hero-nursery.jpg"
              alt="Pick Plant healthy indoor plant collection"
              fill
              sizes="(min-width: 1280px) 560px, (min-width: 1024px) 44vw, (min-width: 640px) calc(100vw - 3rem), calc(100vw - 2rem)"
              priority
              className="object-cover"
            />
            <div className="absolute right-6 top-6 flex items-center gap-2 rounded-full bg-white/90 px-3.5 py-1.5 text-xs font-bold text-[var(--primary)] shadow-md backdrop-blur-sm">
              <HeartPulse size={16} className="text-[var(--primary)] shrink-0" />
              <span>Healthy & Fresh</span>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
