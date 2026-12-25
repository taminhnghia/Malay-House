import React, { Suspense, lazy } from 'react';
import { AppProvider, useApp } from './context/AppContext.tsx';
import { PublicLayout } from './components/public/PublicLayout.tsx';
import { HomePage } from './components/public/HomePage.tsx';
import { ToastContainer } from './components/ui/Shared.tsx';

// Route-level code splitting for fast initial load (Admin + Recharts stay out of "/")
const MenuPage = lazy(() =>
  import('./components/public/MenuPage.tsx').then((m) => ({ default: m.MenuPage }))
);
const MealBuilderPage = lazy(() =>
  import('./components/public/MealBuilderPage.tsx').then((m) => ({ default: m.MealBuilderPage }))
);
const ReservationPage = lazy(() =>
  import('./components/public/ReservationPage.tsx').then((m) => ({ default: m.ReservationPage }))
);
const CheckoutPage = lazy(() =>
  import('./components/public/CommercePages.tsx').then((m) => ({ default: m.CheckoutPage }))
);
const OrderTrackPage = lazy(() =>
  import('./components/public/CommercePages.tsx').then((m) => ({ default: m.OrderTrackPage }))
);
const GroupOrderPage = lazy(() =>
  import('./components/public/CommercePages.tsx').then((m) => ({ default: m.GroupOrderPage }))
);
const QrTableOrderPage = lazy(() =>
  import('./components/public/CommercePages.tsx').then((m) => ({ default: m.QrTableOrderPage }))
);
const HeritagePage = lazy(() =>
  import('./components/public/BrandAndServicePages.tsx').then((m) => ({ default: m.HeritagePage }))
);
const StoryPage = lazy(() =>
  import('./components/public/BrandAndServicePages.tsx').then((m) => ({ default: m.StoryPage }))
);
const EventsPage = lazy(() =>
  import('./components/public/BrandAndServicePages.tsx').then((m) => ({ default: m.EventsPage }))
);
const RewardsPage = lazy(() =>
  import('./components/public/BrandAndServicePages.tsx').then((m) => ({ default: m.RewardsPage }))
);
const JournalPage = lazy(() =>
  import('./components/public/BrandAndServicePages.tsx').then((m) => ({ default: m.JournalPage }))
);
const LocationsPage = lazy(() =>
  import('./components/public/BrandAndServicePages.tsx').then((m) => ({ default: m.LocationsPage }))
);
const ContactPage = lazy(() =>
  import('./components/public/BrandAndServicePages.tsx').then((m) => ({ default: m.ContactPage }))
);
const PoliciesPage = lazy(() =>
  import('./components/public/BrandAndServicePages.tsx').then((m) => ({ default: m.PoliciesPage }))
);
const AdminShell = lazy(() =>
  import('./components/admin/AdminShell.tsx').then((m) => ({ default: m.AdminShell }))
);

const PageLoader: React.FC<{ full?: boolean }> = ({ full = false }) => (
  <div
    className={`${full ? 'min-h-screen' : 'min-h-[55vh]'} bg-[#FBF9F4] flex flex-col items-center justify-center px-6 text-center`}
  >
    <img src="/logo-mark.svg" alt="Malay House" width={48} height={48} className="w-12 h-12 mb-4 animate-pulse" />
    <div className="font-serif-display text-2xl md:text-3xl tracking-[0.14em] text-[#23483B]">
      MALAY HOUSE
    </div>
    <div className="mt-2 text-[11px] tracking-[0.18em] text-[#78482F] uppercase">
      Modern Malaysian Heritage
    </div>
    <div className="mt-5 w-28 h-px bg-[#B99A5B]/60" />
  </div>
);

const AppRouter: React.FC = () => {
  const { route, loadingBootstrap, bootstrap, refreshBootstrap } = useApp();
  const path = (route.split('?')[0] || '/').replace(/\/+$/, '') || '/';

  // Private management OS (lazy-loaded separate chunk so visitors on "/" never download Recharts)
  if (path === '/admin' || path.startsWith('/admin/')) {
    return (
      <>
        <Suspense fallback={<PageLoader full />}>
          <AdminShell />
        </Suspense>
        <ToastContainer />
      </>
    );
  }

  // Initial public bootstrap state
  if (loadingBootstrap && !bootstrap) {
    return <PageLoader full />;
  }

  // Friendly retry UI if API temporarily fails (e.g. cold start / network hiccup)
  if (!bootstrap) {
    return (
      <div className="min-h-screen bg-[#FBF9F4] flex flex-col items-center justify-center px-6 text-center">
        <img src="/logo-mark.svg" alt="Malay House" width={52} height={52} className="w-13 h-13 mb-4" />
        <h1 className="font-serif-display text-3xl text-[#23483B]">Malay House</h1>
        <p className="mt-2 text-sm text-[#5C5951] max-w-sm">
          Đang kết nối máy chủ dữ liệu. Vui lòng thử tải lại sau giây lát.
        </p>
        <button
          type="button"
          onClick={() => refreshBootstrap()}
          className="mt-6 px-6 py-2.5 bg-[#23483B] text-[#F1E7D3] text-xs font-semibold hover:bg-[#1A372D] cursor-pointer"
        >
          Thử kết nối lại
        </button>
      </div>
    );
  }

  let page: React.ReactNode = <HomePage />;

  if (path === '/') {
    page = <HomePage />;
  } else if (path === '/menu') {
    page = <MenuPage />;
  } else if (path === '/meal-builder') {
    page = <MealBuilderPage />;
  } else if (path === '/reservations') {
    page = <ReservationPage />;
  } else if (path === '/order' || path === '/cart' || path === '/checkout') {
    page = <CheckoutPage />;
  } else if (path === '/track') {
    page = <OrderTrackPage />;
  } else if (path === '/group-order') {
    page = <GroupOrderPage />;
  } else if (path.startsWith('/qr/')) {
    const code = decodeURIComponent(path.slice('/qr/'.length)) || 'MH-Q1-T02';
    page = <QrTableOrderPage tableCode={code} />;
  } else if (path === '/heritage') {
    page = <HeritagePage />;
  } else if (path === '/story' || path === '/about') {
    page = <StoryPage />;
  } else if (path === '/events' || path === '/catering' || path === '/private-dining') {
    page = <EventsPage />;
  } else if (path === '/rewards' || path === '/membership' || path === '/account') {
    page = <RewardsPage />;
  } else if (path === '/journal') {
    page = <JournalPage />;
  } else if (path === '/locations') {
    page = <LocationsPage />;
  } else if (path === '/contact') {
    page = <ContactPage />;
  } else if (path === '/policies') {
    page = <PoliciesPage />;
  }

  return (
    <>
      <PublicLayout>
        <Suspense fallback={<PageLoader />}>{page}</Suspense>
      </PublicLayout>
      <ToastContainer />
    </>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppRouter />
    </AppProvider>
  );
}
