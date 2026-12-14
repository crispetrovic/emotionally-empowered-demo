# Google Analytics Integration

This document explains how to set up and use Google Analytics for the Emotionally Empowered application.

## Setup Instructions

1. **Get a Google Analytics Measurement ID**:
   - Go to [Google Analytics](https://analytics.google.com/) and sign in with your Google account
   - Create a new property for your application
   - Set up a web data stream for your site
   - Copy the Measurement ID (format: G-XXXXXXXXXX)

2. **Add the Measurement ID to your environment variables**:
   - Create or edit your `.env.local` file (this file is gitignored)
   - Add the following line:
     ```
     NEXT_PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXXXX
     ```
   - Replace `G-XXXXXXXXXX` with your actual Measurement ID

3. **Deploy your application**:
   - The Google Analytics integration is now complete
   - Data will automatically be sent to Google Analytics when users visit your site

## Implementation Details

The Google Analytics integration consists of two main parts:

1. **`GoogleAnalytics.tsx` component**:
   - Located at `src/components/analytics/GoogleAnalytics.tsx`
   - Uses `next/script` to load the Google Analytics script
   - Tracks page views automatically when users navigate between pages

2. **Layout integration**:
   - The `GoogleAnalytics` component is included in the main layout file (`src/app/layout.tsx`)
   - This ensures analytics are loaded on every page of the application

## Testing Analytics

To verify that analytics are working:

1. Open your deployed site in incognito/private browsing mode
2. Navigate to a few different pages
3. Check the Real-time reports in Google Analytics dashboard
4. You should see your activity appearing in the reports

## Debugging

If analytics are not working:

1. Check that the `NEXT_PUBLIC_GA_MEASUREMENT_ID` is correctly set in your environment
2. Verify that your ad blocker is not blocking Google Analytics scripts
3. Inspect the browser console for any JavaScript errors
4. Make sure the Google Analytics property is properly configured to collect data

## Privacy Considerations

To ensure GDPR compliance:

1. Update your privacy policy to disclose the use of Google Analytics
2. Consider implementing a cookie consent banner
3. Configure Google Analytics to anonymize IP addresses
4. Set appropriate data retention periods in your Google Analytics settings

## Additional Tracking

You can add custom event tracking by using the global `gtag` function:

```javascript
// Track a button click
window.gtag('event', 'button_click', {
  event_category: 'engagement',
  event_label: 'sign_up_button',
});
```

This document will be updated as needed with any changes to the analytics integration. 