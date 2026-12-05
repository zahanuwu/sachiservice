import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/config";

const bucket = process.env.SUPABASE_STORAGE_BUCKET || process.env.NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET || "site-assets";

export async function POST(request: Request) {
  if (!supabaseConfigured) return NextResponse.json({ error: "Supabase chưa được cấu hình." }, { status: 503 });
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Bạn cần đăng nhập Admin." }, { status: 401 });
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (profile?.role !== "admin") return NextResponse.json({ error: "Không có quyền tải ảnh." }, { status: 403 });
    const body = await request.json() as { dataUrl?: string; name?: string };
    const match = body.dataUrl?.match(/^data:(image\/[\w.+-]+);base64,(.+)$/);
    if (!match) return NextResponse.json({ error: "Ảnh phải là data URL hợp lệ." }, { status: 400 });
    const [, contentType, encoded] = match;
    const bytes = Buffer.from(encoded, "base64");
    if (bytes.byteLength > 8 * 1024 * 1024) return NextResponse.json({ error: "Ảnh tối đa 8 MB." }, { status: 413 });
    const extension = contentType.split("/")[1].replace("jpeg", "jpg").replace(/[^a-z0-9]/gi, "");
    const path = `uploads/${crypto.randomUUID()}.${extension}`;
    const { error } = await supabase.storage.from(bucket).upload(path, bytes, { contentType, upsert: false });
    if (error) throw error;
    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    return NextResponse.json({ url: data.publicUrl, path });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Không thể tải ảnh lên Storage." }, { status: 500 });
  }
}
