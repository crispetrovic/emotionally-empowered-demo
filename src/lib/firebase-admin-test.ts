// Test file to verify firebase-admin exports
import { auth, db, createSessionCookie, verifySessionCookie } from '@/lib/firebase-admin';

console.log('Firebase Admin Exports Test:');
console.log('- auth:', typeof auth);
console.log('- db:', typeof db);
console.log('- createSessionCookie:', typeof createSessionCookie);
console.log('- verifySessionCookie:', typeof verifySessionCookie);

// Export a dummy function for TypeScript to recognize this as a module
export function testFirebaseAdminExports() {
  return {
    auth,
    db,
    createSessionCookie,
    verifySessionCookie
  };
} 