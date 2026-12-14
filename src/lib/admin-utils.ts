/**
 * Admin Authentication Utilities
 * 
 * This module provides documentation and utility functions related to admin authentication.
 * The system uses Firebase Custom Claims for admin authorization.
 */

import firebaseAdmin from '@/lib/firebase-admin';
import logger from '@/utils/logger';

/**
 * How to check for admin authorization:
 * 
 * 1. In client components:
 *    ```tsx
 *    import { useAuth } from '@/context/AuthContext';
 *    
 *    function AdminComponent() {
 *      const { isAdmin } = useAuth();
 *      
 *      if (!isAdmin) {
 *        return <AccessDenied />;
 *      }
 *      
 *      return <AdminContent />;
 *    }
 *    ```
 * 
 * 2. In API routes:
 *    ```ts
 *    import { NextRequest, NextResponse } from 'next/server';
 *    import firebaseAdmin from '@/lib/firebase-admin';
 *    
 *    export async function GET(request: NextRequest) {
 *      // Get token from Authorization header
 *      const token = request.headers.get('authorization')?.split('Bearer ')[1];
 *      if (!token) {
 *        return NextResponse.json({ error: 'No token provided' }, { status: 401 });
 *      }
 *      
 *      // Verify the token and check admin status
 *      const decodedToken = await firebaseAdmin.verifyAuthToken(token);
 *      if (decodedToken.isAdmin !== true) {
 *        return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
 *      }
 *      
 *      // Admin-only code here
 *    }
 *    ```
 */ 

/**
 * Checks if a user is an admin based on the Firebase custom claims
 * This replaces the hardcoded admin list approach with the recommended custom claims approach
 * 
 * @deprecated Use decodedToken.isAdmin check instead for new code
 * @param email The email to check for admin status
 * @returns A boolean indicating if the email corresponds to an admin user
 */
export const isEmailInAdminList = async (email: string): Promise<boolean> => {
  if (!email) return false;
  
  try {
    // Get the user by email
    const user = await firebaseAdmin.auth.getUserByEmail(email);
    
    // Check the custom claims for isAdmin: true
    const customClaims = user.customClaims || {};
    return customClaims.isAdmin === true;
  } catch (error) {
    logger.error(`Error checking admin status for ${email}`, error as Error, undefined, email, '/lib/admin-utils.ts');
    return false;
  }
}; 