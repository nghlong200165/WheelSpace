import type { Metadata } from "next";
import { AboutForm } from "@/components/admin/AboutForm";
import { requireAdmin } from "@/server/auth/session";
import { getAbout } from "@/server/services/settings";

export const metadata: Metadata = { title: "Giới thiệu shop" };

export default async function AdminAboutPage() {
  await requireAdmin({ role: "owner" });
  return <AboutForm about={await getAbout()} />;
}
