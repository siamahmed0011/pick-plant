import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatCurrency, formatDate } from "@/lib/formatters";
import { Card } from "@/components/ui/card";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileText,
  ShoppingBag,
  Truck,
  CreditCard,
  XCircle,
} from "lucide-react";
import { OrderStatus, PaymentProvider, PaymentStatus } from "@/generated/prisma/enums";
import { evaluatePaymentInitiationEligibility } from "@/lib/orders/payment-initiation-eligibility";
import { PaymentRetryButton } from "@/components/payments/payment-retry-button";

type Props = {
  searchParams: Promise<{ orderNumber?: string }>;
};

export const metadata = {
  title: "Order Placed Successfully | Pick Plant",
};

export default async function CheckoutSuccessPage({ searchParams }: Props) {
  const { orderNumber } = await searchParams;

  if (!orderNumber) {
    notFound();
  }

  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: { items: true },
  });

  if (!order) {
    notFound();
  }

  const now = new Date();
  const paymentEligibility = evaluatePaymentInitiationEligibility(order, now);
  const reservationExpired =
    order.reservationReleasedAt !== null ||
    (order.expiresAt !== null && order.expiresAt <= now);
  const isCancelled =
    order.status === OrderStatus.CANCELLED ||
    order.status === OrderStatus.RETURNED ||
    order.status === OrderStatus.REFUNDED;
  const paymentState =
    isCancelled || reservationExpired
      ? {
          title: "Order expired or cancelled",
          message:
            "This order can no longer accept payment. No payment status was changed from this page.",
          label: "Expired / Cancelled",
          icon: XCircle,
          className: "border-red-200 bg-red-50/40 text-red-700",
        }
      : order.paymentStatus === PaymentStatus.PAID
        ? {
            title: "Payment verified",
            message:
              "Your payment has been verified and the order is ready for processing.",
            label: "Paid / Verified",
            icon: CheckCircle2,
            className:
              "border-emerald-100 bg-emerald-50/30 text-emerald-700",
          }
        : order.paymentStatus === PaymentStatus.FAILED
          ? {
              title: "Payment failed",
              message:
                "The order remains pending. You may retry while its reservation is eligible.",
              label: "Payment Failed",
              icon: AlertCircle,
              className: "border-red-200 bg-red-50/40 text-red-700",
            }
          : order.paymentStatus === PaymentStatus.PENDING_VERIFICATION ||
              order.paymentProvider === PaymentProvider.MANUAL
          ? {
              title: "Payment verification pending",
              message:
                "Thank you for submitting your Send Money reference. Our team will verify your transaction ID shortly.",
              label: "Pending Verification",
              icon: Clock,
              className: "border-[#DDE7DD] bg-[#EAF5EE] text-[#1E5A3A]",
            }
          : order.paymentProvider === PaymentProvider.CASH_ON_DELIVERY
          ? {
              title: "Order placed successfully",
              message:
                "Your Cash on Delivery order is confirmed as pending and will be paid upon delivery.",
              label: "Unpaid (Cash on Delivery)",
              icon: CheckCircle2,
              className: "border-emerald-100 bg-emerald-50/30 text-emerald-700",
            }
          : {
              title: "Payment pending",
              message:
                "Your order was created. Payment confirmation may still be processing.",
              label: "Payment Pending",
              icon: Clock,
              className: "border-amber-200 bg-amber-50/40 text-amber-700",
            };
  const PaymentStateIcon = paymentState.icon;

  return (
    <div className="container mx-auto max-w-3xl px-4 py-12">
      <Card className={`p-8 text-center ${paymentState.className}`}>
        <div className="mx-auto grid size-16 place-items-center rounded-full bg-white/80">
          <PaymentStateIcon size={36} />
        </div>
        <h1 className="mt-4 text-3xl font-extrabold text-[var(--primary)]">
          {paymentState.title}
        </h1>
        <p className="mt-2 text-[var(--muted)]">{paymentState.message}</p>

        <div className="mt-6 inline-block rounded-xl bg-white border px-6 py-3 font-mono font-bold text-lg text-[var(--primary)] shadow-sm">
          Order Number: <span className="text-emerald-700">{order.orderNumber}</span>
        </div>

        {paymentEligibility.eligible && order.expiresAt && (
          <PaymentRetryButton
            className="mt-5"
            orderId={order.id}
            provider={paymentEligibility.provider}
            expiresAt={order.expiresAt.toISOString()}
            label={
              order.paymentStatus === PaymentStatus.FAILED
                ? "Retry payment"
                : "Pay now"
            }
          />
        )}
      </Card>

      <div className="mt-8 space-y-6">
        <Card className="p-6">
          <h2 className="text-lg font-bold text-[var(--primary)] border-b pb-3 flex items-center gap-2">
            <ShoppingBag className="size-5" /> Order Summary
          </h2>

          <ul className="divide-y my-3">
            {order.items.map((item) => (
              <li key={item.id} className="flex gap-4 py-3 items-center">
                <div className="relative size-14 shrink-0 rounded-lg overflow-hidden bg-[var(--muted-surface)]">
                  <Image
                    src={item.productImageUrl || "/images/placeholders/plant.svg"}
                    alt={item.productName}
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm truncate">{item.productName}</p>
                  <p className="text-xs text-[var(--muted)]">SKU: {item.sku}</p>
                  <p className="text-xs text-[var(--muted)]">
                    Qty: {item.quantity} × {formatCurrency(Number(item.unitPrice))}
                  </p>
                </div>
                <div className="font-bold text-sm">
                  {formatCurrency(Number(item.lineTotal))}
                </div>
              </li>
            ))}
          </ul>

          <div className="border-t pt-4 space-y-2 text-sm">
            <div className="flex justify-between text-[var(--muted)]">
              <span>Subtotal</span>
              <span className="font-semibold text-black">{formatCurrency(Number(order.subtotal))}</span>
            </div>
            <div className="flex justify-between text-[var(--muted)]">
              <span>Shipping Fee</span>
              <span className="font-semibold text-black">{formatCurrency(Number(order.shippingTotal))}</span>
            </div>
            <div className="flex justify-between text-base font-bold border-t pt-3 text-[var(--primary)]">
              <span>Grand Total</span>
              <span>{formatCurrency(Number(order.grandTotal))}</span>
            </div>
          </div>
        </Card>

        <div className="grid sm:grid-cols-2 gap-6">
          <Card className="p-6">
            <h3 className="font-bold text-[var(--primary)] flex items-center gap-2 mb-2">
              <Truck className="size-4" /> Shipping Address
            </h3>
            <p className="font-bold text-sm">{order.customerName}</p>
            <p className="text-xs text-[var(--muted)]">{order.customerPhone}</p>
            <p className="text-xs text-[var(--muted)] mt-1">
              {order.shippingAddressLine1}
              {order.shippingAddressLine2 ? `, ${order.shippingAddressLine2}` : ""}
            </p>
            <p className="text-xs text-[var(--muted)]">
              {order.shippingCity}, {order.shippingDistrict} {order.shippingPostalCode || ""}
            </p>
          </Card>

          <Card className="p-6">
            <h3 className="font-bold text-[var(--primary)] flex items-center gap-2 mb-2">
              <CreditCard className="size-4" /> Payment Details
            </h3>
            <p className="text-sm font-semibold">
              Method: <span className="font-normal">{order.paymentMethod || "Cash on Delivery"}</span>
            </p>
            <p className="text-sm font-semibold mt-1">
              Payment Status:{" "}
              <span className="font-normal">{paymentState.label}</span>
            </p>
            <p className="text-xs text-[var(--muted)] mt-2">
              Placed On: {formatDate(order.createdAt)}
            </p>
            <div className="mt-4 pt-3 border-t">
              <Link
                href={`/orders/${encodeURIComponent(order.orderNumber)}/invoice`}
                className="inline-flex items-center gap-2 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg hover:bg-emerald-100 transition"
              >
                <FileText size={14} /> Download Cash Memo / রসিদ
              </Link>
            </div>
          </Card>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
          <Link
            href={`/orders/${encodeURIComponent(order.orderNumber)}/invoice`}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-emerald-800 w-full sm:w-auto"
          >
            <FileText size={17} /> Download Cash Memo / রসিদ
          </Link>
          <Link
            href="/account/orders"
            className="inline-flex h-11 items-center justify-center rounded-xl border border-[var(--primary)] px-5 text-sm font-semibold text-[var(--primary)] transition hover:-translate-y-0.5 hover:bg-[var(--muted-surface)] w-full sm:w-auto"
          >
            View Order History
          </Link>
          <Link
            href="/plants"
            className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-50 w-full sm:w-auto"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
