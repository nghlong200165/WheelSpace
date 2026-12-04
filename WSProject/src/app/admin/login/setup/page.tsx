import type { Metadata } from "next";
import { redirect } from "next/navigation";
import QRCode from "qrcode";
import { Suspense } from "react";
import { AuthCard } from "@/components/admin/AuthCard";
import { TwoFactorSetupForm } from "@/components/admin/TwoFactorForms";
import { getCurrentAdmin, getTwoFactorAdmin } from "@/server/auth/session";
import { startTwoFactorSetup } from "@/server/services/admin-two-factor";

export const metadata: Metadata = { title: "Bật bảo mật 2 lớp", robots: { index: false } };

// First login (or after an owner reset): scan the QR code, enter the first code, save the recovery codes.
export default function AdminTwoFactorSetupPage({ searchParams }: PageProps<"/admin/login/setup">) {
  return (
    <AuthCard wide>
      <Suspense>
        <Setup searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function Setup({ searchParams }: Pick<PageProps<"/admin/login/setup">, "searchParams">) {
  const param = (await searchParams).next;
  const next = typeof param === "string" ? param : "";
  const admin = await getTwoFactorAdmin();
  if (!admin) {
    // Setup just finished: the action swapped the 2FA cookie for a session, so the page refreshes.
    // Rendering the same form keeps its state, which is showing the recovery codes.
    const signedIn = await getCurrentAdmin();
    if (signedIn) return <TwoFactorSetupForm email={signedIn.email} qrSvg="" secret="" next={next} signedIn />;
    redirect("/admin/login");
  }
  if (admin.twoFactorEnabled) redirect("/admin/login/verify");
  const { secret, uri } = await startTwoFactorSetup(admin.id);
  const qrSvg = await QRCode.toString(uri, { type: "svg", margin: 1, errorCorrectionLevel: "M" });
  return <TwoFactorSetupForm email={admin.email} qrSvg={qrSvg} secret={secret.match(/.{1,4}/g)!.join(" ")} next={next} />;
}
