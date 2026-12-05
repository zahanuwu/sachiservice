"use client";

import { createClient } from "@/lib/supabase/client";

export async function linkDiscordAccount() {
  const supabase = createClient();
  const redirectTo = `${window.location.origin}/?discord_linked=1`;
  const { data } = await supabase.auth.getSession();
  if (data.session) return supabase.auth.linkIdentity({ provider: "discord", options: { redirectTo } });
  return supabase.auth.signInWithOAuth({ provider: "discord", options: { redirectTo } });
}
