import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import { getFirebaseServices, isFirebaseConfigured, OWNER_EMAIL } from '../services/firebase';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'revoked';
export type UserRole = 'owner' | 'student' | 'rejected' | 'revoked';

export interface UserApprovalRecord {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  status: ApprovalStatus;
  role: UserRole;
  createdAt: string;
  lastLoginAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

interface AuthContextValue {
  configured: boolean;
  authLoading: boolean;
  firebaseUser: User | null;
  userRecord: UserApprovalRecord | null;
  isOwner: boolean;
  isApproved: boolean;
  authError: string;
  clearAuthError: () => void;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  sendForgotPassword: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  logout: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const configured = isFirebaseConfigured();
  const [authLoading, setAuthLoading] = useState(configured);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userRecord, setUserRecord] = useState<UserApprovalRecord | null>(null);
  const [authError, setAuthError] = useState('');

  const clearAuthError = useCallback(() => setAuthError(''), []);

  useEffect(() => {
    const services = getFirebaseServices();
    if (!services) {
      setAuthLoading(false);
      return;
    }

    let unsubDoc: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(services.auth, async (user) => {
      if (unsubDoc) {
        unsubDoc();
        unsubDoc = null;
      }

      setFirebaseUser(user);
      if (!user) {
        setUserRecord(null);
        setAuthLoading(false);
        return;
      }

      const emailLower = (user.email || '').toLowerCase();
      const isOwnerAccount = emailLower === OWNER_EMAIL && user.emailVerified;
      const userRef = doc(services.firestore, 'users', user.uid);
      const now = new Date().toISOString();

      try {
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          const initialDoc: UserApprovalRecord = {
            uid: user.uid,
            email: user.email || '',
            displayName: user.displayName || user.email?.split('@')[0] || 'Student',
            photoURL: user.photoURL || '',
            status: isOwnerAccount ? 'approved' : 'pending',
            role: isOwnerAccount ? 'owner' : 'student',
            createdAt: now,
            lastLoginAt: now,
          };
          await setDoc(userRef, initialDoc);
        } else {
          await updateDoc(userRef, {
            lastLoginAt: now,
            displayName: user.displayName || snap.data().displayName || 'Student',
            photoURL: user.photoURL || snap.data().photoURL || '',
          }).catch(() => {});
        }
      } catch (err) {
        console.error('Failed to sync user record in Firestore:', err);
      }

      unsubDoc = onSnapshot(
        userRef,
        (docSnap) => {
          if (docSnap.exists()) {
            setUserRecord(docSnap.data() as UserApprovalRecord);
          }
          setAuthLoading(false);
        },
        (err) => {
          console.error('Firestore user listener error:', err);
          setAuthLoading(false);
        }
      );
    });

    return () => {
      unsubAuth();
      if (unsubDoc) unsubDoc();
    };
  }, []);

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    const services = getFirebaseServices();
    if (!services) return;
    setAuthError('');
    try {
      await signInWithEmailAndPassword(services.auth, email.trim(), password);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Login failed.');
      throw err;
    }
  }, []);

  const registerWithEmail = useCallback(async (name: string, email: string, password: string) => {
    const services = getFirebaseServices();
    if (!services) return;
    setAuthError('');
    try {
      const cred = await createUserWithEmailAndPassword(services.auth, email.trim(), password);
      if (name.trim()) {
        await updateProfile(cred.user, { displayName: name.trim() });
      }
      await sendEmailVerification(cred.user).catch(() => {});
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Registration failed.');
      throw err;
    }
  }, []);

  const loginWithGoogle = useCallback(async () => {
    const services = getFirebaseServices();
    if (!services) return;
    setAuthError('');
    try {
      await signInWithPopup(services.auth, services.googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In failed.');
      throw err;
    }
  }, []);

  const sendForgotPassword = useCallback(async (email: string) => {
    const services = getFirebaseServices();
    if (!services) return;
    setAuthError('');
    try {
      await sendPasswordResetEmail(services.auth, email.trim());
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Password reset failed.');
      throw err;
    }
  }, []);

  const resendVerification = useCallback(async () => {
    const services = getFirebaseServices();
    if (!services?.auth.currentUser) return;
    await sendEmailVerification(services.auth.currentUser);
  }, []);

  const logout = useCallback(async () => {
    const services = getFirebaseServices();
    if (!services) return;
    await signOut(services.auth);
    setUserRecord(null);
  }, []);

  const getIdToken = useCallback(async () => {
    const services = getFirebaseServices();
    if (!services?.auth.currentUser) return null;
    return services.auth.currentUser.getIdToken(true);
  }, []);

  const isOwner = Boolean(
    firebaseUser &&
      firebaseUser.email?.toLowerCase() === OWNER_EMAIL &&
      firebaseUser.emailVerified &&
      (userRecord?.role === 'owner' || !userRecord)
  );

  const isApproved = Boolean(
    firebaseUser && (isOwner || userRecord?.status === 'approved')
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      configured,
      authLoading,
      firebaseUser,
      userRecord,
      isOwner,
      isApproved,
      authError,
      clearAuthError,
      loginWithEmail,
      registerWithEmail,
      loginWithGoogle,
      sendForgotPassword,
      resendVerification,
      logout,
      getIdToken,
    }),
    [
      configured,
      authLoading,
      firebaseUser,
      userRecord,
      isOwner,
      isApproved,
      authError,
      clearAuthError,
      loginWithEmail,
      registerWithEmail,
      loginWithGoogle,
      sendForgotPassword,
      resendVerification,
      logout,
      getIdToken,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
