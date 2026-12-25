import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Download } from 'lucide-react';
import type { AppDatabase } from '../../shared/types.ts';
import { PriceText } from '../ui/Shared.tsx';

export interface AdminAnalytics {
  revenue90d: number;
  totalCogs90d: number;
  grossProfit: number;
  grossMarginPct: number;
  avgOrderValue: number;
  refundRatePct: number;
  orderCount: number;
  customerCount: number;
  pendingReservations: number;
  confirmedReservations: number;
  openTickets: number;
  lowStockCount: number;
  lowStockItems: AppDatabase['ingredients'];
  wasteCost90d: number;
  tableOccupancyPct: number;
  channelBreakdown: Array<{ channel: string; revenue: number }>;
  branchBreakdown: Array<{ branchId: string; name: string; revenue: number }>;
  revenueTrend: Array<{ date: string; revenue: number }>;
  menuEngineering: Array<{
    id: string;
    sku: string;
    name: string;
    price: number;
    cost: number;
    foodCostPct: number;
    unitMargin: number;
    qty: number;
    revenue: number;
    quadrant: 'Star' | 'Plowhorse' | 'Puzzle' | 'Dog';
    recommendation: string;
  }>;
  topDishName: string;
  avgQty: number;
  avgMargin: number;
}

export const ExecutiveDashboard: React.FC<{
  db: AppDatabase;
  analytics: AdminAnalytics;
  onJump: (tab: string) => void;
}> = ({ db, analytics, onJump }) => {
  const exportCsv = () => {
    const rows = [
      ['Order', 'Branch', 'Channel', 'Status', 'Subtotal', 'Total', 'Date'],
      ...db.orders.slice(0, 100).map((o) => [o.orderNumber, o.branchId, o.channel, o.status, o.subtotal, o.totalAmount, o.createdAt]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'malay-house-orders-demo.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-neutral-500">Executive Center · Dữ liệu minh họa 90 ngày (Demo Mode)</p>
          <h1 className="text-2xl font-semibold text-neutral-900 mt-0.5">Tổng quan điều hành Malay House</h1>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={exportCsv} className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-neutral-300 bg-white text-xs font-medium hover:bg-neutral-50 cursor-pointer">
            <Download className="w-3.5 h-3.5" /> Xuất CSV đơn hàng
          </button>
          <button type="button" onClick={() => onJump('intelligence')} className="px-3.5 py-2 bg-[#23483B] text-[#F1E7D3] text-xs font-medium cursor-pointer">
            Phân tích AI
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-neutral-200 border border-neutral-200">
        {[
          { label: 'Doanh thu thuần (90 ngày)', val: <PriceText amountVnd={analytics.revenue90d} />, sub: `${analytics.orderCount} đơn hoàn tất` },
          { label: 'Biên lợi nhuận gộp', val: `${analytics.grossMarginPct}%`, sub: `Lãi gộp: ${(analytics.grossProfit / 1000000).toFixed(1)}M đ` },
          { label: 'Giá trị đơn trung bình (AOV)', val: <PriceText amountVnd={analytics.avgOrderValue} />, sub: `Hoàn tiền: ${analytics.refundRatePct}%` },
          { label: 'Tồn kho dưới ngưỡng', val: `${analytics.lowStockCount} mã`, sub: `Hao hụt: ${(analytics.wasteCost90d / 1000).toFixed(0)}K đ`, alert: analytics.lowStockCount > 0 },
        ].map((k) => (
          <div key={k.label} className="bg-white p-5">
            <div className="text-xs text-neutral-500">{k.label}</div>
            <div className={`text-2xl font-semibold tabular-nums mt-1.5 ${k.alert ? 'text-amber-700' : 'text-neutral-900'}`}>{k.val}</div>
            <div className="text-xs text-neutral-500 mt-1 tabular-nums">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Operational quick row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <button type="button" onClick={() => onJump('floor')} className="p-4 bg-white border border-neutral-200 text-left hover:border-[#23483B] cursor-pointer">
          <div className="text-xs text-neutral-500">Đặt bàn chờ duyệt</div>
          <div className="text-xl font-semibold tabular-nums mt-1">{analytics.pendingReservations}</div>
        </button>
        <button type="button" onClick={() => onJump('kds')} className="p-4 bg-white border border-neutral-200 text-left hover:border-[#23483B] cursor-pointer">
          <div className="text-xs text-neutral-500">Phiếu bếp đang xử lý</div>
          <div className="text-xl font-semibold tabular-nums mt-1">{db.kitchenTickets.filter((t) => ['new', 'accepted', 'preparing'].includes(t.status)).length}</div>
        </button>
        <button type="button" onClick={() => onJump('floor')} className="p-4 bg-white border border-neutral-200 text-left hover:border-[#23483B] cursor-pointer">
          <div className="text-xs text-neutral-500">Công suất bàn hiện tại</div>
          <div className="text-xl font-semibold tabular-nums mt-1">{analytics.tableOccupancyPct}%</div>
        </button>
        <button type="button" onClick={() => onJump('ops')} className="p-4 bg-white border border-neutral-200 text-left hover:border-[#23483B] cursor-pointer">
          <div className="text-xs text-neutral-500">Phiếu CSKH mở</div>
          <div className="text-xl font-semibold tabular-nums mt-1">{analytics.openTickets}</div>
        </button>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-neutral-200 p-5">
          <h3 className="text-sm font-semibold text-neutral-900 mb-4">Xu hướng doanh thu theo ngày (Demo)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.revenueTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${Math.round(v / 1000000)}M`} />
                <Tooltip formatter={(val) => [`${Number(val).toLocaleString('vi-VN')}đ`, 'Doanh thu']} />
                <Area type="monotone" dataKey="revenue" stroke="#23483B" fill="#23483B" fillOpacity={0.14} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-neutral-200 p-5">
          <h3 className="text-sm font-semibold text-neutral-900 mb-4">Doanh thu theo chi nhánh (Demo)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.branchBreakdown} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={(v) => `${Math.round(v / 1000000)}M`} />
                <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val) => [`${Number(val).toLocaleString('vi-VN')}đ`, 'Doanh thu']} />
                <Bar dataKey="revenue" fill="#B99A5B" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Orders Table */}
      <div className="bg-white border border-neutral-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-neutral-200 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-neutral-900">Đơn hàng mới nhất (Tất cả kênh)</h3>
          <button type="button" onClick={() => onJump('pos')} className="text-xs text-[#23483B] font-medium hover:underline cursor-pointer">
            Mở POS →
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-neutral-50 text-neutral-500 border-b border-neutral-200">
              <tr>
                <th className="text-left px-4 py-2.5 font-medium">Mã đơn</th>
                <th className="text-left px-4 py-2.5 font-medium">Kênh</th>
                <th className="text-left px-4 py-2.5 font-medium">Khách hàng</th>
                <th className="text-left px-4 py-2.5 font-medium">Trạng thái</th>
                <th className="text-right px-4 py-2.5 font-medium">Tổng tiền</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {db.orders.slice(0, 8).map((o) => (
                <tr key={o.id} className="hover:bg-neutral-50">
                  <td className="px-4 py-2.5 font-mono font-medium text-[#23483B]">{o.orderNumber}</td>
                  <td className="px-4 py-2.5 text-neutral-600">{o.channel}</td>
                  <td className="px-4 py-2.5 text-neutral-800">{o.customerName}</td>
                  <td className="px-4 py-2.5 text-neutral-700">{o.status}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums font-medium"><PriceText amountVnd={o.totalAmount} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
