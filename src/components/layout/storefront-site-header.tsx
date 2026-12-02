"use client";

import type { Session } from "next-auth";
import { useSession } from "next-auth/react";
import { SiteHeader } from "@/components/layout/site-header";
import type { StoreSettings } from "@/lib/admin/settings-service";

export function StorefrontSiteHeader({
  initialSession,
  settings,
}: {
  initialSession?: Session | null;
  settings?: StoreSettings;
}) {
  const sessionContext = useSession();
  const session = sessionContext?.data ?? initialSession;

  return <SiteHeader session={session} settings={settings} />;
}
