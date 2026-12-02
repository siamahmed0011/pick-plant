import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays } from "lucide-react";
import { Container } from "@/components/shared/container";
import { blogPosts } from "@/data/blog-posts";
import { formatDate } from "@/lib/formatters";
import { SectionIntro } from "./section-intro";
export function CareGuidesSection() {
  return (
    <section className="py-12 sm:py-16">
      <Container>
        <SectionIntro
          title="Plant Care Guides"
          description="গাছ সুস্থ ও সুন্দর রাখতে সহজ বাংলা নির্দেশনা পড়ুন।"
          href="/blog"
          label="View All Guides"
        />
        <div className="grid grid-cols-2 gap-2.5 sm:gap-5 md:grid-cols-2 lg:grid-cols-4">
          {blogPosts.map((post) => (
            <article className="surface group flex flex-col overflow-hidden rounded-2xl" key={post.id}>
              <div className="relative aspect-[16/10] bg-[var(--secondary)]/25 shrink-0">
                <Image
                  src={post.coverImage || "/images/placeholders/blog.svg"}
                  alt={`${post.title} guide`}
                  fill
                  className="object-cover transition group-hover:scale-105"
                />
              </div>
              <div className="flex flex-1 flex-col p-3 sm:p-5">
                <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wide text-[var(--primary)]">
                  Plant Care
                </span>
                <h3 className="mt-1 sm:mt-2 line-clamp-2 text-xs sm:text-lg font-bold leading-snug">
                  {post.title}
                </h3>
                <p className="mt-1 sm:mt-2 line-clamp-2 text-xs sm:text-sm leading-relaxed text-[var(--muted)]">
                  {post.excerpt}
                </p>
                <div className="mt-auto pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px] sm:text-xs text-[var(--muted)] border-t border-[var(--border)]/60">
                  <span className="hidden sm:inline-flex items-center gap-1">
                    <CalendarDays size={13} />
                    {formatDate(post.publishedAt)}
                  </span>
                  <Link
                    className="inline-flex items-center gap-1 font-semibold text-[var(--primary)] text-xs"
                    href={`/blog/${post.slug}`}
                  >
                    Read <ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}
