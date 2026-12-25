import { GoogleGenAI } from '@google/genai';
import type { AppDatabase, IntelligenceReport } from '../src/shared/types.ts';
import { computeBusinessAnalytics } from './db.ts';

function formatVnd(n: number) {
  return `${new Intl.NumberFormat('vi-VN').format(Math.round(n))}đ`;
}

export async function generateIntelligenceReport(
  db: AppDatabase,
  prompt?: string,
  branchId?: string
): Promise<IntelligenceReport> {
  const analytics = computeBusinessAnalytics(db, branchId);
  const lowNames = analytics.lowStockItems.map((i) => `${i.name} (${i.stockQty}${i.unit} / min ${i.minStock})`).join(', ');
  const stars = analytics.menuEngineering.filter((m) => m.quadrant === 'Star').slice(0, 3).map((m) => m.name);
  const puzzles = analytics.menuEngineering.filter((m) => m.quadrant === 'Puzzle').slice(0, 2).map((m) => m.name);

  const metrics = {
    revenue90d: analytics.revenue90d,
    grossMarginPct: analytics.grossMarginPct,
    avgOrderValue: analytics.avgOrderValue,
    lowStockCount: analytics.lowStockCount,
    pendingReservations: analytics.pendingReservations,
    openTickets: analytics.openTickets,
    topDishName: analytics.topDishName,
    wasteCost90d: analytics.wasteCost90d,
  };

  // Rule-based deterministic report (always computed cleanly as baseline or fallback)
  const ruleReport: IntelligenceReport = {
    generatedAt: new Date().toISOString(),
    mode: 'deterministic_rules',
    summary: `Trong 90 ngày gần nhất (dữ liệu minh họa), doanh thu thuần đạt ${formatVnd(analytics.revenue90d)} trên ${analytics.orderCount} đơn hàng hoàn tất, biên lợi nhuận gộp ước tính ${analytics.grossMarginPct}% và giá trị đơn trung bình ${formatVnd(analytics.avgOrderValue)}.`,
    highlights: [
      `Món dẫn đầu doanh thu: ${analytics.topDishName}.`,
      `Nhóm Ngôi sao (Stars) nổi bật: ${stars.join(', ') || 'Chưa đủ dữ liệu'}.`,
      `Công suất lấp đầy bàn hiện tại: ${analytics.tableOccupancyPct}%.`,
    ],
    alerts: [
      analytics.lowStockCount > 0
        ? `Cảnh báo tồn kho thấp (${analytics.lowStockCount} mã): ${lowNames}.`
        : 'Tồn kho tất cả nguyên liệu đều nằm trên mức tối thiểu.',
      analytics.pendingReservations > 0
        ? `Có ${analytics.pendingReservations} yêu cầu đặt bàn đang chờ xác nhận từ lễ tân.`
        : 'Tất cả yêu cầu đặt bàn đã được xử lý.',
      `Chi phí hao hụt/hủy nguyên liệu ghi nhận: ${formatVnd(analytics.wasteCost90d)}.`,
    ],
    recommendations: [
      puzzles.length > 0
        ? `Đề xuất đẩy mạnh combo/pairing cho nhóm Puzzles (biên lợi nhuận cao, bán chậm): ${puzzles.join(', ')}.`
        : 'Duy trì cơ cấu thực đơn hiện tại.',
      analytics.lowStockCount > 0
        ? 'Lập phiếu đề nghị mua hàng (PR) bổ sung cho nguyên liệu dưới ngưỡng Safety Stock trước cuối tuần.'
        : 'Giữ nhịp đặt hàng định kỳ theo dự báo tuần.',
      'Mọi thay đổi giá bán, duyệt mua hàng và hạch toán đều yêu cầu quản lý có thẩm quyền phê duyệt.',
    ],
    citations: [
      `orders (${analytics.orderCount} bản ghi hoàn tất)`,
      `ingredients (${analytics.lowStockCount} cảnh báo tồn thấp)`,
      `stockMovements (${db.stockMovements.length} giao dịch kho)`,
      `reservations (${db.reservations.length} lượt đặt bàn)`,
    ],
    metrics,
  };

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return ruleReport;
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const contextData = {
      revenue90d: analytics.revenue90d,
      grossMarginPct: analytics.grossMarginPct,
      avgOrderValue: analytics.avgOrderValue,
      orderCount: analytics.orderCount,
      refundRatePct: analytics.refundRatePct,
      topDishName: analytics.topDishName,
      stars,
      puzzles,
      lowStockItems: analytics.lowStockItems.map((i) => ({ name: i.name, stockQty: i.stockQty, minStock: i.minStock, unit: i.unit })),
      wasteCost90d: analytics.wasteCost90d,
      pendingReservations: analytics.pendingReservations,
      openTickets: analytics.openTickets,
      userQuestion: prompt || 'Hãy tóm tắt hiệu quả vận hành và đề xuất hành động ưu tiên bằng tiếng Việt.',
    };

    const interactionPromise = ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are Malay House Intelligence, a grounded restaurant operations analyst. Respond in clear Vietnamese (unless asked otherwise). ONLY cite numbers provided in the input JSON. Never fabricate data, never recommend auto-executing financial postings or price changes without manager approval.',
      input: `Dữ liệu xác định từ cơ sở dữ liệu Malay House (Demo Mode):\n${JSON.stringify(contextData)}`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            highlights: { type: 'array', items: { type: 'string' } },
            alerts: { type: 'array', items: { type: 'string' } },
            recommendations: { type: 'array', items: { type: 'string' } },
          },
          required: ['summary', 'highlights', 'alerts', 'recommendations'],
        },
      },
    });

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Gemini intelligence timeout')), 15000)
    );

    const interaction = await Promise.race([interactionPromise, timeoutPromise]);

    const rawJson = interaction.output_text?.trim();
    if (!rawJson) return ruleReport;
    const parsed = JSON.parse(rawJson) as {
      summary: string;
      highlights: string[];
      alerts: string[];
      recommendations: string[];
    };

    return {
      ...ruleReport,
      mode: 'ai_gemini',
      summary: parsed.summary || ruleReport.summary,
      highlights: parsed.highlights?.length ? parsed.highlights : ruleReport.highlights,
      alerts: parsed.alerts?.length ? parsed.alerts : ruleReport.alerts,
      recommendations: parsed.recommendations?.length ? parsed.recommendations : ruleReport.recommendations,
    };
  } catch {
    return ruleReport;
  }
}
