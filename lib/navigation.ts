export type NavAriaCurrent = 'page' | 'true' | undefined;

export function getNavAriaCurrent(
  pathname: string,
  href: string
): NavAriaCurrent {
  if (href === '/') {
    return pathname === '/' ? 'page' : undefined;
  }

  if (pathname === href) {
    return 'page';
  }

  if (pathname.startsWith(`${href}/`)) {
    return 'true';
  }

  return undefined;
}