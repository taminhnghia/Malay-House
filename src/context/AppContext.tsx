import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiFetch, getAuthToken, setAuthToken } from '../lib/api.ts';
import { TRANSLATIONS, type TranslationDict } from '../shared/i18n.ts';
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
}

interface ToastMsg {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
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
  bootstrap: BootstrapData | null;
  loadingBootstrap: boolean;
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
  demoLogin: (role: Role, name?: string) => Promise<void>;
  logout: () => Promise<void>;
  toast: (message: string, type?: ToastMsg['type']) => void;
  toasts: ToastMsg[];
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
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
  const [bootstrap, setBootstrap] = useState<BootstrapData | null>(null);
  const [loadingBootstrap, setLoadingBootstrap] = useState(true);
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem('mh_cart');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('mh_favs');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const raw = localStorage.getItem('mh_user');
      return raw && getAuthToken() ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [toasts, setToasts] = useState<ToastMsg[]>([]);

  const toast = useCallback((message: string, type: ToastMsg['type'] = 'success') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((x) => x.id !== id));
    }, 3200);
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

  const refreshBootstrap = useCallback(async () => {
    try {
      const data = await apiFetch<BootstrapData>('/api/bootstrap');
      setBootstrap(data);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Không thể tải dữ liệu.', 'error');
    } finally {
      setLoadingBootstrap(false);
    }
  }, [toast]);

  useEffect(() => {
    refreshBootstrap();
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

  const demoLogin = useCallback(
    async (role: Role, name?: string) => {
      const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/demo-login', {
        method: 'POST',
        body: JSON.stringify({ role, name }),
      });
      setAuthToken(res.token);
      setUser(res.user);
      try {
        localStorage.setItem('mh_user', JSON.stringify(res.user));
      } catch {
        // ignore
      }
      toast(`Đã đăng nhập: ${res.user.name}`, 'info');
    },
    [toast]
  );

  const logout = useCallback(async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setAuthToken(null);
    setUser(null);
    try {
      localStorage.removeItem('mh_user');
    } catch {
      // ignore
    }
    toast('Đã đăng xuất', 'info');
  }, [toast]);

  const cartCount = useMemo(() => cart.reduce((s, c) => s + c.qty, 0), [cart]);
  const cartSubtotal = useMemo(() => cart.reduce((s, c) => s + c.unitPrice * c.qty, 0), [cart]);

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
        refreshBootstrap,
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
