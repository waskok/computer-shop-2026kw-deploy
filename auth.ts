import 'dotenv/config';
import { betterAuth } from 'better-auth';
import { createSharedAuthOptions } from './lib/auth-config';

export const auth = betterAuth(createSharedAuthOptions());