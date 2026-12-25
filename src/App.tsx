import React from 'react';
import { AppProvider, useApp } from './context/AppContext.tsx';
import { PublicLayout } from './components/public/PublicLayout.tsx';
import { HomePage } from './components/public/HomePage.tsx';
import { MenuPage } from './components/public/MenuPage.tsx';
import { MealBuilderPage } from './components/public/MealBuilderPage.tsx';
import { ReservationPage } from './components/public/ReservationPage.tsx';
import {
  CheckoutPage,
  OrderTrackPage,
  GroupOrderPage,
  QrTableOrderPage,
} from './components/public/CommercePages.tsx';
import {
  HeritagePage,
  StoryPage,
  EventsPage,
  RewardsPage,
  JournalPage,
  LocationsPage,
  ContactPage,
  PoliciesPage,
} from './components/public/BrandAndServicePages.tsx';
import { AdminShell } from './components/admin/AdminShell.tsx';
import { ToastContainer } from './components/ui/Shared.tsx';

const AppRouter: React.FC = () => {
  const { route, loadingBootstrap, bootstrap } = useApp();
  const path = (route.split('?')[0] || '/').replace(/\/+$/, '') || '/';

  // Private management OS (separate shell, never blocks public "/")
  if (path === '/admin' || path.startsWith('/admin/')) {
    return (
      <>
        <AdminShell />
        <ToastContainer />
      </>
    );
  }

  // Wait for public bootstrap payload before rendering public brand pages
  if (loadingBootstrap && !bootstrap) {
    return (
      <div className="min-h-screen bg-[#FAF7F0] flex flex-col items-center justify-center px-6 text-center">
        <div className="font-serif-display text-3xl md:text-4xl tracking-[0.14em] text-[#23483B]">
          MALAY HOUSE
        </div>
        <div className="mt-3 text-xs tracking-[0.18em] text-[#78482F] uppercase">
          Modern Malaysian Heritage
        </div>
        <div className="mt-6 w-32 h-[1px] bg-[#B99A5B]/60 animate-pulse" />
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
      <PublicLayout>{page}</PublicLayout>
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
