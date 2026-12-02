import Link from "next/link";
import { Camera, Globe, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { Container } from "@/components/shared/container";
import { Logo } from "@/components/shared/logo";
import { siteConfig } from "@/config/site";
import { PAYMENT_CHANNELS } from "@/config/payment-channels";
import { PaymentProvider } from "@/generated/prisma/enums";
import { getStoreSettings, type StoreSettings } from "@/lib/admin/settings-service";
import { getAvailablePaymentMethods } from "@/lib/payments/payment-service";

const groups = [
  {
    title: "Shop",
    items: [
      { label: "All Plants", href: "/plants" },
      { label: "Indoor Plants", href: "/categories/indoor-plants" },
      { label: "Fruit Plants", href: "/categories/fruit-plants" },
      { label: "Pots & Planters", href: "/categories/pots-planters" },
    ],
  },
  {
    title: "Explore",
    items: [
      { label: "Plant Finder", href: "/plant-finder" },
      { label: "Plant Care", href: "/plant-care" },
      { label: "Services", href: "/services" },
      { label: "Blog", href: "/blog" },
    ],
  },
  {
    title: "Company",
    items: [
      { label: "About", href: "/about" },
      { label: "Contact", href: "/contact" },
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms & Conditions", href: "/about" },
    ],
  },
];

function formatPaymentMethodSummary(labels: string[]) {
  if (labels.length === 0) return "";
  if (labels.length === 1) return labels[0];
  return `${labels.slice(0, -1).join(", ")} & ${labels[labels.length - 1]}`;
}

export async function Footer({ settings: initialSettings }: { settings?: StoreSettings } = {}) {
  const settings = initialSettings ?? (await getStoreSettings());
  const enabledProviders = new Set(
    getAvailablePaymentMethods()
      .filter((method) => method.enabled)
      .map((method) => method.provider)
  );

  const paymentLabels: string[] = [];
  if (enabledProviders.has(PaymentProvider.CASH_ON_DELIVERY)) {
    paymentLabels.push("COD");
  }
  if (enabledProviders.has(PaymentProvider.MANUAL)) {
    paymentLabels.push(...Object.keys(PAYMENT_CHANNELS));
  }
  if (
    enabledProviders.has(PaymentProvider.BKASH) &&
    !paymentLabels.includes("bKash")
  ) {
    paymentLabels.push("bKash");
  }
  if (
    enabledProviders.has(PaymentProvider.STRIPE) ||
    enabledProviders.has(PaymentProvider.SSLCOMMERZ)
  ) {
    paymentLabels.push("Card");
  }
  if (enabledProviders.has(PaymentProvider.SSLCOMMERZ)) {
    paymentLabels.push("SSLCommerz");
  }
  const paymentSummary = formatPaymentMethodSummary(paymentLabels);

  const phone = settings.supportPhone || siteConfig.phone;
  const email = settings.supportEmail || siteConfig.email;
  const address = settings.storeAddress || siteConfig.address;
  const storeName = settings.storeName || siteConfig.name;

  const socialLinks = [
    { label: "Facebook", Icon: Globe, href: settings.facebookUrl || "#" },
    { label: "Instagram", Icon: Camera, href: settings.instagramUrl || "#" },
    { label: "YouTube", Icon: MessageCircle, href: settings.youtubeUrl || "#" },
  ];

  return (
    <footer className="mt-auto border-t bg-[var(--surface)]">
      <Container className="grid grid-cols-2 gap-8 py-10 sm:py-16 lg:grid-cols-[1.3fr_repeat(3,.7fr)_1.2fr] lg:gap-8">
        <div className="col-span-2 lg:col-span-1">
          <Logo />
          <p className="mt-4 max-w-sm text-sm sm:text-base leading-relaxed text-[var(--muted)]">
            {
              "সুস্থ গাছ, সঠিক পরামর্শ এবং নিরাপদ ডেলিভারির মাধ্যমে প্রতিদিনের জীবনে প্রকৃতিকে কাছে আনাই আমাদের লক্ষ্য।"
            }
          </p>
          <div className="mt-5 flex gap-2">
            {socialLinks.map(({ label, Icon, href }) => (
              <a
                href={href}
                target={href.startsWith("http") ? "_blank" : undefined}
                rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
                aria-label={label}
                className="icon-button size-9 sm:size-10 transition-transform hover:scale-105"
                key={label}
              >
                <Icon size={16} />
              </a>
            ))}
          </div>
        </div>
        {groups.map((group) => (
          <nav aria-label={`${group.title} links`} key={group.title} className="col-span-1">
            <h2 className="text-xs sm:text-sm font-bold uppercase tracking-[0.12em] text-[var(--text)]">{group.title}</h2>
            <ul className="mt-3.5 sm:mt-5 grid gap-2.5 text-xs sm:text-sm text-[var(--muted)]">
              {group.items.map((item) => (
                <li key={item.label}>
                  <Link className="hover:text-[var(--primary)] transition" href={item.href}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        <div className="col-span-2 sm:col-span-1 lg:col-span-1">
          <h2 className="text-xs sm:text-sm font-bold uppercase tracking-[0.12em] text-[var(--text)]">Contact</h2>
          <ul className="mt-3.5 sm:mt-5 grid gap-3 text-xs sm:text-sm text-[var(--muted)]">
            <li className="flex items-center gap-2">
              <Phone size={15} className="text-[var(--primary)] shrink-0" />
              <a
                href={`tel:${phone.replace(/\s+/g, "")}`}
                className="hover:text-[var(--primary)] transition"
              >
                {phone}
              </a>
            </li>
            <li className="flex items-center gap-2">
              <Mail size={15} className="text-[var(--primary)] shrink-0" />
              <a
                href={`mailto:${email}`}
                className="truncate hover:text-[var(--primary)] transition"
              >
                {email}
              </a>
            </li>
            <li className="flex items-start gap-2">
              <MapPin size={15} className="text-[var(--primary)] shrink-0 mt-0.5" />
              <span className="leading-snug">{address}</span>
            </li>
          </ul>
          {paymentSummary && (
            <p className="mt-4 text-[11px] font-semibold uppercase tracking-wide text-[var(--primary)]">
              {paymentSummary}
            </p>
          )}
        </div>
      </Container>
      <div className="border-t border-[var(--border)]">
        <Container className="flex flex-col gap-2 py-5 pb-20 md:pb-5 text-center text-xs sm:text-sm text-[var(--muted)] sm:flex-row sm:justify-between">
          <p>Copyright 2026 {storeName}. All rights reserved.</p>
          <p>Made for greener homes in Bangladesh.</p>
        </Container>
      </div>
    </footer>
  );
}
