import React, { useState } from 'react';
import { Sparkles, RotateCcw, Save } from 'lucide-react';
import { apiFetch } from '../../lib/api.ts';
import type { AppDatabase, BusinessLineKey, IntelligenceReport } from '../../shared/types.ts';
import { useApp } from '../../context/AppContext.tsx';
import { PriceText } from '../ui/Shared.tsx';

export const CmsAndSystemWorkspace: React.FC<{
  db: AppDatabase;
  reload: () => Promise<void>;
  initialTab?: 'cms' | 'intelligence' | 'system';
}> = ({ db, reload, initialTab = 'cms' }) => {
  const { toast, refreshBootstrap } = useApp();
  const [tab, setTab] = useState(initialTab);
  const [heroVi, setHeroVi] = useState(db.cms.heroHeadline.vi);
  const [heroEn, setHeroEn] = useState(db.cms.heroHeadline.en);
  const [sections, setSections] = useState(db.cms.homepageSections);
  const [lines, setLines] = useState(db.cms.businessLines);

  const [aiPrompt, setAiPrompt] = useState('Tóm tắt hiệu quả vận hành 90 ngày và đề xuất hành động ưu tiên.');
  const [aiReport, setAiReport] = useState<IntelligenceReport | null>(null);
  const [aiBusy, setAiBusy] = useState(false);

  const saveCms = async () => {
    try {
      await apiFetch('/api/admin/cms', {
        method: 'PATCH',
        body: JSON.stringify({
          heroHeadline: { vi: heroVi, en: heroEn },
          homepageSections: sections,
          businessLines: lines,
        }),
      });
      await reload();
      await refreshBootstrap();
      toast('Đã xuất bản CMS ra website công khai!', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Lỗi lưu CMS.', 'error');
    }
  };

  const toggleMenuItem = async (id: string, isAvailable: boolean) => {
    await apiFetch(`/api/admin/menu/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isAvailable }),
    });
    await reload();
    await refreshBootstrap();
    toast('Đã cập nhật trạng thái món trên web!', 'success');
  };

  const runIntelligence = async () => {
    setAiBusy(true);
    try {
      const res = await apiFetch<{ report: IntelligenceReport }>('/api/admin/intelligence', {
        method: 'POST',
        body: JSON.stringify({ prompt: aiPrompt }),
      });
      setAiReport(res.report);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Lỗi phân tích AI.', 'error');
    } finally {
      setAiBusy(false);
    }
  };

  const handleReset = async () => {
    await apiFetch('/api/admin/demo-reset', { method: 'POST' });
    await reload();
    await refreshBootstrap();
    toast('Đã khôi phục toàn bộ dữ liệu Demo về trạng thái ban đầu!', 'info');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">CMS Thương hiệu, Intelligence & Hệ thống</h1>
          <p className="text-xs text-neutral-500">Chỉnh sửa nội dung website công khai không cần sửa mã nguồn. Phiên bản CMS: v{db.cms.version}.</p>
        </div>
        <div className="flex gap-1 bg-neutral-200/70 p-1">
          {[
            { id: 'cms', label: 'CMS & Thực đơn' },
            { id: 'intelligence', label: 'Malay House Intelligence' },
            { id: 'system', label: 'Tích hợp & Audit Logs' },
          ].map((t) => (
            <button key={t.id} type="button" onClick={() => setTab(t.id as typeof tab)} className={`px-3 py-1.5 text-xs font-medium cursor-pointer ${tab === t.id ? 'bg-white shadow-sm' : 'text-neutral-600'}`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'cms' && (
        <div className="space-y-6">
          <div className="bg-white border border-neutral-200 p-5 space-y-4">
            <h3 className="text-sm font-semibold">Tiêu đề Hero Trang chủ</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-neutral-500">Tiếng Việt</label>
                <input value={heroVi} onChange={(e) => setHeroVi(e.target.value)} className="w-full mt-1 px-3 py-2 border border-neutral-300 text-sm" />
              </div>
              <div>
                <label className="text-xs text-neutral-500">English</label>
                <input value={heroEn} onChange={(e) => setHeroEn(e.target.value)} className="w-full mt-1 px-3 py-2 border border-neutral-300 text-sm" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-neutral-200">
              <div>
                <h4 className="text-xs font-semibold mb-2">Bật / tắt Section Trang chủ</h4>
                <div className="space-y-1.5">
                  {sections.map((s, idx) => (
                    <label key={s.id} className="flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={s.enabled}
                        onChange={(e) => {
                          const next = [...sections];
                          next[idx] = { ...s, enabled: e.target.checked };
                          setSections(next);
                        }}
                      />
                      <span>{s.label}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <h4 className="text-xs font-semibold mb-2">Bật / tắt Mô hình kinh doanh (Ẩn dịch vụ tắt khỏi web)</h4>
                <div className="grid grid-cols-2 gap-1.5">
                  {(Object.keys(lines) as BusinessLineKey[]).map((key) => (
                    <label key={key} className="flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={lines[key]}
                        onChange={(e) => setLines({ ...lines, [key]: e.target.checked })}
                      />
                      <span>{key}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <button type="button" onClick={saveCms} className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#23483B] text-[#F1E7D3] text-xs font-semibold cursor-pointer">
              <Save className="w-3.5 h-3.5" /> Xuất bản thay đổi ra Trang chủ
            </button>
          </div>

          <div className="bg-white border border-neutral-200 overflow-x-auto">
            <div className="px-4 py-3 border-b border-neutral-200 text-xs font-semibold">Quản lý nhanh tình trạng món ăn</div>
            <table className="w-full text-xs">
              <tbody className="divide-y divide-neutral-100">
                {db.menuItems.slice(0, 12).map((m) => (
                  <tr key={m.id}>
                    <td className="px-4 py-2 font-medium">{m.name}</td>
                    <td className="px-4 py-2 text-right tabular-nums"><PriceText amountVnd={m.price} /></td>
                    <td className="px-4 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => toggleMenuItem(m.id, !m.isAvailable)}
                        className={`px-3 py-1 text-[11px] font-semibold cursor-pointer ${m.isAvailable ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}
                      >
                        {m.isAvailable ? 'Đang bán' : 'Tạm hết'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'intelligence' && (
        <div className="space-y-5">
          <div className="bg-white border border-neutral-200 p-5 space-y-4">
            <div className="flex items-center gap-2 text-[#23483B]">
              <Sparkles className="w-5 h-5 text-[#B99A5B]" />
              <h3 className="text-sm font-semibold">Trợ lý phân tích điều hành Malay House Intelligence</h3>
            </div>
            <p className="text-xs text-neutral-500">
              Số liệu tài chính luôn được tính tất định từ cơ sở dữ liệu. Hệ thống tự động sử dụng Gemini (`gemini-helium` phía máy chủ) nếu có khóa môi trường, hoặc bộ phân tích quy tắc khi offline. Không tự động đổi giá hay ghi sổ kế toán.
            </p>
            <div className="flex gap-3">
              <input value={aiPrompt} onChange={(e) => setAiPrompt(e.target.value)} className="flex-1 px-3 py-2 border border-neutral-300 text-sm" />
              <button type="button" disabled={aiBusy} onClick={runIntelligence} className="px-5 py-2 bg-[#23483B] text-[#F1E7D3] text-xs font-semibold cursor-pointer disabled:opacity-50">
                {aiBusy ? 'Đang phân tích...' : 'Tạo báo cáo'}
              </button>
            </div>
          </div>

          {aiReport && (
            <div className="bg-white border border-neutral-200 p-6 space-y-4 text-sm">
              <div className="flex justify-between items-center text-xs text-neutral-500">
                <span>Nguồn: <strong>{aiReport.mode === 'ai_gemini' ? 'Gemini AI + Deterministic KPIs' : 'Deterministic Rules Engine'}</strong></span>
                <span>{aiReport.generatedAt.slice(0, 19).replace('T', ' ')}</span>
              </div>
              <p className="font-medium text-neutral-900 leading-relaxed">{aiReport.summary}</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-neutral-200 text-xs">
                <div>
                  <h4 className="font-semibold text-[#23483B] mb-1.5">Điểm nổi bật</h4>
                  <ul className="space-y-1 text-neutral-700">{aiReport.highlights.map((x) => <li key={x}>· {x}</li>)}</ul>
                </div>
                <div>
                  <h4 className="font-semibold text-amber-700 mb-1.5">Cảnh báo</h4>
                  <ul className="space-y-1 text-neutral-700">{aiReport.alerts.map((x) => <li key={x}>· {x}</li>)}</ul>
                </div>
                <div>
                  <h4 className="font-semibold text-sky-800 mb-1.5">Khuyến nghị</h4>
                  <ul className="space-y-1 text-neutral-700">{aiReport.recommendations.map((x) => <li key={x}>· {x}</li>)}</ul>
                </div>
              </div>
              <div className="text-[11px] text-neutral-500 pt-2 border-t border-neutral-100">
                Trích dẫn bản ghi nguồn: {aiReport.citations.join(' · ')}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'system' && (
        <div className="space-y-6">
          <div className="bg-white border border-neutral-200 overflow-x-auto">
            <div className="px-4 py-3 border-b border-neutral-200 flex items-center justify-between">
              <span className="text-xs font-semibold">Trung tâm tích hợp (Integration Center)</span>
              <button type="button" onClick={handleReset} className="inline-flex items-center gap-1.5 text-xs text-red-700 font-semibold hover:underline cursor-pointer">
                <RotateCcw className="w-3.5 h-3.5" /> Reset dữ liệu Demo
              </button>
            </div>
            <table className="w-full text-xs">
              <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-500">
                <tr>
                  <th className="text-left px-4 py-2">Dịch vụ</th>
                  <th className="text-left px-4 py-2">Trạng thái thực tế</th>
                  <th className="text-left px-4 py-2">Biến môi trường</th>
                  <th className="text-left px-4 py-2">Ghi chú</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {db.integrations.map((intg) => (
                  <tr key={intg.id}>
                    <td className="px-4 py-2.5 font-medium">{intg.name}<div className="text-[10px] text-neutral-400">{intg.category}</div></td>
                    <td className="px-4 py-2.5 font-mono text-[11px]">{intg.status}</td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-neutral-600">{intg.envVars.join(', ')}</td>
                    <td className="px-4 py-2.5 text-neutral-600 max-w-xs">{intg.instructions}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white border border-neutral-200 overflow-x-auto">
            <div className="px-4 py-3 border-b border-neutral-200 text-xs font-semibold">Nhật ký kiểm toán (Audit Logs)</div>
            <table className="w-full text-xs">
              <tbody className="divide-y divide-neutral-100">
                {db.auditLogs.slice(0, 15).map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-2 font-mono text-[11px] text-neutral-500">{log.createdAt.slice(0, 19).replace('T', ' ')}</td>
                    <td className="px-4 py-2 font-medium">{log.actorName} ({log.actorRole})</td>
                    <td className="px-4 py-2 font-mono text-[#23483B]">{log.action}</td>
                    <td className="px-4 py-2 text-neutral-600">{log.details}</td>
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
