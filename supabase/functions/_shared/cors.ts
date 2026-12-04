/** Production + local origins. Merged with ALLOWED_ORIGINS so stale .com secrets cannot block .org. */
const DEFAULT_ORIGINS = [
  "https://www.wya254.org",
  "https://wya254.org",
  "https://admin.wya254.org",
  "http://localhost:8080",
  "http://localhost:5173",
  "http://127.0.0.1:8080",
  "http://127.0.0.1:5173",
];

export function listAllowedOrigins(): string[] {
  const fromEnv = (Deno.env.get("ALLOWED_ORIGINS") ?? "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
  return [...new Set([...fromEnv, ...DEFAULT_ORIGINS])];
}

export function getAllowedOrigin(requestOrigin: string | null): string | null {
  const allowed = listAllowedOrigins();
  if (allowed.length === 0) return null;
  if (requestOrigin && allowed.includes(requestOrigin)) return requestOrigin;
  return allowed.find((o) => o.includes("wya254.org")) ?? allowed[0] ?? null;
}

export type CorsHeaderOptions = {
  allowHeaders?: string;
  allowMethods?: string;
};

export function corsHeadersFor(
  origin: string | null,
  options: CorsHeaderOptions = {},
): Record<string, string> {
  return {
    ...(origin ? { "Access-Control-Allow-Origin": origin } : {}),
    "Access-Control-Allow-Headers":
      options.allowHeaders ??
      "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": options.allowMethods ?? "POST, OPTIONS",
  };
}