const SENSITIVE_PATTERNS: ReadonlyArray<readonly [RegExp, string]> = [
  [/postgres(?:ql)?:\/\/[^\s'"]+/gi, 'postgresql://[REDACTED]'],
  [/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, 'Bearer [REDACTED]'],
  [/\b(?:gho|ghp|ghu|ghs|ghr)_[A-Za-z0-9_]+\b/g, '[REDACTED_TOKEN]'],
  [/\bgithub_pat_[A-Za-z0-9_]+\b/g, '[REDACTED_TOKEN]'],
  [
    /((?:__Secure-)?better-auth\.session_token|cookie|set-cookie|password|passwd|secret|client_secret|access_token|refresh_token|id_token|token)\s*([:=])\s*[^\s;,&"']+/gi,
    '$1$2[REDACTED]',
  ],
];

export function redactSensitiveText(raw: string): string {
  let result = raw;
  for (const [pattern, replacement] of SENSITIVE_PATTERNS) {
    result = result.replace(pattern, replacement);
  }
  return result;
}

export function formatSafeServerError(operation: string, error: unknown): string {
  const errObj =
    typeof error === 'object' && error !== null
      ? (error as { name?: unknown; code?: unknown; message?: unknown })
      : null;

  const name = typeof errObj?.name === 'string' ? errObj.name : 'Error';
  const code = typeof errObj?.code === 'string' ? errObj.code : undefined;
  const rawMessage =
    typeof errObj?.message === 'string'
      ? errObj.message.split(/\r?\n/, 1)[0] ?? ''
      : typeof error === 'string'
        ? error
        : 'Unexpected server error';

  const message = redactSensitiveText(rawMessage).slice(0, 240);

  return JSON.stringify({
    level: 'error',
    operation,
    name,
    ...(code ? { code } : {}),
    message,
  });
}

export function logServerError(operation: string, error: unknown): void {
  console.error(formatSafeServerError(operation, error));
}