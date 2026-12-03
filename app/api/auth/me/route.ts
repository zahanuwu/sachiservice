import { createClient } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/config";
import type { AccountRole } from "@/lib/auth/types";

const isAccountRole = (role: unknown): role is AccountRole =>
  role === "admin" || role === "staff" || role === "customer";

export async function GET() {
  if (!supabaseConfigured) {
    return Response.json(
      { error: "Máy chủ chưa cấu hình Supabase." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError && authError.name !== "AuthSessionMissingError") {
    console.error("Không thể xác minh phiên Supabase:", authError.message);
    return Response.json(
      { error: "Không thể xác minh phiên đăng nhập." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!user) {
    return Response.json(
      { error: "Chưa đăng nhập." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("display_name, role, staff_id")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error("Không thể tải vai trò tài khoản:", profileError.message);
    return Response.json(
      { error: "Không thể tải hồ sơ tài khoản." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!profile || !isAccountRole(profile.role)) {
    return Response.json(
      { error: "Hồ sơ chưa được khởi tạo hoặc có vai trò không hợp lệ." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  return Response.json(
    {
      user: {
        id: user.id,
        email: user.email ?? "",
        displayName:
          typeof profile.display_name === "string" && profile.display_name.trim()
            ? profile.display_name.trim()
            : user.email?.split("@")[0] ?? "Thành viên",
        role: profile.role,
        staffId: typeof profile.staff_id === "string" ? profile.staff_id : null,
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
