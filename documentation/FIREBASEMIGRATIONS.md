# Firebase Migrations and Collection Structure

## Collection Structure

### Top-Level Collections
- `users` - User documents and their subcollections
- `userChallenges` - User challenge documents
- `userSettings` - User settings documents
- `entries` - Global entries collection
- `emotions` - Emotions data
- `lessons` - Lesson content
- `vibes` - Vibe data

### User Document Structure (`users/{uid}`)
Each user document contains:
- Profile information (email, displayName)
- Subscription data
- Lesson progress
- Settings and preferences
- Timestamps and counters

### User Subcollections
Under each user document (`users/{uid}`):
- `entries` - User's journal entries
- `checkout_sessions` - Stripe checkout sessions
- `subscriptions` - Subscription history

## Migration Process (2025-05-07)

### Overview
When a user switches from email/password authentication to Google SSO, their data needs to be migrated from their old UID to their new Google SSO UID. This process ensures all user data, including documents and subcollections, is preserved.

### Migration Steps

1. **User Document Migration**
   - Copy all fields from `users/{oldUid}` to `users/{newUid}`
   - Update the `uid` field to match the new UID
   - Preserve all user data including:
     - Profile information (email, displayName)
     - Subscription data
     - Lesson progress
     - Settings and preferences
     - Timestamps and counters

2. **Subcollections Migration**
   - Copy all documents from subcollections under the old user document:
     - `entries` (journal entries)
     - `checkout_sessions`
     - `subscriptions`
   - Preserve all document IDs and data

3. **Top-Level Collections**
   - Copy relevant documents from top-level collections:
     - `userChallenges/{oldUid}` → `userChallenges/{newUid}`
     - `userSettings/{oldUid}` → `userSettings/{newUid}`

### Implementation
The migration is handled by a Node.js script (`scripts/migrate-user-fields.js`) that:
1. Reads the source user document and all subcollections
2. Creates or updates the destination user document
3. Copies all fields while updating the `uid` field
4. Uses `merge: true` to preserve any existing data in the destination

### Verification
After migration:
1. Verify all fields are copied correctly
2. Check that subcollections are accessible
3. Confirm top-level collection documents are migrated
4. Ensure the user can access all their data with the new UID

### Error Handling
- Script logs all operations for debugging
- Preserves existing data in destination documents
- Handles missing documents gracefully
- Provides detailed output of before/after states

## Example User Document Fields
```json
{
  "uid": "string",
  "email": "string",
  "displayName": "string",
  "createdAt": "timestamp",
  "trialEnd": "timestamp | null",
  "subscriptionCurrentPeriodEnd": "timestamp | null",
  "hasTrial": "boolean",
  "isCanceled": "boolean",
  "isSubscribed": "boolean",
  "subscriptionTier": "string | null",
  "stripeCustomerId": "string | null",
  "subscriptionId": "string",
  "subscriptionPeriodEnd": "timestamp",
  "customerId": "string",
  "subscriptionCreatedAt": "timestamp",
  "subscriptionStatus": "string",
  "subscriptionCanceledAt": "timestamp",
  "lesson5Progress": "number",
  "lesson5Reset": "boolean",
  "lessonProgression": {
    "5": "string"
  },
  "lesson5EntryCount": "number",
  "lesson5EntryDates": "array",
  "lastLessonCompleted": "number",
  "lastLessonCompletedAt": "timestamp",
  "hasCompletedOnboarding": "boolean",
  "totalChallengesCompleted": "number",
  "hasSkippedOnboarding": "boolean",
  "skippedTours": "array | null",
  "completedTours": "array | null",
  "lastModified": "timestamp",
  "vibeUpdatedAt": "timestamp",
  "currentVibe": "string",
  "cancelAtPeriodEnd": "boolean",
  "entryCount": "number",
  "updatedAt": "timestamp",
  "subscriptionUpdatedAt": "timestamp"
}
```

## Migration Script Usage
```bash
# Run the migration script
node scripts/migrate-user-fields.js

# The script will:
# 1. Read the source user document
# 2. Copy all fields to the destination
# 3. Update the uid field
# 4. Log the before/after states
```

## Best Practices
1. Always verify the source and destination UIDs before migration
2. Use `merge: true` to preserve existing data
3. Log all operations for debugging
4. Verify the migration was successful
5. Keep the old user document until verification is complete 