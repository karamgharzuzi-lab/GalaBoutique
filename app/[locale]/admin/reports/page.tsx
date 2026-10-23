"use client";

import { useEffect, useState, useCallback } from "react";
import { useLocale } from "next-intl";
import AdminLayout from "@/components/admin/AdminLayout";
import Button from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { getOrdersForReport } from "@/lib/orders";
import type { Order } from "@/lib/types";

type DateRange = "today" | "7days" | "30days" | "thisMonth" | "custom";

interface RegionStat {
  name: string;
  count: number;
  revenue: number;
}

interface ProductSale {
  productId: string;
  nameHe: string;
  nameEn: string;
  qty: number;
  revenue: number;
}

// Category type remains if needed, but unused mapping removed

const REGION_MAP: Record<string, string> = {
  north: "צפון",
  center: "מרכז",
  jish_golan: "ג'ש ורמת הגולן",
  south: "דרום",
};

export default function ReportsPage() {
  const locale = useLocale() as "he" | "en";
  const [range, setRange] = useState<DateRange>("thisMonth");
  const [startDateStr, setStartDateStr] = useState("");
  const [endDateStr, setEndDateStr] = useState("");
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchReportData = useCallback(async () => {
    setLoading(true);
    let start: Date | undefined;
    let end: Date | undefined;

    const now = new Date();

    if (range === "today") {
      start = new Date();
      start.setHours(0, 0, 0, 0);
    } else if (range === "7days") {
      start = new Date();
      start.setDate(now.getDate() - 7);
      start.setHours(0, 0, 0, 0);
    } else if (range === "30days") {
      start = new Date();
      start.setDate(now.getDate() - 30);
      start.setHours(0, 0, 0, 0);
    } else if (range === "thisMonth") {
      start = new Date(now.getFullYear(), now.getMonth(), 1);
      start.setHours(0, 0, 0, 0);
    } else if (range === "custom") {
      if (startDateStr) {
        start = new Date(startDateStr);
        start.setHours(0, 0, 0, 0);
      }
      if (endDateStr) {
        end = new Date(endDateStr);
        end.setHours(23, 59, 59, 999);
      }
    }

    try {
      const data = await getOrdersForReport(start, end);
      setOrders(data);
    } catch (err) {
      console.error("Error fetching report orders:", err);
    } finally {
      setLoading(false);
    }
  }, [range, startDateStr, endDateStr]);

  useEffect(() => {
    fetchReportData();
  }, [fetchReportData]);

  // Aggregate metrics
  const completedOrders = orders.filter((o) => o.status !== "failed" && o.status !== "cancelled");
  const totalRevenue = completedOrders.reduce((sum, o) => sum + (o.total || 0), 0);
  const totalOrdersCount = completedOrders.length;
  const avgOrderValue = totalOrdersCount > 0 ? totalRevenue / totalOrdersCount : 0;
  
  const totalItemsSold = completedOrders.reduce((sum, o) => {
    return sum + o.items.reduce((itemSum, item) => itemSum + item.qty, 0);
  }, 0);

  // Region sales breakdown
  const regionStats: Record<string, RegionStat> = {};
  // Popular products breakdown
  const productSales: Record<string, ProductSale> = {};

  completedOrders.forEach((order) => {
    // Region aggregation
    const r = order.shippingRegion;
    const rName = REGION_MAP[r] || r;
    if (!regionStats[r]) {
      regionStats[r] = { name: rName, count: 0, revenue: 0 };
    }
    regionStats[r].count += 1;
    regionStats[r].revenue += order.total;

    // Items aggregation (Products & Categories)
    order.items.forEach((item) => {
      // Popular products
      if (!productSales[item.productId]) {
        productSales[item.productId] = {
          productId: item.productId,
          nameHe: item.nameHe,
          nameEn: item.nameEn,
          qty: 0,
          revenue: 0,
        };
      }
      productSales[item.productId].qty += item.qty;
      productSales[item.productId].revenue += item.subtotal;
    });
  });

  const popularProductsList = Object.values(productSales).sort((a, b) => b.qty - a.qty);
  const regionsList = Object.values(regionStats).sort((a, b) => b.revenue - a.revenue);

  // Helper to format date range label for print header
  const getRangeLabel = () => {
    const now = new Date();
    switch (range) {
      case "today":
        return `היום (${now.toLocaleDateString("he-IL")})`;
      case "7days":
        return "7 הימים האחרונים";
      case "30days":
        return "30 הימים האחרונים";
      case "thisMonth":
        return `החודש (${now.toLocaleString("he-IL", { month: "long", year: "numeric" })})`;
      case "custom":
        return `${startDateStr ? new Date(startDateStr).toLocaleDateString("he-IL") : "התחלה"} עד ${endDateStr ? new Date(endDateStr).toLocaleDateString("he-IL") : "היום"}`;
      default:
        return "";
    }
  };

  return (
    <AdminLayout locale={locale}>
      <div className="p-5 md:p-8 max-w-5xl mx-auto pb-24 md:pb-8">
        
        {/* Printable Letterhead Header */}
        <div className="hidden print:block border-b-2 border-brand-brown pb-6 mb-8 text-center">
          <h1 className="h-display text-4xl text-brand-brown tracking-wide mb-1">GalaBoutique</h1>
          <p className="eyebrow text-brand-gold uppercase tracking-widest text-xs mb-3">Luxury Fashion - ניהול</p>
          <div className="flex justify-between text-xs text-brand-brown/60 px-4 mt-4">
            <p><strong>סוג הדוח:</strong> דוח הכנסות ומכירות</p>
            <p><strong>טווח תאריכים:</strong> {getRangeLabel()}</p>
            <p><strong>תאריך הפקה:</strong> {new Date().toLocaleDateString("he-IL")} {new Date().toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" })}</p>
          </div>
        </div>

        {/* Screen Header row */}
        <div className="flex items-end justify-between mb-6 flex-wrap gap-4 print:hidden">
          <div>
            <p className="eyebrow mb-1">ניהול פיננסי</p>
            <h1 className="h-display text-3xl text-brand-brown">דוחות מכירות</h1>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="me-1.5 inline">
                <polyline points="6 9 6 2 18 2 18 9" />
                <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                <rect x="6" y="14" width="12" height="8" />
              </svg>
              הפק דוח PDF
            </Button>
          </div>
        </div>

        {/* Screen Date Filters */}
        <div className="bg-white border border-brand-cream-dark rounded-xl p-4 mb-6 space-y-4 print:hidden">
          <div className="flex flex-wrap gap-2 items-center">
            <span className="text-xs font-semibold uppercase tracking-wide text-brand-brown/70 me-2">טווח דוח:</span>
            {(["thisMonth", "today", "7days", "30days", "custom"] as DateRange[]).map((r) => {
              const labels: Record<DateRange, string> = {
                today: "היום",
                "7days": "7 ימים אחרונים",
                "30days": "30 ימים אחרונים",
                thisMonth: "החודש",
                custom: "טווח מותאם",
              };
              return (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                    range === r
                      ? "bg-brand-brown text-brand-cream"
                      : "bg-brand-cream/40 text-brand-brown hover:bg-brand-cream-dark/30"
                  }`}
                >
                  {labels[r]}
                </button>
              );
            })}
          </div>

          {range === "custom" && (
            <div className="flex gap-3 flex-wrap items-end animate-fadeIn">
              <div>
                <label className="block text-[11px] font-semibold text-brand-brown/70 mb-1">מתאריך</label>
                <input
                  type="date"
                  value={startDateStr}
                  onChange={(e) => setStartDateStr(e.target.value)}
                  className="bg-brand-cream/20 border border-brand-cream-dark rounded px-3 py-1.5 text-xs text-brand-brown focus:outline-none focus:border-brand-gold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-brand-brown/70 mb-1">עד תאריך</label>
                <input
                  type="date"
                  value={endDateStr}
                  onChange={(e) => setEndDateStr(e.target.value)}
                  className="bg-brand-cream/20 border border-brand-cream-dark rounded px-3 py-1.5 text-xs text-brand-brown focus:outline-none focus:border-brand-gold"
                />
              </div>
            </div>
          )}
        </div>

        {/* Aggregate Cards */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-24 w-full" />)}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6 print:grid-cols-4">
            {[
              { label: "סה\"כ הכנסות", value: `₪${totalRevenue.toLocaleString()}`, sub: `מ-${totalOrdersCount} הזמנות` },
              { label: "הזמנות שנסגרו", value: totalOrdersCount, sub: "לא כולל מבוטלות" },
              { label: "ממוצע להזמנה", value: `₪${Math.round(avgOrderValue).toLocaleString()}`, sub: "הכנסה ממוצעת" },
              { label: "פריטים שנמכרו", value: totalItemsSold, sub: "נשלחו ללקוחות" },
            ].map((card) => (
              <div key={card.label} className="bg-white border border-brand-cream-dark rounded-xl p-4 print:border-gray-300">
                <p className="eyebrow mb-2 text-brand-brown/50 text-[11px]">{card.label}</p>
                <p className="h-display text-2xl md:text-3xl text-brand-brown leading-none print:text-2xl">{card.value}</p>
                <p className="text-[10px] text-brand-brown/45 mt-1.5">{card.sub}</p>
              </div>
            ))}
          </div>
        )}

        {/* Distribution Graphs & Detailed Tables */}
        <div className="grid md:grid-cols-3 gap-4 print:grid-cols-3">
          
          {/* Left/Middle Column: Region stats & Products */}
          <div className="md:col-span-2 space-y-4 print:col-span-2">
            
            {/* Best Sellers */}
            <div className="bg-white border border-brand-cream-dark rounded-xl p-5 print:border-gray-300">
              <p className="eyebrow mb-4 text-brand-brown/70">המוצרים הנמכרים ביותר</p>
              
              {loading ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => <Skeleton key={i} className="h-8 w-full" />)}
                </div>
              ) : popularProductsList.length === 0 ? (
                <p className="text-sm text-brand-brown/40 text-center py-6">אין נתוני פריטים בתקופה זו</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-start text-sm">
                    <thead>
                      <tr className="border-b border-brand-cream-dark text-[11px] font-semibold text-brand-brown/50 uppercase tracking-wider text-start">
                        <th className="py-2 text-start">שם המוצר</th>
                        <th className="py-2 text-center">כמות שנמכרה</th>
                        <th className="py-2 text-end">סה״כ הכנסה</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-brand-cream/40">
                      {popularProductsList.slice(0, 12).map((item) => (
                        <tr key={item.productId} className="text-brand-brown/80">
                          <td className="py-3 font-medium text-brand-brown">{locale === "he" ? item.nameHe : item.nameEn}</td>
                          <td className="py-3 text-center font-semibold">{item.qty} יחידות</td>
                          <td className="py-3 text-end font-semibold text-brand-gold">₪{item.revenue.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Region breakdown */}
          <div className="space-y-4">
            <div className="bg-white border border-brand-cream-dark rounded-xl p-5 h-full print:border-gray-300">
              <p className="eyebrow mb-4 text-brand-brown/70">הכנסות לפי אזור משלוח</p>

              {loading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => <Skeleton key={i} className="h-10 w-full" />)}
                </div>
              ) : regionsList.length === 0 ? (
                <p className="text-sm text-brand-brown/40 text-center py-6">אין נתוני משלוחים בתקופה זו</p>
              ) : (
                <div className="space-y-4">
                  {regionsList.map((reg) => {
                    const pct = totalRevenue > 0 ? (reg.revenue / totalRevenue) * 100 : 0;
                    return (
                      <div key={reg.name} className="space-y-1">
                        <div className="flex justify-between text-xs font-medium text-brand-brown">
                          <span>{reg.name}</span>
                          <span className="font-semibold text-brand-gold">₪{reg.revenue.toLocaleString()} ({Math.round(pct)}%)</span>
                        </div>
                        <div className="w-full h-2 bg-brand-cream/30 rounded-full overflow-hidden border border-brand-cream-dark/10">
                          <div 
                            className="h-full bg-brand-brown rounded-full transition-all duration-500" 
                            style={{ width: `${pct}%` }} 
                          />
                        </div>
                        <div className="text-[10px] text-brand-brown/45">
                          {reg.count} הזמנות
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

        </div>

        {/* Printable Footer */}
        <div className="hidden print:block mt-12 border-t border-brand-cream-dark pt-4 text-center text-[10px] text-brand-brown/40">
          <p>© GalaBoutique Luxury Fashion. דוח פנימי לשימוש מורשה בלבד.</p>
        </div>

      </div>
    </AdminLayout>
  );
}
