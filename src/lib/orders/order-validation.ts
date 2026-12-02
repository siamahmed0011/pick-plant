import { z } from "zod";
import { OrderStatus, PaymentStatus } from "@/generated/prisma/enums";

export const BD_PHONE_REGEX = /^01[3-9]\d{8}$/;

export function normalizeBangladeshPhone(raw: string): string {
  const cleaned = raw.trim().replace(/[\s()-]+/g, "");
  if (cleaned.startsWith("+880")) {
    return `0${cleaned.slice(4)}`;
  }
  if (cleaned.startsWith("880") && cleaned.length === 13) {
    return `0${cleaned.slice(3)}`;
  }
  return cleaned;
}

export function isValidBangladeshPhone(raw: string): boolean {
  return BD_PHONE_REGEX.test(normalizeBangladeshPhone(raw));
}

export function isManualPaymentMethod(paymentMethod: string): boolean {
  const pmUpper = paymentMethod.trim().toUpperCase();
  if (
    pmUpper === "COD" ||
    pmUpper === "CASH_ON_DELIVERY" ||
    pmUpper === "BKASH" ||
    pmUpper === "SSLCOMMERZ" ||
    pmUpper === "STRIPE"
  ) {
    return false;
  }
  return (
    pmUpper === "MANUAL" ||
    pmUpper.includes("MANUAL") ||
    pmUpper.includes("SEND_MONEY") ||
    pmUpper.includes("NAGAD") ||
    pmUpper.includes("ROCKET") ||
    pmUpper.includes("UPAY") ||
    pmUpper.includes("BANK")
  );
}

export const checkoutItemSchema = z.object({
  productId: z.string().uuid("Invalid product ID"),
  quantity: z.number().int().min(1, "Quantity must be at least 1"),
});

export const checkoutFormSchema = z
  .object({
    customerName: z.string().trim().min(2, "Name must be at least 2 characters"),
    customerEmail: z.string().trim().email("Please enter a valid email address"),
    customerPhone: z
      .string()
      .transform(normalizeBangladeshPhone)
      .refine(
        (val) => BD_PHONE_REGEX.test(val),
        "Please enter a valid Bangladeshi mobile number (e.g. 01712345678 or +8801712345678)"
      ),
    shippingAddressLine1: z.string().trim().min(3, "Address line 1 is required"),
    shippingAddressLine2: z.string().optional().nullable(),
    shippingCity: z.string().trim().min(2, "City is required"),
    shippingDistrict: z.string().trim().min(2, "District is required"),
    shippingArea: z.string().optional().nullable(),
    shippingPostalCode: z.string().optional().nullable(),
    paymentMethod: z.string().min(1, "Payment method is required"),
    customerNote: z.string().max(1000, "Note is too long").optional().nullable(),
    couponCode: z.string().optional().nullable(),
    manualPaymentChannel: z.string().optional().nullable(),
    manualSenderNumber: z.string().optional().nullable(),
    manualTransactionRef: z.string().optional().nullable(),
    idempotencyKey: z.string().uuid("Invalid idempotency key").optional().nullable(),
    items: z.array(checkoutItemSchema).min(1, "Your cart is empty"),
  })
  .superRefine((data, ctx) => {
    if (!isManualPaymentMethod(data.paymentMethod)) {
      return;
    }

    const rawSender = data.manualSenderNumber ?? "";
    const normalizedSender = normalizeBangladeshPhone(rawSender);
    if (!rawSender.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["manualSenderNumber"],
        message: "Please enter the sender mobile number.",
      });
    } else if (!BD_PHONE_REGEX.test(normalizedSender)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["manualSenderNumber"],
        message: "Please enter a valid Bangladeshi sender number (e.g. 01712345678).",
      });
    }

    const ref = (data.manualTransactionRef ?? "").trim();
    if (!ref) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["manualTransactionRef"],
        message: "Please enter your Transaction ID (TrxID).",
      });
    } else if (!/^[A-Za-z0-9_-]{6,30}$/.test(ref)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["manualTransactionRef"],
        message: "Transaction ID must be 6–30 alphanumeric characters (e.g. 9B87A6C5).",
      });
    }
  });

export type CheckoutInput = z.infer<typeof checkoutFormSchema>;

export const updateOrderStatusSchema = z.object({
  orderId: z.string().uuid(),
  status: z.nativeEnum(OrderStatus),
  note: z.string().max(500).optional().nullable(),
});

export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;

export const updatePaymentStatusSchema = z.object({
  orderId: z.string().uuid(),
  paymentStatus: z.nativeEnum(PaymentStatus),
  note: z.string().max(500).optional().nullable(),
});

export type UpdatePaymentStatusInput = z.infer<typeof updatePaymentStatusSchema>;

export const updateAdminNotesSchema = z.object({
  orderId: z.string().uuid(),
  adminNotes: z.string().max(2000),
});

export type UpdateAdminNotesInput = z.infer<typeof updateAdminNotesSchema>;
