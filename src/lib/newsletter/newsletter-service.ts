import "server-only";

import { prisma } from "@/lib/prisma";

export type NewsletterSubscriber = {
  id: string;
  email: string;
  status: "ACTIVE" | "UNSUBSCRIBED";
  source: string;
  createdAt: Date;
  updatedAt: Date;
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function subscribeToNewsletter(rawEmail: string): Promise<{
  success: boolean;
  message: string;
  alreadySubscribed?: boolean;
}> {
  const email = rawEmail.trim().toLowerCase();

  if (!email || !EMAIL_REGEX.test(email)) {
    return {
      success: false,
      message: "দয়া করে একটি সঠিক ইমেইল এড্রেস লিখুন।",
    };
  }

  try {
    const existing = await prisma.$queryRaw<
      Array<{ id: string; email: string; status: string }>
    >`SELECT id, email, status FROM newsletter_subscribers WHERE email = ${email} LIMIT 1`;

    if (existing && existing.length > 0) {
      const record = existing[0];
      if (record.status === "ACTIVE") {
        return {
          success: true,
          alreadySubscribed: true,
          message: "আপনি ইতিমধ্যে আমাদের নিউজলেটারের সাথে যুক্ত আছেন!",
        };
      } else {
        await prisma.$executeRaw`
          UPDATE newsletter_subscribers 
          SET status = 'ACTIVE', updated_at = CURRENT_TIMESTAMP 
          WHERE id = ${record.id}::uuid
        `;
        return {
          success: true,
          alreadySubscribed: false,
          message: "আপনাকে পুনরায় আমাদের নিউজলেটারে স্বাগতম!",
        };
      }
    }

    await prisma.$executeRaw`
      INSERT INTO newsletter_subscribers (email, status, source)
      VALUES (${email}, 'ACTIVE', 'STOREFRONT_NEWSLETTER')
    `;

    return {
      success: true,
      alreadySubscribed: false,
      message: "ধন্যবাদ! আপনি সফলভাবে আমাদের সাথে যুক্ত হয়েছেন।",
    };
  } catch (error) {
    console.error("Newsletter subscription error:", error);
    return {
      success: false,
      message: "দুঃখিত, কিছু সমস্যা হয়েছে। দয়া করে কিছুক্ষণ পর আবার চেষ্টা করুন।",
    };
  }
}

export async function getNewsletterSubscribers(): Promise<NewsletterSubscriber[]> {
  try {
    const rows = await prisma.$queryRaw<
      Array<{
        id: string;
        email: string;
        status: string;
        source: string;
        created_at: Date;
        updated_at: Date;
      }>
    >`SELECT id, email, status, source, created_at, updated_at FROM newsletter_subscribers ORDER BY created_at DESC`;

    return rows.map((r) => ({
      id: String(r.id),
      email: r.email,
      status: r.status as "ACTIVE" | "UNSUBSCRIBED",
      source: r.source,
      createdAt: new Date(r.created_at),
      updatedAt: new Date(r.updated_at),
    }));
  } catch (error) {
    console.error("Failed to fetch newsletter subscribers:", error);
    return [];
  }
}

export async function deleteNewsletterSubscriber(id: string): Promise<boolean> {
  try {
    await prisma.$executeRaw`DELETE FROM newsletter_subscribers WHERE id = ${id}::uuid`;
    return true;
  } catch (error) {
    console.error("Failed to delete subscriber:", error);
    return false;
  }
}
