import React, { useState } from 'react';
import { apiFetch } from '../../lib/api.ts';
import type { AppDatabase } from '../../shared/types.ts';
import { useApp } from '../../context/AppContext.tsx';
import { PriceText } from '../ui/Shared.tsx';

export const OperationsAndGrowthWorkspace: React.FC<{ db: AppDatabase; reload: () => Promise<void> }> = ({ db, reload }) => {
  const { toast } = useApp();
  const [tab, setTab] = useState<'events' | 'crm' | 'hr_sop' | 'projects'>('events');

  const updateEvent = async (id: string, status: string) => {
    await apiFetch(`/api/admin/events/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    await reload();
    toast(`Đã cập nhật sự kiện → ${status}`, 'success');
  };

  const toggleSop = async (id: string) => {
    await apiFetch(`/api/admin/sop/${id}`, { method: 'PATCH', body: JSON.stringify({ status: 'completed' }) });
    await reload();
    toast('Đã xác nhận hoàn thành SOP!', 'success');
  };

  const resolveTicket = async (id: string) => {
    await apiFetch(`/api/admin/tickets/${id}`, { method: 'PATCH', body: JSON.stringify({ status: 'resolved', resolution: 'Đã phản hồi khách hàng (Demo)' }) });
    await reload();
    toast('Đã đóng phiếu hỗ trợ!', 'success');
  };

  const approveMilestone = async (id: string) => {
    await apiFetch(`/api/admin/projects/${id}`, { method: 'PATCH', body: JSON.stringify({ status: 'approved', progressPct: 100 }) });
    await reload();
    toast('Khách hàng đã phê duyệt hạng mục!', 'success');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">Tăng trưởng, Nhân sự, SOP & Dự án triển khai</h1>
          <p className="text-xs text-neutral-500">Liên kết yêu cầu khách hàng, chất lượng vận hành và tiến độ dự án tư vấn mở quán.</p>
        </div>
        <div className="flex flex-wrap gap-1 bg-neutral-200/70 p-1">
          {[
            { id: 'events', label: 'Sự kiện & Báo giá' },
            { id: 'crm', label: 'CRM & CSKH' },
            { id: 'hr_sop', label: 'Nhân sự & SOP' },
            { id: 'projects', label: 'Dự án (Client Portal)' },
          ].map((t) => (
            <button key={t.id} type="button" onClick={() => setTab(t.id as typeof tab)} className={`px-3 py-1.5 text-xs font-medium cursor-pointer ${tab === t.id ? 'bg-white shadow-sm' : 'text-neutral-600'}`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'events' && (
        <div className="bg-white border border-neutral-200 overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-500">
              <tr>
                <th className="text-left px-4 py-2.5">Mã</th>
                <th className="text-left px-4 py-2.5">Sự kiện / Khách hàng</th>
                <th className="text-left px-4 py-2.5">Ngày / Khách</th>
                <th className="text-right px-4 py-2.5">Dự toán</th>
                <th className="text-left px-4 py-2.5">Trạng thái</th>
                <th className="text-right px-4 py-2.5">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {db.eventInquiries.map((ev) => (
                <tr key={ev.id}>
                  <td className="px-4 py-2.5 font-mono font-semibold text-[#23483B]">{ev.code}</td>
                  <td className="px-4 py-2.5"><strong>{ev.eventType}</strong><div className="text-neutral-500">{ev.customerName} · {ev.customerPhone}</div></td>
                  <td className="px-4 py-2.5 tabular-nums">{ev.eventDate} · {ev.guestCount} khách</td>
                  <td className="px-4 py-2.5 text-right tabular-nums"><PriceText amountVnd={ev.quotedTotal} /></td>
                  <td className="px-4 py-2.5 font-medium">{ev.status}</td>
                  <td className="px-4 py-2.5 text-right space-x-2">
                    {ev.status === 'inquiry' && <button type="button" onClick={() => updateEvent(ev.id, 'quotation')} className="text-[#23483B] underline cursor-pointer">Gửi báo giá</button>}
                    {ev.status === 'quotation' && <button type="button" onClick={() => updateEvent(ev.id, 'confirmed')} className="text-emerald-700 underline cursor-pointer">Xác nhận cọc</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'crm' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white border border-neutral-200 overflow-x-auto">
            <div className="px-4 py-3 border-b border-neutral-200 text-xs font-semibold">Khách hàng 360 ({db.customers.length} hồ sơ mẫu)</div>
            <table className="w-full text-xs">
              <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-500">
                <tr>
                  <th className="text-left px-4 py-2">Khách hàng</th>
                  <th className="text-left px-4 py-2">Hạng</th>
                  <th className="text-right px-4 py-2">Điểm</th>
                  <th className="text-right px-4 py-2">Chi tiêu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {db.customers.slice(0, 12).map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-2"><strong>{c.fullName}</strong><div className="text-[11px] text-neutral-400">{c.segment}</div></td>
                    <td className="px-4 py-2 font-medium text-[#78482F]">{c.tier}</td>
                    <td className="px-4 py-2 text-right tabular-nums">{c.pointsBalance}</td>
                    <td className="px-4 py-2 text-right tabular-nums"><PriceText amountVnd={c.lifetimeSpend} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white border border-neutral-200 p-4 space-y-3">
              <h3 className="text-xs font-semibold">Chiến dịch Marketing</h3>
              {db.campaigns.map((cmp) => (
                <div key={cmp.id} className="pb-2.5 border-b border-neutral-100 text-xs">
                  <div className="flex justify-between font-medium"><span>{cmp.name}</span><span className="text-neutral-500">{cmp.status}</span></div>
                  <div className="text-neutral-500 mt-0.5">Chi tiêu: <PriceText amountVnd={cmp.spent} /> · Doanh thu ghi nhận: <PriceText amountVnd={cmp.attributedRevenue} className="text-[#23483B] font-semibold" /></div>
                </div>
              ))}
            </div>
            <div className="bg-white border border-neutral-200 p-4 space-y-3">
              <h3 className="text-xs font-semibold">Phiếu CSKH</h3>
              {db.supportTickets.map((t) => (
                <div key={t.id} className="pb-2.5 border-b border-neutral-100 text-xs flex justify-between gap-2">
                  <div>
                    <strong className="font-mono">{t.ticketNo}</strong> · {t.subject}
                    <div className="text-neutral-500">{t.customerName} · {t.status}</div>
                  </div>
                  {t.status !== 'resolved' && (
                    <button type="button" onClick={() => resolveTicket(t.id)} className="text-[#23483B] underline shrink-0 cursor-pointer">Đóng phiếu</button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'hr_sop' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 bg-white border border-neutral-200 overflow-x-auto">
            <div className="px-4 py-3 border-b border-neutral-200 text-xs font-semibold">Nhân sự & Chấm công hôm nay (Demo)</div>
            <table className="w-full text-xs">
              <tbody className="divide-y divide-neutral-100">
                {db.employees.map((e) => (
                  <tr key={e.id}>
                    <td className="px-4 py-2.5"><strong>{e.fullName}</strong><div className="text-[11px] text-neutral-500">{e.position}</div></td>
                    <td className="px-4 py-2.5">{e.shiftToday}</td>
                    <td className="px-4 py-2.5 text-right font-medium">{e.attendanceStatus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="lg:col-span-6 bg-white border border-neutral-200 p-4 space-y-3">
            <h3 className="text-xs font-semibold">Checklist SOP & An toàn thực phẩm (Nội bộ)</h3>
            {db.sopChecklists.map((s) => (
              <div key={s.id} className="p-3 border border-neutral-200 flex items-start justify-between gap-3 text-xs">
                <div>
                  <div className="font-mono text-neutral-500">{s.code} · {s.category}</div>
                  <div className="font-medium mt-0.5">{s.title}</div>
                  {s.temperatureLog && <div className="text-amber-700 mt-0.5">{s.temperatureLog}</div>}
                </div>
                {s.status !== 'completed' ? (
                  <button type="button" onClick={() => toggleSop(s.id)} className="px-3 py-1 bg-[#23483B] text-[#F1E7D3] text-[11px] shrink-0 cursor-pointer">Hoàn tất</button>
                ) : (
                  <span className="text-emerald-700 font-semibold shrink-0">Xong</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'projects' && (
        <div className="space-y-4">
          <div className="p-4 bg-[#F1E7D3]/50 border border-[#252522]/15 text-xs text-[#252522]">
            <strong>Tách biệt tài chính:</strong> Ngân sách dự án tư vấn & thi công được theo dõi độc lập, không lẫn với báo cáo P&L vận hành nhà hàng.
          </div>
          <div className="bg-white border border-neutral-200 divide-y divide-neutral-200">
            {db.projectMilestones.map((m) => (
              <div key={m.id} className="p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                <div className="md:col-span-5">
                  <div className="text-[11px] text-[#78482F] font-semibold">{m.phase}</div>
                  <h3 className="text-sm font-semibold text-neutral-900">{m.title}</h3>
                  <p className="text-xs text-neutral-500 mt-1">{m.deliverableSummary}</p>
                </div>
                <div className="md:col-span-4 space-y-1.5">
                  <div className="flex justify-between text-[11px] text-neutral-500">
                    <span>Tuần {m.startWeek}–{m.startWeek + m.durationWeeks - 1}</span>
                    <span className="tabular-nums font-semibold">{m.progressPct}%</span>
                  </div>
                  <div className="h-2 bg-neutral-100 overflow-hidden">
                    <div className="h-full bg-[#23483B]" style={{ width: `${m.progressPct}%` }} />
                  </div>
                  <div className="text-[11px] text-neutral-500">
                    Thực chi: <PriceText amountVnd={m.actualCost} /> / <PriceText amountVnd={m.budgetAllocated} />
                  </div>
                </div>
                <div className="md:col-span-3 md:text-right">
                  {m.status === 'pending_approval' ? (
                    <button type="button" onClick={() => approveMilestone(m.id)} className="px-4 py-2 bg-[#B99A5B] text-[#1A221E] text-xs font-semibold cursor-pointer">
                      Phê duyệt bàn giao
                    </button>
                  ) : (
                    <span className="text-xs font-medium uppercase text-neutral-600">{m.status}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
