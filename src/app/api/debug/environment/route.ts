import { NextResponse } from 'next/server';

// Function to safely check module existence
function checkModule(moduleName: string): { exists: boolean; error?: string } {
  try {
    // Using require.resolve doesn't actually load the module
    require.resolve(moduleName);
    return { exists: true };
  } catch (error) {
    return { 
      exists: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}

// Function to safely get environment variables
function getEnvVar(name: string): { defined: boolean; value?: string } {
  const value = process.env[name];
  if (value === undefined) {
    return { defined: false };
  }
  // For sensitive environment variables, don't return actual value
  const isSensitive = name.includes('KEY') || name.includes('SECRET') || name.includes('PASSWORD');
  return { 
    defined: true, 
    value: isSensitive ? `[REDACTED] Length: ${value.length}` : value 
  };
}

export async function GET() {
  // Collect diagnostics about environment and modules
  const diagnostics = {
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    nodeVersion: process.version,
    modules: {
      firebase: checkModule('firebase/app'),
      firebaseAdmin: checkModule('firebase-admin'),
      next: checkModule('next'),
      react: checkModule('react'),
    },
    environmentVariables: {
      // Firebase client
      NEXT_PUBLIC_FIREBASE_API_KEY: getEnvVar('NEXT_PUBLIC_FIREBASE_API_KEY'),
      NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: getEnvVar('NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN'),
      NEXT_PUBLIC_FIREBASE_PROJECT_ID: getEnvVar('NEXT_PUBLIC_FIREBASE_PROJECT_ID'),
      
      // Firebase admin
      FIREBASE_PRIVATE_KEY: getEnvVar('FIREBASE_PRIVATE_KEY'),
      FIREBASE_CLIENT_EMAIL: getEnvVar('FIREBASE_CLIENT_EMAIL'),
      
      // Next.js
      NEXT_PUBLIC_URL: getEnvVar('NEXT_PUBLIC_URL'),
      VERCEL_ENV: getEnvVar('VERCEL_ENV'),
      VERCEL_URL: getEnvVar('VERCEL_URL'),
    }
  };
  
  // Log the diagnostics on the server
  console.log('[SERVER] Environment diagnostics:', JSON.stringify(diagnostics, null, 2));
  
  // Return the diagnostics
  return NextResponse.json(diagnostics);
} 