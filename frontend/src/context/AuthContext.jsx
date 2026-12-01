import { createContext, useContext, useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from "firebase/auth";
import { auth, googleProvider, isFirebaseConfigured } from "../services/firebase";
import { qrApi } from "../services/qrApi";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setLoading(false);
      if (firebaseUser) {
        // Ensure Firestore user document exists on backend without blocking UI
        qrApi.getProfile().catch(() => {});
      }
    });

    return () => unsubscribe();
  }, []);

  const ensureConfigured = () => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error(
        "Firebase Authentication is not configured yet. Add your Firebase keys to frontend/.env."
      );
    }
  };

  const register = async (name, email, password) => {
    ensureConfigured();
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    if (name?.trim()) {
      await updateProfile(cred.user, { displayName: name.trim() });
      // Refresh user object so UI gets updated displayName immediately
      setUser({ ...cred.user, displayName: name.trim() });
    }
    try {
      await qrApi.getProfile();
    } catch {
      // Non-fatal if backend is starting up
    }
    return cred.user;
  };

  const login = async (email, password) => {
    ensureConfigured();
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return cred.user;
  };

  const loginWithGoogle = async () => {
    ensureConfigured();
    const cred = await signInWithPopup(auth, googleProvider);
    return cred.user;
  };

  const resetPassword = async (email) => {
    ensureConfigured();
    await sendPasswordResetEmail(auth, email);
  };

  const logout = async () => {
    if (!auth) return;
    await signOut(auth);
  };

  const refreshUser = async () => {
    if (auth?.currentUser) {
      await auth.currentUser.reload();
      setUser({ ...auth.currentUser });
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isFirebaseConfigured,
        register,
        login,
        loginWithGoogle,
        resetPassword,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
