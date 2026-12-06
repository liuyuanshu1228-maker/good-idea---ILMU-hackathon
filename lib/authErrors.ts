// P1 login: turn Supabase Auth answers into a short code the account screen shows in en / ms / zh.
// Plain function so it can be tested without Supabase. Codes: https://supabase.com/docs/guides/auth/debugging/error-codes

export type AuthResult =
  | "ok" // signed in
  | "checkEmail" // account made, but the Supabase project still asks for email confirmation
  | "wrongPassword"
  | "taken" // that email already has an account
  | "weakPassword"
  | "badEmail"
  | "notConfirmed" // signed up earlier but never tapped the confirmation email
  | "tooMany" // rate limit
  | "error"; // network or anything else

export const MIN_PASSWORD = 6; // Supabase's default minimum

export function checkInput(email: string, password: string): AuthResult | null {
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) return "badEmail";
  if (password.length < MIN_PASSWORD) return "weakPassword";
  return null;
}

export function authErrorCode(err: { code?: string; message?: string; status?: number } | null | undefined): AuthResult {
  if (!err) return "ok";
  const code = err.code ?? "";
  const msg = (err.message ?? "").toLowerCase();
  if (code === "invalid_credentials" || msg.includes("invalid login credentials")) return "wrongPassword";
  if (code === "user_already_exists" || code === "email_exists" || msg.includes("already registered")) return "taken";
  if (code === "weak_password" || msg.includes("password should")) return "weakPassword";
  if (code === "email_address_invalid" || code === "validation_failed") return "badEmail";
  if (code === "email_not_confirmed" || msg.includes("email not confirmed")) return "notConfirmed";
  if (code.startsWith("over_") || err.status === 429) return "tooMany";
  return "error";
}
