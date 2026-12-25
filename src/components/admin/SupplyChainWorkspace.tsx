import React, { useState } from 'react';
import { ResponsiveContainer, ScatterChart, Scatter, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceLine, Cell } from 'recharts';
import { apiFetch } from '../../lib/api.ts';
import type { AppDatabase } from '../../shared/types.ts';
import type { AdminAnalytics } from './ExecutiveDashboard.tsx';
import { useApp } from '../../context/AppContext.tsx';
import { PriceText } from '../ui/Shared.tsx';

export const SupplyChainWorkspace: React.FC<{
  db: AppDatabase;
  analytics: AdminAnalytics;
  reload: () => Promise<void>;
}> = ({ db, analytics, reload }) => {
  const { toast } = useApp();
  const [subTab, setSubTab] = useState<'inventory' | 'recipes' | 'procurement' | 'engineering'>('inventory');
  const [mvForm, setMvForm] = useState({ ingredientId: db.ingredients[0]?.id || '', type: 'receipt', qty: 10, note: 'Nhập bổ sung kho' });
  const [poForm, setPoForm] = useState({ supplierId: db.suppliers[0]?.id || '', ingredientId: db.ingredients[2]?.id || '', qty: 20 });

  const recordMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/stock-movements', {
        method: 'POST',
        body: JSON.stringify(mvForm),
      });
      await reload();
      toast('Đã ghi sổ cái xuất/nhập kho!', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Lỗi kho.', 'error');
    }
  };

  const createPo = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/purchase-orders', {
        method: 'POST',
        body: JSON.stringify(poForm),
      });
      await reload();
      toast('Đã tạo đề nghị mua hàng (PR)!', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Lỗi tạo PO.', 'error');
    }
  };

  const advancePo = async (id: string) => {
    try {
      await apiFetch(`/api/admin/purchase-orders/${id}/advance`, { method: 'PATCH' });
      await reload();
      toast('Đã chuyển bước quy trình mua hàng!', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Lỗi.', 'error');
    }
  };

  const quadColors: Record<string, string> = {
    Star: '#23483B',
    Plowhorse: '#B99A5B',
    Puzzle: '#3B82F6',
    Dog: '#DC2626',
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">Chuỗi cung ứng, Định lượng & Menu Engineering</h1>
          <p className="text-xs text-neutral-500">Quản lý kho đa chi nhánh, BOM định lượng, quy trình mua hàng và ma trận lợi nhuận món.</p>
        </div>
        <div className="flex gap-1 bg-neutral-200/70 p-1">
          {[
            { id: 'inventory', label: 'Tồn kho & Sổ cái' },
            { id: 'recipes', label: 'Công thức (BOM)' },
            { id: 'procurement', label: 'Mua hàng (PO)' },
            { id: 'engineering', label: 'Menu Engineering' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as typeof subTab)}
              className={`px-3 py-1.5 text-xs font-medium cursor-pointer ${subTab === t.id ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-600'}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {subTab === 'inventory' && (
        <div className="space-y-5">
          <form onSubmit={recordMovement} className="bg-white border border-neutral-200 p-4 grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
            <select value={mvForm.ingredientId} onChange={(e) => setMvForm({ ...mvForm, ingredientId: e.target.value })} className="px-3 py-2 border border-neutral-300 text-xs bg-white md:col-span-2">
              {db.ingredients.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.stockQty} {i.unit})</option>)}
            </select>
            <select value={mvForm.type} onChange={(e) => setMvForm({ ...mvForm, type: e.target.value })} className="px-3 py-2 border border-neutral-300 text-xs bg-white">
              <option value="receipt">Nhập kho</option>
              <option value="issue">Xuất bếp</option>
              <option value="waste">Hao hụt / Hủy</option>
              <option value="damage">Hỏng vỡ</option>
            </select>
            <input type="number" step="0.5" min="0.5" value={mvForm.qty} onChange={(e) => setMvForm({ ...mvForm, qty: Number(e.target.value) })} className="px-3 py-2 border border-neutral-300 text-xs tabular-nums" />
            <button type="submit" className="py-2 px-4 bg-[#23483B] text-[#F1E7D3] text-xs font-semibold cursor-pointer">Ghi sổ kho</button>
          </form>

          <div className="bg-white border border-neutral-200 overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-500">
                <tr>
                  <th className="text-left px-4 py-2.5">Mã</th>
                  <th className="text-left px-4 py-2.5">Nguyên liệu</th>
                  <th className="text-left px-4 py-2.5">Kho</th>
                  <th className="text-right px-4 py-2.5">Tồn hiện tại</th>
                  <th className="text-right px-4 py-2.5">Min</th>
                  <th className="text-left px-4 py-2.5">Hạn dùng (FEFO)</th>
                  <th className="text-right px-4 py-2.5">Đơn giá</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {db.ingredients.map((i) => {
                  const low = i.stockQty <= i.minStock;
                  return (
                    <tr key={i.id} className={low ? 'bg-amber-50/60' : ''}>
                      <td className="px-4 py-2.5 font-mono text-neutral-500">{i.sku}</td>
                      <td className="px-4 py-2.5 font-medium">{i.name} {low && <span className="text-amber-700 font-semibold">(Thấp)</span>}</td>
                      <td className="px-4 py-2.5 text-neutral-600">{i.warehouse}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums font-semibold">{i.stockQty} {i.unit}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-neutral-500">{i.minStock}</td>
                      <td className="px-4 py-2.5 tabular-nums">{i.expiryDate}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums"><PriceText amountVnd={i.unitCost} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'recipes' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {db.recipes.map((rec) => {
            const dish = db.menuItems.find((m) => m.id === rec.menuItemId);
            const rawCost = rec.lines.reduce((s, l) => {
              const ing = db.ingredients.find((i) => i.id === l.ingredientId);
              return s + (ing ? ing.unitCost * l.quantity * (1 + l.lossPct / 100) : 0);
            }, 0);
            const totalFoodCost = Math.round(rawCost + rec.packagingCost);
            const fcPct = dish && dish.price > 0 ? ((totalFoodCost / dish.price) * 100).toFixed(1) : '0';
            return (
              <div key={rec.id} className="bg-white border border-neutral-200 p-5 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="font-mono text-xs text-neutral-500">{dish?.sku} · {rec.version}</div>
                    <h3 className="text-base font-semibold text-neutral-900">{dish?.name}</h3>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-neutral-500">Food Cost</div>
                    <div className="text-sm font-semibold text-[#23483B] tabular-nums">{fcPct}%</div>
                  </div>
                </div>
                <div className="text-xs text-neutral-600 space-y-1 border-t border-b border-neutral-100 py-2.5">
                  {rec.lines.map((l) => {
                    const ing = db.ingredients.find((i) => i.id === l.ingredientId);
                    return (
                      <div key={l.ingredientId} className="flex justify-between">
                        <span>{ing?.name}</span>
                        <span className="tabular-nums">{l.quantity} {l.unit} (hao hụt {l.lossPct}%)</span>
                      </div>
                    );
                  })}
                </div>
                <div className="text-xs flex justify-between font-medium">
                  <span>Giá vốn lý thuyết (+bao bì)</span>
                  <PriceText amountVnd={totalFoodCost} className="text-[#23483B]" />
                </div>
                <p className="text-xs text-neutral-500">{rec.instructions}</p>
              </div>
            );
          })}
        </div>
      )}

      {subTab === 'procurement' && (
        <div className="space-y-5">
          <form onSubmit={createPo} className="bg-white border border-neutral-200 p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
            <select value={poForm.supplierId} onChange={(e) => setPoForm({ ...poForm, supplierId: e.target.value })} className="px-3 py-2 border border-neutral-300 text-xs bg-white">
              {db.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <select value={poForm.ingredientId} onChange={(e) => setPoForm({ ...poForm, ingredientId: e.target.value })} className="px-3 py-2 border border-neutral-300 text-xs bg-white">
              {db.ingredients.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
            </select>
            <input type="number" min={1} value={poForm.qty} onChange={(e) => setPoForm({ ...poForm, qty: Number(e.target.value) })} className="px-3 py-2 border border-neutral-300 text-xs tabular-nums" />
            <button type="submit" className="py-2 bg-[#23483B] text-[#F1E7D3] text-xs font-semibold cursor-pointer">Tạo Đề nghị mua (PR)</button>
          </form>

          <div className="bg-white border border-neutral-200 overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-500">
                <tr>
                  <th className="text-left px-4 py-2.5">Số PO</th>
                  <th className="text-left px-4 py-2.5">Nhà cung cấp</th>
                  <th className="text-left px-4 py-2.5">Trạng thái</th>
                  <th className="text-right px-4 py-2.5">Giá trị</th>
                  <th className="text-right px-4 py-2.5">Quy trình</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {db.purchaseOrders.map((po) => (
                  <tr key={po.id}>
                    <td className="px-4 py-2.5 font-mono font-semibold text-[#23483B]">{po.poNumber}</td>
                    <td className="px-4 py-2.5">{db.suppliers.find((s) => s.id === po.supplierId)?.name}</td>
                    <td className="px-4 py-2.5 font-medium uppercase">{po.status}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums"><PriceText amountVnd={po.totalAmount} /></td>
                    <td className="px-4 py-2.5 text-right">
                      {po.status !== 'paid' && po.status !== 'cancelled' && (
                        <button type="button" onClick={() => advancePo(po.id)} className="text-[#23483B] font-semibold underline cursor-pointer">
                          {po.status === 'requested' ? 'Duyệt PR' : po.status === 'approved' ? 'Gửi PO' : po.status === 'ordered' ? 'Nhận hàng (Nhập kho & AP)' : po.status === 'received' ? 'Đối chiếu HĐ' : 'Thanh toán (Ghi sổ)'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'engineering' && (
        <div className="space-y-5">
          <div className="bg-white border border-neutral-200 p-5">
            <h3 className="text-sm font-semibold mb-1">Ma trận Menu Engineering (Sản lượng vs Biên lợi nhuận gộp / món)</h3>
            <p className="text-xs text-neutral-500 mb-4">Xanh: Star · Vàng: Plowhorse · Lam: Puzzle · Đỏ: Dog</p>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 10, right: 20, bottom: 10, left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                  <XAxis type="number" dataKey="qty" name="Số lượng bán" tick={{ fontSize: 11 }} />
                  <YAxis type="number" dataKey="unitMargin" name="Lãi gộp/món" tick={{ fontSize: 11 }} tickFormatter={(v) => `${Math.round(v / 1000)}K`} />
                  <ReferenceLine x={analytics.avgQty} stroke="#9ca3af" strokeDasharray="4 4" />
                  <ReferenceLine y={analytics.avgMargin} stroke="#9ca3af" strokeDasharray="4 4" />
                  <Tooltip
                    cursor={{ strokeDasharray: '3 3' }}
                    formatter={(val, name) => [name === 'unitMargin' ? `${Number(val).toLocaleString('vi-VN')}đ` : val, name === 'unitMargin' ? 'Lãi gộp/món' : 'Sản lượng']}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.name || ''}
                  />
                  <Scatter data={analytics.menuEngineering}>
                    {analytics.menuEngineering.map((entry) => (
                      <Cell key={entry.id} fill={quadColors[entry.quadrant]} />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white border border-neutral-200 overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-500">
                <tr>
                  <th className="text-left px-4 py-2.5">Món ăn</th>
                  <th className="text-left px-4 py-2.5">Phân nhóm</th>
                  <th className="text-right px-4 py-2.5">Food Cost %</th>
                  <th className="text-right px-4 py-2.5">Lãi gộp/món</th>
                  <th className="text-left px-4 py-2.5">Khuyến nghị (Không tự đổi giá)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {analytics.menuEngineering.slice(0, 14).map((m) => (
                  <tr key={m.id}>
                    <td className="px-4 py-2.5 font-medium">{m.name}</td>
                    <td className="px-4 py-2.5 font-semibold" style={{ color: quadColors[m.quadrant] }}>{m.quadrant}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{m.foodCostPct}%</td>
                    <td className="px-4 py-2.5 text-right tabular-nums"><PriceText amountVnd={m.unitMargin} /></td>
                    <td className="px-4 py-2.5 text-neutral-600">{m.recommendation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
