import { NextResponse } from "next/server";
import { readSharedSettings, writeSharedSettings } from "@/lib/site-settings";
import { createClient } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/config";

export async function GET() {
  const settings = await readSharedSettings();
  return NextResponse.json({ settings: settings ?? {} }, { headers: { "Cache-Control": "no-store, max-age=0" } });
}

export async function PUT(request: Request) {
  if (!supabaseConfigured || !(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)) {
    return NextResponse.json({ error: "Máy chủ chưa cấu hình quyền lưu cấu hình dùng chung." }, { status: 503 });
  }
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Bạn cần đăng nhập Admin." }, { status: 401 });
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (profile?.role !== "admin") return NextResponse.json({ error: "Không có quyền cập nhật cấu hình." }, { status: 403 });
    const body: unknown = await request.json();
    if (!body || typeof body !== "object") return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
    await writeSharedSettings(body as Record<string, unknown>);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Không thể lưu cấu hình." }, { status: 500 });
  }
}
