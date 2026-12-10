import admin from 'firebase-admin';

const OWNER_EMAIL = (process.env.STUDYHUB_OWNER_EMAIL || 'mohammedshakib663@gmail.com').toLowerCase();
const OWNER_UID = process.env.STUDYHUB_OWNER_UID || '';

function getAdminApp() {
  if (admin.apps.length > 0) return admin.apps[0];

  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error(
      'Server-side Firebase Admin credentials (FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY) are not configured.'
    );
  }

  return admin.initializeApp({
    credential: admin.credential.cert({
      projectId,
      clientEmail,
      privateKey,
    }),
  });
}

function isOwnerToken(decoded) {
  if (!decoded) return false;
  if (decoded.owner === true) return true;
  if (OWNER_UID && decoded.uid === OWNER_UID) return true;
  if (decoded.email && decoded.email.toLowerCase() === OWNER_EMAIL && decoded.email_verified === true) {
    return true;
  }
  return false;
}

export async function handler(event) {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  try {
    const app = getAdminApp();
    const auth = app.auth();
    const db = app.firestore();

    const authHeader = event.headers?.authorization || event.headers?.Authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      return { statusCode: 401, headers, body: JSON.stringify({ error: 'Missing Authorization Bearer token.' }) };
    }

    const decoded = await auth.verifyIdToken(token, true);
    if (!isOwnerToken(decoded)) {
      return { statusCode: 403, headers, body: JSON.stringify({ error: 'Forbidden: Owner access required.' }) };
    }

    const path = event.path || '';

    if (event.httpMethod === 'GET' && path.endsWith('/users')) {
      const [authList, snap] = await Promise.all([
        auth.listUsers(1000),
        db.collection('users').get(),
      ]);

      const firestoreMap = new Map();
      snap.forEach((doc) => firestoreMap.set(doc.id, doc.data()));

      const users = authList.users.map((u) => {
        const fsDoc = firestoreMap.get(u.uid) || {};
        const emailLower = (u.email || '').toLowerCase();
        const isOwner = emailLower === OWNER_EMAIL || (OWNER_UID && u.uid === OWNER_UID);
        return {
          uid: u.uid,
          email: u.email || fsDoc.email || '',
          displayName: u.displayName || fsDoc.displayName || 'Student',
          photoURL: u.photoURL || fsDoc.photoURL || '',
          emailVerified: u.emailVerified,
          disabled: u.disabled,
          role: isOwner ? 'owner' : fsDoc.role || 'student',
          status: isOwner ? 'approved' : fsDoc.status || 'pending',
          createdAt: fsDoc.createdAt || u.metadata.creationTime,
          lastLoginAt: fsDoc.lastLoginAt || u.metadata.lastSignInTime || null,
          reviewedAt: fsDoc.reviewedAt || null,
        };
      });

      return { statusCode: 200, headers, body: JSON.stringify({ users }) };
    }

    if (event.httpMethod === 'POST') {
      const body = JSON.parse(event.body || '{}');
      const targetUid = String(body.uid || '').trim();
      if (!targetUid) {
        return { statusCode: 400, headers, body: JSON.stringify({ error: 'Missing target uid.' }) };
      }

      if (targetUid === decoded.uid) {
        return { statusCode: 400, headers, body: JSON.stringify({ error: 'Cannot change status of owner account.' }) };
      }

      const now = new Date().toISOString();

      if (path.endsWith('/approve')) {
        await auth.updateUser(targetUid, { disabled: false });
        await auth.setCustomUserClaims(targetUid, { approved: true, role: 'student' });
        await db.collection('users').doc(targetUid).set(
          { status: 'approved', role: 'student', reviewedAt: now, reviewedBy: decoded.email || decoded.uid },
          { merge: true }
        );
        return { statusCode: 200, headers, body: JSON.stringify({ ok: true, status: 'approved' }) };
      }

      if (path.endsWith('/reject')) {
        await auth.setCustomUserClaims(targetUid, { approved: false, role: 'rejected' });
        await auth.revokeRefreshTokens(targetUid);
        await db.collection('users').doc(targetUid).set(
          { status: 'rejected', role: 'rejected', reviewedAt: now, reviewedBy: decoded.email || decoded.uid },
          { merge: true }
        );
        return { statusCode: 200, headers, body: JSON.stringify({ ok: true, status: 'rejected' }) };
      }

      if (path.endsWith('/revoke')) {
        await auth.setCustomUserClaims(targetUid, { approved: false, role: 'revoked' });
        await auth.revokeRefreshTokens(targetUid);
        await db.collection('users').doc(targetUid).set(
          { status: 'revoked', role: 'revoked', reviewedAt: now, reviewedBy: decoded.email || decoded.uid },
          { merge: true }
        );
        return { statusCode: 200, headers, body: JSON.stringify({ ok: true, status: 'revoked' }) };
      }
    }

    return { statusCode: 404, headers, body: JSON.stringify({ error: 'Unknown admin endpoint.' }) };
  } catch (err) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: err instanceof Error ? err.message : 'Admin API error' }),
    };
  }
}
