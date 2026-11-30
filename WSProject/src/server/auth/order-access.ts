import "server-only";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { sessionSecret } from "../env";
import { signToken, verifyToken } from "./token";

// Remembers the orders this browser placed, in a signed cookie, so the "order placed" page can
// show one without asking for the phone again — and nobody can open it just by guessing a code.
const COOKIE = "ws_recent_orders";
const MAX_AGE_SECONDS = 30 * 24 * 60 * 60;
const MAX_CODES = 10;

type Payload = { kind: "orders"; codes: string[] };

async function readCodes(): Promise<string[]> {
  const token = (await cookies()).get(COOKIE)?.value;
  // Token expiry is checked against the current time, so this must run at request time only.
  await connection();
  const payload = token ? verifyToken<Payload>(token, sessionSecret()) : null;
  return payload?.kind === "orders" && Array.isArray(payload.codes) ? payload.codes : [];
}

export async function rememberOrder(code: string): Promise<void> {
  const codes = [code, ...(await readCodes()).filter((c) => c !== code)].slice(0, MAX_CODES);
  (await cookies()).set(COOKIE, signToken<Payload>({ kind: "orders", codes }, MAX_AGE_SECONDS, sessionSecret()), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function canViewOrder(code: string): Promise<boolean> {
  return (await readCodes()).includes(code);
}
