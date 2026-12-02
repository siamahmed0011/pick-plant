import { PaymentProvider } from "@/generated/prisma/enums";

type RedirectPaymentProvider =
  | typeof PaymentProvider.STRIPE
  | typeof PaymentProvider.SSLCOMMERZ
  | typeof PaymentProvider.BKASH;

function isAllowedHostname(
  hostname: string,
  provider: RedirectPaymentProvider,
) {
  if (provider === PaymentProvider.STRIPE) {
    return hostname === "checkout.stripe.com";
  }

  if (provider === PaymentProvider.BKASH) {
    return (
      hostname === "bka.sh" ||
      hostname.endsWith(".bka.sh") ||
      hostname === "bkash.com" ||
      hostname.endsWith(".bkash.com")
    );
  }

  return (
    hostname === "sslcommerz.com" ||
    hostname.endsWith(".sslcommerz.com")
  );
}

export function verifiedPaymentRedirectUrl(
  value: unknown,
  provider: RedirectPaymentProvider,
) {
  if (typeof value !== "string" || !value || value.length > 2048) return null;

  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      isAllowedHostname(url.hostname, provider)
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}
