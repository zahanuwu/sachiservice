import type { ShopSettings } from "@/components/storefrontTypes";
import { createClient } from "@supabase/supabase-js";

export const SITE_SETTINGS_KEY = "public-shop-settings";
const SETTINGS_BUCKET = process.env.SUPABASE_STORAGE_BUCKET || process.env.NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET || "site-assets";
const SETTINGS_OBJECT = "config/site-settings.json";

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return url && key ? createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } }) : null;
}

export async function readSharedSettings<T extends Partial<ShopSettings> = Partial<ShopSettings>>() {
  const supabase = getSupabase();
  if (!supabase) return null as T | null;
  const stored = await supabase.storage.from(SETTINGS_BUCKET).download(SETTINGS_OBJECT);
  if (!stored.error && stored.data) {
    try {
      const parsed: unknown = JSON.parse(await stored.data.text());
      if (parsed && typeof parsed === "object") return parsed as T;
    } catch { /* fall back to table */ }
  }
  const { data, error } = await supabase.from("site_settings").select("value").eq("key", SITE_SETTINGS_KEY).maybeSingle();
  if (error || !data?.value || typeof data.value !== "object") return null as T | null;
  return data.value as T;
}

export async function writeSharedSettings(value: Partial<ShopSettings>) {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Chưa cấu hình Supabase cho dữ liệu dùng chung.");
  const payload = JSON.stringify(value);
  const storageResult = await supabase.storage.from(SETTINGS_BUCKET).upload(SETTINGS_OBJECT, new Blob([payload], { type: "application/json" }), { upsert: true, contentType: "application/json" });
  const { error } = await supabase.from("site_settings").upsert({ key: SITE_SETTINGS_KEY, value, updated_at: new Date().toISOString() });
  if (storageResult.error && error) throw new Error(`${storageResult.error.message}; ${error.message}`);
  if (error) throw error;
}
