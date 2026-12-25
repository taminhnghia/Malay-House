import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutDashboard,
  ShoppingCart,
  Flame,
  LayoutGrid,
  Package,
  LineChart,
  Users,
  Sparkles,
  Settings,
  ArrowLeft,
  LogOut,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
  Loader2,
  Lock,
  Clock,
  ServerOff,
  CheckCircle2,
  FileWarning,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { ApiError, apiFetch } from '../../lib/api.ts';
import {
  ADMIN_TABS,
  DEMO_ROLE_CARDS,
  canAccessAdminPath,
  getDefaultAdminPath,
  getRoleDisplayLabel,
  hasAnyPermission,
  hasPermission,
  resolveAdminRoute,
  type AdminTabId,
  type Permission,
} from '../../shared/rbac.ts';
import type { AppDatabase, Role } from '../../shared/types.ts';
import type { AdminAnalytics } from './ExecutiveDashboard.tsx';
import { ErrorBoundary } from '../ui/ErrorBoundary.tsx';

// Lazy-load every individual admin workspace tab so charts & heavy modules stay isolated
const ExecutiveDashboard = lazy(() =>
  import('./ExecutiveDashboard.tsx').then((m) => ({ default: m.ExecutiveDashboard }))
);
const PosWorkspace = lazy(() =>
  import('./PosWorkspace.tsx').then((m) => ({ default: m.PosWorkspace }))
);
const KdsWorkspace = lazy(() =>
  import('./KdsWorkspace.tsx').then((m) => ({ default: m.KdsWorkspace }))
);
const FloorAndServiceWorkspace = lazy(() =>
  import('./FloorAndServiceWorkspace.tsx').then((m) => ({ default: m.FloorAndServiceWorkspace }))
);
const SupplyChainWorkspace = lazy(() =>
  import('./SupplyChainWorkspace.tsx').then((m) => ({ default: m.SupplyChainWorkspace }))
);
const FinanceAopWorkspace = lazy(() =>
  import('./FinanceAopWorkspace.tsx').then((m) => ({ default: m.FinanceAopWorkspace }))
);
const OperationsAndGrowthWorkspace = lazy(() =>
  import('./OperationsAndGrowthWorkspace.tsx').then((m) => ({ default: m.OperationsAndGrowthWorkspace }))
);
const CmsAndSystemWorkspace = lazy(() =>
  import('./CmsAndSystemWorkspace.tsx').then((m) => ({ default: m.CmsAndSystemWorkspace }))
);

interface OverviewResponse {
  db: AppDatabase;
  analytics: AdminAnalytics;
  permissions: Permission[];
  allowedTabs: AdminTabId[];
  mode: 'demo' | 'production';
  persistenceNotice?: string;
}

const TAB_ICONS: Record<AdminTabId, React.ComponentType<{ className?: string }>> = {
  dashboard: LayoutDashboard,
  pos: ShoppingCart,
  kds: Flame,
  floor: LayoutGrid,
  supply: Package,
  finance: LineChart,
  ops: Users,
  intelligence: Sparkles,
  cms: Settings,
};

const WorkspaceLoader: React.FC<{ label?: string }> = ({ label = 'Đang tải phân hệ...' }) => (
  <div className="min-h-[40vh] flex flex-col items-center justify-center gap-3 text-neutral-500">
    <Loader2 className="w-6 h-6 animate-spin text-[#23483B]" />
    <span className="text-xs tracking-wide">{label}</span>
  </div>
);

export const AdminShell: React.FC = () => {
  const {
    route,
    navigate,
    user,
    authStatus,
    authError,
    appMode,
    sessionExpiresAt,
    backendOnline,
    checkSession,
    demoLogin,
    logout,
    toast,
  } = useApp();

  const [payload, setPayload] = useState<OverviewResponse | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<{ message: string; status?: number } | null>(null);
  const [loggingInRole, setLoggingInRole] = useState<Role | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginModeTab, setLoginModeTab] = useState<'demo' | 'production'>(
    appMode === 'production' ? 'production' : 'demo'
  );
  const checkedRef = useRef(false);

  const cleanPath = useMemo(
    () => (route.split('?')[0] || '/admin').replace(/\/+$/, '') || '/admin',
    [route]
  );

  const routeMatch = useMemo(() => resolveAdminRoute(cleanPath), [cleanPath]);

  const isStaff = Boolean(user && hasPermission(user.role, 'admin.access'));

  // On initial mount inside /admin, check if an existing signed HttpOnly cookie session is valid
  useEffect(() => {
    if (checkedRef.current) return;
    checkedRef.current = true;
    if (!user) {
      checkSession();
    }
  }, [checkSession, user]);

  useEffect(() => {
    if (appMode === 'production') {
      setLoginModeTab('production');
    }
  }, [appMode]);

  const loadData = useCallback(async () => {
    if (!isStaff) return;
    setLoadingData(true);
    setDataError(null);
    try {
      const res = await apiFetch<OverviewResponse>('/api/admin/overview', { timeoutMs: 12000 });
      setPayload(res);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Không thể tải dữ liệu Malay House 360.';
      const status = err instanceof ApiError ? err.status : undefined;
      setDataError({ message, status });
      if (status !== 401) {
        toast(message, 'error');
      }
    } finally {
      setLoadingData(false);
    }
  }, [isStaff, toast]);

  useEffect(() => {
    if (isStaff) {
      loadData();
    } else {
      setPayload(null);
      setDataError(null);
    }
  }, [isStaff, loadData]);

  const handleDemoSignIn = async (role: Role) => {
    if (loggingInRole) return; // Prevent duplicate submissions
    setLoggingInRole(role);
    setLoginError(null);
    try {
      const { defaultPath } = await demoLogin(role);
      // Respect deep link if user requested an authorized route; otherwise route to role home
      if (cleanPath !== '/admin' && cleanPath !== '/admin/dashboard' && canAccessAdminPath(role, cleanPath)) {
        navigate(cleanPath);
      } else {
        navigate(defaultPath);
      }
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Không thể đăng nhập. Vui lòng thử lại.');
    } finally {
      setLoggingInRole(null);
    }
  };

  const handleJumpTab = (tabId: string) => {
    const target = ADMIN_TABS.find((t) => t.id === tabId);
    if (target) navigate(target.path);
  };

  const handleLogout = async () => {
    await logout();
    setPayload(null);
    setDataError(null);
    setLoginError(null);
    navigate('/admin');
  };

  // Loading state while verifying existing cookie session on refresh
  if (authStatus === 'checking' && !user) {
    return (
      <div className="min-h-screen bg-[#F4F3EF] flex flex-col items-center justify-center p-6 text-center">
        <img src="/logo-mark.svg" alt="Malay House" width={48} height={48} className="w-12 h-12 mb-4 animate-pulse" />
        <div className="font-serif-display text-2xl text-[#23483B]">Malay House 360</div>
        <div className="mt-2 inline-flex items-center gap-2 text-xs text-neutral-600">
          <Loader2 className="w-4 h-4 animate-spin text-[#23483B]" />
          Đang kiểm tra phiên đăng nhập an toàn...
        </div>
      </div>
    );
  }

  // Management Login UI 2.0 (isolated on /admin* routes, never blocks public "/")
  if (!isStaff) {
    const isCustomerOnly = Boolean(user && user.role === 'customer');
    const isExpired = authStatus === 'expired';
    const displayError = loginError || authError;

    return (
      <div className="min-h-screen bg-[#F4F3EF] flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-4xl w-full bg-white border border-neutral-200 overflow-hidden shadow-sm">
          {/* Top Brand Bar */}
          <div className="bg-[#1B332A] text-[#F1E7D3] px-6 sm:px-8 py-5 flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#B99A5B]">
            <div className="flex items-center gap-3.5">
              <img
                src="/avatar.svg"
                alt="Malay House Avatar"
                width={48}
                height={48}
                className="w-12 h-12 shrink-0 border border-[#B99A5B]/60"
              />
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[#D4BD89]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {appMode === 'production' ? 'Production Access' : 'Protected Workspace · Demo Access'}
                </div>
                <h1 className="font-serif-display text-3xl sm:text-4xl text-white leading-tight">
                  Malay House 360
                </h1>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#F1E7D3]/25 text-xs text-[#F1E7D3] hover:bg-white/10 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Về Website
            </button>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {/* Status Banners */}
            {!backendOnline && (
              <div className="p-4 border border-amber-300 bg-amber-50 flex items-start gap-3">
                <ServerOff className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="flex-1 text-xs text-amber-900">
                  <div className="font-semibold">Kết nối máy chủ tạm thời gián đoạn</div>
                  <p className="mt-0.5">Vui lòng kiểm tra đường truyền mạng hoặc thử kết nối lại sau vài giây.</p>
                </div>
                <button
                  type="button"
                  onClick={() => checkSession()}
                  className="px-2.5 py-1 border border-amber-400 text-xs text-amber-900 hover:bg-amber-100 inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <RefreshCw className="w-3 h-3" /> Thử lại
                </button>
              </div>
            )}

            {isExpired && (
              <div className="p-4 border border-amber-300 bg-amber-50 flex items-start gap-3">
                <Clock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900">
                  <div className="font-semibold">Phiên đăng nhập đã hết hạn</div>
                  <p className="mt-0.5">Vui lòng chọn vai trò hoặc đăng nhập lại để tiếp tục làm việc trên Malay House 360.</p>
                </div>
              </div>
            )}

            {isCustomerOnly && (
              <div className="p-4 border border-red-200 bg-red-50 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 text-xs text-red-900">
                  <Lock className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">Không có quyền truy cập khu vực quản trị</div>
                    <p className="mt-0.5">
                      Tài khoản hiện tại ({user?.name}) là tài khoản khách hàng. Vui lòng đăng xuất hoặc chuyển sang tài khoản nhân sự.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-2.5 py-1 border border-red-300 text-xs text-red-900 hover:bg-red-100 cursor-pointer shrink-0"
                >
                  Đăng xuất
                </button>
              </div>
            )}

            {displayError && !isExpired && (
              <div className="p-4 border border-red-200 bg-red-50 flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 text-xs text-red-800">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{displayError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setLoginError(null)}
                  className="text-xs text-red-700 underline shrink-0 cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            )}

            {/* Mode Switcher */}
            <div className="flex border-b border-neutral-200 gap-6">
              {appMode !== 'production' && (
                <button
                  type="button"
                  onClick={() => setLoginModeTab('demo')}
                  className={`pb-3 text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
                    loginModeTab === 'demo'
                      ? 'border-[#23483B] text-[#23483B]'
                      : 'border-transparent text-neutral-500 hover:text-neutral-800'
                  }`}
                >
                  Chế độ Demo (6 vai trò)
                </button>
              )}
              <button
                type="button"
                onClick={() => setLoginModeTab('production')}
                className={`pb-3 text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
                  loginModeTab === 'production'
                    ? 'border-[#23483B] text-[#23483B]'
                    : 'border-transparent text-neutral-500 hover:text-neutral-800'
                }`}
              >
                Đăng nhập nhân sự (Production)
              </button>
            </div>

            {loginModeTab === 'demo' && appMode !== 'production' ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm text-neutral-600">
                    Chọn vai trò trình diễn để truy cập đúng phân hệ được phân quyền (sử dụng phiên ký xác thực an toàn, không lưu trong bộ nhớ trình duyệt).
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {DEMO_ROLE_CARDS.map((r) => {
                    const isLoadingThis = loggingInRole === r.role;
                    const isDisabled = loggingInRole !== null;
                    return (
                      <button
                        key={r.role}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => handleDemoSignIn(r.role)}
                        className={`p-4 border text-left transition-all flex flex-col justify-between gap-3 ${
                          isLoadingThis
                            ? 'border-[#23483B] bg-[#F1E7D3]/50 ring-1 ring-[#23483B]'
                            : 'border-neutral-200 hover:border-[#23483B] hover:bg-[#F1E7D3]/30'
                        } ${isDisabled && !isLoadingThis ? 'opacity-55 cursor-not-allowed' : 'cursor-pointer'}`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-[#23483B]">{r.label}</span>
                            {isLoadingThis && <Loader2 className="w-4 h-4 animate-spin text-[#23483B] shrink-0" />}
                          </div>
                          <p className="text-xs text-neutral-500 mt-1.5 leading-relaxed">{r.desc}</p>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {r.modules.map((m) => (
                            <span
                              key={m}
                              className="px-1.5 py-0.5 bg-[#F4F3EF] text-[10px] font-medium text-[#78482F] border border-neutral-200/80"
                            >
                              {m}
                            </span>
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="text-[11px] text-neutral-500 pt-2 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-2">
                  <span>Dữ liệu mô phỏng an toàn · Không chứa thông tin khách hàng thật.</span>
                  <span>Phiên làm việc tự động hết hạn sau 8 giờ.</span>
                </div>
              </div>
            ) : (
              <div className="border border-neutral-200 bg-[#FBF9F4] p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <Lock className="w-5 h-5 text-[#23483B] shrink-0 mt-0.5" />
                  <div className="space-y-1.5">
                    <h2 className="text-base font-semibold text-[#23483B]">
                      Xác thực tài khoản nhân sự Production
                    </h2>
                    <p className="text-xs text-neutral-600 leading-relaxed">
                      Trong môi trường Production (<code className="px-1 py-0.5 bg-white border border-neutral-200">APP_MODE=production</code>), chế độ đăng nhập Demo bị vô hiệu hóa hoàn toàn. Đăng nhập email/mật khẩu, xác thực 2 bước và khôi phục mật khẩu yêu cầu kết nối nhà cung cấp danh tính Supabase Auth.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2">
                  <div className="p-3 bg-white border border-neutral-200">
                    <div className="font-semibold text-neutral-800">Tình trạng kết nối</div>
                    <div className="text-neutral-600 mt-1">Chưa cấu hình khóa Supabase Auth trong môi trường hiện tại.</div>
                  </div>
                  <div className="p-3 bg-white border border-neutral-200">
                    <div className="font-semibold text-neutral-800">Khôi phục mật khẩu</div>
                    <div className="text-neutral-600 mt-1">Liên hệ quản trị viên hệ thống hoặc bật Supabase Auth SMTP để gửi liên kết đặt lại mật khẩu.</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Authenticated Staff Workspace
  const role = user!.role;
  const visibleNav = ADMIN_TABS.filter((t) => hasAnyPermission(role, t.requiredAny));
  const isUnknownAdminRoute = !routeMatch;
  const isForbiddenRoute = Boolean(routeMatch && !hasAnyPermission(role, routeMatch.requiredAny));
  const activeTab: AdminTabId = routeMatch?.tab || 'dashboard';
  const defaultAuthorizedPath = getDefaultAdminPath(role);

  const canCms = hasPermission(role, 'cms.manage');
  const canIntegrations = hasPermission(role, 'integrations.view');

  const renderWorkspace = () => {
    if (isUnknownAdminRoute) {
      return (
        <div className="max-w-xl mx-auto my-12 bg-white border border-neutral-200 p-8 text-center space-y-4">
          <FileWarning className="w-10 h-10 text-[#78482F] mx-auto" />
          <h2 className="font-serif-display text-3xl text-[#23483B]">Không tìm thấy trang quản trị</h2>
          <p className="text-xs text-neutral-600">
            Đường dẫn <code className="px-1.5 py-0.5 bg-neutral-100">{cleanPath}</code> không tồn tại trong hệ thống Malay House 360.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate(defaultAuthorizedPath)}
              className="px-4 py-2 bg-[#23483B] text-white text-xs font-medium hover:bg-[#1B332A] cursor-pointer"
            >
              Về phân hệ chính
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-4 py-2 border border-neutral-300 text-xs hover:bg-neutral-50 cursor-pointer"
            >
              Về Website khách
            </button>
          </div>
        </div>
      );
    }

    if (isForbiddenRoute) {
      return (
        <div className="max-w-xl mx-auto my-12 bg-white border border-neutral-200 p-8 text-center space-y-4">
          <Lock className="w-10 h-10 text-[#78482F] mx-auto" />
          <h2 className="font-serif-display text-3xl text-[#23483B]">Không đủ quyền truy cập</h2>
          <p className="text-xs text-neutral-600 leading-relaxed">
            Vai trò hiện tại <strong>{getRoleDisplayLabel(role)}</strong> không được cấp quyền truy cập phân hệ{' '}
            <strong>{routeMatch?.label}</strong> ({cleanPath}).
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate(defaultAuthorizedPath)}
              className="px-4 py-2 bg-[#23483B] text-white text-xs font-medium hover:bg-[#1B332A] cursor-pointer"
            >
              Mở phân hệ được phép
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-4 py-2 border border-neutral-300 text-xs hover:bg-neutral-50 cursor-pointer"
            >
              Đổi vai trò
            </button>
          </div>
        </div>
      );
    }

    if (dataError && !payload) {
      return (
        <div className="max-w-xl mx-auto my-12 bg-white border border-red-200 p-8 text-center space-y-4">
          <AlertTriangle className="w-10 h-10 text-red-600 mx-auto" />
          <h2 className="font-serif-display text-2xl text-neutral-900">Không thể tải dữ liệu quản trị</h2>
          <p className="text-xs text-neutral-600">{dataError.message}</p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={loadData}
              className="px-4 py-2 bg-[#23483B] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Thử lại
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-4 py-2 border border-neutral-300 text-xs cursor-pointer"
            >
              Đăng xuất
            </button>
          </div>
        </div>
      );
    }

    if (!payload) {
      return <WorkspaceLoader label="Đang tải dữ liệu phân quyền Malay House 360..." />;
    }

    return (
      <ErrorBoundary key={activeTab} scope="admin" onResetHome={() => navigate(defaultAuthorizedPath)}>
        <Suspense fallback={<WorkspaceLoader />}>
          {activeTab === 'dashboard' && (
            <ExecutiveDashboard db={payload.db} analytics={payload.analytics} onJump={handleJumpTab} />
          )}
          {activeTab === 'pos' && <PosWorkspace db={payload.db} reload={loadData} />}
          {activeTab === 'kds' && <KdsWorkspace db={payload.db} reload={loadData} />}
          {activeTab === 'floor' && <FloorAndServiceWorkspace db={payload.db} reload={loadData} />}
          {activeTab === 'supply' && (
            <SupplyChainWorkspace db={payload.db} analytics={payload.analytics} reload={loadData} />
          )}
          {activeTab === 'finance' && <FinanceAopWorkspace db={payload.db} reload={loadData} />}
          {activeTab === 'ops' && <OperationsAndGrowthWorkspace db={payload.db} reload={loadData} />}
          {activeTab === 'intelligence' && (
            <CmsAndSystemWorkspace db={payload.db} reload={loadData} initialTab="intelligence" />
          )}
          {activeTab === 'cms' && (canCms || canIntegrations) && (
            <CmsAndSystemWorkspace
              db={payload.db}
              reload={loadData}
              initialTab={routeMatch?.subSection === 'integrations' || !canCms ? 'system' : 'cms'}
            />
          )}
        </Suspense>
      </ErrorBoundary>
    );
  };

  return (
    <div className="min-h-screen flex bg-[#F5F5F4] text-neutral-900">
      {/* Sidebar */}
      <aside className="w-64 shrink-0 bg-[#1B332A] text-[#F1E7D3] flex flex-col hidden md:flex no-print">
        <div className="p-5 border-b border-[#F1E7D3]/10 flex items-center gap-2.5">
          <img src="/logo-mark.svg" alt="Malay House" width={30} height={30} className="w-[30px] h-[30px] shrink-0" />
          <div className="min-w-0">
            <div className="font-serif-display text-xl tracking-wide text-white truncate">MALAY HOUSE 360</div>
            <div className="text-[11px] text-[#D4BD89] mt-0.5 truncate">
              {getRoleDisplayLabel(role)} · {appMode === 'production' ? 'Prod' : 'Demo'}
            </div>
          </div>
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {visibleNav.map((item) => {
            const Icon = TAB_ICONS[item.id];
            const active = !isUnknownAdminRoute && !isForbiddenRoute && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.path)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-medium text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#23483B] text-[#F1E7D3] ring-1 ring-[#B99A5B]/50'
                    : 'text-[#F1E7D3]/75 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
        <div className="p-3 border-t border-[#F1E7D3]/10 space-y-1">
          {sessionExpiresAt && (
            <div className="px-3 py-1.5 text-[10px] text-[#F1E7D3]/60 flex items-center gap-1.5">
              <CheckCircle2 className="w-3 h-3 text-[#B99A5B] shrink-0" />
              <span className="truncate">
                Hết hạn: {new Date(sessionExpiresAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={() => navigate('/')}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#F1E7D3]/80 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Xem Website khách
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#D4BD89] hover:text-white cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Đăng xuất / Đổi vai trò
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 bg-white border-b border-neutral-200 px-4 sm:px-5 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <select
              aria-label="Chọn phân hệ quản trị"
              value={activeTab}
              onChange={(e) => handleJumpTab(e.target.value)}
              className="md:hidden px-2 py-1.5 border border-neutral-300 text-xs bg-white max-w-[160px]"
            >
              {visibleNav.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.label}
                </option>
              ))}
            </select>
            <span className="text-xs text-neutral-500 hidden sm:inline truncate">
              Malay House 360 /{' '}
              <strong className="text-neutral-900">
                {isUnknownAdminRoute ? '404' : routeMatch?.label || activeTab}
              </strong>
            </span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="text-xs text-[#23483B] font-medium hover:underline cursor-pointer hidden sm:inline"
            >
              Public Site
            </button>
            <button
              type="button"
              disabled={loadingData}
              onClick={loadData}
              className="px-2.5 sm:px-3 py-1.5 border border-neutral-300 text-xs hover:bg-neutral-50 cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Làm mới</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-2.5 sm:px-3 py-1.5 border border-[#B99A5B]/60 text-xs text-[#78482F] hover:bg-[#F1E7D3]/40 cursor-pointer inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Đăng xuất</span>
            </button>
          </div>
        </header>

        {payload?.persistenceNotice && (
          <div className="bg-amber-50 border-b border-amber-200 px-5 py-2 text-[11px] text-amber-900 flex items-center gap-2 no-print">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-700" />
            <span>{payload.persistenceNotice}</span>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 md:p-7 overflow-y-auto">{renderWorkspace()}</main>
      </div>
    </div>
  );
};
