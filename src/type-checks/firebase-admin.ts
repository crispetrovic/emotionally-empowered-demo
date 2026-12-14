import { auth, db } from '@/lib/firebase-admin';
import { Auth, DecodedIdToken } from 'firebase-admin/auth';
import { Firestore, WriteResult } from 'firebase-admin/firestore';

// This file is only for type checking
// It should never be executed

function verifyTypes() {
    // Get Firebase Admin instances
    const adminAuth: Auth = auth;
    const firestore: Firestore = db;

    // Verify auth instance has the correct type and methods
    const token = 'dummy-token';
    const verifyPromise: Promise<DecodedIdToken> = adminAuth.verifyIdToken(token);

    // Verify firestore instance has the correct type and methods
    const collection = firestore.collection('users');
    const doc = collection.doc('123');
    const updatePromise: Promise<WriteResult> = doc.update({ field: 'value' });
} 