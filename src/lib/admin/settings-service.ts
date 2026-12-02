import "server-only";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";

export type StoreSettings = {
  storeName: string;
  supportEmail: string;
  supportPhone: string;
  storeAddress: string;
  announcementText: string;
  dhakaShippingFee: number;
  outsideDhakaShippingFee: number;
  freeShippingThreshold: number;
  codEnabled: boolean;
  maintenanceMode: boolean;
  facebookUrl: string;
  instagramUrl: string;
  youtubeUrl: string;
};

// Default fallback settings
const defaultStoreSettings: StoreSettings = {
  storeName: "Pick Plant",
  supportEmail: "pickplant@gmail.com",
  supportPhone: "01608136887",
  storeAddress: "Mirpur 2, Dhaka, Bangladesh",
  announcementText:
    "Thoughtfully grown indoor and outdoor plants delivered across Bangladesh · Free shipping on Dhaka orders over ৳2,000",
  dhakaShippingFee: 60,
  outsideDhakaShippingFee: 120,
  freeShippingThreshold: 2000,
  codEnabled: true,
  maintenanceMode: false,
  facebookUrl: "https://facebook.com/pickplant.bd",
  instagramUrl: "https://instagram.com/pickplant.bd",
  youtubeUrl: "https://youtube.com/@pickplant",
};

let inMemoryStoreSettings: StoreSettings = { ...defaultStoreSettings };
let cacheLoaded = false;
let lastFetchTime = 0;
const CACHE_TTL_MS = 5000; // 5 seconds cache

export async function getStoreSettings(): Promise<StoreSettings> {
  const now = Date.now();
  if (cacheLoaded && now - lastFetchTime < CACHE_TTL_MS) {
    return { ...inMemoryStoreSettings };
  }

  try {
    const rows = await prisma.$queryRaw<
      Array<{
        store_name: string;
        support_email: string;
        support_phone: string;
        store_address: string;
        announcement_text: string;
        dhaka_shipping_fee: unknown;
        outside_dhaka_shipping_fee: unknown;
        free_shipping_threshold: unknown;
        cod_enabled: boolean;
        maintenance_mode: boolean;
        facebook_url: string;
        instagram_url: string;
        youtube_url: string;
      }>
    >`SELECT * FROM store_settings WHERE id = 'default' LIMIT 1`;

    if (rows && rows.length > 0) {
      const row = rows[0];
      inMemoryStoreSettings = {
        storeName: row.store_name || defaultStoreSettings.storeName,
        supportEmail: row.support_email || defaultStoreSettings.supportEmail,
        supportPhone: row.support_phone || defaultStoreSettings.supportPhone,
        storeAddress: row.store_address || defaultStoreSettings.storeAddress,
        announcementText:
          row.announcement_text !== undefined && row.announcement_text !== null
            ? row.announcement_text
            : defaultStoreSettings.announcementText,
        dhakaShippingFee:
          row.dhaka_shipping_fee != null
            ? Number(row.dhaka_shipping_fee)
            : defaultStoreSettings.dhakaShippingFee,
        outsideDhakaShippingFee:
          row.outside_dhaka_shipping_fee != null
            ? Number(row.outside_dhaka_shipping_fee)
            : defaultStoreSettings.outsideDhakaShippingFee,
        freeShippingThreshold:
          row.free_shipping_threshold != null
            ? Number(row.free_shipping_threshold)
            : defaultStoreSettings.freeShippingThreshold,
        codEnabled:
          row.cod_enabled !== undefined && row.cod_enabled !== null
            ? Boolean(row.cod_enabled)
            : defaultStoreSettings.codEnabled,
        maintenanceMode:
          row.maintenance_mode !== undefined && row.maintenance_mode !== null
            ? Boolean(row.maintenance_mode)
            : defaultStoreSettings.maintenanceMode,
        facebookUrl: row.facebook_url || defaultStoreSettings.facebookUrl,
        instagramUrl: row.instagram_url || defaultStoreSettings.instagramUrl,
        youtubeUrl: row.youtube_url || defaultStoreSettings.youtubeUrl,
      };
      cacheLoaded = true;
      lastFetchTime = now;
      return { ...inMemoryStoreSettings };
    }
  } catch (error) {
    console.error("Failed to fetch store settings from DB, using fallback:", error);
  }

  return { ...inMemoryStoreSettings };
}

export async function updateStoreSettings(newSettings: Partial<StoreSettings>): Promise<StoreSettings> {
  const current = await getStoreSettings();
  const merged: StoreSettings = {
    ...current,
    ...newSettings,
  };

  try {
    await prisma.$executeRaw`
      INSERT INTO store_settings (
        id, store_name, support_email, support_phone, store_address,
        announcement_text, dhaka_shipping_fee, outside_dhaka_shipping_fee,
        free_shipping_threshold, cod_enabled, maintenance_mode,
        facebook_url, instagram_url, youtube_url, updated_at
      ) VALUES (
        'default',
        ${merged.storeName},
        ${merged.supportEmail},
        ${merged.supportPhone},
        ${merged.storeAddress},
        ${merged.announcementText},
        ${merged.dhakaShippingFee},
        ${merged.outsideDhakaShippingFee},
        ${merged.freeShippingThreshold},
        ${merged.codEnabled},
        ${merged.maintenanceMode},
        ${merged.facebookUrl},
        ${merged.instagramUrl},
        ${merged.youtubeUrl},
        CURRENT_TIMESTAMP
      )
      ON CONFLICT (id) DO UPDATE SET
        store_name = EXCLUDED.store_name,
        support_email = EXCLUDED.support_email,
        support_phone = EXCLUDED.support_phone,
        store_address = EXCLUDED.store_address,
        announcement_text = EXCLUDED.announcement_text,
        dhaka_shipping_fee = EXCLUDED.dhaka_shipping_fee,
        outside_dhaka_shipping_fee = EXCLUDED.outside_dhaka_shipping_fee,
        free_shipping_threshold = EXCLUDED.free_shipping_threshold,
        cod_enabled = EXCLUDED.cod_enabled,
        maintenance_mode = EXCLUDED.maintenance_mode,
        facebook_url = EXCLUDED.facebook_url,
        instagram_url = EXCLUDED.instagram_url,
        youtube_url = EXCLUDED.youtube_url,
        updated_at = CURRENT_TIMESTAMP;
    `;

    inMemoryStoreSettings = { ...merged };
    cacheLoaded = true;
    lastFetchTime = Date.now();

    try {
      revalidatePath("/", "layout");
      revalidatePath("/admin/settings");
    } catch {
      // Revalidation might be skipped during CLI or outside HTTP requests
    }
  } catch (error) {
    console.error("Failed to persist store settings to database:", error);
    inMemoryStoreSettings = { ...merged };
  }

  return { ...inMemoryStoreSettings };
}
