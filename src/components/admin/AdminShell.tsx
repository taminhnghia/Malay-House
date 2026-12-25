import React, { useCallback, useEffect, useState } from 'react';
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
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { apiFetch } from '../../lib/api.ts';
import type { AppDatabase, Role } from '../../shared/types.ts';
import { ExecutiveDashboard, type AdminAnalytics } from './ExecutiveDashboard.tsx';
import { PosWorkspace } from './PosWorkspace.tsx';
import { KdsWorkspace } from './KdsWorkspace.tsx';
import { FloorAndServiceWorkspace } from './FloorAndServiceWorkspace.tsx';
import { SupplyChainWorkspace } from './SupplyChainWorkspace.tsx';
import { FinanceAopWorkspace } from './FinanceAopWorkspace.tsx';
import { OperationsAndGrowthWorkspace } from './OperationsAndGrowthWorkspace.tsx';
import { CmsAndSystemWorkspace } from './CmsAndSystemWorkspace.tsx';

export const AdminShell: React.FC = () => {
  const { user, demoLogin, logout, navigate, toast } = useApp();
  const [tab, setTab] = useState('dashboard');
  const [payload, setPayload] = useState<{ db: AppDatabase; analytics: AdminAnalytics } | null>(null);
  const [loading, setLoading] = useState(false);

  const isStaff = user && user.role !== 'customer';

  const loadData = useCallback(async () => {
    if (!isStaff) return;
    setLoading(true);
    try {
      const res = await apiFetch<{ db: AppDatabase; analytics: AdminAnalytics }>('/api/admin/overview');
      setPayload(res);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Không thể tải Malay House 360.', 'error');
    } finally {
      setLoading(false);
    }
  }, [isStaff, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Demo RBAC Sign-in screen (private route only, never blocks public "/")
  if (!isStaff) {
    const demoRoles: Array<{ role: Role; label: string; desc: string }> = [
      { role: 'owner', label: 'Chủ đầu tư (Owner)', desc: 'Toàn quyền BI, Tài chính, AOP, CMS và Dự án' },
      { role: 'general_manager', label: 'Tổng quản lý (GM)', desc: 'Điều hành tổng thể, Đặt bàn, Kho, SOP' },
      { role: 'cashier', label: 'Thu ngân (POS)', desc: 'Màn hình bán hàng cảm ứng, đóng/mở ca' },
      { role: 'chef', label: 'Bếp trưởng (KDS)', desc: 'Điều phối phiếu bếp, định lượng BOM' },
      { role: 'accountant', label: 'Kế toán quản trị', desc: 'Sổ cái kép, P&L, phê duyệt PO' },
      { role: 'consulting_partner', label: 'Đối tác tư vấn', desc: 'Trung tâm dự án & Client Portal' },
    ];
    return (
      <div className="min-h-screen bg-[#F4F3EF] flex items-center justify-center p-6">
        <div className="max-w-3xl w-full bg-white border border-neutral-200 p-8 md:p-10 space-y-8">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <img
                src="/avatar.svg"
                alt="Malay House Avatar"
                width={56}
                height={56}
                className="w-14 h-14 shrink-0 border border-[#B99A5B]/50"
              />
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#78482F]">
                  <ShieldCheck className="w-4 h-4" /> Protected Workspace · Demo RBAC Access
                </div>
                <h1 className="font-serif-display text-4xl text-[#23483B] mt-1">Malay House 360</h1>
                <p className="text-sm text-neutral-600 mt-1">
                  Chọn vai trò trình diễn để truy cập hệ điều hành nhà hàng (không sử dụng dữ liệu khách hàng thật).
                </p>
              </div>
            </div>
            <button type="button" onClick={() => navigate('/')} className="inline-flex items-center gap-1 text-xs text-neutral-600 hover:text-neutral-900 cursor-pointer">
              <ArrowLeft className="w-4 h-4" /> Về Website
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {demoRoles.map((r) => (
              <button
                key={r.role}
                type="button"
                onClick={() => demoLogin(r.role)}
                className="p-4 border border-neutral-200 hover:border-[#23483B] hover:bg-[#F1E7D3]/35 text-left transition-colors cursor-pointer"
              >
                <div className="text-sm font-semibold text-[#23483B]">{r.label}</div>
                <div className="text-xs text-neutral-500 mt-1">{r.desc}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const nav = [
    { id: 'dashboard', label: 'Executive Center', icon: LayoutDashboard },
    { id: 'pos', label: 'POS Bán hàng', icon: ShoppingCart },
    { id: 'kds', label: 'Bếp (KDS)', icon: Flame },
    { id: 'floor', label: 'Bàn & Đặt chỗ', icon: LayoutGrid },
    { id: 'supply', label: 'Kho & Menu Eng', icon: Package },
    { id: 'finance', label: 'Tài chính & AOP', icon: LineChart },
    { id: 'ops', label: 'CRM, HR & Dự án', icon: Users },
    { id: 'intelligence', label: 'AI Intelligence', icon: Sparkles },
    { id: 'cms', label: 'CMS & Tích hợp', icon: Settings },
  ];

  return (
    <div className="min-h-screen flex bg-[#F5F5F4] text-neutral-900">
      {/* Sidebar */}
      <aside className="w-60 shrink-0 bg-[#1B332A] text-[#F1E7D3] flex flex-col hidden md:flex no-print">
        <div className="p-5 border-b border-[#F1E7D3]/10 flex items-center gap-2.5">
          <img src="/logo-mark.svg" alt="Malay House" width={30} height={30} className="w-[30px] h-[30px] shrink-0" />
          <div className="min-w-0">
            <div className="font-serif-display text-xl tracking-wide text-white truncate">MALAY HOUSE 360</div>
            <div className="text-[11px] text-[#D4BD89] mt-0.5 truncate">{user.role} · Demo</div>
          </div>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {nav.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-medium text-left transition-colors cursor-pointer ${
                  active ? 'bg-[#23483B] text-[#F1E7D3] ring-1 ring-[#B99A5B]/50' : 'text-[#F1E7D3]/75 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
        <div className="p-3 border-t border-[#F1E7D3]/10 space-y-1">
          <button type="button" onClick={() => navigate('/')} className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#F1E7D3]/80 hover:text-white cursor-pointer">
            <ArrowLeft className="w-3.5 h-3.5" /> Xem Website khách
          </button>
          <button type="button" onClick={() => logout()} className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#D4BD89] hover:text-white cursor-pointer">
            <LogOut className="w-3.5 h-3.5" /> Đăng xuất
          </button>
        </div>
      </aside>

      {/* Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 bg-white border-b border-neutral-200 px-5 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <select
              value={tab}
              onChange={(e) => setTab(e.target.value)}
              className="md:hidden px-2 py-1.5 border border-neutral-300 text-xs bg-white"
            >
              {nav.map((n) => <option key={n.id} value={n.id}>{n.label}</option>)}
            </select>
            <span className="text-xs text-neutral-500 hidden sm:inline">
              Malay House 360 / <strong className="text-neutral-900">{nav.find((n) => n.id === tab)?.label}</strong>
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button type="button" onClick={() => navigate('/')} className="text-xs text-[#23483B] font-medium hover:underline cursor-pointer">
              Public Site
            </button>
            <button type="button" onClick={() => loadData()} className="px-3 py-1.5 border border-neutral-300 text-xs hover:bg-neutral-50 cursor-pointer">
              Làm mới
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 md:p-7 overflow-y-auto">
          {!payload || loading && !payload ? (
            <div className="py-20 text-center text-sm text-neutral-500">Đang tải dữ liệu quản trị...</div>
          ) : (
            <>
              {tab === 'dashboard' && <ExecutiveDashboard db={payload.db} analytics={payload.analytics} onJump={setTab} />}
              {tab === 'pos' && <PosWorkspace db={payload.db} reload={loadData} />}
              {tab === 'kds' && <KdsWorkspace db={payload.db} reload={loadData} />}
              {tab === 'floor' && <FloorAndServiceWorkspace db={payload.db} reload={loadData} />}
              {tab === 'supply' && <SupplyChainWorkspace db={payload.db} analytics={payload.analytics} reload={loadData} />}
              {tab === 'finance' && <FinanceAopWorkspace db={payload.db} reload={loadData} />}
              {tab === 'ops' && <OperationsAndGrowthWorkspace db={payload.db} reload={loadData} />}
              {tab === 'intelligence' && <CmsAndSystemWorkspace db={payload.db} reload={loadData} initialTab="intelligence" />}
              {tab === 'cms' && <CmsAndSystemWorkspace db={payload.db} reload={loadData} initialTab="cms" />}
            </>
          )}
        </main>
      </div>
    </div>
  );
};
