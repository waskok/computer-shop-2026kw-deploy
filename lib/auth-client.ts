'use client';

import { createAuthClient } from 'better-auth/react';
import { sanitizeCallbackPath } from './auth-paths';

export const authClient = createAuthClient();

export async function signInWithGitHub(callbackPath = '/basket') {
  const safeCallbackURL = sanitizeCallbackPath(callbackPath, '/basket');
  return authClient.signIn.social({
    provider: 'github',
    callbackURL: safeCallbackURL,
  });
}

export async function signOutUser() {
  return authClient.signOut();
}

export async function revokeAllUserSessions() {
  const revoked = await authClient.revokeSessions();
  if (revoked?.error) {
    return revoked;
  }
  await authClient.signOut().catch(() => undefined);
  return revoked;
}