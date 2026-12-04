import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthCard } from "@/components/admin/AuthCard";
import { TwoFactorVerifyForm } from "@/components/admin/TwoFactorForms";
import { getTwoFactorAdmin } from "@/server/auth/session";

export const metadata: Metadata = { title: "Nhập mã xác thực", robots: { index: false } };

// Login step 2: the 6-digit code from the authenticator app (or a recovery code).
export default function AdminVerifyPage({ searchParams }: PageProps<"/admin/login/verify">) {
  return (
    <AuthCard>
      <Suspense>
        <Verify searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function Verify({ searchParams }: Pick<PageProps<"/admin/login/verify">, "searchParams">) {
  const admin = await getTwoFactorAdmin();
  if (!admin) redirect("/admin/login");
  if (!admin.twoFactorEnabled) redirect("/admin/login/setup");
  const next = (await searchParams).next;
  return <TwoFactorVerifyForm email={admin.email} next={typeof next === "string" ? next : ""} />;
}
