import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ApiError, apiFetch, setAuthToken, setUnauthorizedHandler } from '../lib/api.ts';
import { PUBLIC_FALLBACK_BOOTSTRAP } from '../data/publicFallback.ts';
import { TRANSLATIONS, type TranslationDict } from '../shared/i18n.ts';
import type { AdminTabId, Permission } from '../shared/rbac.ts';
import type {
  AuthUser,
  Branch,
  CMSConfig,
  CulturalRegion,
  Currency,
  EventPackage,
  JournalArticle,
  Language,
  MenuCategory,
  MenuItem,
  Promotion,
  Role,
} from '../shared/types.ts';

export interface CartItem {
  key: string;
  menuItemId: string;
  name: string;
  imageUrl: string;
  unitPrice: number;
  qty: number;
  variantId?: string;
  variantName?: string;
  modifierIds: string[];
  modifierNames: string[];
  note?: string;
}

export interface PublicTable {
  id: string;
  branchId: string;
  code: string;
  floor: string;
  zone: string;
  capacity: number;
  status: string;
  qrCode: string;
}

export interface BootstrapData {
  cms: CMSConfig;
  branches: Branch[];
  categories: MenuCategory[];
  menuItems: MenuItem[];
  eventPackages: EventPackage[];
  promotions: Promotion[];
  culturalRegions: CulturalRegion[];
  journalArticles: JournalArticle[];
  tablesPublic: PublicTable[];
  demoNote: string;
  mode?: 'demo' | 'production';
}

export type BootstrapSource = 'live' | 'cache' | 'bundled';
export type AuthStatus = 'idle' | 'checking' | 'authenticated' | 'expired' | 'unauthenticated';

interface ToastMsg {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface SessionResponse {
  authenticated: boolean;
  user: AuthUser;
  permissions: Permission[];
  allowedTabs: AdminTabId[];
  defaultPath: string;
  mode: 'demo' | 'production';
  expiresAt?: string;
}

interface DemoLoginResponse extends SessionResponse {
  token: string;
}

const BOOTSTRAP_CACHE_KEY = 'mh_public_bootstrap_v1';

function isValidBootstrapShape(data: unknown): data is BootstrapData {
  if (!data || typeof data !== 'object') return false;
  const d = data as Partial<BootstrapData>;
  return (
    Boolean(d.cms && Array.isArray(d.cms.homepageSections) && d.cms.businessLines) &&
    Array.isArray(d.branches) &&
    d.branches.length > 0 &&
    Array.isArray(d.categories) &&
    Array.isArray(d.menuItems) &&
    d.menuItems.length > 0 &&
    Array.isArray(d.eventPackages) &&
    Array.isArray(d.promotions) &&
    Array.isArray(d.culturalRegions) &&
    Array.isArray(d.journalArticles)
  );
}

function loadCachedBootstrap(): { data: BootstrapData; source: BootstrapSource } {
  try {
    const raw = localStorage.getItem(BOOTSTRAP_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isValidBootstrapShape(parsed)) {
        return { data: parsed, source: 'cache' };
      }
    }
  } catch {
    // ignore storage/parse issues
  }
  return { data: PUBLIC_FALLBACK_BOOTSTRAP, source: 'bundled' };
}

interface AppContextValue {
  route: string;
  navigate: (path: string) => void;
  lang: Language;
  setLang: (l: Language) => void;
  t: TranslationDict;
  currency: Currency;
  setCurrency: (c: Currency) => void;
  activeBranchId: string;
  setActiveBranchId: (id: string) => void;
  bootstrap: BootstrapData;
  loadingBootstrap: boolean;
  bootstrapSource: BootstrapSource;
  backendOnline: boolean;
  bootstrapError: string | null;
  lastSyncedAt: string | null;
  refreshBootstrap: () => Promise<void>;
  cart: CartItem[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (item: MenuItem, opts?: { qty?: number; variantId?: string; modifierIds?: string[]; note?: string }) => void;
  updateCartQty: (key: string, delta: number) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;
  favorites: string[];
  toggleFavorite: (id: string) => void;
  user: AuthUser | null;
  authStatus: AuthStatus;
  authError: string | null;
  permissions: Permission[];
  allowedTabs: AdminTabId[];
  sessionExpiresAt: string | null;
  appMode: 'demo' | 'production';
  checkSession: () => Promise<boolean>;
  demoLogin: (role: Role, name?: string) => Promise<{ user: AuthUser; defaultPath: string }>;
  logout: () => Promise<void>;
  toast: (message: string, type?: ToastMsg['type']) => void;
  toasts: ToastMsg[];
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialSnapshot = useMemo(() => loadCachedBootstrap(), []);
  const [route, setRoute] = useState<string>(() => `${window.location.pathname || '/'}${window.location.search || ''}`);
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('mh_lang') as Language;
      return saved && TRANSLATIONS[saved] ? saved : 'vi';
    } catch {
      return 'vi';
    }
  });
  const [currency, setCurrencyState] = useState<Currency>(() => {
    try {
      const saved = localStorage.getItem('mh_currency') as Currency;
      return saved === 'MYR' || saved === 'USD' ? saved : 'VND';
    } catch {
      return 'VND';
    }
  });
  const [activeBranchId, setActiveBranchId] = useState<string>('br-q1');
  const [bootstrap, setBootstrap] = useState<BootstrapData>(initialSnapshot.data);
  const [bootstrapSource, setBootstrapSource] = useState<BootstrapSource>(initialSnapshot.source);
  const [backendOnline, setBackendOnline] = useState<boolean>(true);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [loadingBootstrap, setLoadingBootstrap] = useState(true);
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem('mh_cart');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('mh_favs');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  // Authenticated user lives strictly in React state (never persisted in localStorage)
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatus>('idle');
  const [authError, setAuthError] = useState<string | null>(null);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [allowedTabs, setAllowedTabs] = useState<AdminTabId[]>([]);
  const [sessionExpiresAt, setSessionExpiresAt] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMsg[]>([]);
  const retryTimerRef = useRef<number | null>(null);

  const toast = useCallback((message: string, type: ToastMsg['type'] = 'success') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((x) => x.id !== id));
    }, 3200);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler((code, message) => {
      setAuthToken(null);
      setUser(null);
      setPermissions([]);
      setAllowedTabs([]);
      setSessionExpiresAt(null);
      setAuthStatus(code === 'SESSION_EXPIRED' || code === 'SESSION_REVOKED' ? 'expired' : 'unauthenticated');
      setAuthError(message || 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  const setLang = useCallback((l: Language) => {
    setLangState(l);
    try {
      localStorage.setItem('mh_lang', l);
      document.documentElement.lang = l;
    } catch {
      // ignore
    }
  }, []);

  const setCurrency = useCallback((c: Currency) => {
    setCurrencyState(c);
    try {
      localStorage.setItem('mh_currency', c);
    } catch {
      // ignore
    }
  }, []);

  const navigate = useCallback((path: string) => {
    const current = `${window.location.pathname}${window.location.search}`;
    if (current !== path) {
      window.history.pushState({}, '', path);
    }
    setRoute(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPop = () => setRoute(`${window.location.pathname || '/'}${window.location.search || ''}`);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const refreshBootstrap = useCallback(async (attempt = 0) => {
    setLoadingBootstrap(true);
    try {
      const data = await apiFetch<unknown>('/api/bootstrap', { timeoutMs: 8000 });
      if (!isValidBootstrapShape(data)) {
        throw new Error('Cấu trúc dữ liệu máy chủ không hợp lệ.');
      }
      setBootstrap(data);
      setBootstrapSource('live');
      setBackendOnline(true);
      setBootstrapError(null);
      setLastSyncedAt(new Date().toISOString());
      try {
        localStorage.setItem(BOOTSTRAP_CACHE_KEY, JSON.stringify(data));
      } catch {
        // ignore quota errors
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Không thể kết nối máy chủ.';
      if (attempt < 1) {
        retryTimerRef.current = window.setTimeout(() => {
          refreshBootstrap(attempt + 1);
        }, 1200);
      } else {
        setBackendOnline(false);
        setBootstrapError(message);
      }
    } finally {
      setLoadingBootstrap(false);
    }
  }, []);

  useEffect(() => {
    refreshBootstrap();
    return () => {
      if (retryTimerRef.current) window.clearTimeout(retryTimerRef.current);
    };
  }, [refreshBootstrap]);

  useEffect(() => {
    try {
      localStorage.setItem('mh_cart', JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem('mh_favs', JSON.stringify(favorites));
    } catch {
      // ignore
    }
  }, [favorites]);

  const addToCart = useCallback(
    (item: MenuItem, opts?: { qty?: number; variantId?: string; modifierIds?: string[]; note?: string }) => {
      const qty = opts?.qty ?? 1;
      const variant = opts?.variantId
        ? item.variants.find((v) => v.id === opts.variantId)
        : item.variants[0];
      const modIds = opts?.modifierIds || [];
      const mods = modIds
        .map((id) => item.modifiers.find((m) => m.id === id))
        .filter((m): m is NonNullable<typeof m> => !!m);
      const unitPrice = item.price + (variant?.priceDelta || 0) + mods.reduce((s, m) => s + m.priceDelta, 0);
      const key = `${item.id}|${variant?.id || ''}|${modIds.slice().sort().join(',')}|${opts?.note || ''}`;

      setCart((prev) => {
        const idx = prev.findIndex((c) => c.key === key);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], qty: next[idx].qty + qty };
          return next;
        }
        return [
          ...prev,
          {
            key,
            menuItemId: item.id,
            name: item.name,
            imageUrl: item.imageUrl,
            unitPrice,
            qty,
            variantId: variant?.id,
            variantName: variant?.name,
            modifierIds: modIds,
            modifierNames: mods.map((m) => m.name),
            note: opts?.note,
          },
        ];
      });
      toast(`${item.name} (+${qty})`, 'success');
    },
    [toast]
  );

  const updateCartQty = useCallback((key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.key === key ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const toggleFavorite = useCallback((id: string) => {
    setFavorites((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  const checkSession = useCallback(async (): Promise<boolean> => {
    setAuthStatus('checking');
    setAuthError(null);
    try {
      const res = await apiFetch<SessionResponse>('/api/auth/session', {
        timeoutMs: 8000,
        skipAuthEvent: true,
      });
      if (res.authenticated && res.user) {
        setUser(res.user);
        setPermissions(res.permissions || []);
        setAllowedTabs(res.allowedTabs || []);
        setSessionExpiresAt(res.expiresAt || null);
        setAuthStatus('authenticated');
        setBackendOnline(true);
        return true;
      }
      setUser(null);
      setPermissions([]);
      setAllowedTabs([]);
      setSessionExpiresAt(null);
      setAuthStatus('unauthenticated');
      return false;
    } catch (err) {
      setUser(null);
      setPermissions([]);
      setAllowedTabs([]);
      setSessionExpiresAt(null);
      if (err instanceof ApiError && err.status === 401) {
        if (err.code === 'SESSION_EXPIRED' || err.code === 'SESSION_REVOKED' || err.code === 'INVALID_SESSION') {
          setAuthStatus('expired');
          setAuthError(err.message);
        } else {
          setAuthStatus('unauthenticated');
          setAuthError(null);
        }
        return false;
      }
      setAuthStatus('unauthenticated');
      setAuthError(err instanceof Error ? err.message : 'Không thể xác thực phiên làm việc.');
      return false;
    }
  }, []);

  const demoLogin = useCallback(
    async (role: Role, name?: string) => {
      setAuthError(null);
      try {
        const res = await apiFetch<DemoLoginResponse>('/api/auth/demo-login', {
          method: 'POST',
          body: JSON.stringify({ role, name }),
          timeoutMs: 10000,
          skipAuthEvent: true,
        });
        setAuthToken(res.token);
        setUser(res.user);
        setPermissions(res.permissions || []);
        setAllowedTabs(res.allowedTabs || []);
        setSessionExpiresAt(res.expiresAt || null);
        setAuthStatus('authenticated');
        setBackendOnline(true);
        toast(`Đã đăng nhập: ${res.user.name}`, 'info');
        return { user: res.user, defaultPath: res.defaultPath || '/admin/dashboard' };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Đăng nhập thất bại. Vui lòng thử lại.';
        setAuthError(message);
        toast(message, 'error');
        throw err;
      }
    },
    [toast]
  );

  const logout = useCallback(async () => {
    await apiFetch('/api/auth/logout', { method: 'POST', skipAuthEvent: true }).catch(() => {});
    setAuthToken(null);
    setUser(null);
    setPermissions([]);
    setAllowedTabs([]);
    setSessionExpiresAt(null);
    setAuthStatus('unauthenticated');
    setAuthError(null);
    toast('Đã đăng xuất', 'info');
  }, [toast]);

  const cartCount = useMemo(() => cart.reduce((s, c) => s + c.qty, 0), [cart]);
  const cartSubtotal = useMemo(() => cart.reduce((s, c) => s + c.unitPrice * c.qty, 0), [cart]);
  const appMode = bootstrap.mode === 'production' ? 'production' : 'demo';

  return (
    <AppContext.Provider
      value={{
        route,
        navigate,
        lang,
        setLang,
        t: TRANSLATIONS[lang],
        currency,
        setCurrency,
        activeBranchId,
        setActiveBranchId,
        bootstrap,
        loadingBootstrap,
        bootstrapSource,
        backendOnline,
        bootstrapError,
        lastSyncedAt,
        refreshBootstrap: () => refreshBootstrap(0),
        cart,
        cartOpen,
        setCartOpen,
        addToCart,
        updateCartQty,
        clearCart,
        cartCount,
        cartSubtotal,
        favorites,
        toggleFavorite,
        user,
        authStatus,
        authError,
        permissions,
        allowedTabs,
        sessionExpiresAt,
        appMode,
        checkSession,
        demoLogin,
        logout,
        toast,
        toasts,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
