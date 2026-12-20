import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, AlertTriangle, ArrowDownRight, ArrowUpRight, Barcode, Building2, CalendarDays,
  CheckCircle2, ClipboardCheck, Coins, Package, PackageCheck, RefreshCw,
  Search, ShieldCheck, ShoppingCart, Truck, Warehouse, BarChart3,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useUser } from "../context/UserContext";
import api, { getApiError } from "../lib/api";

const number = (value) => new Intl.NumberFormat("en-US").format(Number(value || 0));
const dateValue = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const movementNames = {
  received: "Received",
  sold: "Sold",
  returned: "Returned",
  transfer: "Transfer",
  repair_sent: "Sent for repair",
  repair_completed: "Repair completed",
};

function MetricCard({ label, value, helper, icon: Icon, tone = "blue", to }) {
  const tones = {
    blue: "bg-[#F0F3FF] text-[#4769D6] ring-[#DDE5FF]",
    emerald: "bg-[#EEF7F5] text-[#2C8777] ring-[#D9EEE8]",
    amber: "bg-[#FFF4EA] text-[#B96D39] ring-[#F5E4D6]",
    violet: "bg-[#F4F0FF] text-[#7652D6] ring-[#E8DFFF]",
  };
  const content = <>
    <div className="flex items-start justify-between gap-3">
      <span className="dashboard-metric-label">{label}</span>
      <span className={`dashboard-metric-icon ${tones[tone]}`}><Icon size={18} /></span>
    </div>
    <p className="dashboard-metric-value">{value === null || value === undefined ? "—" : number(value)}</p>
    <p className="dashboard-metric-helper">{helper}</p>
  </>;

  return to
    ? <Link to={to} className="dashboard-metric">{content}</Link>
    : <div className="dashboard-metric">{content}</div>;
}

function QuickLink({ to, label, description, icon: Icon, tone = "blue" }) {
  const tones = {
    blue: "bg-[#F0F3FF] text-[#4769D6]",
    slate: "bg-[#F2F3F8] text-[#60647A]",
    emerald: "bg-[#EEF7F5] text-[#2C8777]",
    violet: "bg-[#F4F0FF] text-[#7652D6]",
  };
  return <Link to={to} className="dashboard-quick-link group flex items-center gap-3 border p-3.5 transition">
    <span className={`dashboard-quick-link-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition ${tones[tone]}`}><Icon size={18} /></span>
    <span className="min-w-0 flex-1">
      <span className="block text-sm font-semibold text-slate-800">{label}</span>
      <span className="mt-0.5 block text-xs text-slate-500">{description}</span>
    </span>
    <ArrowUpRight size={16} className="shrink-0 text-slate-300 transition group-hover:text-slate-600" />
  </Link>;
}

function MovementChart({ rows }) {
  const values = rows.slice(-6);
  const max = Math.max(1, ...values.map((row) => Number(row.received || 0) + Number(row.sold || 0) + Number(row.transfers || 0)));

  if (!values.length) {
    return <div className="flex min-h-44 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-sm text-slate-400">No movement data available for this period.</div>;
  }

  return <div className="space-y-4">
    {values.map((row) => {
      const received = Number(row.received || 0);
      const sold = Number(row.sold || 0);
      const transfers = Number(row.transfers || 0);
      const total = received + sold + transfers;
      const label = String(row.period || "").replace(/^\d{4}-/, "");
      return <div key={row.period} className="grid grid-cols-[76px_1fr_34px] items-center gap-3">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        <div className="flex h-2.5 overflow-hidden rounded-full bg-[#EFF0F7]">
          <span className="h-full" style={{ width: `${(received / max) * 100}%`, backgroundColor: "#7652D6" }} />
          <span className="h-full" style={{ width: `${(sold / max) * 100}%`, backgroundColor: "#4387E8" }} />
          <span className="h-full" style={{ width: `${(transfers / max) * 100}%`, backgroundColor: "#C9C5E8" }} />
        </div>
        <span className="text-right text-xs font-semibold tabular-nums text-slate-700">{number(total)}</span>
      </div>;
    })}
    <div className="flex flex-wrap gap-x-4 gap-y-2 border-t border-slate-100 pt-3">
      {[["Received", "#7652D6"], ["Sold", "#4387E8"], ["Transfers", "#C9C5E8"]].map(([label, color]) => <span key={label} className="inline-flex items-center gap-2 text-[11px] text-slate-500"><span className="h-2 w-2 rounded-sm" style={{ backgroundColor: color }} />{label}</span>)}
    </div>
  </div>;
}

function RecentActivity({ rows }) {
  if (!rows.length) {
    return <div className="flex min-h-44 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 text-center">
      <Activity size={22} className="text-slate-300" />
      <p className="mt-2 text-sm font-medium text-slate-600">No recent activity</p>
      <p className="mt-1 text-xs text-slate-400">Inventory movements will appear here when recorded.</p>
    </div>;
  }

  return <div className="divide-y divide-slate-100">
    {rows.slice(0, 6).map((item) => {
      const movement = String(item.movement_type || "").toLowerCase();
      const date = item.occurred_at ? new Date(item.occurred_at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "Date unavailable";
      const title = movementNames[movement] || movement.replaceAll("_", " ") || "Inventory update";
      return <div key={item.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F1EEFF] text-[#7252D8]"><PackageCheck size={15} /></span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-semibold text-slate-800">{item.device_code || "Device movement"}</p>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium capitalize text-slate-600">{title}</span>
          </div>
          <p className="mt-1 truncate text-xs text-slate-500">{[item.brand, item.model].filter(Boolean).join(" ") || "Device details unavailable"}</p>
          <p className="mt-1 text-[10px] text-slate-400">{item.performed_by_username || "System"} · {date}</p>
        </div>
      </div>;
    })}
  </div>;
}

export default function Dashboard() {
  const { isAdmin, hasPermission, hasAnyPermission } = useUser();
  const admin = typeof isAdmin === "function" && isAdmin();
  const can = useCallback((permission) => admin || (typeof hasPermission === "function" && hasPermission(permission)), [admin, hasPermission]);
  const canAny = useCallback((permissions) => admin || (typeof hasAnyPermission === "function" && hasAnyPermission(permissions)), [admin, hasAnyPermission]);

  const canViewAnalytics = can("analytics.view");
  const canViewSalesOrders = can("sales.orders.view");
  const canViewShipments = can("sales.shipments.view");
  const canViewDashboardData = canViewAnalytics || canViewSalesOrders || canViewShipments;
  const dateRange = useMemo(() => {
    const end = new Date();
    const start = new Date(end);
    start.setDate(start.getDate() - 29);
    return { dateFrom: dateValue(start), dateTo: dateValue(end) };
  }, []);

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
        { key: "recent", promise: api.get("/analytics/movements/recent", { params: { page: 1, limit: 6 } }) },
      );
    }
    if (canViewSalesOrders) {
      requests.push({ key: "salesOrders", promise: api.get("/sales/orders", { params: { page: 1, limit: 1 } }) });
    }
    if (canViewShipments) {
      const pendingStatuses = ["packed", "dispatched", "in_transit"];
      requests.push({
        key: "pendingShipments",
        promise: Promise.all(pendingStatuses.map((status) => api.get("/sales/shipments", { params: { status, page: 1, limit: 1 } }))),
      });
    }

    const results = await Promise.allSettled(requests.map((item) => item.promise));
    const errors = [];

    results.forEach((result, index) => {
      const key = requests[index].key;
      if (result.status === "rejected") {
        errors.push(getApiError(result.reason, `Unable to load ${key} dashboard data.`));
        return;
      }

      if (key === "overview") setOverview(result.value.data?.data || null);
      if (key === "trends") setTrends(result.value.data?.data?.data || []);
      if (key === "recent") setRecent(result.value.data?.data || []);
      if (key === "salesOrders") setSalesOrderCount(Number(result.value.data?.pagination?.total || 0));
      if (key === "pendingShipments") {
        const count = result.value.reduce((total, response) => total + Number(response.data?.pagination?.total || 0), 0);
        setPendingShipmentCount(count);
      }
    });

    if (errors.length) setRefreshError(errors[0]);
    setLastUpdated(new Date());
    setLoading(false);
  }, [canViewAnalytics, canViewDashboardData, canViewSalesOrders, canViewShipments, dateRange]);

  useEffect(() => {
    if (canViewDashboardData) loadDashboard();
  }, [canViewDashboardData, loadDashboard]);

  const inventory = overview?.inventoryByStatus || {};
  const today = new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());

  const procurementPermissions = ["suppliers.view", "procurement.requisitions.view", "procurement.orders.view", "procurement.receipts.view"];
  const salesPermissions = ["customers.view", "sales.orders.view", "sales.invoices.view", "sales.payments.view", "sales.shipments.view", "sales.returns.view", "warranty.view", "service.records.view"];

  const quickLinks = [
    { to: "/barcode", label: "Generate barcode", description: "Create device barcode labels", icon: Barcode, tone: "blue", show: true },
    { to: "/filterimei", label: "IMEI filter", description: "Filter and copy IMEI text", icon: Search, tone: "slate", show: true },
    { to: "/admin/procurement", label: "Procurement", description: "Suppliers, requests and purchase orders", icon: Building2, tone: "violet", show: canAny(procurementPermissions) },
    { to: "/admin/inventory", label: "Inventory management", description: "Devices, warehouses and stock records", icon: Warehouse, tone: "emerald", show: can("inventory.view") },
    { to: "/admin/stocktaking", label: "Stocktaking", description: "Physical counts and reconciliation", icon: ClipboardCheck, tone: "amber", show: can("stocktake.view") },
    { to: "/admin/sales", label: "Sales management", description: "Customers, orders and after-sales", icon: ShoppingCart, tone: "blue", show: canAny(salesPermissions) },
    { to: "/admin/analytics", label: "Business analytics", description: "Inventory and movement reporting", icon: BarChart3, tone: "emerald", show: can("analytics.view") },
    { to: "/admin/intelligence", label: "Business intelligence", description: "Business insights and operational signals", icon: Activity, tone: "violet", show: canAny(["intelligence.view", "intelligence.financial.view", "intelligence.inventory.view", "notifications.view", "automation.manage", "automation.run", "integrations.manage", "organization.view", "organization.manage", "subscription.view", "subscription.manage", "security.events.view"]) },
    { to: "/admin/access", label: "Roles & access", description: "Manage staff roles and permissions", icon: ShieldCheck, tone: "slate", show: can("rbac.roles.view") },
    { to: "/admin/coins", label: "User credits", description: "Manage workspace user credits", icon: Coins, tone: "amber", show: admin },
  ].filter((item) => item.show);

  const movementRows = trends.slice(-6);
  const hasInventorySignals = [inventory.underRepair, inventory.returned, inventory.missing].some((value) => Number(value || 0) > 0);
  const lifecycleStages = [
    { to: "/admin/procurement", label: "Procurement", detail: "Source & receive", icon: Building2, show: canAny(procurementPermissions) },
    { to: "/admin/inventory", label: "Inventory", detail: "Track every unit", icon: Warehouse, show: can("inventory.view") },
    { to: "/admin/sales", label: "Sales", detail: "Orders & fulfilment", icon: ShoppingCart, show: canAny(salesPermissions) },
    { to: "/admin/analytics", label: "Insights", detail: "Measure operations", icon: BarChart3, show: can("analytics.view") },
  ].filter((stage) => stage.show);

  return <div className="dashboard-page mx-auto max-w-[1500px] space-y-7">
    <div className="dashboard-page-heading flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
      <div>
        <div className="mb-2 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-500"><BarChart3 size={15} /> Workspace</div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Operations overview</h1>
        <p className="mt-1.5 text-sm text-slate-600">Monitor inventory position, device movement, sales activity and fulfilment.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-600"><CalendarDays size={14} className="text-slate-400" />{today}</div>
        {canViewDashboardData && <button type="button" onClick={loadDashboard} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"><RefreshCw size={14} className={loading ? "animate-spin" : ""} />Refresh data</button>}
      </div>
    </div>

    <section className="dashboard-hero" aria-label="Operational workflow">
      <div className="dashboard-hero-copy">
        <span className="dashboard-hero-kicker">WORKSPACE NAVIGATION</span>
        <h2>Operational workflow</h2>
        <p>Move between the core areas of the device lifecycle. Each shortcut opens the workspace available to your role.</p>
      </div>
      <div className="dashboard-lifecycle">
        <span className="dashboard-lifecycle-label">CORE MODULES</span>
        <div className="dashboard-lifecycle-list">
          {lifecycleStages.map((stage, index) => {
            const Icon = stage.icon;
            return <Link key={stage.to} to={stage.to} className="dashboard-lifecycle-step">
              <span className="dashboard-lifecycle-number">0{index + 1}</span>
              <span className="dashboard-lifecycle-copy"><strong>{stage.label}</strong><small>{stage.detail}</small></span>
              <Icon size={17} aria-hidden="true" />
            </Link>;
          })}
          {!lifecycleStages.length && <p className="text-xs text-slate-400">No operational modules are assigned to this account.</p>}
        </div>
      </div>
    </section>

    {refreshError && <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"><AlertTriangle size={17} className="mt-0.5 shrink-0" />{refreshError}</div>}

    {canViewAnalytics ? <>
      <div className="dashboard-performance-heading flex flex-wrap items-center justify-between gap-2">
        <div><h2 className="font-bold text-slate-900">Business performance</h2><p className="mt-1 text-xs text-slate-500">Current inventory position and device lifecycle totals.</p></div>
        <span className="text-[11px] text-slate-400">{lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "Loading dashboard data"}</span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total devices" value={overview?.totalDevices} helper="Registered device records" icon={Package} tone="blue" to="/admin/analytics" />
        <MetricCard label="Available stock" value={inventory.inStock} helper="Devices currently in stock" icon={PackageCheck} tone="emerald" to={can("inventory.view") ? "/admin/inventory" : "/admin/analytics"} />
        <MetricCard label="Reserved devices" value={inventory.reserved} helper="Allocated for sales fulfilment" icon={ShoppingCart} tone="amber" to={can("inventory.view") ? "/admin/inventory" : "/admin/analytics"} />
        <MetricCard label="Sold devices" value={inventory.sold} helper="Devices recorded as sold" icon={CheckCircle2} tone="violet" to="/admin/analytics" />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div><h2 className="font-bold text-slate-900">Inventory movement trends</h2><p className="mt-1 text-xs text-slate-500">Weekly device activity over the last 30 days.</p></div>
            <span className="rounded-xl bg-blue-50 p-2.5 text-blue-700"><Activity size={18} /></span>
          </div>
          {loading && !trends.length ? <div className="flex min-h-40 items-center justify-center text-sm text-slate-400">Loading movement trends...</div> : <MovementChart rows={movementRows} />}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div><h2 className="font-bold text-slate-900">Inventory status</h2><p className="mt-1 text-xs text-slate-500">Device distribution by lifecycle status.</p></div>
            <span className="rounded-xl bg-amber-50 p-2.5 text-amber-700"><Warehouse size={18} /></span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              ["Received", inventory.received, "text-sky-700", "bg-sky-50"],
              ["Under repair", inventory.underRepair, "text-orange-700", "bg-orange-50"],
              ["Returned", inventory.returned, "text-cyan-700", "bg-cyan-50"],
              ["Missing", inventory.missing, "text-rose-700", "bg-rose-50"],
            ].map(([label, value, text, background]) => <div key={label} className={`rounded-xl p-3 ${background}`}>
              <p className={`text-xs font-semibold ${text}`}>{label}</p>
              <p className={`mt-1 text-2xl font-bold tabular-nums ${text}`}>{overview ? number(value) : "—"}</p>
            </div>)}
          </div>
          {overview && !hasInventorySignals && <p className="mt-3 flex items-center gap-2 text-xs text-emerald-700"><CheckCircle2 size={14} />No devices currently recorded as under repair, returned or missing.</p>}
        </section>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div><h2 className="font-bold text-slate-900">Recent inventory activity</h2><p className="mt-1 text-xs text-slate-500">Latest device movements recorded in the system.</p></div>
          <span className="rounded-xl bg-slate-100 p-2.5 text-slate-600"><ArrowDownRight size={18} /></span>
        </div>
        {loading && !recent.length ? <div className="flex min-h-32 items-center justify-center text-sm text-slate-400">Loading recent activity...</div> : <RecentActivity rows={recent} />}
      </section>
    </> : <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><BarChart3 size={20} /></span>
        <div><h2 className="font-bold text-slate-900">Your workspace at a glance</h2><p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">Use the shortcuts below to open the tools and business modules available to your account. Business performance metrics are shown to users with Business Analytics access.</p></div>
      </div>
    </section>}

    {(canViewSalesOrders || canViewShipments) && <section className="space-y-3">
      <div><h2 className="font-bold text-slate-900">Sales & fulfillment</h2><p className="mt-1 text-xs text-slate-500">Live transaction counts from the sales workspace.</p></div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {canViewSalesOrders && <MetricCard label="Sales orders" value={salesOrderCount} helper="All sales orders recorded" icon={ShoppingCart} tone="blue" to="/admin/sales" />}
        {canViewShipments && <MetricCard label="Pending shipments" value={pendingShipmentCount} helper="Packed, dispatched or in transit" icon={Truck} tone="amber" to="/admin/sales" />}
      </div>
    </section>}

    <section className="space-y-3">
      <div><h2 className="font-bold text-slate-900">Quick access</h2><p className="mt-1 text-xs text-slate-500">Shortcuts to the tools and modules you use most.</p></div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {quickLinks.map((item) => <QuickLink key={item.to} {...item} />)}
      </div>
    </section>
  </div>;
}

