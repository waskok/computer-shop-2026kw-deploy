const ALLOWED_EXACT_PATHS = new Set([
  '/',
  '/basket',
  '/order-history',
  '/about',
  '/product-list',
  '/catalog',
]);

const ALLOWED_PREFIXES = ['/product-list/', '/catalog/'] as const;

/**
 * Ogranicza ścieżkę powrotu po logowaniu wyłącznie do znanych tras aplikacji
 * (ochrona przed open-redirect typu //evil.com lub https://evil.com).
 */
export function sanitizeCallbackPath(
  rawPath: string | null | undefined,
  fallback = '/basket'
): string {
  if (!rawPath || typeof rawPath !== 'string') {
    return fallback;
  }

  const trimmed = rawPath.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return fallback;
  }

  const [pathname] = trimmed.split(/[?#]/, 1);
  if (!pathname) {
    return fallback;
  }

  if (
    ALLOWED_EXACT_PATHS.has(pathname) ||
    ALLOWED_PREFIXES.some((prefix) => pathname.startsWith(prefix))
  ) {
    return trimmed;
  }

  return fallback;
}