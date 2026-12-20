import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowUpRight, Command, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import { useUser } from "../context/UserContext";
import api, { getApiError } from "../lib/api";

const number = (value) => new Intl.NumberFormat("en-US").format(Number(value || 0));
const dateValue = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const PERIODS = [{ days: 30, label: "30 days" }, { days: 90, label: "90 days" }, { days: 180, label: "6 months" }];

// Status colours carry meaning: teal = healthy stock, amber = committed, red = needs a human.
const STATUSES = [
  { key: "inStock", label: "In stock", color: "#0B6477" },
  { key: "reserved", label: "Reserved", color: "#D99A1E" },
  { key: "sold", label: "Sold", color: "#3B557F" },
  { key: "received", label: "Received", color: "#6FB4C1" },
  { key: "underRepair", label: "Under repair", color: "#E27D2F" },
  { key: "returned", label: "Returned", color: "#8F9BAD" },
  { key: "missing", label: "Missing", color: "#E5383B" },
];
const SERIES = [
  { key: "received", label: "Received", color: "#0B6477" },
  { key: "sold", label: "Sold", color: "#3B557F" },
  { key: "transfers", label: "Transfers", color: "#C0CEE4" },
];
const MOVEMENTS = {
  received: { label: "Received", color: "#0B6477" },
  sold: { label: "Sold", color: "#3B557F" },
  returned: { label: "Returned", color: "#8F9BAD" },
  transfer: { label: "Transfer", color: "#D99A1E" },
  repair_sent: { label: "Sent for repair", color: "#E27D2F" },
  repair_completed: { label: "Repair completed", color: "#15803D" },
};

function relativeTime(value) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  const seconds = Math.round((date.getTime() - Date.now()) / 1000);
  const units = [["day", 86400], ["hour", 3600], ["minute", 60]];
  const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return formatter.format(Math.round(seconds / size), unit);
  }
  return "Just now";
}

function niceMax(value) {
  if (value <= 4) return 4;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const scaled = value / magnitude;
  return (scaled <= 2 ? 2 : scaled <= 4 ? 4 : scaled <= 8 ? 8 : 10) * magnitude;
}

function StockPosition({ overview, loading }) {
  const [focus, setFocus] = useState(null);
  const inventory = overview?.inventoryByStatus || {};
  const total = Number(overview?.totalDevices || 0);
  const parts = STATUSES.map((status) => ({ ...status, value: Number(inventory[status.key] || 0) }));
  const counted = parts.reduce((sum, part) => sum + part.value, 0) || 1;

  if (!overview) {
    return <div className="panel-body" aria-busy={loading}>
      <div className="skeleton h-11 w-40" /><div className="skeleton mt-5 h-3.5 w-full" />
      <div className="mt-5 grid gap-3 sm:grid-cols-2">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-8" />)}</div>
    </div>;
  }

  return <div className="panel-body">
    <div className="stock-total"><strong>{number(total)}</strong><span>devices registered</span></div>
    <div className={`stock-bar ${focus ? "has-focus" : ""}`} role="img" aria-label={`Device status split: ${parts.filter((p) => p.value).map((p) => `${p.label} ${p.value}`).join(", ")}`}>
      {parts.filter((part) => part.value > 0).map((part) => (
        <button
          key={part.key} type="button" tabIndex={-1} aria-hidden="true"
          className={focus === part.key ? "is-focus" : ""}
          style={{ flexGrow: part.value, flexBasis: 0, background: part.color }}
          onMouseEnter={() => setFocus(part.key)} onMouseLeave={() => setFocus(null)}
          title={`${part.label}: ${number(part.value)}`}
        />
      ))}
    </div>
    <div className="stock-legend">
      {parts.map((part) => (
        <button
          key={part.key} type="button" className={`stock-row ${focus === part.key ? "is-focus" : ""}`}
          onMouseEnter={() => setFocus(part.key)} onMouseLeave={() => setFocus(null)} onFocus={() => setFocus(part.key)} onBlur={() => setFocus(null)}
        >
          <i style={{ background: part.color }} /><span>{part.label}</span>
          <b>{number(part.value)}</b><em>{Math.round((part.value / counted) * 100)}%</em>
        </button>
      ))}
    </div>
  </div>;
}

function MovementColumns({ rows, loading, periodLabel }) {
  const [hover, setHover] = useState(null);
  const data = rows.slice(-10).map((row) => ({
    label: String(row.period || "").replace(/^\d{4}-/, ""),
    values: Object.fromEntries(SERIES.map((series) => [series.key, Number(row[series.key] || 0)])),
  })).map((row) => ({ ...row, total: SERIES.reduce((sum, series) => sum + row.values[series.key], 0) }));

  if (loading && !data.length) return <div className="panel-body"><div className="skeleton h-[214px] w-full" /></div>;
  if (!data.length) {
    return <div className="panel-body"><div className="flex min-h-[214px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-6 text-center">
      <p className="text-sm font-semibold text-slate-700">No movements in the last {periodLabel}</p>
      <p className="mt-1 max-w-xs text-xs text-slate-500">Receiving, selling or transferring a device will show up here, grouped by week.</p>
    </div></div>;
  }

  const ceiling = niceMax(Math.max(1, ...data.map((row) => row.total)));
  const PLOT = 188;
  return <div className="panel-body">
    <div className={`cols ${hover !== null ? "has-focus" : ""}`}>
      <div className="cols-grid" aria-hidden="true">
        {[ceiling, ceiling / 2, 0].map((tick) => <span key={tick}><em>{number(tick)}</em></span>)}
      </div>
      {data.map((row, index) => (
        <button
          key={row.label + index} type="button" className={`col ${hover === index ? "is-focus" : ""}`}
          onMouseEnter={() => setHover(index)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(index)} onBlur={() => setHover(null)}
          aria-label={`${row.label}: ${SERIES.map((s) => `${s.label} ${row.values[s.key]}`).join(", ")}`}
        >
          {hover === index && <span className="col-tip" role="tooltip">
            <b>Week {row.label}</b>
            {SERIES.map((series) => <div key={series.key}><i style={{ background: series.color }} />{series.label}<strong>{number(row.values[series.key])}</strong></div>)}
          </span>}
          <span className="col-stack" style={{ height: Math.max(row.total ? 3 : 0, (row.total / ceiling) * PLOT) }}>
            {SERIES.map((series) => row.values[series.key] > 0 && <span key={series.key} style={{ flexGrow: row.values[series.key], flexBasis: 0, background: series.color }} />)}
          </span>
          <span className="col-label">{row.label}</span>
        </button>
      ))}
    </div>
    <div className="legend">{SERIES.map((series) => <span key={series.key}><i style={{ background: series.color }} />{series.label}</span>)}</div>
  </div>;
}

function RecentActivity({ rows, loading }) {
  if (loading && !rows.length) return <div className="space-y-3 px-5 pb-5 pt-4">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-9 w-full" />)}</div>;
  if (!rows.length) {
    return <div className="px-5 pb-6 pt-4"><div className="flex min-h-40 flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-6 text-center">
      <p className="text-sm font-semibold text-slate-700">No device movements yet</p>
      <p className="mt-1 max-w-xs text-xs text-slate-500">Receive or sell a device in Inventory and it will appear here.</p>
    </div></div>;
  }
  return <div className="ledger-wrap"><table className="ledger">
    <thead><tr><th>Device</th><th>Movement</th><th className="hidden md:table-cell">Model</th><th className="hidden 2xl:table-cell">Handled by</th><th style={{ textAlign: "right" }}>When</th></tr></thead>
    <tbody>
      {rows.slice(0, 7).map((item) => {
        const key = String(item.movement_type || "").toLowerCase();
        const meta = MOVEMENTS[key] || { label: key.replaceAll("_", " ") || "Update", color: "#8F9BAD" };
        const device = [item.brand, item.model].filter(Boolean).join(" ");
        return <tr key={item.id}>
          <td className="font-mono text-[12.5px] font-medium text-slate-900">{item.device_code || "Unlabelled"}</td>
          <td><span className="mv"><i style={{ background: meta.color }} />{meta.label}</span></td>
          <td className="hidden md:table-cell">{device || "Not recorded"}</td>
          <td className="hidden 2xl:table-cell">{item.performed_by_username || "System"}</td>
          <td style={{ textAlign: "right", whiteSpace: "nowrap" }}><time dateTime={item.occurred_at || undefined} title={item.occurred_at ? new Date(item.occurred_at).toLocaleString() : ""}>{relativeTime(item.occurred_at)}</time></td>
        </tr>;
      })}
    </tbody>
  </table></div>;
}

export default function Dashboard() {
  const { user, isAdmin, hasPermission, hasAnyPermission } = useUser();
  const admin = typeof isAdmin === "function" && isAdmin();
  const can = useCallback((permission) => admin || (typeof hasPermission === "function" && hasPermission(permission)), [admin, hasPermission]);
  const canAny = useCallback((permissions) => admin || (typeof hasAnyPermission === "function" && hasAnyPermission(permissions)), [admin, hasAnyPermission]);

  const canViewAnalytics = can("analytics.view");
  const canViewSalesOrders = can("sales.orders.view");
  const canViewShipments = can("sales.shipments.view");
  const canViewDashboardData = canViewAnalytics || canViewSalesOrders || canViewShipments;

  const [days, setDaysState] = useState(() => {
    try { const saved = Number(localStorage.getItem("bcode.dash.days")); return PERIODS.some((period) => period.days === saved) ? saved : 30; } catch { return 30; }
  });
  const setDays = (value) => { setDaysState(value); try { localStorage.setItem("bcode.dash.days", String(value)); } catch { /* storage may be blocked */ } };
  const dateRange = useMemo(() => {
    const end = new Date();
    const start = new Date(end);
    start.setDate(start.getDate() - (days - 1));
    return { dateFrom: dateValue(start), dateTo: dateValue(end) };
  }, [days]);

  const [overview, setOverview] = useState(null);
  const [trends, setTrends] = useState([]);
  const [recent, setRecent] = useState([]);
  const [salesOrderCount, setSalesOrderCount] = useState(null);
  const [pendingShipmentCount, setPendingShipmentCount] = useState(null);
  const [loading, setLoading] = useState(false);
  const [refreshError, setRefreshError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadDashboard = useCallback(async () => {
    if (!canViewDashboardData) return;
    setLoading(true);
    setRefreshError("");

    const requests = [];
    if (canViewAnalytics) {
      requests.push(
        { key: "overview", promise: api.get("/analytics/overview", { params: dateRange }) },
        { key: "trends", promise: api.get("/analytics/movements/trends", { params: { ...dateRange, groupBy: "week" } }) },
        { key: "recent", promise: api.get("/analytics/movements/recent", { params: { page: 1, limit: 7 } }) },
      );
    }
    if (canViewSalesOrders) requests.push({ key: "salesOrders", promise: api.get("/sales/orders", { params: { page: 1, limit: 1 } }) });
    if (canViewShipments) {
      const pendingStatuses = ["packed", "dispatched", "in_transit"];
      requests.push({ key: "pendingShipments", promise: Promise.all(pendingStatuses.map((status) => api.get("/sales/shipments", { params: { status, page: 1, limit: 1 } }))) });
    }

    const results = await Promise.allSettled(requests.map((item) => item.promise));
    const errors = [];
    results.forEach((result, index) => {
      const key = requests[index].key;
      if (result.status === "rejected") { errors.push(getApiError(result.reason, `Unable to load ${key} dashboard data.`)); return; }
      if (key === "overview") setOverview(result.value.data?.data || null);
      if (key === "trends") setTrends(result.value.data?.data?.data || []);
      if (key === "recent") setRecent(result.value.data?.data || []);
      if (key === "salesOrders") setSalesOrderCount(Number(result.value.data?.pagination?.total || 0));
      if (key === "pendingShipments") setPendingShipmentCount(result.value.reduce((total, response) => total + Number(response.data?.pagination?.total || 0), 0));
    });

    if (errors.length) setRefreshError(errors[0]);
    setLastUpdated(new Date());
    setLoading(false);
  }, [canViewAnalytics, canViewDashboardData, canViewSalesOrders, canViewShipments, dateRange]);

  useEffect(() => { if (canViewDashboardData) loadDashboard(); }, [canViewDashboardData, loadDashboard]);

  const inventory = overview?.inventoryByStatus || {};
  const periodLabel = PERIODS.find((period) => period.days === days)?.label || `${days} days`;
  const today = new Intl.DateTimeFormat("en", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
  const firstName = String(user?.username || "").trim().split(/\s+/)[0];

  const procurementPermissions = ["suppliers.view", "procurement.requisitions.view", "procurement.orders.view", "procurement.receipts.view"];
  const salesPermissions = ["customers.view", "sales.orders.view", "sales.invoices.view", "sales.payments.view", "sales.shipments.view", "sales.returns.view", "warranty.view", "service.records.view"];
  const receivedInPeriod = trends.reduce((sum, row) => sum + Number(row.received || 0), 0);

  const stages = [
    { to: "/admin/procurement", label: "Procurement", show: canAny(procurementPermissions), value: canViewAnalytics && overview ? receivedInPeriod : null, note: `Devices received, last ${periodLabel}`, idle: "Suppliers and purchase orders" },
    { to: "/admin/inventory", label: "Inventory", show: can("inventory.view"), value: overview ? inventory.inStock : null, note: "Devices in stock now", idle: "Devices and warehouses" },
    { to: "/admin/sales", label: "Sales", show: canAny(salesPermissions), value: canViewSalesOrders ? salesOrderCount : (overview ? inventory.sold : null), note: canViewSalesOrders ? "Sales orders recorded" : "Devices sold", idle: "Orders and after-sales" },
    { to: "/admin/sales", label: "Fulfilment", show: canViewShipments, value: pendingShipmentCount, note: "Shipments not yet delivered", idle: "Shipments" },
  ].filter((stage) => stage.show);

  const attention = [
    { key: "underRepair", label: "under repair", color: "#E27D2F", to: can("inventory.view") ? "/admin/inventory" : "/admin/analytics", value: Number(inventory.underRepair || 0) },
    { key: "missing", label: "missing", color: "#E5383B", to: can("inventory.view") ? "/admin/inventory" : "/admin/analytics", value: Number(inventory.missing || 0) },
    { key: "returned", label: "returned, awaiting review", color: "#8F9BAD", to: can("inventory.view") ? "/admin/inventory" : "/admin/analytics", value: Number(inventory.returned || 0) },
    { key: "shipments", label: "shipments in transit", color: "#3B557F", to: "/admin/sales", value: Number(pendingShipmentCount || 0) },
  ].filter((item) => item.value > 0);
  const attentionReady = canViewAnalytics ? Boolean(overview) : pendingShipmentCount !== null;

  const attentionTotal = Number(inventory.underRepair || 0) + Number(inventory.missing || 0) + Number(inventory.returned || 0);
  const headline = overview
    ? `${number(inventory.inStock)} ${Number(inventory.inStock) === 1 ? "device is" : "devices are"} ready to sell`
    : (firstName ? `Welcome back, ${firstName}` : "Operations overview");
  const subline = overview
    ? (attentionTotal > 0 ? `${number(attentionTotal)} more ${attentionTotal === 1 ? "needs" : "need"} a decision: repair, return review or missing stock.` : "Nothing is waiting on repair, return review or a missing-stock check.")
    : (canViewDashboardData ? "Loading live figures." : "Your tools are below. Stock figures appear for accounts with Analytics access.");

  return <div className="dash">
    <div className="dash-head">
      <div>
        <p className="dash-date">{today}{lastUpdated ? ` · Updated ${lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : ""}</p>
        <h1 className="dash-title">{headline}</h1>
        <p>{subline}</p>
      </div>
      {canViewDashboardData && <div className="dash-tools">
        {canViewAnalytics && <div className="seg" role="group" aria-label="Reporting period">
          {PERIODS.map((period) => <button key={period.days} type="button" aria-pressed={days === period.days} onClick={() => setDays(period.days)}>{period.label}</button>)}
        </div>}
        <button type="button" className="btn-ghost" onClick={loadDashboard} disabled={loading}><RefreshCw size={14} className={loading ? "animate-spin" : ""} aria-hidden="true" />{loading ? "Refreshing" : "Refresh"}</button>
      </div>}
    </div>

    {refreshError && <div className="notice is-warn" style={{ marginBottom: 0 }} role="alert"><AlertTriangle size={16} aria-hidden="true" />{refreshError}</div>}

    {attentionReady && attention.length > 0 && <p className="attention" role="status">
      <span className="attention-label">Needs attention</span>
      {attention.map((item) => <Link key={item.key} to={item.to} className="attention-item"><i style={{ background: item.color }} /><b>{number(item.value)}</b> {item.label}</Link>)}
    </p>}

    {stages.length > 0 && <ol className="flow" style={{ "--steps": stages.length }} aria-label="Device lifecycle">
      {stages.map((stage, index) => (
        <li key={stage.label}><Link to={stage.to} className="flow-step">
          <span className="flow-index">{String(index + 1).padStart(2, "0")}</span>
          <span className="flow-label">{stage.label}<ArrowUpRight size={15} className="flow-go" aria-hidden="true" /></span>
          {stage.value === null || stage.value === undefined
            ? <><span className="flow-value" aria-hidden="true">{canViewDashboardData && loading ? <span className="skeleton inline-block h-7 w-16 align-middle" /> : "—"}</span><span className="flow-note">{stage.idle}</span></>
            : <><span className="flow-value">{number(stage.value)}</span><span className="flow-note">{stage.note}</span></>}
        </Link></li>
      ))}
    </ol>}

    {canViewAnalytics && <div className="dash-grid is-a">
      <section className="panel" aria-labelledby="stock-title">
        <div className="panel-head"><div><h2 id="stock-title">Stock position</h2><p>Every registered device by status. Hover a row to isolate it in the bar.</p></div></div>
        <StockPosition overview={overview} loading={loading} />
      </section>
      <section className="panel" aria-labelledby="move-title">
        <div className="panel-head"><div><h2 id="move-title">Movement by week</h2><p>Received, sold and transferred over the last {periodLabel}.</p></div></div>
        <MovementColumns rows={trends} loading={loading} periodLabel={periodLabel} />
      </section>
    </div>}

    <div className={`dash-grid ${canViewAnalytics ? "is-b" : ""}`}>
      {canViewAnalytics && <section className="panel" aria-labelledby="activity-title">
        <div className="panel-head"><div><h2 id="activity-title">Device ledger</h2><p>The latest movements recorded across inventory.</p></div>
          {can("inventory.view") && <Link to="/admin/inventory" className="text-link">Open inventory <ArrowUpRight size={14} aria-hidden="true" /></Link>}
        </div>
        <RecentActivity rows={recent} loading={loading} />
      </section>}

      <section className="panel" aria-labelledby="tools-title" style={{ alignSelf: "start" }}>
        <div className="panel-head" style={{ paddingBottom: 6 }}><div><h2 id="tools-title">Device tools</h2><p>Open to every account.</p></div></div>
        <div className="mt-2">
          <Link to="/barcode" className="tool-row"><span><span className="block text-[13.5px] font-semibold text-slate-900">Barcode Generator</span><span className="block text-xs text-slate-500">Single, multiple or from an Excel sheet</span></span><ArrowUpRight size={16} className="tool-arrow" aria-hidden="true" /></Link>
          <Link to="/filterimei" className="tool-row"><span><span className="block text-[13.5px] font-semibold text-slate-900">IMEI Tools</span><span className="block text-xs text-slate-500">Extract, check and export IMEI lists</span></span><ArrowUpRight size={16} className="tool-arrow" aria-hidden="true" /></Link>
        </div>
        <p className="flex items-center gap-2 border-t border-slate-100 px-5 py-3 text-xs text-slate-500"><Command size={14} aria-hidden="true" />Press <span className="kbd">Ctrl</span><span className="kbd">K</span> to jump to any page.</p>
      </section>
    </div>
  </div>;
}
