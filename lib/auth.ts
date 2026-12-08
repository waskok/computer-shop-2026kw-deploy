import 'server-only';
import { betterAuth } from 'better-auth';
import { nextCookies } from 'better-auth/next-js';
import { prismaAdapter } from '@better-auth/prisma-adapter';
import { createSharedAuthOptions } from './auth-config';
import { getPrisma } from './prisma';

function createAuthInstance() {
  return betterAuth({
    ...createSharedAuthOptions(),
    database: prismaAdapter(getPrisma(), {
      provider: 'postgresql',
    }),
    plugins: [nextCookies()],
  });
}

export type AppAuth = ReturnType<typeof createAuthInstance>;

const globalForAuth = globalThis as unknown as {
  betterAuth?: AppAuth;
};

export function getAuth(): AppAuth {
  if (globalForAuth.betterAuth) {
    return globalForAuth.betterAuth;
  }

  const instance = createAuthInstance();
  globalForAuth.betterAuth = instance;
  return instance;
}

export const auth: Pick<AppAuth, 'handler' | 'api'> = {
  handler: (request: Request) => getAuth().handler(request),
  get api() {
    return getAuth().api;
  },
};