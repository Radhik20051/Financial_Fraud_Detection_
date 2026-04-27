import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';

export interface AuthUser {
  id: string;
  username: string;
  full_name?: string;
  gender?: string;
  pan_card?: string;
  balance: number;
  latest_login?: string;
  createdAt?: string;
  isAdmin?: boolean;
}

export interface SignupData {
  username: string;
  full_name?: string;
  gender?: string;
  pan_card?: string;
  mpin: string;
}

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (username: string, mpin: string) => Promise<AuthUser>;
  signup: (data: SignupData) => Promise<AuthUser>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

const DEMO_USER: AuthUser = {
  id: 'demo-user-001',
  username: 'demo@fraudlens.ai',
  full_name: 'Demo User',
  balance: 125000.50,
  latest_login: new Date().toISOString(),
  createdAt: '2024-01-01T00:00:00.000Z',
  isAdmin: false,
};

const DEMO_ADMIN: AuthUser = {
  id: 'demo-admin-001',
  username: 'admin@fraudlens.ai',
  full_name: 'Admin User',
  balance: 0,
  latest_login: new Date().toISOString(),
  createdAt: '2024-01-01T00:00:00.000Z',
  isAdmin: true,
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(
    () => localStorage.getItem('fl_token')
  );
  const [isLoading, setIsLoading] = useState(true);

  const isAuthenticated = !!user;

  const logout = useCallback(() => {
    localStorage.removeItem('fl_token');
    localStorage.removeItem('fl_demo_user');
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const storedToken = localStorage.getItem('fl_token');
    const storedDemoUser = localStorage.getItem('fl_demo_user');
    
    if (!storedToken) return;
    
    if (storedDemoUser === 'true') {
      const isAdmin = storedToken.includes('admin');
      setUser(isAdmin ? DEMO_ADMIN : DEMO_USER);
      return;
    }

    try {
      const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';
      const res = await fetch(`${BASE_URL}/users/me`, {
        headers: { Authorization: `Bearer ${storedToken}` }
      });
      const userData = await res.json();
      setUser(userData);
    } catch {
      logout();
    }
  }, [logout]);

  useEffect(() => {
    if (token) {
      refreshUser().finally(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }
  }, []);

  const login = async (username: string, mpin: string): Promise<AuthUser> => {
    if (username === 'demo@fraudlens.ai' && mpin === 'demo123') {
      const demoToken = `demo-token-${Date.now()}`;
      localStorage.setItem('fl_token', demoToken);
      localStorage.setItem('fl_demo_user', 'true');
      setToken(demoToken);
      setUser(DEMO_USER);
      return DEMO_USER;
    }

    if (username === 'admin@fraudlens.ai' && mpin === 'admin123') {
      const demoToken = `demo-admin-token-${Date.now()}`;
      localStorage.setItem('fl_token', demoToken);
      localStorage.setItem('fl_demo_user', 'true');
      setToken(demoToken);
      setUser(DEMO_ADMIN);
      return DEMO_ADMIN;
    }

    try {
      const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';
      const res = await fetch(`${BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, mpin }),
      });
      
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Invalid credentials');
      }
      
      const data = await res.json();
      localStorage.setItem('fl_token', data.token);
      localStorage.removeItem('fl_demo_user');
      setToken(data.token);
      setUser(data.user);
      return data.user;
    } catch (err) {
      if (err instanceof Error) throw err;
      throw new Error('Invalid credentials. Please try again.');
    }
  };

  const signup = async (_formData: SignupData): Promise<AuthUser> => {
    const demoToken = `demo-token-${Date.now()}`;
    localStorage.setItem('fl_token', demoToken);
    localStorage.setItem('fl_demo_user', 'true');
    setToken(demoToken);
    setUser(DEMO_USER);
    return DEMO_USER;
  };

  return (
    <AuthContext.Provider
      value={{ user, token, isLoading, isAuthenticated, login, signup, logout, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
