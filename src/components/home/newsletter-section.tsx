"use client";

import { useState } from "react";
import { CheckCircle2, AlertCircle, Mail, Loader2, Sparkles } from "lucide-react";
import { Container } from "@/components/shared/container";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function NewsletterSection() {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || isSubmitting) return;

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const response = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setFeedback({
          type: "success",
          message: data.message || "ধন্যবাদ! আপনি সফলভাবে আমাদের সাথে যুক্ত হয়েছেন।",
        });
        setEmail("");
      } else {
        setFeedback({
          type: "error",
          message: data.message || "সাবস্ক্রাইব করতে ব্যর্থ হয়েছে। দয়া করে আবার চেষ্টা করুন।",
        });
      }
    } catch {
      setFeedback({
        type: "error",
        message: "নেটওয়ার্ক সমস্যা হয়েছে। আপনার ইন্টারনেট কানেকশন চেক করুন।",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="store-section">
      <Container>
        <div className="relative overflow-hidden rounded-[24px] border border-[var(--border)] bg-[var(--muted-surface)] p-7 shadow-sm sm:p-12">
          {/* Decorative soft glow */}
          <div className="pointer-events-none absolute -top-12 -right-12 size-48 rounded-full bg-[var(--primary)]/5 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-12 -left-12 size-48 rounded-full bg-[#EAF5EE] blur-2xl" />

          <div className="relative mx-auto max-w-2xl text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-full bg-[var(--primary)] text-white shadow-sm transition-transform hover:scale-105">
              <Mail size={22} />
            </span>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[var(--primary)]/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[var(--primary)]">
              <Sparkles size={12} /> Stay Connected With Nature
            </div>
            <h2 className="mt-3 text-2xl font-extrabold text-[var(--text)] sm:text-3xl lg:text-4xl">
              গাছের নতুন অফার ও যত্নের টিপস
            </h2>
            <p className="mt-3 leading-relaxed text-sm sm:text-base text-[var(--muted)]">
              {"নতুন গাছ, মৌসুমি বিশেষ অফার এবং যত্নের দরকারি পরামর্শ সরাসরি পেতে ইমেইল দিয়ে যুক্ত থাকুন।"}
            </p>

            <form
              className="mx-auto mt-7 flex max-w-lg flex-col gap-3 sm:flex-row"
              onSubmit={handleSubmit}
            >
              <label className="sr-only" htmlFor="newsletter-email">
                Email address
              </label>
              <Input
                id="newsletter-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isSubmitting}
                placeholder="আপনার ইমেইল এড্রেস লিখুন (e.g. name@gmail.com)"
                className="h-12 rounded-xl bg-white px-4 text-sm shadow-xs border-[var(--border)] placeholder:text-[var(--muted)]/70 focus-visible:ring-[var(--primary)]"
              />
              <Button
                type="submit"
                disabled={isSubmitting || !email.trim()}
                className="h-12 shrink-0 rounded-xl px-7 text-sm font-bold shadow-sm transition"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin mr-1.5" />
                    সংযুক্ত হচ্ছে...
                  </>
                ) : (
                  "Subscribe"
                )}
              </Button>
            </form>

            {feedback && (
              <div
                className={`mt-5 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all ${
                  feedback.type === "success"
                    ? "bg-[#EAF5EE] text-[#1E5A3A] border border-[#DDE7DD]"
                    : "bg-red-50 text-red-700 border border-red-200"
                }`}
                role="status"
              >
                {feedback.type === "success" ? (
                  <CheckCircle2 size={18} className="shrink-0 text-[#1E5A3A]" />
                ) : (
                  <AlertCircle size={18} className="shrink-0 text-red-600" />
                )}
                <span>{feedback.message}</span>
              </div>
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}
