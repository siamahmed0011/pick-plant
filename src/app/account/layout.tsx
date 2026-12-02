import { AccountShell } from "@/components/account/account-shell";
import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { StorefrontSiteHeader } from "@/components/layout/storefront-site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { Footer } from "@/components/layout/footer";
import { requireUser } from "@/lib/auth/guards";
import { getStoreSettings } from "@/lib/admin/settings-service";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const session = await requireUser("/account");
  const settings = await getStoreSettings();

  return (
    <div className="flex min-h-screen flex-col bg-[var(--background)]">
      <AnnouncementBar settings={settings} />
      <StorefrontSiteHeader initialSession={session} settings={settings} />
      <div className="flex-1 pb-16 md:pb-0">
        <AccountShell customerName={session.user.name}>
          {children}
        </AccountShell>
      </div>
      <Footer settings={settings} />
      <MobileBottomNav isLoggedIn={Boolean(session?.user)} />
    </div>
  );
}
