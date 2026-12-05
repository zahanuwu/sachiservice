import { GET as getPwaIcon } from "@/app/api/pwa/icon/route";

export async function GET(request: Request) {
  return getPwaIcon(request);
}
