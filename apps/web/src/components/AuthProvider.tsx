'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch, getStoredToken, setStoredToken } from '@/lib/api';

export interface AuthUser {
  id: string;
  email: string;
  arabicName: string;
  englishName: string;
  displayName: string;
  role: 'SUPER_ADMIN' | 'INSTITUTION_ADMIN' | 'TRAINER' | 'STUDENT' | 'CUSTOMER';
  avatarUrl: string | null;
  phone?: string | null;
  institutionId: string | null;
  institution?: {
    id: string;
    slug: string;
    nameAr: string;
    nameEn: string;
    city: string;
    studentSharePct: string;
    institutionSharePct: string;
    platformFeePct: string;
  } | null;
  studentProfile?: any;
  trainerProfile?: any;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  cartCount: number;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (payload: any) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  refreshCart: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [cartCount, setCartCount] = useState(0);

  const refreshCart = useCallback(async () => {
    try {
      const token = getStoredToken();
      if (!token) {
        setCartCount(0);
        return;
      }
      const cart = await apiFetch<{ items: Array<{ quantity: number }> }>('/cart');
      const count = cart.items.reduce((acc, i) => acc + i.quantity, 0);
      setCartCount(count);
    } catch {
      setCartCount(0);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const me = await apiFetch<AuthUser>('/auth/me');
      setUser(me);
      await refreshCart();
    } catch {
      setUser(null);
      setCartCount(0);
    } finally {
      setLoading(false);
    }
  }, [refreshCart]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    const res = await apiFetch<{ accessToken: string; user: AuthUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
      skipAuth: true,
    });
    setStoredToken(res.accessToken);
    setUser(res.user);
    await refreshCart();
    return res.user;
  };

  const register = async (payload: any) => {
    const res = await apiFetch<{ accessToken: string; user: AuthUser }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuth: true,
    });
    setStoredToken(res.accessToken);
    setUser(res.user);
    await refreshCart();
    return res.user;
  };

  const logout = async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setStoredToken(null);
    setUser(null);
    setCartCount(0);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, cartCount, login, register, logout, refreshUser, refreshCart }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
