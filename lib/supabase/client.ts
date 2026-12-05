"use client";

import { createBrowserClient } from "@supabase/ssr";
import { supabaseConfigured } from "@/lib/supabase/config";

export function createClient() {
  if (!supabaseConfigured) {
    throw new Error("Thiếu cấu hình Supabase trong biến môi trường.");
  }

  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)!,
  );
}
