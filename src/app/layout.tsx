import { Inter } from 'next/font/google';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from '@/context/AuthContext';
import { EmotionsProvider } from '@/context/EmotionsContext';
import { OnboardingProvider } from '@/context/OnboardingContext';
import { LoadingProvider } from '@/context/LoadingContext';
import { ThemeProvider } from '@/context/ThemeContext';
import ErrorBoundary from '@/components/layout/ErrorBoundary';
import GlobalErrorFallback from '@/components/layout/GlobalErrorFallback';
import AuthLoadingOverlay from '@/components/auth/AuthLoadingOverlay';
import ProvidersWrapper from '@/components/providers/ProvidersWrapper';
import './globals.css';
import { Metadata } from 'next';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/next';
import GoogleAnalytics from '@/components/analytics/GoogleAnalytics';

// Import diagnostics components
// [2025-01-05] Removed DiagnosticsWrapper import since diagnostics system was removed
import TourNavHighlight from '@/components/onboarding/TourNavHighlight';
import NotificationAutoInit from '@/components/notifications/NotificationAutoInit';

// [2024-06-09] Added diagnostic logging to help identify rendering issues
console.log('[LAYOUT] RootLayout loading - import phase complete');

try {
  // Check if all imported components are defined
  console.log('[LAYOUT] Component checks:', {
    AuthProvider: typeof AuthProvider === 'function',
    EmotionsProvider: typeof EmotionsProvider === 'function',
    OnboardingProvider: typeof OnboardingProvider === 'function',
    LoadingProvider: typeof LoadingProvider === 'function',
    ThemeProvider: typeof ThemeProvider === 'function',
    ErrorBoundary: typeof ErrorBoundary === 'function',
    GlobalErrorFallback: typeof GlobalErrorFallback === 'function',
    Toaster: typeof Toaster === 'function',
    ProvidersWrapper: typeof ProvidersWrapper === 'function'
  });
} catch (error) {
  console.error('[LAYOUT] Error during module check:', error);
}

const inter = Inter({ subsets: ['latin'] });

// Add version to bust browser cache
const version = '20250408_1400';

// [2024-06-10] Added to fix Vercel build errors with context providers during static build
export const dynamic = 'force-dynamic';

// [2024-06-11] Added to explicitly tell Next.js not to statically optimize the not-found page
export const generateStaticParams = () => {
  return [];
};

export const metadata: Metadata = {
  title: 'Emotionally Empowered',
  description: 'Track and understand your emotional journey',
  icons: {
    icon: '/favicon.png',
    shortcut: '/favicon.ico',
  },
  viewport: 'width=device-width, initial-scale=1, maximum-scale=1',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Emotionally Empowered',
  },
  themeColor: '#8B5CF6',
  other: {
    'apple-mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-status-bar-style': 'default',
    'apple-mobile-web-app-title': 'Emotionally Empowered',
    'mobile-web-app-capable': 'yes',
    'msapplication-TileColor': '#8B5CF6',
    'msapplication-config': 'none'
  }
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  console.log('[LAYOUT] RootLayout rendering');
  
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
        
        {/* PWA Manifest */}
        <link rel="manifest" href="/manifest.json" />
        
        {/* Icons */}
        <link rel="icon" href={`/favicon.png?v=${version}`} />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="apple-touch-icon" href={`/ee-logo-120.png?v=${version}`} />
        <link rel="apple-touch-icon" sizes="152x152" href={`/ee-logo-152.png?v=${version}`} />
        <link rel="apple-touch-icon" sizes="180x180" href={`/ee-logo-180.png?v=${version}`} />
        <link rel="apple-touch-icon" sizes="167x167" href={`/ee-logo-167.png?v=${version}`} />
        
        {/* PWA Meta Tags */}
        <meta name="application-name" content="Emotionally Empowered" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Emotionally Empowered" />
        <meta name="format-detection" content="telephone=no" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="theme-color" content="#8B5CF6" />
        
        {/* iOS Splash Screens */}
        <link rel="apple-touch-startup-image" href="/ee-logo-180.png" />
        
        <GoogleAnalytics />
      </head>
      <body className={`${inter.className} theme-transition`}>
        <ErrorBoundary fallback={<GlobalErrorFallback />}>
          <ThemeProvider>
            <AuthProvider>
              <LoadingProvider>
                <EmotionsProvider>
                  <ProvidersWrapper>
                    <OnboardingProvider>
                      {/* [2025-01-05] Removed DiagnosticsWrapper since diagnostics system was removed */}
                      <TourNavHighlight />
                      <NotificationAutoInit />
                      {children}
                      <Toaster />
                      <AuthLoadingOverlay />
                      <Analytics />
                      <SpeedInsights />
                    </OnboardingProvider>
                  </ProvidersWrapper>
                </EmotionsProvider>
              </LoadingProvider>
            </AuthProvider>
          </ThemeProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
