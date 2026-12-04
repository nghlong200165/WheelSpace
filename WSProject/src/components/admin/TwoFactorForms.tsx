"use client";

import Link from "next/link";
import { startTransition, useActionState, useState, type FormEvent } from "react";
import { confirmTwoFactorSetupAction, verifyTwoFactorAction, type TwoFactorSetupState } from "@/server/actions/auth";
import { regenerateRecoveryCodesAction, type RecoveryCodesState } from "@/server/actions/admins";
import { INITIAL_FORM_STATE } from "@/lib/form-state";
import { FormMessage, TextField, buttonPrimary } from "@/components/ui/fields";

// Submit through a transition so React does not reset the form when validation fails.
function submitWith(action: (formData: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => action(formData));
  };
}

function AppCodeField({
  error,
  label = "Mã 6 số trong app",
  autoFocus = true,
}: {
  error?: string;
  label?: string;
  autoFocus?: boolean;
}) {
  return (
    <TextField
      label={label}
      name="code"
      inputMode="numeric"
      autoComplete="one-time-code"
      maxLength={6}
      pattern="[0-9 ]*"
      placeholder="123456"
      autoFocus={autoFocus}
      error={error}
    />
  );
}

// Login step 2.
export function TwoFactorVerifyForm({ email, next }: { email: string; next: string }) {
  const [state, formAction, pending] = useActionState(verifyTwoFactorAction, INITIAL_FORM_STATE);
  const [recovery, setRecovery] = useState(false);
  const expired = state.message?.startsWith("Hết thời gian");

  return (
    <form onSubmit={submitWith(formAction)} className="flex flex-col gap-6">
      <input type="hidden" name="next" value={next} />
      <div className="flex flex-col gap-1.5">
        <h1 className="text-xl font-normal">Xác thực 2 lớp</h1>
        <p className="text-[13px] text-muted">
          {recovery
            ? `Nhập một mã dự phòng của ${email}. Mỗi mã chỉ dùng được 1 lần.`
            : `Mở app xác thực trên điện thoại và nhập mã của WheelSpace (${email}).`}
        </p>
      </div>
      {recovery ? (
        <TextField
          key="recovery"
          label="Mã dự phòng"
          name="code"
          autoComplete="off"
          placeholder="abcd-efgh"
          autoFocus
          error={state.fieldErrors?.code}
        />
      ) : (
        <AppCodeField key="app" error={state.fieldErrors?.code} />
      )}
      <FormMessage message={state.message} />
      {expired ? (
        <Link href="/admin/login" className={`${buttonPrimary} min-h-13`}>
          ĐĂNG NHẬP LẠI
        </Link>
      ) : (
        <button type="submit" disabled={pending} className={`${buttonPrimary} min-h-13`}>
          {pending ? "ĐANG KIỂM TRA…" : "XÁC NHẬN"}
        </button>
      )}
      <div className="flex flex-wrap justify-between gap-3 text-[13px]">
        <button type="button" onClick={() => setRecovery((r) => !r)} className="cursor-pointer underline">
          {recovery ? "Dùng mã trong app" : "Mất điện thoại? Dùng mã dự phòng"}
        </button>
        <Link href="/admin/login" className="text-muted underline">
          Đăng nhập tài khoản khác
        </Link>
      </div>
    </form>
  );
}

// Shown once: after setup and after making new codes.
export function RecoveryCodes({ codes, email }: { codes: string[]; email: string }) {
  const [copied, setCopied] = useState(false);
  const text = `WheelSpace — mã dự phòng đăng nhập quản trị (${email})\nMỗi mã dùng được 1 lần.\n\n${codes.join("\n")}\n`;

  function download() {
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "wheelspace-ma-du-phong.txt" });
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div role="status" className="flex flex-col gap-4 border border-success px-5 py-4">
      <p className="text-sm">
        <strong className="font-medium">Mã dự phòng (chỉ hiện 1 lần).</strong> Lưu ở nơi an toàn, ví dụ in ra hoặc lưu trong
        trình quản lý mật khẩu. Mất điện thoại thì dùng một mã để đăng nhập; mỗi mã dùng 1 lần.
      </p>
      <ul className="grid grid-cols-2 gap-x-6 gap-y-1.5 font-mono text-[15px] tracking-wider select-all">
        {codes.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-4 text-[13px]">
        <button
          type="button"
          onClick={() => navigator.clipboard?.writeText(text).then(() => setCopied(true))}
          className="cursor-pointer underline"
        >
          {copied ? "Đã sao chép" : "Sao chép"}
        </button>
        <button type="button" onClick={download} className="cursor-pointer underline">
          Tải file .txt
        </button>
      </div>
    </div>
  );
}

const INITIAL_SETUP: TwoFactorSetupState = {};

// First login: scan, confirm with a first code, then save the recovery codes.
// `signedIn`: rendered again after the session started (see the setup page); only the state can
// still hold the recovery codes.
export function TwoFactorSetupForm({
  email,
  qrSvg,
  secret,
  next,
  signedIn = false,
}: {
  email: string;
  qrSvg: string;
  secret: string;
  next: string;
  signedIn?: boolean;
}) {
  const [state, formAction, pending] = useActionState(confirmTwoFactorSetupAction, INITIAL_SETUP);

  if (signedIn && !state.recoveryCodes) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-xl font-normal">Bảo mật 2 lớp đã bật</h1>
        <Link href="/admin/products" className={`${buttonPrimary} min-h-13`}>
          VÀO TRANG QUẢN TRỊ
        </Link>
      </div>
    );
  }

  if (state.recoveryCodes) {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-xl font-normal">Đã bật bảo mật 2 lớp</h1>
          <p className="text-[13px] text-muted">Từ giờ mỗi lần đăng nhập sẽ hỏi thêm mã trong app.</p>
        </div>
        <RecoveryCodes codes={state.recoveryCodes} email={email} />
        <Link href={state.next ?? "/admin/products"} className={`${buttonPrimary} min-h-13`}>
          TÔI ĐÃ LƯU MÃ, TIẾP TỤC
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submitWith(formAction)} className="flex flex-col gap-6">
      <input type="hidden" name="next" value={next} />
      <div className="flex flex-col gap-1.5">
        <h1 className="text-xl font-normal">Bật bảo mật 2 lớp</h1>
        <p className="text-[13px] text-muted">
          Bắt buộc cho mọi tài khoản quản trị ({email}). Chỉ cần làm một lần, khoảng 1 phút.
        </p>
      </div>
      <ol className="flex flex-col gap-5 text-sm">
        <li className="flex flex-col gap-1">
          <span className="font-medium">1. Cài app xác thực trên điện thoại</span>
          <span className="text-[13px] text-muted">Google Authenticator, Microsoft Authenticator hoặc Authy (miễn phí).</span>
        </li>
        <li className="flex flex-col gap-3">
          <span className="font-medium">2. Trong app, bấm + rồi quét mã QR này</span>
          <div
            role="img"
            aria-label="Mã QR để thêm WheelSpace vào app xác thực"
            className="size-48 self-center bg-white p-2 sm:self-start [&_svg]:size-full"
            dangerouslySetInnerHTML={{ __html: qrSvg }}
          />
          <span className="text-[13px] text-muted">
            Không quét được? Chọn &quot;Nhập khóa thiết lập&quot; và gõ khóa:{" "}
            <code className="bg-ground px-1.5 py-0.5 font-mono text-[13px] tracking-wider text-ink select-all" data-testid="totp-secret">
              {secret}
            </code>
          </span>
        </li>
        <li className="flex flex-col gap-3">
          <span className="font-medium">3. Nhập mã 6 số app vừa hiện</span>
          <AppCodeField label="Mã 6 số" error={state.fieldErrors?.code} />
        </li>
      </ol>
      <FormMessage message={state.message} />
      {state.message?.startsWith("Hết thời gian") ? (
        <Link href="/admin/login" className={`${buttonPrimary} min-h-13`}>
          ĐĂNG NHẬP LẠI
        </Link>
      ) : (
        <button type="submit" disabled={pending} className={`${buttonPrimary} min-h-13`}>
          {pending ? "ĐANG KIỂM TRA…" : "BẬT BẢO MẬT 2 LỚP"}
        </button>
      )}
    </form>
  );
}

const INITIAL_CODES: RecoveryCodesState = {};

// Account page: new set of recovery codes (the old ones stop working).
export function RegenerateRecoveryCodesForm({ email, left }: { email: string; left: number }) {
  const [state, formAction, pending] = useActionState(regenerateRecoveryCodesAction, INITIAL_CODES);

  if (state.recoveryCodes) return <RecoveryCodes codes={state.recoveryCodes} email={email} />;

  return (
    <form onSubmit={submitWith(formAction)} className="flex flex-col gap-5">
      <p className="text-sm">
        Đang bật · còn <strong className="font-medium">{left}</strong> mã dự phòng chưa dùng.
      </p>
      <p className="text-[13px] text-muted">
        Tạo bộ mã dự phòng mới khi đã dùng gần hết hoặc nghi bị lộ. Bộ mã cũ sẽ hết hiệu lực. Mất điện thoại thì nhờ chủ shop
        đặt lại bảo mật 2 lớp.
      </p>
      <AppCodeField error={state.fieldErrors?.code} autoFocus={false} />
      <FormMessage ok={state.ok} message={state.message} />
      <button type="submit" disabled={pending} className={`${buttonPrimary} self-start`}>
        {pending ? "Đang tạo…" : "Tạo mã dự phòng mới"}
      </button>
    </form>
  );
}
