import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { getCurrentUserRecord } from '../lib/store';
import type { User } from '../lib/store';
import toast from 'react-hot-toast';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  setUser: (user: User | null) => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  setUser: () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const loadUserFromSession = async () => {
      try {
        setLoading(true);

        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session?.user) {
          if (isMounted) {
            setUser(null);
            setLoading(false);
          }
          return;
        }

        const userDoc = await getCurrentUserRecord(session.user.id);
        const intent = sessionStorage.getItem('googleAuthIntent');

        if (!userDoc) {
          // session exists but custom user row missing -> clear broken auth state
          if (intent === 'LOGIN') {
            toast.error('Account not found. Please sign up instead.');
            sessionStorage.removeItem('googleAuthIntent');
          }
          await supabase.auth.signOut();
          if (isMounted) {
            setUser(null);
            setLoading(false);
          }
          return;
        }

        if (intent) {
          sessionStorage.removeItem('googleAuthIntent');
        }

        if (isMounted) {
          setUser(userDoc);
          setLoading(false);
        }
      } catch (error) {
        console.error('Auth init error:', error);
        await supabase.auth.signOut();
        if (isMounted) {
          setUser(null);
          setLoading(false);
        }
      }
    };

    loadUserFromSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      // keep this callback lightweight
      console.log('Auth event:', event);

      if (!isMounted) return;

      if (event === 'SIGNED_OUT') {
        setUser(null);
        setLoading(false);
        return;
      }

      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        if (!session?.user) {
          setUser(null);
          setLoading(false);
          return;
        }

        // fetch profile outside of complicated branching
        getCurrentUserRecord(session.user.id)
          .then(async (userDoc) => {
            const intent = sessionStorage.getItem('googleAuthIntent');
            if (!userDoc) {
              if (intent === 'LOGIN') {
                toast.error('Account not found. Please sign up instead.');
                sessionStorage.removeItem('googleAuthIntent');
              }
              await supabase.auth.signOut();
              if (isMounted) {
                setUser(null);
              }
              return;
            }

            if (intent) {
              sessionStorage.removeItem('googleAuthIntent');
            }

            if (isMounted) {
              setUser(userDoc);
            }
          })
          .catch(async (error) => {
            console.error('Auth change profile fetch error:', error);
            await supabase.auth.signOut();
            if (isMounted) {
              setUser(null);
            }
          })
          .finally(() => {
            if (isMounted) {
              setLoading(false);
            }
          });

        return;
      }

      // fallback
      setLoading(false);
    });

    return () => {
      isMounted = false;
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
