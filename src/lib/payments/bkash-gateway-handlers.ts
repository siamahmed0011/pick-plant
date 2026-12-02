import "server-only";

import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import {
  PaymentProvider,
  PaymentStatus,
  TransactionStatus,
} from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { getPaymentAdapter } from "@/lib/payments/payment-service";
import {
  BkashConfigurationError,
  BkashProofError,
  BkashProviderUnavailableError,
  bkashBDTAmountsEqual,
  createBkashMerchantInvoiceReference,
  fingerprintBkashValue,
  formatBkashBDTAmount,
  getBkashConfiguration,
  sanitizedBkashErrorContext,
} from "@/lib/payments/providers/bkash";
import { reconcileBkashPayment } from "@/lib/payments/bkash-reconciliation";

export type BkashGatewayOrder = {
  id: string;
  orderNumber: string;
  grandTotal: Prisma.Decimal;
  currency: string;
  customerName: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
  paymentStatus: string;
  paymentProvider: string | null;
};

function callbackUrl(request: Request, path: string) {
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
  return new URL(path, baseUrl);
}

export async function initiateBkashGatewayPayment(
  order: BkashGatewayOrder,
  rawProvider: string,
) {
  getBkashConfiguration();

  if (order.paymentStatus === PaymentStatus.PAID) {
    return NextResponse.json(
      { error: "This order is already paid." },
      { status: 409 },
    );
  }
  if (order.paymentProvider !== PaymentProvider.BKASH) {
    return NextResponse.json(
      { error: "This order was not created for bKash payment." },
      { status: 400 },
    );
  }
  if (order.currency.trim().toUpperCase() !== "BDT") {
    return NextResponse.json(
      { error: "bKash supports only BDT payments." },
      { status: 400 },
    );
  }

  const latest = await prisma.paymentTransaction.findFirst({
    where: {
      orderId: order.id,
      provider: PaymentProvider.BKASH,
    },
    orderBy: [{ attemptNumber: "desc" }, { createdAt: "desc" }],
  });

  if (!latest) {
    return NextResponse.json(
      { error: "bKash payment transaction is not available." },
      { status: 409 },
    );
  }
  if (
    latest.status === TransactionStatus.VERIFIED ||
    latest.status === TransactionStatus.REFUNDED
  ) {
    return NextResponse.json(
      { error: "This order payment is already finalized." },
      { status: 409 },
    );
  }

  // Reuse an active pending bKash session if one was already created for this attempt
  if (latest.status === TransactionStatus.PENDING && latest.rawMetadataJson) {
    try {
      const meta = JSON.parse(latest.rawMetadataJson) as {
        checkoutUrl?: string;
        expiresAt?: string;
      };
      if (
        meta.checkoutUrl &&
        meta.expiresAt &&
        Date.parse(meta.expiresAt) > Date.now()
      ) {
        return NextResponse.json({
          success: true,
          redirectUrl: meta.checkoutUrl,
          transactionId: latest.transactionId,
          reused: true,
        });
      }
    } catch {
      // Proceed to create a fresh attempt below.
    }
  }

  const attemptId = randomUUID();
  const idempotencyKey = `bkash:${order.id}:${attemptId}`;
  const merchantInvoice = createBkashMerchantInvoiceReference();
  const canClaimInitial =
    latest.attemptNumber === 0 && latest.status === TransactionStatus.INITIATED;

  let targetTxId = latest.id;
  if (canClaimInitial) {
    const claimed = await prisma.paymentTransaction.updateMany({
      where: {
        id: latest.id,
        provider: PaymentProvider.BKASH,
        status: TransactionStatus.INITIATED,
        attemptNumber: 0,
      },
      data: {
        attemptNumber: 1,
        idempotencyKey,
        transactionId: merchantInvoice,
        initiatedAt: new Date(),
        failureReason: null,
        failedAt: null,
      },
    });
    if (claimed.count !== 1) {
      return NextResponse.json(
        { error: "bKash payment attempt conflict. Please retry." },
        { status: 409 },
      );
    }
  } else {
    await prisma.paymentTransaction.updateMany({
      where: {
        id: latest.id,
        status: {
          in: [
            TransactionStatus.INITIATED,
            TransactionStatus.PENDING,
            TransactionStatus.FAILED,
          ],
        },
      },
      data: {
        status: TransactionStatus.FAILED,
        failedAt: new Date(),
        failureReason: "bKash payment attempt superseded by a retry.",
      },
    });

    const created = await prisma.paymentTransaction.create({
      data: {
        orderId: order.id,
        provider: PaymentProvider.BKASH,
        method: latest.method,
        status: TransactionStatus.INITIATED,
        amount: latest.amount,
        currency: latest.currency,
        transactionId: merchantInvoice,
        idempotencyKey,
        attemptNumber: Math.max(1, latest.attemptNumber + 1),
        initiatedAt: new Date(),
      },
    });
    targetTxId = created.id;
  }

  if (!bkashBDTAmountsEqual(latest.amount, order.grandTotal)) {
    return NextResponse.json(
      { error: "bKash payment amount does not match this order." },
      { status: 409 },
    );
  }

  const adapter = getPaymentAdapter(PaymentProvider.BKASH);
  const result = await adapter.initiatePayment({
    orderId: order.id,
    orderNumber: order.orderNumber,
    transactionReference: merchantInvoice,
    amount: formatBkashBDTAmount(order.grandTotal),
    currency: "BDT",
    customerName: order.customerName || "Customer",
    customerEmail: order.customerEmail || "customer@example.com",
    customerPhone: order.customerPhone || "N/A",
    returnUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/api/payments/${rawProvider.toLowerCase()}/callback`,
    idempotencyKey,
  });

  if (!result.success || !result.redirectUrl || !result.transactionId) {
    return NextResponse.json(
      { error: "bKash payment session could not be created." },
      { status: 502 },
    );
  }

  const now = new Date();
  const updated = await prisma.paymentTransaction.updateMany({
    where: {
      id: targetTxId,
      provider: PaymentProvider.BKASH,
      idempotencyKey,
      status: TransactionStatus.INITIATED,
    },
    data: {
      status: TransactionStatus.PENDING,
      transactionId: result.transactionId,
      providerReference: result.providerReference ?? result.transactionId,
      rawMetadataJson: JSON.stringify({
        attemptId,
        merchantInvoice,
        paymentID: result.transactionId,
        checkoutUrl: result.redirectUrl,
        expiresAt: new Date(now.getTime() + 15 * 60_000).toISOString(),
      }),
    },
  });

  if (updated.count !== 1) {
    return NextResponse.json(
      { error: "bKash payment session could not be finalized." },
      { status: 409 },
    );
  }

  return NextResponse.json({
    success: true,
    redirectUrl: result.redirectUrl,
    transactionId: result.transactionId,
    reused: false,
  });
}

export async function handleBkashGatewayCallback(request: Request) {
  let paymentID: string | null = null;
  try {
    const url = new URL(request.url);
    paymentID = url.searchParams.get("paymentID")?.trim() || null;
    const status = url.searchParams.get("status")?.trim() || null;

    if (!paymentID) {
      return NextResponse.redirect(
        callbackUrl(request, "/checkout?error=payment_verification_failed"),
      );
    }

    const result = await reconcileBkashPayment(paymentID, "callback", status);
    if (result.paymentConfirmed && result.orderNumber) {
      const successUrl = callbackUrl(request, "/checkout/success");
      successUrl.searchParams.set("orderNumber", result.orderNumber);
      return NextResponse.redirect(successUrl);
    }

    const errorParam =
      result.outcome === "cancelled" ? "payment_cancelled" : "payment_failed";
    return NextResponse.redirect(
      callbackUrl(request, `/checkout?error=${errorParam}`),
    );
  } catch (error) {
    return bkashErrorResponse(error, paymentID, "bkash-callback");
  }
}

export async function handleBkashGatewayWebhook(request: Request) {
  let paymentID: string | null = null;
  try {
    const body = (await request.json().catch(() => null)) as
      | Record<string, unknown>
      | null;
    paymentID =
      body && typeof body.paymentID === "string" && body.paymentID.trim()
        ? body.paymentID.trim()
        : null;

    if (!paymentID) {
      return NextResponse.json(
        { error: "bKash paymentID is required." },
        { status: 400 },
      );
    }

    const result = await reconcileBkashPayment(paymentID, "ipn");
    return NextResponse.json({
      received: true,
      status: result.outcome,
      paymentConfirmed: result.paymentConfirmed,
    });
  } catch (error) {
    return bkashErrorResponse(error, paymentID, "bkash-ipn");
  }
}

export function bkashErrorResponse(
  error: unknown,
  paymentID: string | null,
  route: string,
) {
  if (error instanceof BkashProofError) {
    return NextResponse.json(
      { error: "bKash payment proof is invalid." },
      { status: 400 },
    );
  }
  if (error instanceof BkashConfigurationError) {
    console.error(
      "bKash configuration error.",
      sanitizedBkashErrorContext(error, { route }),
    );
    return NextResponse.json(
      { error: "bKash payment is temporarily unavailable." },
      { status: 503 },
    );
  }
  if (error instanceof BkashProviderUnavailableError) {
    console.error(
      "bKash provider unavailable.",
      sanitizedBkashErrorContext(error, {
        route,
        paymentIDHash: paymentID ? fingerprintBkashValue(paymentID) : "missing",
      }),
    );
    return NextResponse.json(
      { error: "bKash payment service is temporarily unavailable." },
      { status: error.httpStatus },
    );
  }

  console.error(
    "bKash payment verification failed.",
    sanitizedBkashErrorContext(error, {
      route,
      paymentIDHash: paymentID ? fingerprintBkashValue(paymentID) : "missing",
    }),
  );
  return NextResponse.json(
    { error: "bKash payment verification failed." },
    { status: 500 },
  );
}

