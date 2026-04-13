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

let initialFetchPromise: Promise<User | null> | null = null;

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    // Check initial session
    const initializeAuth = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error || !session?.user) {
          if (mounted) {
            setUser(null);
            setLoading(false);
          }
          return;
        }

        const cachedUser = localStorage.getItem(`fc_user_${session.user.id}`);
        if (cachedUser) {
          try {
            const parsedUser = JSON.parse(cachedUser);
            if (mounted) {
              setUser(parsedUser);
              setLoading(false); // Instantly show UI if cached!
            }
          } catch (e) {
            console.error(e);
          }
        }

        // Deduplicate concurrent StrictMode fetches
        if (!initialFetchPromise) {
          initialFetchPromise = getCurrentUserRecord(session.user.id);
        }
        
        const userDoc = await initialFetchPromise;
        
        if (mounted) {
          setUser(userDoc);
          if (userDoc) {
            localStorage.setItem(`fc_user_${session.user.id}`, JSON.stringify(userDoc));
          } else {
            localStorage.removeItem(`fc_user_${session.user.id}`);
          }
        }
      } catch (err) {
        console.error("Failed to get session:", err);
        if (mounted) setUser(null);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    initializeAuth();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'INITIAL_SESSION') return;
      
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
        // Only force loading to false if we are actually tracking a state change that was blocking UI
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
