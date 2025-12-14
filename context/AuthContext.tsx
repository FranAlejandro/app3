import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { authLogin, authRegister, getTokenFromStorage, saveToken } from '../services/api';

function decodeJwt(token: string): any {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map(function (c) {
          return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        })
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
}


type AuthContextValue = {
  email: string | null;
  token: string | null;
  userId: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  register: (email: string, password: string) => Promise<{ success: boolean; message: string }>;
  login: (email: string, password: string) => Promise<{ success: boolean; message: string }>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [email, setEmail] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const stored = await getTokenFromStorage();
        if (stored) {
          setToken(stored);
          const decoded = decodeJwt(stored);
          if (decoded && (decoded.id || decoded.userId || decoded.sub)) {
            setUserId(decoded.id || decoded.userId || decoded.sub);
          }
        }
      } catch (e) {
        console.warn('Error restoring auth', e);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const register = async (emailParam: string, password: string): Promise<{ success: boolean; message: string }> => {
    try {
      if (!emailParam || !password) return { success: false, message: 'Por favor completa todos los campos' };
      const res = await authRegister(emailParam, password);
      const message = res?.message || res?.data?.message || 'Cuenta creada';
      return { success: true, message };
    } catch (err: any) {
      const message = err?.body?.error || err?.body?.message || 'Error al crear la cuenta';
      return { success: false, message };
    }
  };

  const login = async (emailParam: string, password: string): Promise<{ success: boolean; message: string }> => {
    try {
      if (!emailParam || !password) return { success: false, message: 'Por favor completa todos los campos' };
      const res = await authLogin(emailParam, password);
      const tokenRes = res?.data?.token || res.token || res.accessToken || null;
      if (!tokenRes) return { success: false, message: 'Token no recibido del servidor' };
      await saveToken(tokenRes);
      setToken(tokenRes);

      // Extract userId from response or token
      let uId = res?.data?.user?.id || res?.user?.id || res?.userId || null;
      if (!uId && tokenRes) {
        const decoded = decodeJwt(tokenRes);
        uId = decoded?.id || decoded?.userId || decoded?.sub;
      }

      if (uId) {
        setUserId(uId);
      }

      // API returns userId but not necessarily user email; keep provided email as fallback
      setEmail(emailParam);
      return { success: true, message: 'Inicio de sesión exitoso' };
    } catch (err: any) {
      const message = err?.body?.error || err?.body?.message || 'Email o contraseña incorrectos';
      return { success: false, message };
    }
  };

  const logout = async (): Promise<void> => {
    try {
      await saveToken(null);
      setToken(null);
      setEmail(null);
      setUserId(null);
    } catch (e) {
      console.warn('Error logging out', e);
    }
  };

  const value = useMemo(
    () => ({
      email,
      token,
      userId,
      isAuthenticated: !!token,
      isLoading,
      register,
      login,
      logout,
    }),
    [email, token, userId, isLoading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}



