import React, { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signOut, User as FbUser } from "firebase/auth";
import { auth } from "./firebase";
import { usersApi, UserDoc, ensureSeed } from "./data";

type AuthContextType = {
  user: (UserDoc & { uid: string }) | null;
  fbUser: FbUser | null;
  loading: boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
  user: null, fbUser: null, loading: true,
  refresh: async () => {}, logout: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [fbUser, setFbUser] = useState<FbUser | null>(null);
  const [user, setUser] = useState<(UserDoc & { uid: string }) | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = async (u: FbUser | null) => {
    if (!u) { setUser(null); return; }
    const profile = await usersApi.get(u.uid);
    if (profile) setUser({ ...profile, uid: u.uid });
    else setUser(null);
  };

  const refresh = async () => { await loadProfile(fbUser); };

  useEffect(() => {
    // fire and forget seed
    ensureSeed().catch((e) => console.warn("Seed error:", e));
    const unsub = onAuthStateChanged(auth, async (u) => {
      setFbUser(u);
      await loadProfile(u);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const logout = async () => {
    await signOut(auth);
    setUser(null); setFbUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, fbUser, loading, refresh, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
