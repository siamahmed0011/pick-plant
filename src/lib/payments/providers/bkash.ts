import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import { PaymentProvider, TransactionStatus } from "@/generated/prisma/enums";
import type {
  PaymentInitiateOptions,
  PaymentInitiateResult,
  PaymentProviderAdapter,
  PaymentVerificationResult,
} from "@/lib/payments/payment-provider";

const BKASH_REQUEST_TIMEOUT_MS = 10_000;

const BKASH_BASE_URLS = {
  sandbox: "https://tokenized.sandbox.bka.sh/v1.2.0-beta",
  production: "https://tokenized.pay.bka.sh/v1.2.0-beta",
} as const;

export type BkashConfiguration = {
  appKey: string;
  appSecret: string;
  username: string;
  password: string;
  isSandbox: boolean;
  baseUrl: string;
};

export type BkashPaymentStatusSnapshot = {
  paymentID: string;
  trxID: string | null;
  transactionStatus: string;
  amount: string;
  currency: string;
  merchantInvoiceNumber: string | null;
  statusCode: string | null;
  statusMessage: string | null;
};

export class BkashConfigurationError extends Error {}
export class BkashProofError extends Error {}

export class BkashProviderUnavailableError extends Error {
  constructor(
    message: string,
    readonly httpStatus: 502 | 503 = 502,
  ) {
    super(message);
  }
}

function nonEmptyString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export function parseBkashEnvironment(
  environment: Record<string, string | undefined>,
): BkashConfiguration {
  if (environment.ENABLE_BKASH_GATEWAY?.trim().toLowerCase() === "false") {
    throw new BkashConfigurationError("bKash gateway is disabled by configuration.");
  }

  const appKey = nonEmptyString(environment.BKASH_APP_KEY);
  const appSecret = nonEmptyString(environment.BKASH_APP_SECRET);
  const username = nonEmptyString(environment.BKASH_USERNAME);
  const password = nonEmptyString(environment.BKASH_PASSWORD);
  const sandboxValue = nonEmptyString(environment.BKASH_IS_SANDBOX);

  if (!appKey || !appSecret || !username || !password) {
    throw new BkashConfigurationError("bKash gateway credentials are not configured.");
  }
  if (sandboxValue !== "true" && sandboxValue !== "false") {
    throw new BkashConfigurationError("BKASH_IS_SANDBOX must be true or false.");
  }

  const isSandbox = sandboxValue === "true";
  const baseUrl = isSandbox ? BKASH_BASE_URLS.sandbox : BKASH_BASE_URLS.production;

  return {
    appKey,
    appSecret,
    username,
    password,
    isSandbox,
    baseUrl,
  };
}

export function getBkashConfiguration(): BkashConfiguration {
  return parseBkashEnvironment(process.env);
}

const canonicalBDTAmountPattern = /^(?:0|[1-9][0-9]{0,9})(?:\.[0-9]{1,2})?$/;

export function parseCanonicalBkashBDTAmount(amount: unknown) {
  const raw =
    typeof amount === "number"
      ? String(amount)
      : typeof amount === "string"
        ? amount.trim()
        : amount instanceof Prisma.Decimal
          ? amount.toFixed(2)
          : null;

  if (!raw || !canonicalBDTAmountPattern.test(raw)) {
    throw new BkashProofError("bKash BDT amount is invalid.");
  }

  const decimal = new Prisma.Decimal(raw);
  if (!decimal.isFinite() || decimal.lte(0)) {
    throw new BkashProofError("bKash payment amount must be positive.");
  }

  return decimal.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

export function formatBkashBDTAmount(amount: unknown) {
  return parseCanonicalBkashBDTAmount(amount).toFixed(2);
}

export function bkashBDTAmountsEqual(left: unknown, right: unknown) {
  return parseCanonicalBkashBDTAmount(left).equals(parseCanonicalBkashBDTAmount(right));
}

export function createBkashMerchantInvoiceReference() {
  return `PPB${Date.now().toString(36).toUpperCase()}${randomBytes(4).toString("hex").toUpperCase()}`;
}

export function fingerprintBkashValue(value: string) {
  return createHash("sha256").update(value).digest("hex").slice(0, 12);
}

export function sanitizedBkashErrorContext(
  error: unknown,
  context: Record<string, string>,
) {
  return {
    ...context,
    errorName: error instanceof Error ? error.name : "UnknownError",
    errorMessage: error instanceof Error ? error.message.slice(0, 160) : "Unknown error",
  };
}

function createTimeoutSignal() {
  return { signal: AbortSignal.timeout(BKASH_REQUEST_TIMEOUT_MS) };
}

function isAbortError(error: unknown) {
  return (
    error instanceof Error &&
    (error.name === "AbortError" || error.name === "TimeoutError")
  );
}

function safeBkashGatewayUrl(value: unknown): string | null {
  const urlString = nonEmptyString(value);
  if (!urlString || urlString.length > 2048) return null;
  try {
    const url = new URL(urlString);
    const isBkashHost =
      url.hostname === "bka.sh" ||
      url.hostname.endsWith(".bka.sh") ||
      url.hostname === "bkash.com" ||
      url.hostname.endsWith(".bkash.com");
    return url.protocol === "https:" && isBkashHost ? url.toString() : null;
  } catch {
    return null;
  }
}

async function parseBkashJson(response: Response): Promise<Record<string, unknown>> {
  try {
    const raw = (await response.json()) as unknown;
    return raw && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};
  } catch {
    throw new BkashProviderUnavailableError("bKash returned an unreadable JSON response.");
  }
}

export async function grantBkashToken(config = getBkashConfiguration()): Promise<string> {
  const timeout = createTimeoutSignal();
  try {
    const response = await fetch(`${config.baseUrl}/tokenized/checkout/token/grant`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        username: config.username,
        password: config.password,
      },
      body: JSON.stringify({
        app_key: config.appKey,
        app_secret: config.appSecret,
      }),
      cache: "no-store",
      signal: timeout.signal,
    });

    if (!response.ok) {
      throw new BkashProviderUnavailableError("bKash token grant API was unavailable.");
    }

    const data = await parseBkashJson(response);
    const idToken = nonEmptyString(data.id_token);
    if (!idToken) {
      throw new BkashProviderUnavailableError("bKash did not issue an auth token.");
    }

    return idToken;
  } catch (error) {
    if (error instanceof BkashProviderUnavailableError) throw error;
    throw new BkashProviderUnavailableError(
      isAbortError(error)
        ? "bKash token grant API timed out."
        : "bKash token grant API request failed.",
    );
  }
}

export async function executeBkashPayment(
  paymentID: string,
  config = getBkashConfiguration(),
): Promise<BkashPaymentStatusSnapshot> {
  const cleanPaymentId = nonEmptyString(paymentID);
  if (!cleanPaymentId) {
    throw new BkashProofError("bKash paymentID is required.");
  }

  const idToken = await grantBkashToken(config);
  const timeout = createTimeoutSignal();

  try {
    const response = await fetch(`${config.baseUrl}/tokenized/checkout/execute`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: idToken,
        "X-APP-Key": config.appKey,
      },
      body: JSON.stringify({ paymentID: cleanPaymentId }),
      cache: "no-store",
      signal: timeout.signal,
    });

    if (!response.ok) {
      throw new BkashProviderUnavailableError("bKash execute API was unavailable.");
    }

    const data = await parseBkashJson(response);
    return normalizeBkashStatusResponse(cleanPaymentId, data);
  } catch (error) {
    if (error instanceof BkashProofError || error instanceof BkashProviderUnavailableError) {
      throw error;
    }
    throw new BkashProviderUnavailableError(
      isAbortError(error)
        ? "bKash execute API timed out."
        : "bKash execute API request failed.",
    );
  }
}

export async function queryBkashPayment(
  paymentID: string,
  config = getBkashConfiguration(),
): Promise<BkashPaymentStatusSnapshot> {
  const cleanPaymentId = nonEmptyString(paymentID);
  if (!cleanPaymentId) {
    throw new BkashProofError("bKash paymentID is required.");
  }

  const idToken = await grantBkashToken(config);
  const timeout = createTimeoutSignal();

  try {
    const response = await fetch(`${config.baseUrl}/tokenized/checkout/payment/status`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: idToken,
        "X-APP-Key": config.appKey,
      },
      body: JSON.stringify({ paymentID: cleanPaymentId }),
      cache: "no-store",
      signal: timeout.signal,
    });

    if (!response.ok) {
      throw new BkashProviderUnavailableError("bKash payment status API was unavailable.");
    }

    const data = await parseBkashJson(response);
    return normalizeBkashStatusResponse(cleanPaymentId, data);
  } catch (error) {
    if (error instanceof BkashProofError || error instanceof BkashProviderUnavailableError) {
      throw error;
    }
    throw new BkashProviderUnavailableError(
      isAbortError(error)
        ? "bKash payment status API timed out."
        : "bKash payment status API request failed.",
    );
  }
}

function normalizeBkashStatusResponse(
  fallbackPaymentId: string,
  data: Record<string, unknown>,
): BkashPaymentStatusSnapshot {
  return {
    paymentID: nonEmptyString(data.paymentID) ?? fallbackPaymentId,
    trxID: nonEmptyString(data.trxID),
    transactionStatus: nonEmptyString(data.transactionStatus) ?? "Unknown",
    amount: nonEmptyString(data.amount) ?? "0",
    currency: (nonEmptyString(data.currency) ?? "BDT").toUpperCase(),
    merchantInvoiceNumber: nonEmptyString(data.merchantInvoiceNumber),
    statusCode: nonEmptyString(data.statusCode),
    statusMessage: nonEmptyString(data.statusMessage),
  };
}

export class BkashProvider implements PaymentProviderAdapter {
  provider = PaymentProvider.BKASH;

  isEnabled(): boolean {
    try {
      getBkashConfiguration();
      return true;
    } catch {
      return false;
    }
  }

  async initiatePayment(options: PaymentInitiateOptions): Promise<PaymentInitiateResult> {
    const config = getBkashConfiguration();
    const currency = options.currency.trim().toUpperCase();
    if (currency !== "BDT") {
      throw new BkashProofError("bKash supports only BDT payments in this store.");
    }

    const merchantInvoiceNumber =
      nonEmptyString(options.transactionReference) ?? options.orderNumber;
    const callbackUrl =
      options.returnUrl || `${process.env.NEXT_PUBLIC_SITE_URL}/api/payments/bkash/callback`;

    const idToken = await grantBkashToken(config);
    const timeout = createTimeoutSignal();

    try {
      const response = await fetch(`${config.baseUrl}/tokenized/checkout/create`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: idToken,
          "X-APP-Key": config.appKey,
        },
        body: JSON.stringify({
          mode: "0011",
          payerReference: options.customerPhone || options.orderNumber,
          callbackURL: callbackUrl,
          amount: formatBkashBDTAmount(options.amount),
          currency: "BDT",
          intent: "sale",
          merchantInvoiceNumber,
        }),
        cache: "no-store",
        signal: timeout.signal,
      });

      if (!response.ok) {
        throw new BkashProviderUnavailableError("bKash create payment API was unavailable.");
      }

      const data = await parseBkashJson(response);
      const paymentID = nonEmptyString(data.paymentID);
      const bkashURL = safeBkashGatewayUrl(data.bkashURL);

      if (!paymentID || !bkashURL) {
        throw new BkashProviderUnavailableError(
          nonEmptyString(data.statusMessage) || "bKash did not return a valid checkout URL.",
        );
      }

      return {
        success: true,
        redirectUrl: bkashURL,
        transactionId: paymentID,
        providerReference: paymentID,
        rawMetadataJson: JSON.stringify({
          paymentID,
          merchantInvoiceNumber,
          sessionCreated: true,
        }),
      };
    } catch (error) {
      if (
        error instanceof BkashConfigurationError ||
        error instanceof BkashProofError ||
        error instanceof BkashProviderUnavailableError
      ) {
        throw error;
      }
      throw new BkashProviderUnavailableError(
        isAbortError(error)
          ? "bKash create payment API timed out."
          : "bKash create payment API request failed.",
      );
    }
  }

  async verifyPayment(payload: Record<string, unknown>): Promise<PaymentVerificationResult> {
    const config = getBkashConfiguration();
    const paymentID = nonEmptyString(payload.paymentID);
    if (!paymentID) {
      throw new BkashProofError("bKash paymentID is required for server verification.");
    }

    let snapshot: BkashPaymentStatusSnapshot;
    try {
      snapshot = await executeBkashPayment(paymentID, config);
      if (snapshot.transactionStatus !== "Completed" && !snapshot.trxID) {
        snapshot = await queryBkashPayment(paymentID, config);
      }
    } catch {
      snapshot = await queryBkashPayment(paymentID, config);
    }

    const isCompleted =
      snapshot.transactionStatus === "Completed" &&
      snapshot.currency === "BDT" &&
      Boolean(snapshot.trxID);

    return {
      success: isCompleted,
      status: isCompleted ? TransactionStatus.VERIFIED : TransactionStatus.FAILED,
      transactionId: snapshot.paymentID,
      providerReference: snapshot.trxID ?? undefined,
      amount: snapshot.amount ? Number(snapshot.amount) : undefined,
      currency: snapshot.currency,
      failureReason: isCompleted
        ? undefined
        : snapshot.statusMessage || `bKash status: ${snapshot.transactionStatus}`,
      rawMetadataJson: JSON.stringify({
        paymentIDHash: fingerprintBkashValue(snapshot.paymentID),
        trxID: snapshot.trxID,
        transactionStatus: snapshot.transactionStatus,
        merchantInvoiceNumber: snapshot.merchantInvoiceNumber,
        statusCode: snapshot.statusCode,
      }),
    };
  }
}

export const bkashProvider = new BkashProvider();

