import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { getCurrentUserRecord } from '../lib/store';
import type { User } from '../lib/store';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  setUser: (user: User | null) => void;
}

const AuthContext = createContext<AuthContextType>({ user: null, loading: true, setUser: () => {} });

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    // Check initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        const cachedUser = localStorage.getItem(`fc_user_${session.user.id}`);
        if (cachedUser) {
          try {
            const parsedUser = JSON.parse(cachedUser);
            if (mounted) {
              setUser(parsedUser);
              setLoading(false); // Optimistically stop loading!
            }
          } catch (e) {
            console.error(e);
          }
        }

        getCurrentUserRecord(session.user.id).then((userDoc) => {
          if (mounted) {
            setUser(userDoc);
            if (userDoc) {
              localStorage.setItem(`fc_user_${session.user.id}`, JSON.stringify(userDoc));
            } else {
              localStorage.removeItem(`fc_user_${session.user.id}`);
            }
          }
        }).catch((err) => {
          console.error("Failed to fetch user:", err);
          if (mounted && !cachedUser) setUser(null);
        }).finally(() => {
          if (mounted) setLoading(false);
        });
      } else {
        if (mounted) {
          setUser(null);
          setLoading(false);
        }
      }
    }).catch((err) => {
      console.error("Failed to get session:", err);
      if (mounted) {
        setUser(null);
        setLoading(false);
      }
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'INITIAL_SESSION') return; // Handled by getSession above
      
      try {
        if (session?.user) {
          const userDoc = await getCurrentUserRecord(session.user.id);
          if (mounted) {
            setUser(userDoc);
            if (userDoc) {
              localStorage.setItem(`fc_user_${session.user.id}`, JSON.stringify(userDoc));
            } else {
              localStorage.removeItem(`fc_user_${session.user.id}`);
            }
          }
        } else {
          if (mounted) setUser(null);
        }
      } catch (err) {
        console.error("Auth state change error:", err);
        if (mounted) setUser(null);
      } finally {
        if (mounted) setLoading(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, setUser }}>
        {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
