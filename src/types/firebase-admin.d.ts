import { Auth, DecodedIdToken } from 'firebase-admin/auth';
import { Firestore } from 'firebase-admin/firestore';

declare module '@/lib/firebase-admin' {
  export const auth: Auth;
  export const db: Firestore;
  
  export function createSessionCookie(idToken: string, expiresIn?: number): Promise<string>;
  export function verifySessionCookie(sessionCookie: string): Promise<DecodedIdToken>;
  export function listCollections(): Promise<Array<{id: string; path: string}>>;
  export function verifyAuthToken(token?: string): Promise<DecodedIdToken>;
} 