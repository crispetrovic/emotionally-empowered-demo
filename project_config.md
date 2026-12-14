# Emotionally Empowered Project Configuration

> **Note**: For development guidelines, coding standards, and AI instructions, see `.cursor/rules/rules.mdc`

## Table of Contents
1. [Architecture Overview](#architecture-overview)
2. [Environment Configuration](#environment-configuration)
3. [Firebase Configuration](#firebase-configuration)
4. [Stripe Integration](#stripe-integration)
5. [Theme Management](#theme-management)
6. [Logging Policy](#logging-policy)
7. [Testing Strategy](#testing-strategy)

## Architecture Overview

### Technology Stack
- **Framework**: Next.js 14.x with App Router
- **Language**: TypeScript
- **UI**: React with Tailwind CSS
- **State Management**: React Context API
- **Authentication**: Firebase Authentication
- **Database**: Firestore (Firebase)
- **Testing**: Jest and React Testing Library
- **Deployment**: Vercel

### Application Structure
```
emotionally-empowered-nextjs/
├── public/                  # Static assets
├── src/                     # Application source code
│   ├── app/                 # Next.js App Router pages and API routes
│   │   ├── api/             # API routes (serverless functions)
│   │   ├── chart/           # Chart visualization pages
│   │   ├── empowerment-plan/# Empowerment planning feature
│   │   ├── history/         # Entry history and search
│   │   ├── home/            # Dashboard/home page
│   │   ├── make-entry/      # Entry creation pages
│   │   ├── not-found.tsx    # Custom 404 page
│   │   ├── positive-affirmation/ # Positive affirmation pages
│   │   ├── resources/       # Resources and educational content
│   │   ├── signin/          # Authentication pages
│   │   ├── signup/          # User registration
│   │   └── tools/           # User tools pages
│   ├── components/          # Reusable UI components
│   ├── context/             # React Context providers
│   ├── hooks/               # Custom React hooks
│   ├── lib/                 # Library code and service integrations
│   ├── types/               # TypeScript type definitions
│   ├── utils/               # Utility functions
│   └── __tests__/           # Test files
```

## Environment Configuration

### Environment Variables
The application uses environment-specific configuration for different services:

1. **Base Environment**
```
NEXT_PUBLIC_APP_ENV=local|dev|production
```

2. **Firebase Configuration**
```
# Firebase Client SDK
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_auth_domain
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_storage_bucket
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id

# Firebase Admin SDK
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_CLIENT_EMAIL=your_client_email
FIREBASE_PRIVATE_KEY=your_private_key
FIREBASE_CERT_URL=your_cert_url
```

3. **Stripe Configuration**
```
# Stripe price IDs for different environments
NEXT_PUBLIC_STRIPE_PRICE_ID_LOCAL=price_xxxxx
NEXT_PUBLIC_STRIPE_PRICE_ID_DEV=price_xxxxx
NEXT_PUBLIC_STRIPE_PRICE_ID_PROD=price_xxxxx

# Stripe API secret keys
STRIPE_SECRET_KEY_LOCAL=sk_test_xxxxx
STRIPE_SECRET_KEY_DEV=sk_test_xxxxx
STRIPE_SECRET_KEY_PROD=sk_live_xxxxx

# Stripe webhook secrets
STRIPE_WEBHOOK_SECRET_LOCAL=whsec_xxxxx
STRIPE_WEBHOOK_SECRET_DEV=whsec_xxxxx
STRIPE_WEBHOOK_SECRET_PROD=whsec_xxxxx

# Stripe publishable keys
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_LOCAL=pk_test_xxxxx
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_DEV=pk_test_xxxxx
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_PROD=pk_live_xxxxx
```

## Firebase Configuration

### Collection Structure
- `users` - User documents and their subcollections
- `userChallenges` - User challenge documents
- `userSettings` - User settings documents
- `entries` - Global entries collection
- `emotions` - Emotions data
- `lessons` - Lesson content
- `vibes` - Vibe data

### User Document Structure
Each user document (`users/{uid}`) contains:
- Profile information (email, displayName)
- Subscription data
- Lesson progress
- Settings and preferences
- Timestamps and counters

### User Subcollections
Under each user document:
- `entries` - User's journal entries
- `checkout_sessions` - Stripe checkout sessions
- `subscriptions` - Subscription history

## Stripe Integration

### Configuration by Environment

1. **Local Development**
- Set up `.env.local` with local environment variables
- Use test API keys and webhook secrets
- Configure local webhook forwarding (e.g., using ngrok)

2. **Development Environment**
- Configure in Vercel project settings
- Use test API keys and webhook secrets
- Set up webhook endpoints in Stripe dashboard

3. **Production Environment**
- Configure in Vercel project settings
- Use live API keys and webhook secrets
- Set up production webhook endpoints

## Theme Management

### Color Scheme

#### Light Mode
- Background: white/gray-50 (`#FFFFFF`/`#F9FAFB`)
- Text: black/gray-900 (`#000000`/`#111827`)
- Primary: purple-600 (`#673AB7`)
- Secondary: purple-700 (`#5E35B1`)
- Light Background: purple-50 (`#F5F3FF`)
- Light Text: purple-700 (`#5E35B1`)

#### Dark Mode
- Background: dark gray/slate (`#1E1E2E`)
- Text: white/gray-100 (`#FFFFFF`/`#F3F4F6`)
- Primary: purple-500 (`#7E57C2`)
- Secondary: purple-400 (`#9575CD`)
- Light Background: purple-900/90 (`#4527A0` at 90% opacity)
- Light Text: purple-300 (`#B39DDB`)

### Implementation
- Uses Tailwind CSS dark mode with class strategy
- Theme state managed via ThemeContext
- Persists user preference in localStorage
- Auto-detects system preferences
- Smooth transitions between themes

## Logging Policy

### Development Environment
- Console output permitted for necessary logs
- Use `logger` utility for all logging
- Avoid excessive or noisy logs
- Test files may use `console.log` for debugging

### Production Environment
- No `console.log`, `console.info`, or `console.debug` in browser
- Only critical errors and warnings logged
- All errors must use `logger.error`
- Logs captured by Vercel or error monitoring solution

### Best Practices
- Categorize logs as critical or development-only
- Remove unnecessary logs
- Standardize error logging
- Document compliance/audit logging requirements

## Testing Strategy

### Setup
- Jest with React Testing Library
- Test Environment: jsdom
- Configuration: `jest.config.js`
- Setup File: `jest.setup.js`

### Mocked Dependencies
- Firebase (Auth, Firestore, Admin)
- Next.js (Navigation, Pathname)
- Custom Hooks
- UI Components

### Test Coverage
Current coverage metrics:
```
File                    | % Stmts | % Branch | % Funcs | % Lines
------------------------|---------|----------|---------|---------
All files               |   11.76 |    16.74 |   12.39 |   12.09
src/app/chart/page.tsx  |   97.36 |    88.88 |  100.00 |  100.00
```

### Tested Functionality
- History Page
- Entry Creation
- Chart Page
- API Routes
- Authentication
- Error Handling

## Authentication & Session Management

- If a session is not authenticated or is expired, the user 
should NEVER see any app content
- Users must ALWAYS be redirected to the sign-in page when their 
session is invalid/expired
- No app routes should be accessible without valid authentication

### [2025-05-29] Unified Session Token Handling and Robust Sign-Out Flow
- The backend no longer stores a custom token in Firestore for persistent sessions.
- On session validation (GET `/api/auth/session`), the backend generates a fresh Firebase custom token on demand and returns it to the client.
- The client always receives a valid, single-use custom token for `signInWithCustomToken`, preventing `auth/invalid-custom-token` errors.
- The sign-in page checks for an existing session on load. If the session is missing or invalid (401), no error is shown—this is the expected state for a logged-out user.
- If the user is successfully signed out, a green success message ("You have been successfully signed out.") is shown instead of a red error.
- The sign-in page displays the sign-out success message in green (success styling), while all other errors remain red.

### Sign-Out Flow (as of 2025-05-29)
- The client calls `/api/auth/delete-session` when logging out.
- The backend deletes the session from Firestore, revokes Firebase refresh tokens, clears the `auth_session` cookie, and returns an HTML page that clears browser storage/cookies and redirects to `/signin`.
- The client waits for the backend response and replaces the current page with the backend's HTML, ensuring all cookies and storage are cleared before redirecting.
- The client always calls `signOut(auth)` to clear the Firebase SDK state and sets the user state to null as a fallback.
- The client does not manually redirect to `/signin`; the backend's HTML handles the redirect and cleanup.

### Result
- Sign-in and sign-out flows are robust, secure, and user-friendly.
- No more auto-login after sign-out.
- No more invalid custom token errors.
- Clear, color-coded feedback for users on sign-out.



## Change Log

[2025-06-28] iOS Safari Authentication Loop Fix
- Changed Firebase auth persistence from `browserSessionPersistence` to `browserLocalPersistence`
- Fixes iOS Safari authentication loop where users briefly see signin page when returning to app
- Preserves push notification click tracking URL parameters (including email)
- Users now stay logged in across app switches on iOS Safari
- Enhanced logout system still handles comprehensive cleanup when users manually log out
- Key Benefits: Better UX, preserved notification analytics, no authentication redirects on app focus

[2024-06-XX] Unified Session Token Handling and Robust Sign-Out Flow
- Backend now generates a fresh custom token on demand for each session validation.
- Frontend session check on sign-in page does not show errors for logged-out users.
- Sign-out success message is now styled as a green success alert.
- Logout flow ensures all cookies and storage are cleared before redirecting to `/signin`.
- No more auto-login after sign-out or invalid custom token errors.

## Chart Functionality

### Overview
The chart section provides visual representations of users' emotional data, helping them identify patterns and gain insights into their emotional states over time and across different contexts.

### Chart Types

1. **Emotion Radial Chart**
   - Displays emotion frequencies in a circular/radial format
   - Shows quick overview of most common emotions
   - Uses Recharts library for visualization
   - Includes tooltips with percentage calculations
   - Responsive design with mobile optimization

2. **Emotion Heatmap**
   - Visualizes emotion patterns over time
   - Shows intensity and frequency in calendar-like format
   - Divides day into four time blocks:
     - Night (0-5)
     - Morning (6-11)
     - Afternoon (12-17)
     - Evening (18-23)
   - Color intensity reflects entry frequency
   - Mobile-responsive with adjusted dimensions

3. **Location Emotion Chart**
   - Shows relationship between emotions and locations
   - Card-based design for better readability
   - Supports five location types:
     - Home (🏠)
     - Work (💼)
     - School (🏫)
     - Outdoors (🌳)
     - Other (📍)
   - Shows top 3 emotions per location
   - Includes percentage calculations

### Data Processing

1. **Client-Side Filtering**
   - Date range filtering performed in browser
   - Reduces server load and improves performance
   - Immediate chart updates on filter changes
   - Handles invalid dates gracefully

2. **Data Normalization**
   - Consistent case handling for emotions
   - Location normalization to standard values
   - Fallback handling for missing data
   - Percentage calculations for proportions

### Implementation Files
- `src/app/chart/page.tsx` - Main chart page component
- `src/components/charts/EmotionRadialChart.tsx` - Radial chart implementation
- `src/components/charts/EmotionHeatmap.tsx` - Heatmap visualization
- `src/components/charts/LocationEmotionChart.tsx` - Location-based chart
- `src/components/charts/DateRangeFilter.tsx` - Date filtering component

### Performance Optimizations
- Memoized data processing
- Client-side filtering
- Responsive design considerations
- Mobile-specific optimizations
- Error boundary implementation

### Testing Coverage
- Component rendering tests
- Data processing tests
- Filter functionality tests
- Mobile responsiveness tests
- Error handling tests

### Future Improvements
1. Add export functionality for chart data
2. Implement more advanced filtering options
3. Add trend analysis features
4. Enhance mobile visualization
5. Add chart customization options

## Lesson System

### Overview
The lesson system provides a structured learning experience with five progressive lessons, each with specific completion requirements and features. The system uses a unified data structure for tracking completions and progress.

### Lesson Types and Requirements

1. **Lesson 1: Basic Timer Challenge**
   - Standard completion type
   - Requires 7 unique days of completion
   - Basic timer challenge
   - Unlocks Lesson 2 upon completion

2. **Lesson 2: Extended Timer Challenge**
   - Standard completion type
   - Requires 7 unique days of completion
   - Longer timer (20 minutes)
   - Unlocks Lesson 3 upon completion

3. **Lesson 3: Single Completion**
   - Standard completion type
   - Requires single completion
   - Self-reflection challenge
   - Unlocks Lesson 4 upon completion

4. **Lesson 4: Entry-Based Challenge**
   - Entry-based completion type
   - Requires 7 unique days with journal entries
   - Background processing for completion tracking
   - Gateway to Lesson 5
   - Automatically unlocks Lesson 5 upon completion

5. **Lesson 5: Final Entry Challenge**
   - Entry-based completion type
   - Requires 7 unique days with journal entries
   - Final lesson in the sequence
   - No timer component
   - Progress tracked through journal entries

### Data Structure

1. **Unified User Challenges Document**
```typescript
interface UserChallenge {
  userId: string;
  completions: Array<{
    lessonId: string;
    completedAt: string;
    completionType: 'standard' | 'entry_based';
    entryDates?: string[];
  }>;
  lessonStates: {
    [lessonId: string]: {
      isCompleted: boolean;
      completedAt: string | null;
      completionType: 'standard' | 'entry_based';
      requiredDays: number;
      currentProgress: {
        uniqueDays: number;
        entryDates?: string[];
      };
      unlocksNextLesson?: boolean;
    };
  };
  updatedAt: string;
  createdAt: string;
}
```

2. **Related Collections**
   - `lessons/`: Stores lesson metadata and content
   - `users/{userId}/entries/`: Journal entries for entry-based lessons

### Implementation Components

1. **ChallengeCompletion Component**
   - Core component for tracking lesson progress
   - Handles different completion types
   - Manages timer functionality
   - Tracks entry-based progress
   - Shows completion status and messages

2. **Lesson Content Component**
   - Displays lesson information
   - Shows completion status
   - Handles locked/unlocked states
   - Manages navigation between lessons

3. **API Routes**
   - `/api/lessons/completion`: Manages lesson completions
   - `/api/challenge/complete`: Creates completion records
   - `/api/lessons/background-check`: Handles background processing
   - `/api/admin/reset-lesson-completions`: Admin tool for resetting completions

### Special Features

1. **Background Processing**
   - Automatic completion detection for Lesson 4
   - Real-time progress tracking
   - Entry date validation
   - Automatic unlocking of next lesson

2. **Admin Tools**
   - Force unlock capability for Lesson 5
   - Reset completion functionality
   - Progress tracking and monitoring
   - Data migration support

3. **Progress Tracking**
   - Unique day counting
   - Entry-based progress
   - Completion history
   - Real-time updates

### Testing Coverage
- Component rendering tests
- Completion logic tests
- Timer functionality tests
- Entry-based completion tests
- Admin functionality tests

### Future Improvements
1. Add analytics for lesson completion rates
2. Implement more detailed progress tracking
3. Add lesson-specific achievements
4. Enhance mobile experience
5. Add lesson feedback collection

## Lesson Completion Tracking

### Unique Day Tracking for Lessons 1 & 2

1. **Completion Record Structure**
   - Each completion is stored in the `userChallenges` collection
   - Records include:
     - `lessonId`: The lesson being completed
     - `completedAt`: Timestamp of completion
     - `completionType`: 'standard' for timer-based lessons
     - `entryDates`: Array of unique dates (for entry-based lessons)

2. **Unique Day Calculation**
   - For Lessons 1 & 2, requires exactly 7 unique days
   - Days are tracked via completion timestamps
   - System checks for duplicate completions on same day
   - Progress shown as "X/7 days completed"

3. **Completion Status**
   - Stored in `userChallenges` collection
   - Each user has a document with:
     - Array of completion records
     - Current progress tracking
     - Last update timestamp

### Subscription Checks

1. **When Checks Occur**
   - On initial lesson page load
   - When clicking any lesson beyond Lesson 1
   - During lesson completion attempts
   - When accessing premium features

2. **Subscription Status Storage**
   - Stored in user document
   - Field: `subscriptionStatus`
   - Values: 'free' or 'active'
   - Updated via Stripe webhooks

3. **Access Control**
   - Lesson 1: Available to all users
   - Lessons 2-5: Require active subscription
   - Upgrade prompt shown for free users
   - Automatic redirect to subscription page

4. **Implementation Details**
   ```typescript
   // Check if user has active subscription
   const hasActiveSubscription = userData?.subscriptionStatus === 'active';
   
   // Handle lesson access
   const handleLessonClick = (lessonId: number, isUnlocked: boolean) => {
     if (lessonId > 1 && !hasActiveSubscription) {
       showUpgradePrompt();
       return;
     }
     // Proceed with lesson access
   };
   ```

### Lesson Unlocking Flow

1. **Lesson 1 → 2**
   - Requires 7 unique days of Lesson 1 completion
   - Automatically unlocks when criteria met
   - Requires active subscription

2. **Lesson 2 → 3**
   - Requires 7 unique days of Lesson 2 completion
   - Automatically unlocks when criteria met
   - Requires active subscription

3. **Lesson 3 → 4**
   - Requires single completion of Lesson 3
   - Automatically unlocks when completed
   - Requires active subscription

4. **Lesson 4 → 5**
   - Requires 7 unique days with journal entries
   - Background processing checks entry dates
   - Automatically unlocks when criteria met
   - Requires active subscription

### Background Processing

1. **Entry Date Tracking**
   - System monitors journal entries
   - Tracks unique dates with entries
   - Updates completion status automatically
   - Handles timezone differences

2. **Completion Detection**
   ```typescript
   async function checkAndCreateLesson4Completion(userId: string) {
     const entries = await getEntries(userId);
     const uniqueDates = new Set(entries.map(e => e.date));
     
     if (uniqueDates.size >= 7) {
       await createCompletionRecord(4);
       await unlockLesson5();
     }
   }
   ```

3. **Error Handling**
   - Retries on failed completion checks
   - Logs completion attempts
   - Maintains data consistency
   - Handles edge cases

### Admin Tools

1. **Force Completion**
   - Admin API endpoint for manual completion
   - Updates completion records
   - Triggers lesson unlocking
   - Maintains audit trail

2. **Status Checks**
   - Regular verification of completion status
   - Fixes inconsistencies
   - Updates user progress
   - Maintains data integrity

## Make Entry Workflow

### Overview
The make entry workflow provides a structured way for users to create journal entries, with support for different types of entries and actions. The system includes both a conversational interface and a simple fallback form.

### Entry Types

1. **Basic Journal Entry**
   - Emotion selection
   - Location tracking
   - Description/summary
   - Timestamp recording
   - Basic action logging

2. **Root Cause Analysis**
   - Situation description
   - Thoughts and emotions
   - Behavior analysis
   - Root cause identification
   - Action planning

3. **Empowerment Plan**
   - Goal setting
   - Strengths identification
   - Challenge assessment
   - Resource mapping
   - Action steps

4. **Positive Affirmation**
   - Current situation
   - Negative thoughts
   - Affirmation statement
   - Supporting evidence
   - Daily practice plan

### Data Structure

```typescript
interface Entry {
  id: string;
  userId: string;
  emotion: string;
  summary: string;
  description: string;
  location: string;
  action: string;
  timestamp: string;
  date?: string;
  isFavorite?: boolean;
  type?: 'positiveAffirmation' | 'empowermentPlan' | 'rootCause';
  createdAt?: string;
  updatedAt?: string;
  emotions?: string[];
  severity?: 'low' | 'medium' | 'high';
  // Type-specific fields
  empowermentPlan?: {
    goal: string;
    strengths: string;
    challenges: string;
    resources: string;
    actionSteps: string | string[];
    completedAt: string;
  };
  positiveAffirmation?: {
    currentSituation: string;
    negativeThoughts: string;
    affirmationStatement: string;
    evidence: string;
    dailyPractice: string;
    completedAt: string;
  };
  rootCauseAnalysis?: {
    situation: string;
    thoughts: string;
    emotions: string;
    behavior: string;
    rootCause: string;
    completedAt: string;
  };
}
```

### Implementation Components

1. **Make Entry Page**
   - Main entry point for creating entries
   - Handles authentication checks
   - Manages subscription validation
   - Provides fallback UI options

2. **Entry Wrapper**
   - Dynamic loading of entry components
   - Performance tracking
   - Error boundary implementation
   - Loading state management

3. **Conversational Entry**
   - Interactive form interface
   - Voice input support
   - Emotion selection
   - Location tracking
   - Action type selection

4. **Simple Entry**
   - Fallback form for testing
   - Basic field validation
   - Error handling
   - Quick submission

### Entry Creation Flow

1. **Initial Checks**
   - Authentication validation
   - Subscription status check
   - Entry limit verification
   - User data loading

2. **Form Processing**
   - Data validation
   - Input sanitization
   - Emotion normalization
   - Location standardization

3. **Entry Storage**
   - Firestore document creation
   - User entry count update
   - Lesson completion check
   - Success notification

4. **Post-Creation Actions**
   - Entry list refresh
   - Navigation handling
   - Success modal display
   - Error recovery

### Subscription Integration

1. **Free Tier Limits**
   - Maximum 5 entries
   - Basic features only
   - Upgrade prompts
   - Entry count tracking

2. **Premium Features**
   - Unlimited entries
   - Advanced entry types
   - Additional actions
   - Priority processing

### Error Handling

1. **Validation Errors**
   - Input validation
   - Required field checks
   - Format verification
   - Error messaging

2. **System Errors**
   - Network failures
   - Database errors
   - Authentication issues
   - Recovery procedures

3. **Subscription Errors**
   - Limit exceeded
   - Payment issues
   - Upgrade prompts
   - Graceful degradation

### Performance Optimization

1. **Loading Strategies**
   - Dynamic imports
   - Code splitting
   - Lazy loading
   - Performance tracking

2. **State Management**
   - Context usage
   - Local state
   - Cache management
   - Data persistence

3. **UI Optimization**
   - Skeleton loading
   - Progressive enhancement
   - Fallback components
   - Smooth transitions

### Testing Coverage

1. **Unit Tests**
   - Component rendering
   - Form validation
   - Error handling
   - State management

2. **Integration Tests**
   - Entry creation flow
   - Subscription checks
   - Navigation handling
   - Data persistence

3. **End-to-End Tests**
   - Complete user flows
   - Error scenarios
   - Edge cases
   - Performance metrics

### Future Improvements

1. **Enhanced Features**
   - Rich text editing
   - Media attachments
   - Tagging system
   - Search optimization

2. **UI Enhancements**
   - Mobile optimization
   - Accessibility improvements
   - Theme customization
   - Animation refinements

3. **Performance**
   - Caching strategies
   - Offline support
   - Batch processing
   - Analytics integration

## Sign-In Flow

### Overview
The sign-in flow provides multiple authentication methods with robust error handling, session management, and security features. The system supports both email/password and Google authentication, with comprehensive logging and diagnostics.

### Authentication Methods

1. **Email/Password Authentication**
   - Form validation with email format checking
   - Password requirements enforcement
   - Error handling for common scenarios
   - Session cookie creation
   - Rate limiting protection

2. **Google Authentication**
   - OAuth 2.0 flow
   - Server-side token verification
   - Cross-tab authentication support
   - Mobile SSO optimization
   - Automatic profile creation

### Session Management

1. **Session Creation**
   - Firebase custom token generation
   - Session cookie storage
   - Cross-tab session synchronization
   - Automatic session refresh
   - Session expiration handling

2. **Session Verification**
   - Regular token validation
   - Cross-tab auth state monitoring
   - Automatic redirect on session expiry
   - Session recovery attempts
   - Inconsistency detection

### Security Features

1. **Token Management**
   - Secure token storage
   - Regular token refresh
   - Token revocation on logout
   - Cross-tab token synchronization
   - Mobile token optimization

2. **Error Prevention**
   - Duplicate authentication prevention
   - Race condition handling
   - State inconsistency detection
   - Automatic recovery procedures
   - Emergency logout option

### Implementation Components

1. **Sign-In Page**
   - Responsive design
   - Loading states
   - Error messaging
   - Form validation
   - Mobile optimization

2. **Auth Context**
   - Global auth state management
   - Authentication methods
   - Session handling
   - Cross-tab communication
   - Error recovery

3. **API Routes**
   - Session creation/verification
   - Token management
   - User data handling
   - Security checks
   - Error handling

### Error Handling

1. **Authentication Errors**
   - Invalid credentials
   - Network failures
   - Session creation failures
   - Token validation errors
   - Rate limiting

2. **Recovery Procedures**
   - Automatic retry logic
   - Fallback authentication
   - Session recovery
   - State reset options
   - User feedback

### Mobile Optimization

1. **SSO Flow**
   - Optimized for mobile browsers
   - Native app integration
   - Deep linking support
   - Session persistence
   - Performance optimization

2. **Device Detection**
   - Platform-specific handling
   - Browser compatibility
   - Feature detection
   - Performance monitoring
   - Error tracking

### Testing Coverage

1. **Unit Tests**
   - Component rendering
   - Form validation
   - Error handling
   - State management
   - Mobile detection

2. **Integration Tests**
   - Authentication flow
   - Session management
   - Cross-tab communication
   - Error recovery
   - Mobile optimization

3. **End-to-End Tests**
   - Complete sign-in flow
   - Session persistence
   - Error scenarios
   - Mobile experience
   - Performance metrics

### Future Improvements

1. **Enhanced Security**
   - Multi-factor authentication
   - Biometric authentication
   - Advanced session management
   - Improved token security
   - Enhanced audit logging

2. **User Experience**
   - Simplified mobile flow
   - Better error messages
   - Faster authentication
   - Improved recovery
   - Enhanced analytics

3. **Performance**
   - Faster session creation
   - Optimized token refresh
   - Reduced API calls
   - Better caching
   - Mobile optimization

## Mobile Authentication Flow

### Overview
The mobile authentication flow is optimized for mobile devices, with special handling for iOS and Android platforms. The system includes enhanced SSO (Single Sign-On) support, performance optimizations, and comprehensive diagnostics for mobile-specific scenarios.

### Mobile-Specific Features

1. **Device Detection**
   - Platform-specific detection (iOS/Android)
   - Browser type identification
   - In-app browser detection
   - Screen size optimization
   - Performance monitoring

2. **SSO Optimization**
   - Enhanced token management
   - Session persistence
   - Cross-tab synchronization
   - Deep linking support
   - Native app integration

### Implementation Details

1. **Auth Flow Detection**
   ```typescript
   const isAuthFlow = 
     // Explicit header flag
     request.headers.get('x-auth-flow') === 'true' || 
     
     // URL path detection
     referer.includes('/signin') || 
     referer.includes('/auth/') || 
     
     // Mobile SSO detection
     (isMobileDevice(userAgent) && (
       // Fresh token check
       (decodedToken.auth_time && 
        (Date.now() / 1000 - decodedToken.auth_time < 300)) || 
       
       // Post-auth redirect
       referer.includes('google') || 
       referer.includes('apple')
     ))
   ```

2. **Performance Optimization**
   - Request deduplication
   - Smart caching
   - Reduced API calls
   - Optimized redirects
   - Mobile-specific timing

### Mobile-Specific Components

1. **Auth Flow Tracer**
   - Mobile device detection
   - Performance tracking
   - Error logging
   - Flow optimization
   - Diagnostic data collection

2. **API Client**
   - Mobile SSO optimization
   - Request deduplication
   - Enhanced caching
   - Performance monitoring
   - Error handling

3. **Session Management**
   - Mobile-optimized tokens
   - Cross-tab synchronization
   - Session persistence
   - Recovery procedures
   - State management

### Error Handling

1. **Mobile-Specific Errors**
   - Browser compatibility
   - Network issues
   - Session persistence
   - Token management
   - State recovery

2. **Recovery Procedures**
   - Automatic retry logic
   - Session recovery
   - State reset
   - Error reporting
   - User feedback

### Testing and Diagnostics

1. **Mobile Testing**
   - Device-specific tests
   - Browser compatibility
   - Performance metrics
   - Error scenarios
   - Recovery procedures

2. **Diagnostic Tools**
   - Auth flow tracing
   - Performance monitoring
   - Error logging
   - State tracking
   - User feedback

### Future Improvements

1. **Enhanced Mobile Support**
   - Native app integration
   - Biometric authentication
   - Offline support
   - Push notifications
   - Deep linking

2. **Performance**
   - Faster authentication
   - Reduced API calls
   - Better caching
   - Optimized redirects
   - Mobile-specific timing

3. **User Experience**
   - Simplified flow
   - Better error messages
   - Faster recovery
   - Enhanced analytics
   - Improved feedback

## Mobile SSO Refactor

### Overview
The mobile SSO refactor enhances the authentication experience on mobile devices by optimizing the authentication flow, improving performance, and adding comprehensive diagnostics. This update focuses on providing a seamless sign-in experience across all mobile platforms, with special attention to iOS and Android-specific behaviors.

### Key Enhancements

1. **Auth Flow Detection**
   - Multiple detection signals for auth flow identification
   - Explicit header flags for auth flow requests
   - URL path-based detection
   - Mobile SSO flow detection
   - First page load detection

2. **Performance Optimization**
   - Request deduplication
   - Smart caching layer
   - Mobile-specific timing optimizations
   - Reduced API calls during auth flow
   - Optimized redirects

3. **Device Detection**
   - Platform-specific detection (iOS/Android)
   - Browser type identification
   - In-app browser detection
   - Screen size optimization
   - Performance monitoring

### Implementation Details

1. **Auth Flow Tracer**
   ```typescript
   class AuthFlowTracer {
     private static readonly MOBILE_AGENT_PATTERNS = [
       'Mobile',
       'Android',
       'iPhone',
       'iPad',
       'Windows Phone'
     ];

     static traceAuthEvent(event: string, data?: any): void {
       // Event tracking implementation
     }

     static isMobileDevice(): boolean {
       // Mobile device detection
     }

     static traceApiRequest(endpoint: string, startTime: number): void {
       // API request performance tracking
     }
   }
   ```

2. **API Client Optimization**
   - Enhanced cache layer for mobile SSO
   - Request deduplication
   - Auth time tracking
   - Performance monitoring
   - Error handling

3. **Session Management**
   - Mobile-optimized tokens
   - Cross-tab synchronization
   - Session persistence
   - Recovery procedures
   - State management

### Diagnostic Tools

1. **Auth Logger**
   - Throttled logging for non-critical events
   - Critical event tracking
   - Mobile-specific diagnostics
   - Performance metrics
   - Error tracking

2. **Flow Tracing**
   - Auth event tracking
   - API request monitoring
   - Performance metrics
   - Error detection
   - State tracking

### Testing Coverage

1. **Unit Tests**
   - Auth flow detection
   - Device detection
   - API client optimization
   - Session management
   - Error handling

2. **Integration Tests**
   - Complete auth flow
   - Mobile-specific scenarios
   - Performance metrics
   - Error recovery
   - State persistence

### Future Improvements

1. **Enhanced Mobile Support**
   - Native app integration
   - Biometric authentication
   - Offline support
   - Push notifications
   - Deep linking

2. **Performance**
   - Further request optimization
   - Enhanced caching
   - Reduced API calls
   - Better state management
   - Mobile-specific timing

3. **User Experience**
   - Simplified flow
   - Better error messages
   - Faster recovery
   - Enhanced analytics
   - Improved feedback

## Tools Page Functionality

### Overview
The tools page provides access to various emotional management and growth tools, including empowerment plans, positive affirmations, and root cause analyses. The page is designed with a clean, card-based layout that makes it easy for users to navigate between different tools.

### Available Tools

1. **Empowerment Plans**
   - View and manage empowerment plans
   - Track emotional growth journey
   - Access plan details and progress
   - Create new plans
   - Update existing plans

2. **Positive Affirmations**
   - Access collection of affirmations
   - Boost mood and emotional well-being
   - View affirmation history
   - Filter by emotions and dates
   - Track daily practice

3. **Root Cause Analyses**
   - Review root cause analyses
   - Understand emotional patterns
   - Track behavioral insights
   - Filter by emotions and dates
   - View analysis history

### Implementation Details

1. **Page Structure**
   ```typescript
   // Main tools page layout
   <Layout title="Tools">
     <div className="space-y-6">
       <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
         {/* Tool cards */}
       </div>
     </div>
   </Layout>
   ```

2. **Tool Cards**
   - Responsive grid layout
   - Hover effects and transitions
   - Clear icons and descriptions
   - Consistent styling
   - Mobile optimization

### Navigation Integration

1. **Main Navigation**
   - Tools page accessible from main nav
   - Consistent icon usage
   - Clear labeling
   - Mobile-responsive design
   - Tour integration

2. **Tool-Specific Navigation**
   - Direct links to tool views
   - Consistent back navigation
   - Breadcrumb support
   - Mobile menu integration
   - Deep linking support

### Data Management

1. **Tool Data Structure**
   - Consistent data models
   - Filtering capabilities
   - Date range support
   - Emotion filtering
   - Pagination handling

2. **View Components**
   - Filtered entry lists
   - Date range pickers
   - Emotion selectors
   - Reset functionality
   - Loading states

### User Experience

1. **Visual Design**
   - Card-based layout
   - Consistent icons
   - Clear typography
   - Responsive design
   - Theme support

2. **Interaction Design**
   - Hover effects
   - Smooth transitions
   - Clear feedback
   - Mobile gestures
   - Loading states

### Testing Coverage

1. **Component Tests**
   - Tool card rendering
   - Navigation functionality
   - Filter interactions
   - Mobile responsiveness
   - Theme switching

2. **Integration Tests**
   - Tool navigation flow
   - Data filtering
   - State management
   - Error handling
   - Mobile experience

### Future Improvements

1. **Enhanced Features**
   - Tool-specific analytics
   - Progress tracking
   - Goal setting
   - Achievement system
   - Social sharing

2. **UI Enhancements**
   - Custom tool icons
   - Progress indicators
   - Tool tips
   - Quick actions
   - Search functionality

3. **Performance**
   - Lazy loading
   - Data caching
   - Optimized queries
   - Mobile optimization
   - Offline support

## Welcome Tour Flow

### Overview
The welcome tour provides new users with an interactive introduction to the Emotionally Empowered application. The tour guides users through key features and navigation elements, with special handling for both desktop and mobile experiences.

### Tour Structure

1. **Welcome Introduction**
   - Initial welcome message
   - Application overview
   - Journey introduction
   - Skip option available
   - Progress tracking

2. **Navigation Tour**
   - Home Dashboard
   - Journal Entry creation
   - Entry History
   - Charts visualization
   - Tools access
   - Resources section

### Implementation Details

1. **Tour Configuration**
   ```typescript
   export const welcomeTour: { id: string; steps: Step[] } = {
     id: 'welcome',
     steps: [
       {
         target: 'body',
         content: "Welcome to Emotionally Empowered!",
         placement: 'center',
         disableBeacon: true,
         disableScrolling: true,
         spotlightPadding: 0,
         hideBackButton: true,
         showSkipButton: true,
         showProgress: true
       },
       // Navigation steps...
     ]
   };
   ```

2. **Mobile Adaptation**
   - Centered tooltips
   - Mobile-specific targets
   - Touch-friendly interactions
   - Responsive positioning
   - Navigation highlighting

### Tour Management

1. **State Management**
   - Tour completion tracking
   - Skip state handling
   - Progress persistence
   - User preferences
   - Session management

2. **Navigation Integration**
   - Path-based tour mapping
   - Navigation highlighting
   - Mobile menu support
   - Deep linking
   - Tour resumption

### User Experience

1. **Visual Design**
   - Spotlight effects
   - Smooth transitions
   - Clear typography
   - Consistent styling
   - Mobile optimization

2. **Interaction Design**
   - Skip functionality
   - Progress tracking
   - Navigation highlighting
   - Touch support
   - Responsive feedback

### Tour Context

1. **Context Provider**
   ```typescript
   const OnboardingContext = createContext<OnboardingContextType>({
     hasCompletedOnboarding: false,
     hasSkippedOnboarding: false,
     startOnboarding: () => {},
     completeTour: () => {},
     currentTourId: null,
     // ... other properties
   });
   ```

2. **Tour State**
   - Completion tracking
   - Skip handling
   - Progress management
   - User preferences
   - Session persistence

### Testing Coverage

1. **Component Tests**
   - Tour rendering
   - Step navigation
   - Mobile adaptation
   - State management
   - User interactions

2. **Integration Tests**
   - Tour flow
   - Navigation integration
   - State persistence
   - Mobile experience
   - Error handling

### Future Improvements

1. **Enhanced Features**
   - Custom tour paths
   - Interactive elements
   - Progress saving
   - Tour analytics
   - User feedback

2. **UI Enhancements**
   - Custom animations
   - Rich media support
   - Interactive demos
   - Progress indicators
   - Accessibility improvements

3. **Performance**
   - Lazy loading
   - State optimization
   - Mobile optimization
   - Resource management
   - Caching strategies

## Admin Page & Access Control

### Overview
The admin page provides administrative functionality with strict access control using Firebase Custom Claims. The system implements multiple layers of security to ensure only authorized administrators can access admin features.

### Access Control Implementation

1. **Firebase Custom Claims**
   - Admin status stored in Firebase Custom Claims
   - Claims verified on both client and server side
   - Token-based verification for all admin routes
   - Automatic token refresh for claim updates
   - Secure claim management through Firebase Admin SDK

2. **Client-Side Protection**
   ```typescript
   // Admin page access control
   useEffect(() => {
     if (!loading && user && !isAdmin) {
       router.replace('/');
     }
   }, [loading, user, isAdmin, router]);
   ```

3. **Server-Side Verification**
   ```typescript
   // API route protection
   const decodedToken = await firebaseAdmin.auth.verifyIdToken(token);
   if (decodedToken.isAdmin !== true) {
     return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
   }
   ```

### Admin Features

1. **Dashboard**
   - Admin status verification
   - Token management
   - Quick access to admin tools
   - User information display
   - Token refresh functionality

2. **Content Management**
   - Lesson content management
   - Collection verification
   - Data initialization
   - Content updates
   - System status checks

3. **User Management**
   - User lookup by email
   - Subscription management
   - Lesson completion tracking
   - Admin status management
   - User data verification

### Security Measures

1. **Token Verification**
   - JWT token validation
   - Custom claims checking
   - Token refresh handling
   - Expiration management
   - Cross-tab synchronization

2. **Access Control**
   - Multiple verification layers
   - Automatic redirects
   - Error handling
   - Audit logging
   - Security headers

3. **Error Prevention**
   - Input validation
   - Rate limiting
   - Error boundaries
   - Fallback mechanisms
   - Recovery procedures

### Implementation Details

1. **Admin Context**
   ```typescript
   const { user, isAdmin, loading } = useAuth();
   // Admin status check
   if (!isAdmin) {
     return <AccessDenied />;
   }
   ```

2. **API Protection**
   - Authorization header verification
   - Token validation
   - Admin claim checking
   - Error responses
   - Audit logging

3. **Route Protection**
   - Middleware verification
   - Client-side checks
   - Server-side validation
   - Automatic redirects
   - Error handling

### Testing Coverage

1. **Unit Tests**
   - Admin status verification
   - Token validation
   - Access control
   - Error handling
   - Component rendering

2. **Integration Tests**
   - Complete admin flow
   - API protection
   - Route protection
   - Error scenarios
   - Security measures

### Future Improvements

1. **Enhanced Security**
   - Multi-factor authentication
   - Role-based access control
   - Audit logging
   - Security monitoring
   - Incident response

2. **Admin Features**
   - Advanced user management
   - System monitoring
   - Analytics dashboard
   - Bulk operations
   - Automated tasks

3. **User Experience**
   - Improved error messages
   - Better feedback
   - Enhanced navigation
   - Mobile optimization
   - Performance improvements

## Firestore Security Rules

### Overview
The Firestore security rules define access control for all database operations. These rules enforce authentication requirements, user-specific data access, and admin privileges across different collections.

### Rule Structure

1. **Emotions Collection**
   ```javascript
   match /emotions/{emotionId} {
     // Any authenticated user can read emotions
     allow read: if request.auth != null;
     // Only admin users can modify emotions
     allow write: if request.auth != null && request.auth.token.admin == true;
   }
   ```

2. **User Entries**
   ```javascript
   match /users/{userId}/entries/{entryId} {
     // Users can only access their own entries
     allow read, write: if request.auth != null && request.auth.uid == userId;
   }
   ```

3. **User Documents and Subcollections**
   ```javascript
   match /users/{userId} {
     // Users can only access their own data
     allow read, write: if request.auth != null && request.auth.uid == userId;
     
     match /lessons/{lessonId} {
       // Users can only access their own lessons
       allow read, write: if request.auth != null && request.auth.uid == userId;
     }
   }
   ```

4. **Vibes Collection**
   ```javascript
   match /vibes/{vibeId} {
     // Any authenticated user can read vibes
     allow read: if request.auth != null;
     // Only admin users can modify vibes
     allow write: if request.auth != null && request.auth.token.admin == true;
   }
   ```

5. **User Challenges**
   ```javascript
   match /userChallenges/{userId} {
     // Users can only access their own challenges
     allow read, write: if request.auth != null && request.auth.uid == userId;
   }
   ```

6. **Default Rule**
   ```javascript
   match /{document=**} {
     // Deny access to all other collections by default
     allow read, write: if false;
   }
   ```

### Security Principles

1. **Authentication Required**
   - All rules require valid authentication
   - No anonymous access allowed
   - Token validation enforced

2. **User-Specific Access**
   - Data access restricted to owner
   - User ID verification
   - Subcollection protection

3. **Admin Privileges**
   - Admin-only write access
   - Token-based verification
   - Protected collections

4. **Default Deny**
   - No implicit access
   - Explicit permissions required
   - Secure by default

### Implementation Details

1. **Rule Version**
   ```javascript
   rules_version = '2';
   ```

2. **Service Definition**
   ```javascript
   service cloud.firestore {
     match /databases/{database}/documents {
       // Rules defined here
     }
   }
   ```

### Testing and Validation

1. **Rule Testing**
   - Unit tests for rules
   - Integration testing
   - Security validation

2. **Access Patterns**
   - User access verification
   - Admin access verification
   - Error handling

### Future Improvements

1. **Enhanced Security**
   - Role-based access control
   - Custom claims integration
   - Advanced validation

2. **Performance**
   - Rule optimization
   - Caching strategies
   - Query optimization

3. **Monitoring**
   - Access logging
   - Security alerts
   - Audit trails

---

_Last updated: 2024-06-09_ 