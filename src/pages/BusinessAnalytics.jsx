import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowDownRight, ArrowUpRight, BarChart3, CalendarDays, Download,
  Loader2, Package, RefreshCw, TrendingUp, Warehouse,
} from "lucide-react";
import api, { getApiError } from "../lib/api";

const STATUS_META = {
  received: { label: "Received", color: "#b6e95d" },
  in_stock: { label: "In stock", color: "#718e3e" },
  reserved: { label: "Reserved", color: "#3b4032" },
  sold: { label: "Sold", color: "#8d9284" },
  under_repair: { label: "Under repair", color: "#b58a4c" },
  returned: { label: "Returned", color: "#9aa978" },
  retired: { label: "Retired", color: "#c2c3b7" },
  missing: { label: "Missing", color: "#b86d60" },
};

function cx(...classes) { return classes.filter(Boolean).join(" "); }
function dateInputValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
function formatNumber(value) { return new Intl.NumberFormat("id-ID").format(Number(value || 0)); }
function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
}
function formatMoney(value, currency) {
  if (value == null) return "—";
  try { return new Intl.NumberFormat("id-ID", { style: "currency", currency: currency || "IDR", maximumFractionDigits: 0 }).format(Number(value)); }
  catch { return `${currency || ""} ${formatNumber(value)}`; }
}
function movementLabel(type) {
  return ({ received: "Received", transfer: "Location transfer", status_change: "Status change", reserved: "Reserved", sold: "Sold", returned: "Returned", repair_sent: "Sent to repair", repair_completed: "Repair completed", adjustment: "Adjustment" })[type] || type || "Activity";
}

function Panel({ children, className = "" }) { return <section className={cx("rounded-2xl border border-slate-200 bg-white shadow-sm", className)}>{children}</section>; }

function MetricCard({ label, value, helper, icon: Icon, tone = "blue" }) {
  const tones = { blue: "bg-[#edf3ee] text-[#416b5c]", emerald: "bg-[#eef3ef] text-[#4d725f]", violet: "bg-[#f0f1ed] text-[#69756e]", amber: "bg-[#f5f0e8] text-[#8c704b]", orange: "bg-[#f5efea] text-[#956e54]", slate: "bg-slate-100 text-slate-700" };
  return <Panel className="p-4"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-xs font-semibold text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{formatNumber(value)}</p><p className="mt-1 text-[11px] text-slate-400">{helper}</p></div><span className={cx("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", tones[tone])}><Icon size={19} /></span></div></Panel>;
}

function ChartEmpty({ text = "No data available for this period." }) {
  return <div className="flex min-h-44 items-center justify-center rounded-xl bg-slate-50 px-4 text-center text-sm text-slate-400">{text}</div>;
}

function StatusDonut({ rows }) {
  const entries = rows.filter((row) => Number(row.total) > 0);
  const total = entries.reduce((sum, row) => sum + Number(row.total || 0), 0);
  if (!total) return <ChartEmpty text="No inventory status data yet." />;
  let accumulated = 0;
  const parts = entries.map((row) => {
    const start = (accumulated / total) * 100;
    accumulated += Number(row.total || 0);
    const end = (accumulated / total) * 100;
    return `${STATUS_META[row.status]?.color || "#94a3b8"} ${start}% ${end}%`;
  });
  return (
    <div className="flex flex-col items-center gap-5 py-2 sm:flex-row sm:justify-center sm:gap-8">
      <div className="relative h-44 w-44 shrink-0 rounded-full" style={{ background: `conic-gradient(${parts.join(",")})` }}>
        <div className="absolute inset-[22px] flex flex-col items-center justify-center rounded-full bg-white"><span className="text-3xl font-bold text-slate-900">{formatNumber(total)}</span><span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Devices</span></div>
      </div>
      <div className="grid w-full grid-cols-2 gap-x-4 gap-y-3 sm:max-w-[240px] sm:grid-cols-1">{entries.map((row) => <div key={row.status} className="flex min-w-0 items-center justify-between gap-2"><div className="flex min-w-0 items-center gap-2"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: STATUS_META[row.status]?.color || "#94a3b8" }} /><span className="truncate text-xs text-slate-600">{STATUS_META[row.status]?.label || row.status}</span></div><span className="text-xs font-bold text-slate-800">{formatNumber(row.total)}</span></div>)}</div>
    </div>
  );
}

function HorizontalBars({ rows, labelKey, valueKey, color = "#a8d84f", emptyText }) {
  const values = rows.slice(0, 7);
  const max = Math.max(1, ...values.map((row) => Number(row[valueKey] || 0)));
  if (!values.length) return <ChartEmpty text={emptyText} />;
  return <div className="space-y-4 py-1">{values.map((row, index) => <div key={`${row[labelKey]}-${index}`}><div className="mb-1.5 flex items-center justify-between gap-3"><span className="truncate text-xs font-medium text-slate-600">{row[labelKey] || "Unassigned"}</span><span className="shrink-0 text-xs font-bold text-slate-800">{formatNumber(row[valueKey])}</span></div><div className="h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full transition-all" style={{ width: `${Math.max(2, (Number(row[valueKey] || 0) / max) * 100)}%`, backgroundColor: color }} /></div></div>)}</div>;
}

function MovementBars({ rows }) {
  const values = rows.slice(-8);
  const max = Math.max(1, ...values.flatMap((row) => [Number(row.received || 0), Number(row.sold || 0), Number(row.transfers || 0)]));
  if (!values.length) return <ChartEmpty text="No movement records for this period." />;
  return (
    <div className="overflow-x-auto pb-2">
      <div className="flex min-w-[520px] items-end justify-between gap-3 px-2 pt-4" style={{ height: 220 }}>
        {values.map((row) => <div key={row.period} className="flex h-full min-w-10 flex-1 flex-col items-center justify-end gap-2"><div className="flex h-[170px] w-full items-end justify-center gap-1.5">{[["received", "#b6e95d"], ["sold", "#3b4032"], ["transfers", "#a5a799"]].map(([key, color]) => <div key={key} title={`${key}: ${row[key] || 0}`} className="w-3 max-w-[22%] rounded-t-md" style={{ height: `${Math.max(2, (Number(row[key] || 0) / max) * 100)}%`, backgroundColor: color }} />)}</div><span className="whitespace-nowrap text-[10px] text-slate-400">{row.period}</span></div>)}
      </div>
      <div className="mt-3 flex flex-wrap gap-4 border-t border-slate-100 pt-3">{[["Received", "#0ea5e9"], ["Sold", "#8b5cf6"], ["Transfers", "#10b981"]].map(([label, color]) => <span key={label} className="inline-flex items-center gap-1.5 text-[11px] text-slate-500"><i className="h-2 w-2 rounded-sm" style={{ backgroundColor: color }} />{label}</span>)}</div>
    </div>
  );
}

export default function BusinessAnalytics() {
  const today = useMemo(() => new Date(), []);
  const [dateTo, setDateTo] = useState(dateInputValue(today));
  const [dateFrom, setDateFrom] = useState(() => { const date = new Date(); date.setMonth(date.getMonth() - 6); return dateInputValue(date); });
  const [groupBy, setGroupBy] = useState("month");
  const [overview, setOverview] = useState(null);
  const [statusRows, setStatusRows] = useState([]);
  const [brands, setBrands] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [trends, setTrends] = useState([]);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState("");
  const [error, setError] = useState("");

  const loadAnalytics = useCallback(async () => {
    setLoading(true); setError("");
    const params = { dateFrom, dateTo };
    try {
      const [overviewRes, statusRes, brandsRes, warehousesRes, trendsRes, recentRes] = await Promise.all([
        api.get("/analytics/overview", { params }),
        api.get("/analytics/inventory/status"),
        api.get("/analytics/inventory/brands", { params }),
        api.get("/analytics/inventory/warehouses"),
        api.get("/analytics/movements/trends", { params: { ...params, groupBy } }),
        api.get("/analytics/movements/recent", { params: { page: 1, limit: 8 } }),
      ]);
      setOverview(overviewRes.data.data || null);
      setStatusRows(statusRes.data.data || []);
      setBrands(brandsRes.data.data || []);
      setWarehouses(warehousesRes.data.data || []);
      setTrends(trendsRes.data.data?.data || []);
      setRecent(recentRes.data.data || []);
    } catch (requestError) {
      setError(getApiError(requestError, "Failed to load business analytics. Check the backend API and database connection."));
    } finally { setLoading(false); }
  }, [dateFrom, dateTo, groupBy]);

  useEffect(() => { loadAnalytics(); }, [loadAnalytics]);

  const inventory = overview?.inventoryByStatus || {};
  const movements = overview?.movementsInPeriod || {};

  const exportReport = async (type, format = "xlsx") => {
    setExporting(type);
    try {
      const endpoint = type === "inventory" ? "/analytics/reports/inventory" : "/analytics/reports/movements";
      const response = await api.get(endpoint, { params: { format, dateFrom, dateTo }, responseType: "blob" });
      const blobUrl = URL.createObjectURL(response.data);
      const anchor = document.createElement("a");
      anchor.href = blobUrl;
      anchor.download = `bcode-${type}-report-${dateInputValue(new Date())}.${format}`;
      document.body.appendChild(anchor); anchor.click(); anchor.remove(); URL.revokeObjectURL(blobUrl);
    } catch (requestError) {
      setError(getApiError(requestError, "Could not export the report."));
    } finally { setExporting(""); }
  };

  const inventoryValues = overview?.inventoryValueByCurrency || [];

  return (
    <div className="mx-auto max-w-[1500px] space-y-6">
      <div className="workspace-page-heading flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div><div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-blue-600"><BarChart3 size={14} /> Insights / Analytics</div><h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Business Analytics</h1><p className="mt-1 text-sm text-slate-500">Monitor inventory health, stock distribution and operational movements.</p></div>
        <div className="flex flex-wrap items-end gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm"><label className="block"><span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">From</span><input type="date" value={dateFrom} max={dateTo} onChange={(e) => setDateFrom(e.target.value)} className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs outline-none focus:border-blue-400" /></label><label className="block"><span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">To</span><input type="date" value={dateTo} min={dateFrom} onChange={(e) => setDateTo(e.target.value)} className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs outline-none focus:border-blue-400" /></label><button type="button" onClick={loadAnalytics} disabled={loading} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-3.5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">{loading ? <Loader2 size={15} className="animate-spin" /> : <RefreshCw size={15} />}Apply</button></div>
      </div>

      {error && <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"><Activity size={17} className="mt-0.5 shrink-0" />{error}</div>}

      {loading && !overview ? <Panel className="flex min-h-72 items-center justify-center"><div className="flex items-center gap-2 text-sm text-slate-500"><Loader2 className="animate-spin" size={18} />Loading analytics data...</div></Panel> : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard label="Total devices" value={overview?.totalDevices} helper="All registered device records" icon={Package} tone="blue" />
            <MetricCard label="Available stock" value={inventory.inStock} helper="Currently available in storage" icon={ArrowUpRight} tone="emerald" />
            <MetricCard label="Reserved devices" value={inventory.reserved} helper="Allocated and awaiting fulfilment" icon={CalendarDays} tone="amber" />
            <MetricCard label="Sold devices" value={inventory.sold} helper="Recorded completed sales" icon={ArrowDownRight} tone="violet" />
          </div>

          <div className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
            <Panel className="p-5"><div className="flex items-start justify-between gap-3"><div><h2 className="font-bold text-slate-900">Inventory status</h2><p className="mt-1 text-xs text-slate-500">Current distribution of devices by lifecycle status.</p></div><span className="rounded-lg bg-slate-100 p-2 text-slate-500"><Package size={17} /></span></div><div className="mt-5"><StatusDonut rows={statusRows} /></div></Panel>
            <Panel className="p-5"><div className="flex items-start justify-between gap-3"><div><h2 className="font-bold text-slate-900">Movement summary</h2><p className="mt-1 text-xs text-slate-500">Activity recorded during selected date range.</p></div><span className="rounded-lg bg-blue-50 p-2 text-blue-700"><Activity size={17} /></span></div><div className="mt-5 grid grid-cols-2 gap-3">{[["Received", movements.received, "text-sky-700", "bg-sky-50"], ["Sold", movements.sold, "text-violet-700", "bg-violet-50"], ["Returned", movements.returned, "text-cyan-700", "bg-cyan-50"], ["Transfers", movements.transfers, "text-emerald-700", "bg-emerald-50"]].map(([label, value, text, bg]) => <div key={label} className={cx("rounded-xl p-3", bg)}><p className={cx("text-xs font-semibold", text)}>{label}</p><p className={cx("mt-1 text-2xl font-bold", text)}>{formatNumber(value)}</p></div>)}</div><div className="mt-4 rounded-xl bg-slate-50 p-3"><div className="flex items-center justify-between text-xs"><span className="text-slate-500">Devices under repair</span><span className="font-bold text-orange-700">{formatNumber(inventory.underRepair)}</span></div><div className="mt-2 flex items-center justify-between text-xs"><span className="text-slate-500">Returned inventory</span><span className="font-bold text-cyan-700">{formatNumber(inventory.returned)}</span></div></div></Panel>
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <Panel className="p-5"><div className="mb-5 flex items-start justify-between"><div><h2 className="font-bold text-slate-900">Inventory by brand</h2><p className="mt-1 text-xs text-slate-500">Registered devices grouped by manufacturer.</p></div><TrendingUp size={18} className="text-blue-600" /></div><HorizontalBars rows={brands} labelKey="brand" valueKey="total" color="#a8d84f" emptyText="No brand information available." /></Panel>
            <Panel className="p-5"><div className="mb-5 flex items-start justify-between"><div><h2 className="font-bold text-slate-900">Warehouse distribution</h2><p className="mt-1 text-xs text-slate-500">Current devices assigned to each warehouse.</p></div><Warehouse size={18} className="text-violet-600" /></div><HorizontalBars rows={warehouses} labelKey="warehouseName" valueKey="totalDevices" color="#7d8b58" emptyText="No warehouse inventory available." /></Panel>
          </div>

          <Panel className="p-5"><div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><div><h2 className="font-bold text-slate-900">Inventory movement trends</h2><p className="mt-1 text-xs text-slate-500">Incoming, sold and transfer activity over time.</p></div><select value={groupBy} onChange={(e) => setGroupBy(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 outline-none focus:border-blue-400"><option value="day">Daily</option><option value="week">Weekly</option><option value="month">Monthly</option></select></div><MovementBars rows={trends} /></Panel>

          <div className="grid gap-4 xl:grid-cols-[0.8fr_1.2fr]">
            <Panel className="p-5"><div className="mb-4"><h2 className="font-bold text-slate-900">Inventory value</h2><p className="mt-1 text-xs text-slate-500">Purchase value of active inventory, grouped by currency.</p></div>{inventoryValues.length ? <div className="space-y-3">{inventoryValues.map((item) => <div key={item.currency} className="rounded-xl bg-slate-50 p-4"><p className="text-xs font-semibold text-slate-500">{item.currency}</p><p className="mt-1 break-words text-xl font-bold text-slate-900">{formatMoney(item.value, item.currency)}</p><p className="mt-1 text-[11px] text-slate-400">{formatNumber(item.valuedDevices)} valued devices</p></div>)}</div> : <ChartEmpty text="No purchase cost data available." />}</Panel>
            <Panel className="overflow-hidden"><div className="flex items-center justify-between border-b border-slate-100 p-5"><div><h2 className="font-bold text-slate-900">Recent inventory activity</h2><p className="mt-1 text-xs text-slate-500">Latest recorded device movements.</p></div><span className="rounded-lg bg-slate-100 p-2 text-slate-500"><Activity size={17} /></span></div>{recent.length ? <div className="divide-y divide-slate-100">{recent.map((item) => <div key={item.id} className="flex items-start gap-3 px-5 py-3.5"><span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700"><ArrowDownRight size={15} /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="text-xs font-semibold text-slate-800">{item.device_code}</p><span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">{movementLabel(item.movement_type)}</span></div><p className="mt-1 truncate text-xs text-slate-500">{item.brand} {item.model} · {item.from_location_name || "—"} → {item.to_location_name || "—"}</p><p className="mt-1 text-[10px] text-slate-400">{item.performed_by_username || "System"} · {formatDate(item.occurred_at)}</p></div></div>)}</div> : <ChartEmpty text="No movement activity recorded yet." />}</Panel>
          </div>

          <Panel className="p-5"><div className="flex flex-col justify-between gap-3 md:flex-row md:items-center"><div><h2 className="font-bold text-slate-900">Export business reports</h2><p className="mt-1 text-xs text-slate-500">Download filtered inventory and movement records for the selected date range.</p></div><div className="flex flex-wrap gap-2"><button onClick={() => exportReport("inventory", "xlsx")} disabled={!!exporting} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">{exporting === "inventory" ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}Inventory XLSX</button><button onClick={() => exportReport("movements", "xlsx")} disabled={!!exporting} className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50">{exporting === "movements" ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}Movement XLSX</button><button onClick={() => exportReport("inventory", "csv")} disabled={!!exporting} className="inline-flex items-center gap-2 rounded-xl bg-blue-50 px-3.5 py-2.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50">Inventory CSV</button></div></div></Panel>
        </>
      )}
    </div>
  );
}
