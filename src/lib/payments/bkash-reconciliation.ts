import "server-only";

import { Prisma } from "@/generated/prisma/client";
import {
  PaymentProvider,
  PaymentStatus,
  TransactionStatus,
} from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import {
  bkashBDTAmountsEqual,
  bkashProvider,
  BkashProofError,
  fingerprintBkashValue,
  queryBkashPayment,
} from "@/lib/payments/providers/bkash";
import {
  confirmOrderPaymentWithinReservation,
  orderReservationIsUnavailable,
} from "@/lib/orders/payment-release-fence";

export type BkashNotificationSource = "callback" | "ipn";

export type BkashReconciliationResult = {
  outcome:
    | "verified"
    | "already_verified"
    | "duplicate"
    | "failed"
    | "cancelled"
    | "reservation_unavailable";
  paymentConfirmed: boolean;
  orderNumber: string | null;
};

export async function reconcileBkashPayment(
  paymentID: string,
  source: BkashNotificationSource,
  submittedStatus?: string | null,
): Promise<BkashReconciliationResult> {
  const cleanPaymentId = paymentID.trim();
  if (!cleanPaymentId) {
    throw new BkashProofError("bKash paymentID is required.");
  }

  const payment = await prisma.paymentTransaction.findUnique({
    where: { transactionId: cleanPaymentId },
    include: { order: true },
  });

  if (!payment) {
    throw new BkashProofError("bKash payment transaction was not initiated by this store.");
  }

  if (
    payment.provider !== PaymentProvider.BKASH ||
    payment.order.paymentProvider !== PaymentProvider.BKASH
  ) {
    throw new BkashProofError("bKash payment provider mismatch.");
  }

  const normalizedSubmittedStatus = (submittedStatus ?? "").trim().toLowerCase();

  // Even on failure/cancel redirect query params, confirm status with bKash server-to-server.
  if (
    source === "callback" &&
    (normalizedSubmittedStatus === "failure" || normalizedSubmittedStatus === "cancel")
  ) {
    const serverStatus = await queryBkashPayment(cleanPaymentId);
    if (serverStatus.transactionStatus !== "Completed") {
      await markBkashAttemptFailed(
        payment.id,
        payment.orderId,
        payment.order.paymentStatus,
        payment.order.status,
        normalizedSubmittedStatus === "cancel"
          ? "bKash payment was cancelled by customer."
          : serverStatus.statusMessage || "bKash payment failed.",
      );
      return {
        outcome: normalizedSubmittedStatus === "cancel" ? "cancelled" : "failed",
        paymentConfirmed: false,
        orderNumber: payment.order.orderNumber,
      };
    }
  }

  // Server-to-server execution & verification (never trust redirect query params alone)
  const verification = await bkashProvider.verifyPayment({ paymentID: cleanPaymentId });

  if (!verification.success || !verification.providerReference) {
    await markBkashAttemptFailed(
      payment.id,
      payment.orderId,
      payment.order.paymentStatus,
      payment.order.status,
      verification.failureReason || "bKash server verification did not confirm payment.",
    );
    return {
      outcome: "failed",
      paymentConfirmed: false,
      orderNumber: payment.order.orderNumber,
    };
  }

  if (
    verification.currency !== "BDT" ||
    verification.amount === undefined ||
    !bkashBDTAmountsEqual(verification.amount, payment.amount) ||
    !bkashBDTAmountsEqual(verification.amount, payment.order.grandTotal)
  ) {
    throw new BkashProofError("bKash verified payment amount or currency mismatch.");
  }

  const trxId = verification.providerReference;

  try {
    const outcome = await prisma.$transaction(
      async (tx) => {
        const duplicateEvent = await tx.processedPaymentEvent.findUnique({
          where: {
            provider_eventId: {
              provider: PaymentProvider.BKASH,
              eventId: trxId,
            },
          },
          select: { id: true },
        });

        if (duplicateEvent) {
          return "duplicate" as const;
        }

        const currentPayment = await tx.paymentTransaction.findUnique({
          where: { id: payment.id },
          include: { order: true },
        });

        if (!currentPayment) {
          throw new BkashProofError("bKash payment record no longer exists.");
        }

        if (
          currentPayment.status === TransactionStatus.VERIFIED &&
          currentPayment.order.paymentStatus === PaymentStatus.PAID
        ) {
          await tx.processedPaymentEvent.create({
            data: {
              provider: PaymentProvider.BKASH,
              eventId: trxId,
              paymentTransactionId: currentPayment.id,
              eventType: `bkash_${source}`,
            },
          });
          return "already_verified" as const;
        }

        if (orderReservationIsUnavailable(currentPayment.order)) {
          return "reservation_unavailable" as const;
        }

        const claimed = await tx.paymentTransaction.updateMany({
          where: {
            id: currentPayment.id,
            status: { not: TransactionStatus.VERIFIED },
          },
          data: {
            status: TransactionStatus.VERIFIED,
            providerReference: trxId,
            verifiedAt: new Date(),
            failureReason: null,
            rawMetadataJson: JSON.stringify({
              source,
              paymentIDHash: fingerprintBkashValue(cleanPaymentId),
              trxID: trxId,
            }),
          },
        });

        await tx.processedPaymentEvent.create({
          data: {
            provider: PaymentProvider.BKASH,
            eventId: trxId,
            paymentTransactionId: currentPayment.id,
            eventType: `bkash_${source}`,
          },
        });

        if (claimed.count !== 1) {
          return "already_verified" as const;
        }

        const paidOrder = await confirmOrderPaymentWithinReservation(tx, {
          orderId: currentPayment.orderId,
          provider: PaymentProvider.BKASH,
          paymentReference: trxId,
        });

        if (paidOrder.count !== 1) {
          return "reservation_unavailable" as const;
        }

        await tx.orderStatusHistory.create({
          data: {
            orderId: currentPayment.orderId,
            status: currentPayment.order.status,
            paymentStatus: PaymentStatus.PAID,
            note: `bKash payment verified via ${source.toUpperCase()} (TrxID: ${trxId}).`,
          },
        });

        return "verified" as const;
      },
      { isolationLevel: "Serializable" },
    );

    return {
      outcome,
      paymentConfirmed:
        outcome === "verified" ||
        outcome === "already_verified" ||
        outcome === "duplicate",
      orderNumber: payment.order.orderNumber,
    };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return {
        outcome: "duplicate",
        paymentConfirmed: true,
        orderNumber: payment.order.orderNumber,
      };
    }
    throw error;
  }
}

async function markBkashAttemptFailed(
  paymentTransactionId: string,
  orderId: string,
  currentPaymentStatus: PaymentStatus,
  currentOrderStatus: Prisma.OrderGetPayload<object>["status"],
  reason: string,
) {
  await prisma.$transaction(async (tx) => {
    await tx.paymentTransaction.updateMany({
      where: {
        id: paymentTransactionId,
        provider: PaymentProvider.BKASH,
        status: { in: [TransactionStatus.INITIATED, TransactionStatus.PENDING] },
      },
      data: {
        status: TransactionStatus.FAILED,
        failedAt: new Date(),
        failureReason: reason,
      },
    });

    if (
      currentPaymentStatus !== PaymentStatus.PAID &&
      currentPaymentStatus !== PaymentStatus.REFUNDED
    ) {
      await tx.order.updateMany({
        where: {
          id: orderId,
          paymentProvider: PaymentProvider.BKASH,
          paymentStatus: { in: [PaymentStatus.PENDING, PaymentStatus.UNPAID] },
        },
        data: {
          paymentStatus: PaymentStatus.FAILED,
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId,
          status: currentOrderStatus,
          paymentStatus: PaymentStatus.FAILED,
          note: reason,
        },
      });
    }
  });
}

