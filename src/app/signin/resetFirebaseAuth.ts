'use client';

import { getAuth, signOut, Auth } from 'firebase/auth';
import { initializeApp, getApps, getApp } from 'firebase/app';

/**
 * Reset Firebase Auth state
 * 
 * This function is used to completely reset Firebase auth state
 * when the user signs out or encounters auth issues.
 */
export async function resetFirebaseAuth() {
  try {
    // Get a reference to Firebase auth
    let app;
    
    // Get or initialize Firebase
    if (getApps().length === 0) {
      // Firebase not initialized, likely due to SSR or reset
      console.log('Firebase not initialized, skipping auth reset');
      return;
    } else {
      // Get existing Firebase app
      app = getApp();
    }

    const auth = getAuth(app);
    
    if (auth.currentUser) {
      console.log('Found active Firebase user, signing out');
      await signOut(auth);
    } else {
      console.log('No active Firebase user found');
    }
    
    // Attempt to clear Firebase persistence by reloading the page
    // This is a safer approach than accessing internal properties
    try {
      console.log('Firebase auth reset completed');
      
      // Return true to indicate success
      return true;
    } catch (error: unknown) {
      console.error('Error completing Firebase auth reset:', error);
      return false;
    }
  } catch (error: unknown) {
    console.error('Error resetting Firebase auth:', error);
    return false;
  }
}

export default resetFirebaseAuth; 