/** Only same-origin paths may be used as a post-sign-in destination (no schemes, hosts, or protocol-relative URLs). */
export function safeReturnTo(value: string | null | undefined, fallback = "/student"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\") || /[\u0000-\u001f]/.test(value)) return fallback;
  return value;
}
