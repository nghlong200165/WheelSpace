// Password strength (decision 2026-12-07). Runs in the browser for the meter and on the server
// to refuse weak passwords. No forced character classes: a long phrase is the easiest strong password.

export type StrengthLevel = 0 | 1 | 2 | 3;
export const STRENGTH_LABELS: Record<StrengthLevel, string> = { 0: "YẾU", 1: "TRUNG BÌNH", 2: "KHÁ", 3: "MẠNH" };

// Most used passwords, plus Vietnamese favourites and the shop's own words. Compared after
// lowercasing and dropping trailing digits/symbols, so "Matkhau@2026" counts as "matkhau".
const COMMON = new Set([
  "password", "passw0rd", "pass", "admin", "administrator", "root", "user", "guest", "login", "welcome", "letmein",
  "qwerty", "qwertyuiop", "asdfgh", "asdfghjkl", "zxcvbnm", "abc", "abcd", "abcdef", "abcdefgh", "iloveyou",
  "monkey", "dragon", "master", "sunshine", "princess", "football", "baseball", "superman", "batman", "shadow",
  "trustno", "hello", "freedom", "whatever", "starwars", "secret", "changeme", "default", "test", "demo",
  "matkhau", "mk", "anhyeuem", "emyeuanh", "yeuem", "yeuanh", "iloveu", "vietnam", "hanoi", "saigon",
  "hochiminh", "chucmung", "xinchao", "tamviet", "toilaai", "conmeo", "concho",
  "wheelspace", "wheel", "space", "minigt", "mini", "diecast", "shop", "cuahang", "khachhang",
]);

const ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm", "1234567890", "0987654321", "abcdefghijklmnopqrstuvwxyz"];

// "Nguyễn Văn Đức" -> "nguyenvanduc"
function plain(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function isRun(pw: string): boolean {
  const lower = pw.toLowerCase();
  if (ROWS.some((row) => row.includes(lower) || [...row].reverse().join("").includes(lower))) return true;
  // Same short unit repeated: "aaaaaaaa", "12121212", "abcabcabc".
  return /^(.{1,4})\1+$/.test(lower);
}

// Name words, phone and email name the person typing; any of them inside the password is guessable.
function personalWords(personal: (string | null | undefined)[]): string[] {
  const words = new Set<string>();
  for (const item of personal) {
    if (!item) continue;
    const value = item.includes("@") ? item.split("@")[0] : item;
    const digits = value.replace(/\D/g, "");
    if (digits.length >= 6) {
      words.add(digits);
      words.add(digits.slice(-6));
    }
    for (const part of value.split(/[\s._+-]+/)) {
      const p = plain(part);
      if (p.length >= 4 && !/^\d+$/.test(p)) words.add(p);
    }
    const whole = plain(value);
    if (whole.length >= 4 && !/^\d+$/.test(whole)) words.add(whole);
  }
  return [...words];
}

// Guessable no matter how long: common words, runs, the person's own details.
function patternProblem(pw: string, personal: (string | null | undefined)[]): string | null {
  const p = plain(pw);
  const base = pw.toLowerCase().replace(/[^a-z]+$/, "").replace(/^[^a-z]+/, "");
  if (COMMON.has(p) || COMMON.has(base) || COMMON.has(plain(base))) return "Mật khẩu này quá phổ biến, rất dễ bị đoán.";
  // A letter or two stuck on a run does not help: "12345678a", "aa12345678".
  const core = pw.replace(/^[a-z]{1,2}|[a-z]{1,2}$/gi, "");
  if (isRun(pw) || (core.length >= 6 && isRun(core))) return "Không dùng dãy liên tiếp hoặc ký tự lặp lại (12345678, aaaaaaaa, qwerty…).";
  if (/^\d+$/.test(pw) && pw.length < 12) return "Mật khẩu chỉ có số rất dễ đoán. Thêm vài chữ cái.";
  if (personalWords(personal).some((w) => p.includes(w))) {
    return "Không dùng tên, số điện thoại hoặc email của bạn trong mật khẩu.";
  }
  return null;
}

// New passwords must reach "Khá" (decision 2026-12-07): below that they are refused too.
const MIN_BITS = 45;
const TOO_WEAK = "Chưa đủ mạnh, cần đạt mức Khá. Thêm vài ký tự hoặc thêm một từ nữa.";

// Why the password is refused, or null when it may be used.
export function passwordProblem(pw: string, personal: (string | null | undefined)[] = []): string | null {
  if (!pw) return null;
  return patternProblem(pw, personal) ?? (bits(pw) < MIN_BITS ? TOO_WEAK : null);
}

// Rough guessing cost: length × size of the character pool used.
function bits(pw: string): number {
  let pool = 0;
  if (/[a-z]/.test(pw)) pool += 26;
  if (/[A-Z]/.test(pw)) pool += 26;
  if (/\d/.test(pw)) pool += 10;
  if (/[^\w\s]|_|\s/.test(pw.replace(/[^\x00-\x7f]/g, ""))) pool += 33;
  if (/[^\x00-\x7f]/.test(pw)) pool += 50;
  // A character repeating the one before adds little.
  const length = [...pw].reduce((n, ch, i, all) => n + (i > 0 && ch === all[i - 1] ? 0.3 : 1), 0);
  return length * Math.log2(Math.max(pool, 2));
}

export function passwordStrength(
  pw: string,
  personal: (string | null | undefined)[] = [],
  minLength = 8,
): { level: StrengthLevel; tip: string } {
  if (pw.length < minLength) return { level: 0, tip: `Cần tối thiểu ${minLength} ký tự.` };
  const problem = patternProblem(pw, personal);
  if (problem) return { level: 0, tip: problem };
  const b = bits(pw);
  if (b < MIN_BITS) return { level: 1, tip: TOO_WEAK };
  if (b < 65) return { level: 2, tip: "Ổn. Dài hơn chút nữa sẽ an toàn hơn." };
  return { level: 3, tip: "Mật khẩu mạnh." };
}
