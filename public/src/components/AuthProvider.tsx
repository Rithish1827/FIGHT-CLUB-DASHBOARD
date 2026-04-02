import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth, getCurrentUserRecord } from '../lib/store';
import { onAuthStateChanged } from 'firebase/auth';
import type { User } from '../lib/store';

interface AuthContextType {
  user: User | null;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType>({ user: null, loading: true });

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        // Fetch custom user doc from Firestore
        const userDoc = await getCurrentUserRecord(firebaseUser.uid);
        setUser(userDoc);
        if (userDoc) {
          import('../lib/store').then(({ registerPushNotifications, registerForegroundNotificationListener }) => {
            registerPushNotifications(firebaseUser.uid);
            registerForegroundNotificationListener();
          });
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
