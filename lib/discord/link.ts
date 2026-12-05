"use client";

import { createClient } from "@/lib/supabase/client";

export async function linkDiscordAccount() {
  const supabase = createClient();
  const redirectTo = `${window.location.origin}/?discord_linked=1`;
  const { data, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;

  if (data.session) {
    const { error } = await supabase.auth.linkIdentity({
      provider: "discord",
      options: { redirectTo },
    });
    if (!error) return { error: null };
    if (!/manual linking is disabled/i.test(error.message)) return { error };

    window.sessionStorage.setItem(
      "sachi_restore_session_v1",
      JSON.stringify({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
      }),
    );
  }

  const { error } = await supabase.auth.signInWithOAuth({
    provider: "discord",
    options: { redirectTo },
  });
  return { error };
}

export async function completeDiscordLinkCallback() {
  const params = new URLSearchParams(window.location.search);
  if (params.get("discord_linked") !== "1") return null;

  const supabase = createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;

  const user = data.user;
  const identities = user?.identities ?? [];
  const discordIdentity = identities.find((identity) => identity.provider === "discord");
  const metadata = discordIdentity?.identity_data ?? user?.user_metadata ?? {};
  const discordId = [metadata.sub, metadata.id, metadata.provider_id]
    .find((value) => typeof value === "string" && /^\d{17,20}$/.test(value));

  if (typeof discordId !== "string") {
    throw new Error("Không lấy được Discord UID từ phiên đăng nhập.");
  }

  const response = await fetch(`/api/discord-profile?id=${encodeURIComponent(discordId)}`, {
    cache: "no-store",
  });
  const payload: unknown = await response.json();
  if (!response.ok || typeof payload !== "object" || payload === null || !("id" in payload)) {
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "error" in payload &&
      typeof payload.error === "string"
        ? payload.error
        : "Không thể tải hồ sơ Discord.";
    throw new Error(message);
  }

  window.localStorage.setItem("sachi_linked_discord_v1", JSON.stringify(payload));
  window.dispatchEvent(new CustomEvent("sachi-discord-linked", { detail: payload }));

  const restore = window.sessionStorage.getItem("sachi_restore_session_v1");
  if (restore) {
    const session = JSON.parse(restore) as { access_token?: string; refresh_token?: string };
    if (!session.access_token || !session.refresh_token) {
      throw new Error("Phiên tài khoản cần khôi phục không hợp lệ.");
    }
    const { error: restoreError } = await supabase.auth.setSession({
      access_token: session.access_token,
      refresh_token: session.refresh_token,
    });
    if (restoreError) throw restoreError;
    window.sessionStorage.removeItem("sachi_restore_session_v1");
  }

  params.delete("discord_linked");
  const query = params.toString();
  window.history.replaceState({}, "", `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`);
  return payload;
}
