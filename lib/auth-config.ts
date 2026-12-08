import type { BetterAuthOptions } from 'better-auth';

export interface AuthEnvConfig {
  secret: string;
  baseURL: string;
  origin: string;
  githubClientId: string;
  githubClientSecret: string;
}

function readRequiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(
      `Brak wymaganej zmiennej środowiskowej ${name}. Uzupełnij ją w pliku .env zgodnie z .env.example.`
    );
  }
  return value;
}

export function getAuthEnvConfig(): AuthEnvConfig {
  const secret = readRequiredEnv('BETTER_AUTH_SECRET');
  if (secret.length < 32) {
    throw new Error(
      'Zmienna środowiskowa BETTER_AUTH_SECRET musi mieć co najmniej 32 znaki.'
    );
  }

  const baseURL = readRequiredEnv('BETTER_AUTH_URL');
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(baseURL);
  } catch {
    throw new Error(
      `Zmienna BETTER_AUTH_URL musi być poprawnym adresem URL (otrzymano: "${baseURL}").`
    );
  }

  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    throw new Error(
      `Zmienna BETTER_AUTH_URL musi używać protokołu http lub https (otrzymano: "${parsedUrl.protocol}").`
    );
  }

  const githubClientId = readRequiredEnv('GITHUB_CLIENT_ID');
  const githubClientSecret = readRequiredEnv('GITHUB_CLIENT_SECRET');

  return {
    secret,
    baseURL,
    origin: parsedUrl.origin,
    githubClientId,
    githubClientSecret,
  };
}

export function createSharedAuthOptions(): Omit<
  BetterAuthOptions,
  'database' | 'plugins'
> {
  const env = getAuthEnvConfig();

  return {
    secret: env.secret,
    baseURL: env.baseURL,
    trustedOrigins: [env.origin],
    session: {
      cookieCache: {
        enabled: false,
      },
    },
    socialProviders: {
      github: {
        clientId: env.githubClientId,
        clientSecret: env.githubClientSecret,
        disableDefaultScope: true,
        scope: ['read:user', 'user:email'],
      },
    },
  };
}