# Firebase Data Migration Guide

[Added 2025-05-18]

This guide explains how to migrate data between different Firebase instances (e.g., from production to development or local environment).

## Prerequisites

1. Firebase Admin SDK service account keys for both source and target Firebase projects:
   - `serviceAccountKey.json` (source project)
   - `targetServiceAccountKey-dev.json` or `targetServiceAccountKey-prod.json` (target project)

You can download these from the Firebase Console:
- Go to Project Settings > Service Accounts
- Click "Generate new private key"
- Save the JSON file and rename it according to the environment

## Export Data

The `export-firestore.js` script exports all collections and subcollections from your source Firebase project.

```bash
# Make sure you have the service account key file
node export-firestore.js
```

This will create a `firestore-export.json` file containing all your data, including subcollections.

## Import Data

The `import-firestore.js` script imports the data into your target Firebase project.

1. Edit the `import-firestore.js` file to use the correct service account key:
   ```javascript
   // Change to your target environment
   const serviceAccount = require('./targetServiceAccountKey-dev.json'); // or targetServiceAccountKey-prod.json
   ```

2. Run the import script:
   ```bash
   node import-firestore.js
   ```

## Data Structure

The export preserves the entire data structure, including:
- All top-level collections
- All documents with their fields
- All subcollections (nested collections) at any depth

## Troubleshooting

### Missing Data

If you notice missing data after migration:
1. Check the console output for any errors during export/import
2. Verify that the service account has the necessary permissions
3. For complex data types, make sure they're being properly serialized/deserialized

### Error: Missing Permissions

If you get permission errors:
1. Ensure the service account has the "Firebase Admin" role
2. Check that your Firestore security rules allow read/write operations for the service account

### Large Data Sets

For very large data sets:
1. Consider exporting/importing in smaller batches
2. Add pagination to the export process
3. Use incremental exports for only changed data

## Security Considerations

- Keep service account key files secure and never commit them to version control
- Delete exported data files after import if they contain sensitive information
- Consider anonymizing sensitive data for development environments 