import React, { useState } from 'react';
import {
  ShoppingBag,
  X,
  Plus,
  Minus,
  Utensils,
  Calendar,
  Home,
  Compass,
  Menu as MenuIcon,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { LANGUAGE_LABELS, pickText } from '../../shared/i18n.ts';
import type { Currency, Language } from '../../shared/types.ts';
import { HeritageImage, PriceText, ScrollProgressBar } from '../ui/Shared.tsx';

export const PublicLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    route,
    navigate,
    lang,
    setLang,
    currency,
    setCurrency,
    t,
    bootstrap,
    cart,
    cartOpen,
    setCartOpen,
    cartCount,
    cartSubtotal,
    updateCartQty,
    backendOnline,
    refreshBootstrap,
  } = useApp();
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const showBanner = bootstrap?.cms.showAnnouncementBar && !bannerDismissed;

  const navItems = [
    { path: '/menu', label: t.nav.menu },
    { path: '/meal-builder', label: t.nav.mealBuilder },
    { path: '/events', label: t.nav.events },
    { path: '/heritage', label: t.nav.heritage },
    { path: '/story', label: t.nav.story },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F4] text-[#252522]">
      {!backendOnline && (
        <div className="bg-[#78482F] text-[#F1E7D3] text-[12px] px-4 py-1.5 flex items-center justify-center gap-3 text-center no-print">
          <span>
            Đang hiển thị nội dung dự phòng · Đặt bàn & đặt món trực tuyến sẽ đồng bộ khi máy chủ khả dụng.
          </span>
          <button
            type="button"
            onClick={() => refreshBootstrap()}
            className="underline font-medium hover:text-white cursor-pointer shrink-0"
          >
            Thử lại
          </button>
        </div>
      )}
      {/* Slim announcement utility bar */}
      {showBanner && (
        <div className="bg-[#23483B] text-[#F1E7D3] text-[12px] h-9 px-4 flex items-center justify-between gap-4 no-print">
          <p className="truncate flex-1">
            {pickText(bootstrap?.cms.announcementBar, lang)}
          </p>
          <div className="flex items-center gap-3 shrink-0">
            <select
              aria-label="Language"
              value={lang}
              onChange={(e) => setLang(e.target.value as Language)}
              className="bg-transparent text-[#F1E7D3] text-[12px] border-none focus:outline-none cursor-pointer"
            >
              {(Object.keys(LANGUAGE_LABELS) as Language[]).map((code) => (
                <option key={code} value={code} className="text-[#252522]">
                  {code.toUpperCase()}
                </option>
              ))}
            </select>
            <select
              aria-label="Currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as Currency)}
              className="bg-transparent text-[#F1E7D3] text-[12px] border-none focus:outline-none cursor-pointer hidden sm:block"
            >
              <option value="VND" className="text-[#252522]">VND</option>
              <option value="MYR" className="text-[#252522]">MYR</option>
              <option value="USD" className="text-[#252522]">USD</option>
            </select>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="flex items-center gap-1.5 text-[#F1E7D3] hover:text-[#D4BD89] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="tabular-nums">{cartCount}</span>
            </button>
            <button
              type="button"
              aria-label="Dismiss announcement"
              onClick={() => setBannerDismissed(true)}
              className="text-[#F1E7D3]/70 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#FBF9F4]/95 backdrop-blur-sm border-b border-[#252522]/10 no-print">
        <div className="max-w-7xl mx-auto px-5 md:px-8 h-16 md:h-[72px] flex items-center justify-between gap-8">
          {/* Zone 1: Brand Logo Mark + Wordmark */}
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-2.5 font-serif-display text-2xl md:text-[26px] font-semibold tracking-[0.04em] text-[#23483B] whitespace-nowrap shrink-0 cursor-pointer group"
          >
            <img
              src="/logo-mark.svg"
              alt="Malay House Logo"
              width={34}
              height={34}
              decoding="async"
              className="w-8 h-8 md:w-[34px] md:h-[34px] shrink-0 transition-transform duration-300 group-hover:scale-105"
            />
            <span>MALAY HOUSE</span>
          </button>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#252522]/80">
            {navItems.map((item) => (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors cursor-pointer border-b ${
                  route.split('?')[0] === item.path
                    ? 'text-[#23483B] border-[#B99A5B]'
                    : 'border-transparent hover:text-[#23483B] hover:border-[#23483B]/40'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 primary action button (+ mobile menu trigger on small screens) */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/reservations')}
              className="px-5 py-2.5 bg-[#23483B] text-[#F1E7D3] text-xs md:text-sm font-medium hover:bg-[#1A372D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.nav.bookTable}
            </button>
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden p-2 text-[#252522] cursor-pointer"
            >
              <MenuIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mobile expandable menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#FBF9F4] border-t border-[#252522]/10 px-5 py-4 flex flex-col gap-3">
            {[
              ...navItems,
              { path: '/order', label: t.nav.orderNow },
              { path: '/track', label: t.nav.trackOrder },
              { path: '/rewards', label: t.nav.rewards },
              { path: '/locations', label: t.nav.locations },
              { path: '/admin', label: t.nav.management },
            ].map((item) => (
              <button
                key={item.path}
                type="button"
                onClick={() => {
                  navigate(item.path);
                  setMobileMenuOpen(false);
                }}
                className="text-left py-2 text-sm font-medium text-[#252522] border-b border-[#252522]/8 cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
        <ScrollProgressBar />
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-16 md:pb-0">{children}</main>

      {/* Editorial Footer */}
      <footer className="bg-[#23483B] text-[#F1E7D3] mt-16 no-print">
        <div className="heritage-border-top" />
        <div className="max-w-7xl mx-auto px-5 md:px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <div className="flex items-center gap-3">
              <img src="/logo-mark.svg" alt="Malay House" width={36} height={36} loading="lazy" decoding="async" className="w-9 h-9 shrink-0" />
              <div className="font-serif-display text-3xl tracking-wide text-[#F1E7D3]">MALAY HOUSE</div>
            </div>
            <p className="mt-3 text-sm text-[#F1E7D3]/75 leading-relaxed max-w-xs">
              {pickText(bootstrap?.cms.tagline, lang)}
            </p>
            <p className="mt-4 text-xs text-[#D4BD89]">
              {t.common.demoLabel} · NEXO F&B Core
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold tracking-wider text-[#D4BD89] mb-4">
              {t.nav.menu} & {t.nav.heritage}
            </h4>
            <ul className="space-y-2.5 text-sm text-[#F1E7D3]/80">
              <li><button type="button" onClick={() => navigate('/menu')} className="hover:text-white cursor-pointer">{t.nav.menu}</button></li>
              <li><button type="button" onClick={() => navigate('/meal-builder')} className="hover:text-white cursor-pointer">{t.nav.mealBuilder}</button></li>
              <li><button type="button" onClick={() => navigate('/heritage')} className="hover:text-white cursor-pointer">{t.nav.heritage}</button></li>
              <li><button type="button" onClick={() => navigate('/journal')} className="hover:text-white cursor-pointer">Journal</button></li>
              <li><button type="button" onClick={() => navigate('/story')} className="hover:text-white cursor-pointer">{t.nav.story}</button></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold tracking-wider text-[#D4BD89] mb-4">
              Dịch vụ & Khách hàng
            </h4>
            <ul className="space-y-2.5 text-sm text-[#F1E7D3]/80">
              <li><button type="button" onClick={() => navigate('/reservations')} className="hover:text-white cursor-pointer">{t.nav.bookTable}</button></li>
              <li><button type="button" onClick={() => navigate('/order')} className="hover:text-white cursor-pointer">{t.nav.orderNow}</button></li>
              <li><button type="button" onClick={() => navigate('/group-order')} className="hover:text-white cursor-pointer">{t.commerce.groupOrderTitle}</button></li>
              <li><button type="button" onClick={() => navigate('/track')} className="hover:text-white cursor-pointer">{t.nav.trackOrder}</button></li>
              <li><button type="button" onClick={() => navigate('/events')} className="hover:text-white cursor-pointer">{t.nav.events}</button></li>
              <li><button type="button" onClick={() => navigate('/rewards')} className="hover:text-white cursor-pointer">{t.nav.rewards}</button></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold tracking-wider text-[#D4BD89] mb-4">
              Hệ thống & Chính sách
            </h4>
            <ul className="space-y-2.5 text-sm text-[#F1E7D3]/80">
              <li><button type="button" onClick={() => navigate('/locations')} className="hover:text-white cursor-pointer">{t.nav.locations}</button></li>
              <li><button type="button" onClick={() => navigate('/contact')} className="hover:text-white cursor-pointer">Liên hệ & Hỗ trợ</button></li>
              <li><button type="button" onClick={() => navigate('/qr/MH-Q1-T02')} className="hover:text-white cursor-pointer">Thử gọi món QR (Bàn T02)</button></li>
              <li><button type="button" onClick={() => navigate('/policies')} className="hover:text-white cursor-pointer">Chính sách & Bảo mật</button></li>
              <li className="pt-2 border-t border-[#F1E7D3]/15">
                <button
                  type="button"
                  onClick={() => navigate('/admin')}
                  className="text-[#D4BD89] hover:text-white font-medium cursor-pointer"
                >
                  {t.nav.management} →
                </button>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-[#F1E7D3]/10 py-5 px-5 md:px-8 text-xs text-[#F1E7D3]/60 max-w-7xl mx-auto flex flex-col sm:flex-row justify-between gap-2">
          <span>© 2026 Malay House (Demo Platform). Dữ liệu chi nhánh và đánh giá là minh họa.</span>
          <div className="flex items-center gap-4">
            <select
              aria-label="Footer Language"
              value={lang}
              onChange={(e) => setLang(e.target.value as Language)}
              className="bg-transparent text-[#F1E7D3]/80 text-xs focus:outline-none cursor-pointer"
            >
              {(Object.keys(LANGUAGE_LABELS) as Language[]).map((code) => (
                <option key={code} value={code} className="text-[#252522]">
                  {LANGUAGE_LABELS[code]}
                </option>
              ))}
            </select>
            <select
              aria-label="Footer Currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as Currency)}
              className="bg-transparent text-[#F1E7D3]/80 text-xs focus:outline-none cursor-pointer"
            >
              <option value="VND" className="text-[#252522]">VND (đ)</option>
              <option value="MYR" className="text-[#252522]">MYR (RM)</option>
              <option value="USD" className="text-[#252522]">USD ($)</option>
            </select>
          </div>
        </div>
      </footer>

      {/* Mobile PWA Bottom Navigation (compact 52px) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 h-[52px] bg-[#FBF9F4] border-t border-[#252522]/12 grid grid-cols-5 items-center no-print">
        {[
          { path: '/', label: 'Home', icon: Home },
          { path: '/menu', label: t.nav.menu, icon: Utensils },
          { path: '/reservations', label: t.nav.reserve, icon: Calendar },
          { path: '/heritage', label: t.nav.heritage, icon: Compass },
        ].map((item) => {
          const Icon = item.icon;
          const active = route === item.path;
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => navigate(item.path)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] h-full cursor-pointer ${
                active ? 'text-[#23483B] font-semibold' : 'text-[#5C5951]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-[60px]">{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] h-full text-[#23483B] font-medium cursor-pointer relative"
        >
          <ShoppingBag className="w-4 h-4" />
          <span className="tabular-nums">{cartCount}</span>
        </button>
      </nav>

      {/* Slide-over Cart Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end no-print">
          <div className="absolute inset-0 bg-black/45" onClick={() => setCartOpen(false)} />
          <aside className="relative w-full max-w-md bg-[#FBF9F4] h-full flex flex-col shadow-2xl">
            <div className="px-6 py-5 border-b border-[#252522]/10 flex items-center justify-between">
              <h2 className="font-serif-display text-2xl font-semibold text-[#23483B]">
                {t.commerce.cartTitle} ({cartCount})
              </h2>
              <button
                type="button"
                aria-label={t.common.close}
                onClick={() => setCartOpen(false)}
                className="p-2 text-[#5C5951] hover:text-[#252522] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
              {cart.length === 0 ? (
                <div className="py-16 text-center text-sm text-[#5C5951]">
                  <ShoppingBag className="w-8 h-8 mx-auto mb-3 text-[#B99A5B] opacity-70" />
                  <p>{t.commerce.emptyCart}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setCartOpen(false);
                      navigate('/menu');
                    }}
                    className="mt-5 px-5 py-2.5 bg-[#23483B] text-[#F1E7D3] text-sm cursor-pointer"
                  >
                    {t.home.exploreMenu}
                  </button>
                </div>
              ) : (
                cart.map((item) => (
                  <div key={item.key} className="flex gap-4 pb-4 border-b border-[#252522]/10">
                    <div className="w-20 h-20 shrink-0 overflow-hidden bg-[#F1E7D3]">
                      <HeritageImage src={item.imageUrl} alt={item.name} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-semibold text-[#252522] truncate">{item.name}</h3>
                      {(item.variantName || item.modifierNames.length > 0) && (
                        <p className="text-xs text-[#5C5951] mt-0.5 truncate">
                          {[item.variantName, ...item.modifierNames].filter(Boolean).join(' · ')}
                        </p>
                      )}
                      {item.note && <p className="text-xs text-[#78482F] mt-0.5 italic">"{item.note}"</p>}
                      <div className="mt-2 flex items-center justify-between">
                        <PriceText amountVnd={item.unitPrice * item.qty} className="text-sm font-medium text-[#23483B]" />
                        <div className="flex items-center border border-[#252522]/20">
                          <button
                            type="button"
                            aria-label="Decrease"
                            onClick={() => updateCartQty(item.key, -1)}
                            className="w-7 h-7 flex items-center justify-center hover:bg-[#F1E7D3] cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-7 text-center text-xs tabular-nums">{item.qty}</span>
                          <button
                            type="button"
                            aria-label="Increase"
                            onClick={() => updateCartQty(item.key, 1)}
                            className="w-7 h-7 flex items-center justify-center hover:bg-[#F1E7D3] cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-6 border-t border-[#252522]/10 bg-[#F1E7D3]/40 space-y-4">
                <div className="flex items-center justify-between text-base font-semibold">
                  <span>{t.common.subtotal}</span>
                  <PriceText amountVnd={cartSubtotal} className="text-[#23483B]" />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCartOpen(false);
                    navigate('/order');
                  }}
                  className="w-full py-3.5 bg-[#23483B] text-[#F1E7D3] text-sm font-medium hover:bg-[#1A372D] transition-colors cursor-pointer"
                >
                  {t.commerce.checkoutTitle}
                </button>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
};
