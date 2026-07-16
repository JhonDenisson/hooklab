const SENSITIVE_PATTERN = /^(authorization|proxy-authorization|cookie|set-cookie|x-api-key|api-key|token|secret|x-auth-token)$/i;

export function isSensitiveHeader(name: string): boolean {
  return SENSITIVE_PATTERN.test(name.trim());
}

export function maskSecret(value: string): string {
  if (!value) return "••••••••";
  if (value.length <= 8) return "••••••••";
  return `${value.slice(0, 3)}••••••${value.slice(-3)}`;
}

export function maskSensitiveHeaders(headers: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(headers).map(([name, value]) => [name, isSensitiveHeader(name) ? maskSecret(value) : value]),
  );
}

export function stripSensitiveHeaders(headers: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(headers).filter(([name]) => !isSensitiveHeader(name)));
}
