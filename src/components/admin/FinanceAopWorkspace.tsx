import React, { useMemo, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { apiFetch } from '../../lib/api.ts';
import type { AppDatabase } from '../../shared/types.ts';
import { useApp } from '../../context/AppContext.tsx';
import { PriceText } from '../ui/Shared.tsx';

export const FinanceAopWorkspace: React.FC<{ db: AppDatabase; reload: () => Promise<void> }> = ({ db, reload }) => {
  const { toast } = useApp();
  const [tab, setTab] = useState<'ledger' | 'aop'>('ledger');
  const [jeDesc, setJeDesc] = useState('');
  const [jeDebit, setJeDebit] = useState('6140');
  const [jeCredit, setJeCredit] = useState('1120');
  const [jeAmount, setJeAmount] = useState(5000000);

  const [scenarioIdx, setScenarioIdx] = useState(1); // Base case default
  const [customCovers, setCustomCovers] = useState(db.aopScenarios[1].monthlyCovers);
  const [customAov, setCustomAov] = useState(db.aopScenarios[1].avgOrderValue);
  const [customFoodPct, setCustomFoodPct] = useState(db.aopScenarios[1].foodCostPct);

  const activeScenario = db.aopScenarios[scenarioIdx];

  const selectScenario = (idx: number) => {
    setScenarioIdx(idx);
    const sc = db.aopScenarios[idx];
    setCustomCovers(sc.monthlyCovers);
    setCustomAov(sc.avgOrderValue);
    setCustomFoodPct(sc.foodCostPct);
  };

  const aopProjection = useMemo(() => {
    const monthlyRev = customCovers * customAov;
    const foodCost = monthlyRev * (customFoodPct / 100);
    const laborCost = monthlyRev * (activeScenario.laborCostPct / 100);
    const mktCost = monthlyRev * (activeScenario.marketingPct / 100);
    const fixedOpex = activeScenario.rentMonthly + activeScenario.utilitiesMonthly + activeScenario.otherOpexMonthly;
    const ebitdaMonthly = monthlyRev - foodCost - laborCost - mktCost - fixedOpex;
    const paybackMonths = ebitdaMonthly > 0 ? Math.round(activeScenario.capexInitial / ebitdaMonthly) : 999;

    const years = [1, 2, 3, 4, 5].map((yr) => {
      const factor = Math.pow(1 + activeScenario.yoyGrowthPct / 100, yr - 1);
      return {
        year: `Năm ${yr}`,
        revenue: Math.round(monthlyRev * 12 * factor),
        ebitda: Math.round(ebitdaMonthly * 12 * factor),
      };
    });

    return { monthlyRev, foodCost, laborCost, fixedOpex, ebitdaMonthly, paybackMonths, years };
  }, [activeScenario, customCovers, customAov, customFoodPct]);

  const revenueTotal = db.accounts.filter((a) => a.type === 'revenue').reduce((s, a) => s + a.balance, 0);
  const cogsTotal = db.accounts.filter((a) => a.type === 'cogs').reduce((s, a) => s + a.balance, 0);
  const opexTotal = db.accounts.filter((a) => a.type === 'expense').reduce((s, a) => s + a.balance, 0);
  const ebitdaActual = revenueTotal - cogsTotal - opexTotal;

  const postManualJe = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/journal-entries', {
        method: 'POST',
        body: JSON.stringify({
          description: jeDesc,
          lines: [
            { accountCode: jeDebit, debit: jeAmount, credit: 0 },
            { accountCode: jeCredit, debit: 0, credit: jeAmount },
          ],
        }),
      });
      setJeDesc('');
      await reload();
      toast('Đã ghi sổ bút toán kép cân bằng Nợ/Có!', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Lỗi hạch toán.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">Tài chính, Kế toán kép & Mô phỏng AOP</h1>
          <p className="text-xs text-neutral-500">Kế toán quản trị tách biệt khỏi báo cáo thuế/hóa đơn điện tử pháp định. Dữ liệu minh họa.</p>
        </div>
        <div className="flex gap-1 bg-neutral-200/70 p-1">
          <button type="button" onClick={() => setTab('ledger')} className={`px-3.5 py-1.5 text-xs font-medium cursor-pointer ${tab === 'ledger' ? 'bg-white shadow-sm' : 'text-neutral-600'}`}>
            Sổ cái & P&L
          </button>
          <button type="button" onClick={() => setTab('aop')} className={`px-3.5 py-1.5 text-xs font-medium cursor-pointer ${tab === 'aop' ? 'bg-white shadow-sm' : 'text-neutral-600'}`}>
            Mô phỏng AOP 5 năm
          </button>
        </div>
      </div>

      {tab === 'ledger' ? (
        <div className="space-y-6">
          {/* P&L summary strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-neutral-200 border border-neutral-200">
            <div className="bg-white p-4"><div className="text-xs text-neutral-500">Tổng doanh thu ghi sổ</div><div className="text-xl font-semibold tabular-nums mt-1"><PriceText amountVnd={revenueTotal} /></div></div>
            <div className="bg-white p-4"><div className="text-xs text-neutral-500">Giá vốn hàng bán (COGS)</div><div className="text-xl font-semibold tabular-nums mt-1"><PriceText amountVnd={cogsTotal} /></div></div>
            <div className="bg-white p-4"><div className="text-xs text-neutral-500">Chi phí vận hành (OPEX)</div><div className="text-xl font-semibold tabular-nums mt-1"><PriceText amountVnd={opexTotal} /></div></div>
            <div className="bg-white p-4"><div className="text-xs text-neutral-500">Lợi nhuận quản trị</div><div className={`text-xl font-semibold tabular-nums mt-1 ${ebitdaActual >= 0 ? 'text-[#23483B]' : 'text-red-700'}`}><PriceText amountVnd={ebitdaActual} /></div></div>
          </div>

          {/* Manual Double-Entry Journal */}
          <form onSubmit={postManualJe} className="bg-white border border-neutral-200 p-4 space-y-3">
            <h3 className="text-xs font-semibold text-neutral-700">Lập bút toán kép thủ công (Tự động kiểm tra Nợ = Có)</h3>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              <input required placeholder="Diễn giải bút toán..." value={jeDesc} onChange={(e) => setJeDesc(e.target.value)} className="px-3 py-2 border border-neutral-300 text-xs md:col-span-2" />
              <select value={jeDebit} onChange={(e) => setJeDebit(e.target.value)} className="px-3 py-2 border border-neutral-300 text-xs bg-white">
                {db.accounts.map((a) => <option key={a.code} value={a.code}>Nợ {a.code} · {a.name}</option>)}
              </select>
              <select value={jeCredit} onChange={(e) => setJeCredit(e.target.value)} className="px-3 py-2 border border-neutral-300 text-xs bg-white">
                {db.accounts.map((a) => <option key={a.code} value={a.code}>Có {a.code} · {a.name}</option>)}
              </select>
              <input type="number" min={1000} step={10000} value={jeAmount} onChange={(e) => setJeAmount(Number(e.target.value))} className="px-3 py-2 border border-neutral-300 text-xs tabular-nums" />
            </div>
            <button type="submit" className="px-5 py-2 bg-[#23483B] text-[#F1E7D3] text-xs font-semibold cursor-pointer">
              Ghi sổ (Post Balanced Entry)
            </button>
          </form>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 bg-white border border-neutral-200 overflow-x-auto">
              <div className="px-4 py-3 border-b border-neutral-200 text-xs font-semibold">Hệ thống tài khoản (COA)</div>
              <table className="w-full text-xs">
                <tbody className="divide-y divide-neutral-100">
                  {db.accounts.map((a) => (
                    <tr key={a.code}>
                      <td className="px-4 py-2 font-mono text-neutral-500">{a.code}</td>
                      <td className="px-4 py-2">{a.name}</td>
                      <td className="px-4 py-2 text-right tabular-nums font-medium"><PriceText amountVnd={a.balance} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="lg:col-span-7 bg-white border border-neutral-200 overflow-x-auto">
              <div className="px-4 py-3 border-b border-neutral-200 text-xs font-semibold">Nhật ký bút toán gần đây ({db.journalEntries.length})</div>
              <table className="w-full text-xs">
                <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-500">
                  <tr>
                    <th className="text-left px-4 py-2">Số CT</th>
                    <th className="text-left px-4 py-2">Diễn giải</th>
                    <th className="text-right px-4 py-2">Nợ = Có</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {db.journalEntries.slice(0, 12).map((j) => (
                    <tr key={j.id}>
                      <td className="px-4 py-2 font-mono text-[#23483B]">{j.entryNumber}</td>
                      <td className="px-4 py-2">{j.description}<div className="text-[10px] text-neutral-400">{j.date} · {j.referenceId}</div></td>
                      <td className="px-4 py-2 text-right tabular-nums font-medium"><PriceText amountVnd={j.totalDebit} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {db.aopScenarios.map((sc, i) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => selectScenario(i)}
                className={`px-4 py-2 text-xs font-semibold border cursor-pointer ${
                  scenarioIdx === i ? 'bg-[#23483B] text-[#F1E7D3] border-[#23483B]' : 'bg-white border-neutral-300'
                }`}
              >
                {sc.name}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 bg-white border border-neutral-200 p-5 space-y-4">
              <h3 className="text-sm font-semibold">Giả định tương tác (Minh họa)</h3>
              <div>
                <label className="text-xs flex justify-between"><span>Lượt khách / tháng</span><strong className="tabular-nums">{customCovers.toLocaleString('vi-VN')}</strong></label>
                <input type="range" min={1500} max={8000} step={100} value={customCovers} onChange={(e) => setCustomCovers(Number(e.target.value))} className="w-full accent-[#23483B]" />
              </div>
              <div>
                <label className="text-xs flex justify-between"><span>Chi tiêu TB (AOV)</span><strong className="tabular-nums"><PriceText amountVnd={customAov} /></strong></label>
                <input type="range" min={200000} max={550000} step={10000} value={customAov} onChange={(e) => setCustomAov(Number(e.target.value))} className="w-full accent-[#23483B]" />
              </div>
              <div>
                <label className="text-xs flex justify-between"><span>Tỷ lệ Food Cost</span><strong className="tabular-nums">{customFoodPct}%</strong></label>
                <input type="range" min={24} max={42} step={0.5} value={customFoodPct} onChange={(e) => setCustomFoodPct(Number(e.target.value))} className="w-full accent-[#23483B]" />
              </div>
              <div className="pt-3 border-t border-neutral-200 text-xs space-y-1.5">
                <div className="flex justify-between"><span>Doanh thu tháng:</span><PriceText amountVnd={aopProjection.monthlyRev} className="font-semibold" /></div>
                <div className="flex justify-between"><span>EBITDA tháng:</span><PriceText amountVnd={aopProjection.ebitdaMonthly} className="font-semibold text-[#23483B]" /></div>
                <div className="flex justify-between"><span>Thời gian hoàn vốn:</span><strong className="tabular-nums">{aopProjection.paybackMonths > 120 ? '>10 năm' : `${aopProjection.paybackMonths} tháng`}</strong></div>
              </div>
            </div>

            <div className="lg:col-span-8 bg-white border border-neutral-200 p-5">
              <h3 className="text-sm font-semibold mb-4">Dự phóng Doanh thu & EBITDA 5 năm (Giả định minh họa)</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={aopProjection.years}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                    <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v / 1e9).toFixed(1)}B`} />
                    <Tooltip formatter={(val) => [`${(Number(val) / 1e9).toFixed(2)} tỷ đ`]} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="revenue" name="Doanh thu năm" fill="#23483B" />
                    <Bar dataKey="ebitda" name="EBITDA năm" fill="#B99A5B" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
