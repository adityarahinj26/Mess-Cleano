import React, { createContext, useContext, useEffect, useState } from 'react';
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
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import type { UserProfile, UserRole } from '../types/cleancanteen';

const BOOTSTRAPPED_ADMIN_EMAIL = 'aniruddhapande07@gmail.com';

interface RegisterInput {
  fullName: string;
  email: string;
  studentId: string;
  department: string;
  password: string;
}

interface AuthContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  userProfile: UserProfile | null;
  activePortal: UserRole;
  setActivePortal: (portal: UserRole) => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerStudent: (input: RegisterInput) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  sendResetEmail: (email: string) => Promise<void>;
  sendVerification: () => Promise<void>;
  updateUserProfile: (updates: {
    fullName?: string;
    studentId?: string;
    department?: string;
    photoURL?: string;
  }) => Promise<void>;
  signOutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '');
  return cleaned || `STU${Date.now().toString().slice(-6)}`;
}

export function mapAuthErrorMessage(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid college email or password. Please check your credentials.';
    case 'auth/email-already-in-use':
      return 'An account with this college email already exists. Please sign in instead.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid college email address.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completion.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled in Firebase Authentication yet. Please use "Continue with Google" or enable Email/Password in Firebase Console.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    default:
      return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [activePortal, setActivePortalState] = useState<UserRole>('student');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('cleancanteen_dark') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('cleancanteen_dark', String(darkMode));
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  const toggleDarkMode = () => setDarkMode((prev) => !prev);

  const setActivePortal = (portal: UserRole) => {
    if (portal === 'admin' && userProfile?.role !== 'admin') {
      setActivePortalState('student');
      return;
    }
    setActivePortalState(portal);
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setUserProfile(null);
        setActivePortalState('student');
        setAuthReady(true);
        return;
      }

      const userDocPath = `users/${user.uid}`;
      try {
        const userRef = doc(db, 'users', user.uid);
        const snap = await getDoc(userRef);

        const isVerifiedBootstrapAdmin =
          user.emailVerified &&
          user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

        if (snap.exists()) {
          const data = snap.data() as UserProfile;
          let resolvedRole: UserRole = data.role === 'admin' ? 'admin' : 'student';
          if (isVerifiedBootstrapAdmin && resolvedRole !== 'admin') {
            await updateDoc(userRef, {
              role: 'admin',
              updatedAt: serverTimestamp(),
            });
            resolvedRole = 'admin';
          }
          const profile: UserProfile = {
            ...data,
            role: resolvedRole,
          };
          setUserProfile(profile);
          setActivePortalState(resolvedRole === 'admin' ? 'admin' : 'student');
        } else {
          const displayName =
            (user.displayName && user.displayName.trim().length >= 2
              ? user.displayName.trim()
              : user.email?.split('@')[0] || 'Campus Student'
            ).slice(0, 80);
          const role: UserRole = isVerifiedBootstrapAdmin ? 'admin' : 'student';
          const defaultStudentId =
            role === 'admin'
              ? 'MGR-CANTEEN-01'
              : `STU-${sanitizeId(user.uid.slice(0, 6)).toUpperCase()}`;

          const newProfile: Record<string, unknown> = {
            uid: user.uid,
            fullName: displayName,
            email: (user.email || 'student@college.edu').slice(0, 120),
            studentId: defaultStudentId,
            department: role === 'admin' ? 'Canteen Operations' : 'Computer Science (CSE)',
            role,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (user.photoURL && user.photoURL.length <= 2048) {
            newProfile.photoURL = user.photoURL;
          }

          await setDoc(userRef, newProfile);
          const hydrated: UserProfile = {
            uid: user.uid,
            fullName: displayName,
            email: String(newProfile.email),
            studentId: defaultStudentId,
            department: String(newProfile.department),
            role,
            photoURL: user.photoURL || undefined,
          };
          setUserProfile(hydrated);
          setActivePortalState(role === 'admin' ? 'admin' : 'student');
        }
      } catch (err) {
        console.error('Failed to load/create user profile:', err);
        setAuthReady(true);
        handleFirestoreError(err, OperationType.GET, userDocPath);
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  const signInWithEmail = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const registerStudent = async (input: RegisterInput) => {
    const cred = await createUserWithEmailAndPassword(auth, input.email.trim(), input.password);
    await updateProfile(cred.user, { displayName: input.fullName.trim() });

    const userRef = doc(db, 'users', cred.user.uid);
    const payload = {
      uid: cred.user.uid,
      fullName: input.fullName.trim().slice(0, 80),
      email: input.email.trim().slice(0, 120),
      studentId: input.studentId.trim().slice(0, 32),
      department: input.department.trim().slice(0, 64),
      role: 'student' as const, // Strictly student on self-registration
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(userRef, payload);
      setUserProfile({
        uid: cred.user.uid,
        fullName: payload.fullName,
        email: payload.email,
        studentId: payload.studentId,
        department: payload.department,
        role: 'student',
      });
      setActivePortalState('student');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${cred.user.uid}`);
    }

    try {
      await sendEmailVerification(cred.user);
    } catch {
      // Verification email is non-blocking for demo onboarding
    }
  };

  const signInWithGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const sendResetEmail = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const sendVerification = async () => {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    }
  };

  const updateUserProfile = async (updates: {
    fullName?: string;
    studentId?: string;
    department?: string;
    photoURL?: string;
  }) => {
    if (!firebaseUser || !userProfile) return;
    const userRef = doc(db, 'users', firebaseUser.uid);
    const sanitizedUpdates: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.fullName && updates.fullName.trim().length >= 2) {
      sanitizedUpdates.fullName = updates.fullName.trim().slice(0, 80);
    }
    if (updates.studentId && updates.studentId.trim().length >= 2) {
      sanitizedUpdates.studentId = updates.studentId.trim().slice(0, 32);
    }
    if (updates.department && updates.department.trim().length >= 2) {
      sanitizedUpdates.department = updates.department.trim().slice(0, 64);
    }
    if (updates.photoURL && updates.photoURL.length <= 2048) {
      sanitizedUpdates.photoURL = updates.photoURL;
    }

    try {
      await updateDoc(userRef, sanitizedUpdates);
      setUserProfile((prev) =>
        prev
          ? {
              ...prev,
              fullName: (sanitizedUpdates.fullName as string) || prev.fullName,
              studentId: (sanitizedUpdates.studentId as string) || prev.studentId,
              department: (sanitizedUpdates.department as string) || prev.department,
              photoURL: (sanitizedUpdates.photoURL as string) || prev.photoURL,
            }
          : prev
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
    }
  };

  const signOutUser = async () => {
    await signOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        authReady,
        firebaseUser,
        userProfile,
        activePortal,
        setActivePortal,
        darkMode,
        toggleDarkMode,
        signInWithEmail,
        registerStudent,
        signInWithGoogle,
        sendResetEmail,
        sendVerification,
        updateUserProfile,
        signOutUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
