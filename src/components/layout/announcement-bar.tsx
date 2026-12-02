import { Headphones, Truck } from "lucide-react";
import { Container } from "@/components/shared/container";
import { getStoreSettings, type StoreSettings } from "@/lib/admin/settings-service";

export async function AnnouncementBar({ settings: initialSettings }: { settings?: StoreSettings } = {}) {
  const settings = initialSettings ?? (await getStoreSettings());
  const announcement =
    settings.announcementText?.trim() ||
    "Thoughtfully grown indoor and outdoor plants delivered across Bangladesh · Free shipping on Dhaka orders over ৳2,000";
  const phone = settings.supportPhone || "+880 1700-000000";

  return (
    <div className="bg-[var(--primary)] text-white">
      <Container className="flex min-h-9 items-center justify-center gap-5 py-2 text-center text-xs sm:justify-between sm:text-sm">
        <p>{announcement}</p>
        <div className="hidden items-center gap-5 sm:flex">
          <span className="flex items-center gap-1">
            <Truck size={14} />
            Safe delivery
          </span>
          <a
            href={`tel:${phone.replace(/\s+/g, "")}`}
            className="flex items-center gap-1 hover:underline transition"
          >
            <Headphones size={14} />
            Call support
          </a>
        </div>
      </Container>
    </div>
  );
}
