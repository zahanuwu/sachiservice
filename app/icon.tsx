import { ImageResponse } from "next/og";
import SachiAppIcon from "@/components/SachiAppIcon";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(<SachiAppIcon size={size.width} />, size);
}
