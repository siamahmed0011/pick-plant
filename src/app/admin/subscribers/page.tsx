import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/guards";
import { getNewsletterSubscribers } from "@/lib/newsletter/newsletter-service";
import { AdminSubscribersView } from "@/components/admin/subscribers/admin-subscribers-view";

export const metadata: Metadata = {
  title: "Newsletter Subscribers | Pick Plant Admin",
  description: "View and manage email subscribers collected from storefront newsletter.",
};

export default async function AdminSubscribersPage() {
  await requireAdmin("/admin/subscribers");
  const subscribers = await getNewsletterSubscribers();

  return <AdminSubscribersView subscribers={subscribers} />;
}
