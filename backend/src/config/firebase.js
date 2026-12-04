'use strict';

const fs = require('fs');
const admin = require('firebase-admin');

let initialized = false;
let configured = false;
let initError = null;

function initFirebaseAdmin() {
  if (initialized) {
    return { configured, error: initError };
  }
  initialized = true;

  const serviceAccountRaw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const googleCredsPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;

  if (!serviceAccountRaw && !projectId && !googleCredsPath) {
    configured = false;
    initError = 'Firebase Admin SDK is not configured (set FIREBASE_SERVICE_ACCOUNT_JSON or FIREBASE_PROJECT_ID)';
    return { configured, error: initError };
  }

  try {
    if (admin.apps.length > 0) {
      configured = true;
      return { configured, error: null };
    }

    if (serviceAccountRaw && serviceAccountRaw.trim()) {
      let serviceAccount;
      const trimmed = serviceAccountRaw.trim();
      if (trimmed.startsWith('{')) {
        serviceAccount = JSON.parse(trimmed);
      } else if (fs.existsSync(trimmed)) {
        serviceAccount = JSON.parse(fs.readFileSync(trimmed, 'utf8'));
      } else {
        throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is neither valid JSON nor an existing file path');
      }

      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        projectId: projectId || serviceAccount.project_id,
      });
      configured = true;
    } else {
      admin.initializeApp({
        credential: admin.credential.applicationDefault(),
        ...(projectId ? { projectId } : {}),
      });
      configured = true;
    }
  } catch (error) {
    configured = false;
    initError = error.message;
  }

  return { configured, error: initError };
}

function isFirebaseConfigured() {
  const status = initFirebaseAdmin();
  return status.configured;
}

async function verifyFirebaseIdToken(idToken) {
  const status = initFirebaseAdmin();
  if (!status.configured) {
    const err = new Error(
      status.error ||
      'Firebase Admin is not configured on this server. Set FIREBASE_SERVICE_ACCOUNT_JSON or FIREBASE_PROJECT_ID.'
    );
    err.code = 'FIREBASE_NOT_CONFIGURED';
    throw err;
  }

  return admin.auth().verifyIdToken(idToken, true);
}

module.exports = {
  initFirebaseAdmin,
  isFirebaseConfigured,
  verifyFirebaseIdToken,
};
