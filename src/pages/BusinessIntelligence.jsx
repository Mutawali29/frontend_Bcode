import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, AlertTriangle, ArrowDownToLine, Bell, Building2, CheckCircle2,
  Clock3, CreditCard, Database, KeyRound, Loader2, Plus, RefreshCw,
  ShieldCheck, TrendingDown, TrendingUp, Webhook, XCircle, Zap, Package,
} from "lucide-react";
import api, { getApiError } from "../lib/api";
import { useUser } from "../context/UserContext";

const tabDefinitions = [
  ["overview", "Executive overview", "intelligence.view"],
  ["financial", "Financial intelligence", "intelligence.financial.view"],
  ["inventory", "Inventory optimization", "intelligence.inventory.view"],
  ["alerts", "Automation & alerts", ["notifications.view", "automation.manage", "automation.run"]],
  ["integrations", "API & webhooks", "integrations.manage"],
  ["workspace", "Workspace & billing", ["organization.view", "organization.manage", "subscription.view", "subscription.manage"]],
  ["security", "Security", "security.events.view"],
];
const inputClass = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-50";
const panelClass = "rounded-2xl border border-slate-200 bg-white shadow-sm";
const money = (v, currency = "IDR") => { try { return new Intl.NumberFormat("id-ID", { style: "currency", currency, maximumFractionDigits: 0 }).format(Number(v || 0)); } catch { return `${currency} ${Number(v || 0).toLocaleString("id-ID")}`; } };
const number = (v) => new Intl.NumberFormat("id-ID").format(Number(v || 0));
const dateText = (v) => v ? new Date(v).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }) : "—";

function Btn({ children, onClick, type = "button", variant = "primary", disabled = false, className = "" }) {
  const theme = variant === "secondary" ? "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50" : variant === "danger" ? "bg-rose-600 text-white hover:bg-rose-700" : variant === "ghost" ? "text-slate-600 hover:bg-slate-100" : "bg-blue-600 text-white hover:bg-blue-700";
  return <button type={type} onClick={onClick} disabled={disabled} className={`inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${theme} ${className}`}>{children}</button>;
}
function Panel({ title, subtitle, action, children, className = "" }) {
  return <section className={`${panelClass} ${className}`}><div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4"><div><h3 className="font-semibold text-slate-900">{title}</h3>{subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}</div>{action}</div><div className="p-5">{children}</div></section>;
}
function Metric({ title, value, note, icon: Icon, tone = "blue" }) {
  const colors = { blue: "bg-blue-50 text-blue-700", green: "bg-emerald-50 text-emerald-700", violet: "bg-violet-50 text-violet-700", amber: "bg-amber-50 text-amber-700", rose: "bg-rose-50 text-rose-700" };
  return <div className={`${panelClass} p-4`}><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-xs font-semibold text-slate-500">{title}</p><p className="mt-2 break-words text-xl font-bold tracking-tight text-slate-900">{value}</p><p className="mt-1 text-[11px] leading-4 text-slate-400">{note}</p></div><span className={`rounded-xl p-2.5 ${colors[tone]}`}><Icon size={19}/></span></div></div>;
}
function Badge({ value }) {
  const state = String(value || "").toLowerCase();
  const color = ["active", "enabled", "delivered", "paid", "healthy", "completed"].includes(state) ? "bg-emerald-50 text-emerald-700" : ["warning", "queued", "pending_payment", "past_due", "low_stock"].includes(state) ? "bg-amber-50 text-amber-700" : ["critical", "failed", "revoked", "suspended", "reorder_required"].includes(state) ? "bg-rose-50 text-rose-700" : "bg-slate-100 text-slate-600";
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold capitalize ${color}`}>{String(value || "—").replaceAll("_", " ")}</span>;
}
function Empty({ text = "No data available yet." }) { return <div className="rounded-xl bg-slate-50 px-4 py-10 text-center text-sm text-slate-400">{text}</div>; }
function HorizontalBars({ rows, labelKey, valueKey, color = "#2563eb" }) {
  if (!rows?.length) return <Empty/>;
  const max = Math.max(1, ...rows.map((r) => Number(r[valueKey] || 0)));
  return <div className="space-y-4">{rows.slice(0, 8).map((r, i) => <div key={`${r[labelKey]}-${i}`}><div className="mb-1.5 flex items-center justify-between gap-3 text-xs"><span className="truncate font-medium text-slate-600">{r[labelKey]}</span><strong className="shrink-0 text-slate-800">{number(r[valueKey])}</strong></div><div className="h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: `${Math.max(2, Number(r[valueKey] || 0) / max * 100)}%`, backgroundColor: color }}/></div></div>)}</div>;
}

export default function BusinessIntelligence() {
  const { user, hasPermission, hasAnyPermission, isAdmin } = useUser();
  const admin = typeof isAdmin === "function" ? isAdmin() : user?.role === "admin";
  const can = useCallback((code) => admin || (typeof hasPermission === "function" && hasPermission(code)), [admin, hasPermission]);
  const canAny = useCallback((codes) => admin || (typeof hasAnyPermission === "function" ? hasAnyPermission(codes) : codes.some(can)), [admin, hasAnyPermission, can]);
  const visibleTabs = useMemo(() => tabDefinitions.filter(([, , requirement]) => Array.isArray(requirement) ? canAny(requirement) : can(requirement)), [can, canAny]);
  const [tab, setTab] = useState(visibleTabs[0]?.[0] || "overview");
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [overview, setOverview] = useState(null);
  const [financialSummary, setFinancialSummary] = useState(null);
  const [policies, setPolicies] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [forecasts, setForecasts] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [rules, setRules] = useState([]);
  const [runs, setRuns] = useState([]);
  const [keys, setKeys] = useState([]);
  const [webhooks, setWebhooks] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [workspace, setWorkspace] = useState(null);
  const [members, setMembers] = useState([]);
  const [plans, setPlans] = useState([]);
  const [subscription, setSubscription] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [securityEvents, setSecurityEvents] = useState([]);
  const [newKey, setNewKey] = useState(null);
  const [newSecret, setNewSecret] = useState(null);
  const [policyForm, setPolicyForm] = useState({ brand: "", model: "", minimumStock: 2, reorderPoint: 3, targetStock: 10, safetyStock: 2, leadTimeDays: 7, reviewPeriodDays: 30, warehouseId: "" });
  const [keyForm, setKeyForm] = useState({ name: "", scopes: ["inventory.read", "analytics.read"] });
  const [webhookForm, setWebhookForm] = useState({ name: "", targetUrl: "", events: ["inventory.low_stock"] });
  const [memberForm, setMemberForm] = useState({ email: "", memberRole: "member" });
  const [workspaceForm, setWorkspaceForm] = useState({ name: "", email: "", phone: "", website: "", currency: "IDR", timezone: "Asia/Jakarta" });
  const [dateRange, setDateRange] = useState({ dateFrom: `${new Date().getFullYear()}-01-01`, dateTo: new Date().toISOString().slice(0, 10) });
  const externalApiUiEnabled = import.meta.env.VITE_ENABLE_EXTERNAL_API === "true";

  const loadOverview = useCallback(async () => {
    const params = new URLSearchParams(dateRange).toString();
    const { data } = await api.get(`/intelligence/overview?${params}`);
    setOverview(data.data);
  }, [dateRange]);
  const loadInventory = useCallback(async () => {
    const [p, r, f] = await Promise.all([api.get("/intelligence/reorder-policies"), api.get("/intelligence/inventory/replenishment"), api.get("/intelligence/inventory/forecast")]);
    setPolicies(p.data.data || []); setRecommendations(r.data.data || []); setForecasts(f.data.data || []);
  }, []);
  const loadFinancial = useCallback(async () => {
    const params = new URLSearchParams(dateRange).toString();
    const { data } = await api.get(`/intelligence/financial/summary?${params}`);
    setFinancialSummary(data.data || null);
  }, [dateRange]);
  const loadAlerts = useCallback(async () => {
    const jobs = [];
    if (can("notifications.view")) jobs.push(["notifications", api.get("/intelligence/notifications?limit=50")]);
    if (can("automation.manage")) {
      jobs.push(["rules", api.get("/intelligence/automation/rules")]);
      jobs.push(["runs", api.get("/intelligence/automation/runs?limit=10")]);
    }
    const results = await Promise.all(jobs.map(async ([key, promise]) => [key, await promise]));
    for (const [key, response] of results) {
      if (key === "notifications") setNotifications(response.data.data || []);
      if (key === "rules") setRules(response.data.data || []);
      if (key === "runs") setRuns(response.data.data || []);
    }
  }, [can]);
  const loadIntegrations = useCallback(async () => {
    const [k, w, d] = await Promise.all([api.get("/intelligence/api-keys"), api.get("/intelligence/webhooks"), api.get("/intelligence/webhook-deliveries")]);
    setKeys(k.data.data || []); setWebhooks(w.data.data || []); setDeliveries(d.data.data || []);
  }, []);
  const loadWorkspace = useCallback(async () => {
    const jobs = [];
    if (canAny(["organization.view", "organization.manage"])) jobs.push(["organization", api.get("/intelligence/organizations/current")]);
    if (canAny(["organization.view", "organization.manage"])) jobs.push(["members", api.get("/intelligence/organizations/current/members")]);
    if (canAny(["subscription.view", "subscription.manage"])) {
      jobs.push(["plans", api.get("/intelligence/subscriptions/plans")]);
      jobs.push(["subscription", api.get("/intelligence/subscriptions/current")]);
      jobs.push(["invoices", api.get("/intelligence/billing/invoices")]);
    }
    const results = await Promise.all(jobs.map(async ([key, promise]) => [key, await promise]));
    for (const [key, response] of results) {
      if (key === "organization") {
        setWorkspace(response.data.data);
        const o = response.data.data;
        if (o) setWorkspaceForm({ name:o.name||"", email:o.email||"", phone:o.phone||"", website:o.website||"", currency:o.currency||"IDR", timezone:o.timezone||"Asia/Jakarta" });
      }
      if (key === "members") setMembers(response.data.data || []);
      if (key === "plans") setPlans(response.data.data || []);
      if (key === "subscription") setSubscription(response.data.data);
      if (key === "invoices") setInvoices(response.data.data || []);
    }
  }, [canAny]);
  const loadSecurity = useCallback(async () => { const { data } = await api.get("/intelligence/security/events?limit=50"); setSecurityEvents(data.data || []); }, []);

  const refresh = useCallback(async () => {
    setLoading(true); setError("");
    try {
      if (tab === "overview") await loadOverview();
      if (tab === "financial") await loadFinancial();
      if (tab === "inventory") await loadInventory();
      if (tab === "alerts") await loadAlerts();
      if (tab === "integrations") await loadIntegrations();
      if (tab === "workspace") await loadWorkspace();
      if (tab === "security") await loadSecurity();
    } catch (e) { setError(getApiError(e, "Could not load Business Intelligence data.")); }
    finally { setLoading(false); }
  }, [tab, loadOverview, loadFinancial, loadInventory, loadAlerts, loadIntegrations, loadWorkspace, loadSecurity]);
  useEffect(() => {
    if (!visibleTabs.length) return;
    if (!visibleTabs.some(([key]) => key === tab)) setTab(visibleTabs[0][0]);
  }, [visibleTabs, tab]);
  useEffect(() => { if (visibleTabs.some(([key]) => key === tab)) refresh(); }, [refresh, visibleTabs, tab]);

  const financialRows = overview?.financial?.financialByCurrency || [];
  const mainFinance = financialRows[0] || null;
  const agingTotal = useMemo(() => (overview?.inventoryAging || []).reduce((s, r) => s + Number(r.units || 0), 0), [overview]);
  const unreadCount = notifications.filter((n) => !n.read_at).length;

  const runAction = async (fn, successMessage) => {
    setBusy(true); setError(""); setNotice("");
    try { await fn(); setNotice(successMessage); await refresh(); }
    catch (e) { setError(getApiError(e)); }
    finally { setBusy(false); }
  };
  const savePolicy = async (e) => {
    e.preventDefault();
    if (!can("intelligence.inventory.manage")) { setError("Permission intelligence.inventory.manage diperlukan."); return; }
    await runAction(async () => { await api.post("/intelligence/reorder-policies", { ...policyForm, warehouseId: policyForm.warehouseId || null }); setPolicyForm({ brand:"",model:"",minimumStock:2,reorderPoint:3,targetStock:10,safetyStock:2,leadTimeDays:7,reviewPeriodDays:30,warehouseId:"" }); await loadInventory(); }, "Reorder policy saved.");
  };
  const createKey = async (e) => {
    e.preventDefault();
    if (!can("integrations.manage")) { setError("Permission integrations.manage diperlukan."); return; }
    await runAction(async () => { const { data } = await api.post("/intelligence/api-keys", keyForm); setNewKey(data.data); setKeyForm({name:"",scopes:["inventory.read","analytics.read"]}); await loadIntegrations(); }, "API key created. Copy it now; it will not be shown again.");
  };
  const createWebhook = async (e) => {
    e.preventDefault();
    if (!can("integrations.manage")) { setError("Permission integrations.manage diperlukan."); return; }
    await runAction(async () => { const { data } = await api.post("/intelligence/webhooks", webhookForm); setNewSecret(data.data); setWebhookForm({name:"",targetUrl:"",events:["inventory.low_stock"]}); await loadIntegrations(); }, "Webhook created. Copy the signing secret now; it will not be shown again.");
  };
  const saveWorkspace = async (e) => { e.preventDefault(); if (!can("organization.manage")) { setError("Permission organization.manage diperlukan."); return; } await runAction(async () => { await api.patch("/intelligence/organizations/current", workspaceForm); await loadWorkspace(); }, "Workspace settings updated."); };
  const addMember = async (e) => { e.preventDefault(); if (!can("organization.manage")) { setError("Permission organization.manage diperlukan."); return; } await runAction(async () => { await api.post("/intelligence/organizations/current/members", memberForm); setMemberForm({email:"",memberRole:"member"}); await loadWorkspace(); }, "Workspace member added."); };

  const downloadReport = async (kind) => {
    try {
      const { data } = await api.get(`/intelligence/reports/${kind}.csv`, { responseType: "blob" });
      const url = URL.createObjectURL(data); const a = document.createElement("a"); a.href = url; a.download = `bcode-${kind}-${new Date().toISOString().slice(0,10)}.csv`; a.click(); URL.revokeObjectURL(url);
    } catch (e) { setError(getApiError(e, "Could not download the report.")); }
  };

  return <div className="mx-auto max-w-[1500px] space-y-6 pb-10">
    <div className="workspace-page-heading flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
      <div><div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-blue-600"><Activity size={14}/> Enterprise Intelligence</div><h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Business Intelligence & Optimization</h1><p className="mt-1 max-w-3xl text-sm text-slate-500">Monitor profitability, optimize inventory, automate operational alerts, and manage workspace integrations.</p></div>
      <Btn variant="secondary" onClick={refresh} disabled={loading}><RefreshCw size={15} className={loading?"animate-spin":""}/> Refresh data</Btn>
    </div>

    {error && <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"><XCircle size={17} className="mt-0.5 shrink-0"/>{error}</div>}
    {notice && <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"><CheckCircle2 size={17} className="mt-0.5 shrink-0"/>{notice}</div>}

    {!visibleTabs.length ? <Panel title="No intelligence permissions" subtitle="Ask an administrator to assign the required business intelligence permissions."><Empty text="Your account does not have access to any Business Intelligence module."/></Panel> : <div className="flex gap-2 overflow-x-auto border-b border-slate-200 pb-2">{visibleTabs.map(([key,label])=><button key={key} type="button" onClick={()=>setTab(key)} className={`whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition ${tab===key?"bg-slate-900 text-white":"text-slate-500 hover:bg-slate-100 hover:text-slate-800"}`}>{label}{key==="alerts"&&unreadCount>0?<span className="ml-2 rounded-full bg-rose-500 px-1.5 py-0.5 text-[9px] text-white">{unreadCount}</span>:null}</button>)}</div>}

    {tab === "overview" && <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-2"><label className="text-xs text-slate-500">From<input type="date" className={`${inputClass} mt-1 w-auto`} value={dateRange.dateFrom} onChange={e=>setDateRange({...dateRange,dateFrom:e.target.value})}/></label><label className="text-xs text-slate-500">To<input type="date" className={`${inputClass} mt-1 w-auto`} value={dateRange.dateTo} onChange={e=>setDateRange({...dateRange,dateTo:e.target.value})}/></label><Btn onClick={refresh} disabled={loading}>Apply period</Btn></div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {can("intelligence.financial.view") && <><Metric title="Gross revenue" value={mainFinance?money(mainFinance.grossRevenue,mainFinance.currency):"—"} note={`${number(mainFinance?.unitsSold)} serialized devices sold`} icon={TrendingUp} tone="green"/><Metric title="Cost of goods" value={mainFinance?money(mainFinance.costOfGoods,mainFinance.currency):"—"} note="Cost snapshot at sales line" icon={Database} tone="blue"/><Metric title="Gross profit" value={mainFinance?money(mainFinance.grossProfitBeforeRefunds,mainFinance.currency):"—"} note={`${mainFinance?.grossMarginPercent ?? 0}% gross margin`} icon={Activity} tone="violet"/></>}
        {can("intelligence.inventory.view") && <Metric title="Current in-stock units" value={number(overview?.turnover?.currentInStockUnits)} note="Active devices available in inventory" icon={Package} tone="blue"/>}
        {can("notifications.view") && <Metric title="Unread alerts" value={number(unreadCount)} note="Operational notifications" icon={Bell} tone="amber"/>}
      </div>
      <div className="grid gap-5 xl:grid-cols-3">
        {can("intelligence.financial.view") && <Panel title="Profitability by currency" subtitle="Sales recognised when a serialized device is dispatched." className="xl:col-span-2">
          {!financialRows.length?<Empty text="No dispatched sales in this date range."/>:<div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm"><thead className="text-[11px] uppercase tracking-wide text-slate-400"><tr><th className="pb-3">Currency</th><th className="pb-3">Revenue</th><th className="pb-3">COGS</th><th className="pb-3">Gross profit</th><th className="pb-3">Refunds</th><th className="pb-3">Margin</th></tr></thead><tbody className="divide-y divide-slate-100">{financialRows.map(r=><tr key={r.currency}><td className="py-3 font-bold text-slate-800">{r.currency}</td><td className="py-3">{money(r.grossRevenue,r.currency)}</td><td className="py-3">{money(r.costOfGoods,r.currency)}</td><td className="py-3 font-semibold text-emerald-700">{money(r.grossProfitBeforeRefunds,r.currency)}</td><td className="py-3">{money(r.processedRefunds,r.currency)}</td><td className="py-3">{r.grossMarginPercent}%</td></tr>)}</tbody></table></div>}
        </Panel>}
        {can("intelligence.inventory.view") && <Panel title="Inventory turnover proxy" subtitle="Directional unit-based metric; not statutory inventory turnover.">
          <p className="text-4xl font-bold text-slate-900">{overview?.turnover?.annualizedUnitTurnoverProxy ?? "—"}<span className="ml-1 text-sm font-medium text-slate-400">x</span></p><p className="mt-2 text-xs text-slate-500">{number(overview?.turnover?.unitsSold)} units sold against {number(overview?.turnover?.currentInStockUnits)} current in-stock units.</p><div className="mt-4 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">This is an annualized proxy using current stock, not average opening/closing inventory.</div>
        </Panel>}
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        {can("intelligence.inventory.view") && <Panel title="Inventory aging" subtitle={`In-stock devices grouped by age · ${number(agingTotal)} units`}><HorizontalBars rows={(overview?.inventoryAging||[]).map(r=>({bucket:r.bucket,units:r.units}))} labelKey="bucket" valueKey="units" color="#8b5cf6"/></Panel>}
        {can("intelligence.financial.view") && <Panel title="Top selling devices" subtitle="Units sold during selected date range"><HorizontalBars rows={(overview?.topSellingDevices||[]).map(r=>({label:`${r.brand} ${r.model}`,unitsSold:r.unitsSold}))} labelKey="label" valueKey="unitsSold" color="#0f9f83"/></Panel>}
        {can("intelligence.suppliers.view") && <Panel title="Supplier performance" subtitle="Receiving quality and on-time purchase order rate"><div className="overflow-x-auto"><table className="w-full min-w-[520px] text-left text-xs"><thead className="text-slate-400"><tr><th className="pb-2">Supplier</th><th className="pb-2">POs</th><th className="pb-2">Rejected</th><th className="pb-2">On time</th></tr></thead><tbody className="divide-y divide-slate-100">{(overview?.supplierPerformance||[]).map(r=><tr key={r.supplierId}><td className="py-2.5 font-semibold text-slate-700">{r.supplierName}</td><td className="py-2.5">{number(r.purchaseOrderCount)}</td><td className="py-2.5">{r.rejectionRatePercent}%</td><td className="py-2.5">{r.onTimeReceiptRatePercent==null?"—":`${r.onTimeReceiptRatePercent}%`}</td></tr>)}</tbody></table>{!overview?.supplierPerformance?.length&&<Empty text="No supplier activity yet."/>}</div></Panel>}
        {can("intelligence.financial.view") && <Panel title="Receivables & procurement" subtitle="Outstanding balances grouped by currency"><div className="space-y-4">{(overview?.financial?.receivablesByCurrency||[]).map(r=><div key={r.currency} className="rounded-xl bg-slate-50 p-3"><div className="flex justify-between text-sm"><strong>{r.currency} receivables</strong><strong>{money(r.outstandingAmount,r.currency)}</strong></div><p className="mt-1 text-xs text-slate-500">Overdue: {money(r.overdueAmount,r.currency)} · {number(r.openInvoices)} open invoices</p></div>)}{(overview?.financial?.procurementByCurrency||[]).map(r=><div key={r.currency} className="rounded-xl bg-blue-50 p-3"><div className="flex justify-between text-sm"><strong>{r.currency} purchase commitments</strong><strong>{money(r.purchaseCommitment,r.currency)}</strong></div><p className="mt-1 text-xs text-slate-500">{number(r.purchaseOrders)} approved/received purchase orders in period</p></div>)}</div></Panel>}
      </div>
      <div className="flex flex-wrap gap-2">{can("intelligence.financial.view") && <Btn variant="secondary" onClick={()=>downloadReport("financial")}><ArrowDownToLine size={15}/> Financial CSV</Btn>}{can("intelligence.inventory.view") && <Btn variant="secondary" onClick={()=>downloadReport("replenishment")}><ArrowDownToLine size={15}/> Replenishment CSV</Btn>}</div>
    </div>}

    {tab === "financial" && <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-2"><label className="text-xs text-slate-500">From<input type="date" className={`${inputClass} mt-1 w-auto`} value={dateRange.dateFrom} onChange={e=>setDateRange({...dateRange,dateFrom:e.target.value})}/></label><label className="text-xs text-slate-500">To<input type="date" className={`${inputClass} mt-1 w-auto`} value={dateRange.dateTo} onChange={e=>setDateRange({...dateRange,dateTo:e.target.value})}/></label><Btn onClick={refresh} disabled={loading}>Apply period</Btn></div>
      <Panel title="Financial performance by currency" subtitle="Operational management estimates based on dispatched serialized devices and recorded refunds.">
        {!financialSummary?.financialByCurrency?.length ? <Empty text="No financial activity in the selected period."/> : <div className="overflow-x-auto"><table className="w-full min-w-[780px] text-left text-xs"><thead className="text-slate-400"><tr><th className="pb-3">Currency</th><th className="pb-3">Units</th><th className="pb-3">Revenue</th><th className="pb-3">COGS</th><th className="pb-3">Gross profit</th><th className="pb-3">Refunds</th><th className="pb-3">Net contribution</th></tr></thead><tbody className="divide-y divide-slate-100">{financialSummary.financialByCurrency.map(r=><tr key={r.currency}><td className="py-3 font-bold">{r.currency}</td><td className="py-3">{number(r.unitsSold)}</td><td className="py-3">{money(r.grossRevenue,r.currency)}</td><td className="py-3">{money(r.costOfGoods,r.currency)}</td><td className="py-3 font-semibold text-emerald-700">{money(r.grossProfitBeforeRefunds,r.currency)}</td><td className="py-3">{money(r.processedRefunds,r.currency)}</td><td className="py-3 font-semibold">{money(r.netContributionAfterRefunds,r.currency)}</td></tr>)}</tbody></table></div>}
      </Panel>
      <div className="grid gap-5 xl:grid-cols-2"><Panel title="Receivables" subtitle="Unpaid and partially paid sales invoices.">{!(financialSummary?.receivablesByCurrency||[]).length?<Empty/>:<div className="space-y-2">{financialSummary.receivablesByCurrency.map(r=><div key={r.currency} className="rounded-xl bg-slate-50 p-3"><div className="flex justify-between text-sm"><strong>{r.currency}</strong><strong>{money(r.outstandingAmount,r.currency)}</strong></div><p className="mt-1 text-xs text-slate-500">Overdue {money(r.overdueAmount,r.currency)} · {number(r.openInvoices)} open invoices</p></div>)}</div>}</Panel><Panel title="Procurement commitments" subtitle="Approved and received purchase orders in selected period.">{!(financialSummary?.procurementByCurrency||[]).length?<Empty/>:<div className="space-y-2">{financialSummary.procurementByCurrency.map(r=><div key={r.currency} className="rounded-xl bg-blue-50 p-3"><div className="flex justify-between text-sm"><strong>{r.currency}</strong><strong>{money(r.purchaseCommitment,r.currency)}</strong></div><p className="mt-1 text-xs text-slate-500">{number(r.purchaseOrders)} purchase orders</p></div>)}</div>}</Panel></div>
      <p className="text-xs text-slate-400">Net contribution is not a statutory profit-and-loss statement and excludes operating expenses and full tax accounting.</p>
    </div>}

    {tab === "inventory" && <div className="space-y-5">
      <Panel title="Replenishment recommendations" subtitle="Rule-based demand estimate from the last 90 days; review before creating a purchase request." action={<Btn variant="secondary" onClick={loadInventory}><RefreshCw size={14}/> Refresh</Btn>}>
        {!recommendations.length?<Empty text="No reorder policies yet. Add a policy below to start inventory recommendations."/>:<div className="overflow-x-auto"><table className="w-full min-w-[780px] text-left text-xs"><thead className="text-[10px] uppercase tracking-wide text-slate-400"><tr><th className="pb-3">Device</th><th className="pb-3">Warehouse</th><th className="pb-3">On hand</th><th className="pb-3">90d sales</th><th className="pb-3">Reorder point</th><th className="pb-3">Suggested qty</th><th className="pb-3">Status</th></tr></thead><tbody className="divide-y divide-slate-100">{recommendations.map(r=><tr key={r.policyId}><td className="py-3 font-semibold text-slate-800">{r.brand} {r.model}</td><td className="py-3">{r.warehouseName||"All warehouses"}</td><td className="py-3">{r.onHand}</td><td className="py-3">{r.unitsSoldLast90Days}</td><td className="py-3">{r.reorderPoint}</td><td className="py-3 font-bold">{r.suggestedPurchaseQuantity}</td><td className="py-3"><Badge value={r.status}/></td></tr>)}</tbody></table></div>}
      </Panel>
      <Panel title="Demand forecast" subtitle="Trailing 90-day moving-average projection; use as decision support, not an automatic purchase order.">
        {!forecasts.length?<Empty text="No sales history is available for a demand projection yet."/>:<div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-xs"><thead className="text-[10px] uppercase tracking-wide text-slate-400"><tr><th className="pb-3">Device</th><th className="pb-3">Last 90 days</th><th className="pb-3">Previous 90 days</th><th className="pb-3">Projected 30 days</th><th className="pb-3">Trend</th></tr></thead><tbody className="divide-y divide-slate-100">{forecasts.slice(0,20).map((r,i)=><tr key={`${r.brand}-${r.model}-${i}`}><td className="py-3 font-semibold text-slate-800">{r.brand} {r.model}</td><td className="py-3">{r.soldLast90Days}</td><td className="py-3">{r.soldPrevious90Days}</td><td className="py-3 font-bold">{r.projectedDemand30Days}</td><td className="py-3"><Badge value={r.trend}/></td></tr>)}</tbody></table></div>}
      </Panel>
      <div className="grid gap-5 xl:grid-cols-2">
        {can("intelligence.inventory.manage") && <Panel title="Create reorder policy" subtitle="Set minimum stock, reorder point, safety stock and lead time.">
          <form onSubmit={savePolicy} className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-medium text-slate-600">Brand<input required maxLength="80" className={`${inputClass} mt-1`} value={policyForm.brand} onChange={e=>setPolicyForm({...policyForm,brand:e.target.value})}/></label>
            <label className="text-xs font-medium text-slate-600">Model<input required maxLength="120" className={`${inputClass} mt-1`} value={policyForm.model} onChange={e=>setPolicyForm({...policyForm,model:e.target.value})}/></label>
            {[ ["minimumStock","Minimum stock"],["reorderPoint","Reorder point"],["targetStock","Target stock"],["safetyStock","Safety stock"],["leadTimeDays","Supplier lead time (days)"],["reviewPeriodDays","Review period (days)"] ].map(([k,label])=><label key={k} className="text-xs font-medium text-slate-600">{label}<input type="number" min="0" className={`${inputClass} mt-1`} value={policyForm[k]} onChange={e=>setPolicyForm({...policyForm,[k]:Number(e.target.value)})}/></label>)}
            <label className="text-xs font-medium text-slate-600 sm:col-span-2">Warehouse ID (optional)<input type="number" min="1" className={`${inputClass} mt-1`} placeholder="Empty = all warehouses" value={policyForm.warehouseId} onChange={e=>setPolicyForm({...policyForm,warehouseId:e.target.value})}/></label>
            <div className="sm:col-span-2"><Btn type="submit" disabled={busy}><Plus size={15}/> Save policy</Btn></div>
          </form>
        </Panel>}
        <Panel title="Configured policies" subtitle="Policies currently used by the recommendation engine">
          {!policies.length?<Empty/>:<div className="space-y-2">{policies.map(p=><div key={p.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3"><div><p className="text-sm font-semibold text-slate-800">{p.brand} {p.model}</p><p className="mt-1 text-xs text-slate-500">ROP {p.reorder_point} · Target {p.target_stock} · Lead time {p.lead_time_days}d</p></div><Badge value={p.is_active?"active":"inactive"}/></div>)}</div>}
        </Panel>
        {!can("intelligence.inventory.manage") && <p className="text-xs text-slate-500">You have read-only access to inventory optimization. An administrator can grant intelligence.inventory.manage to edit reorder policies.</p>}
      </div>
    </div>}

    {tab === "alerts" && <div className="space-y-5">
      {can("automation.manage") && <Panel title="Automation rules" subtitle="Run alert checks manually or enable/disable individual rules." action={can("automation.run") ? <Btn onClick={()=>runAction(()=>api.post("/intelligence/automation/run"),"Automation checks completed.")} disabled={busy}><Zap size={15}/> Run checks now</Btn> : null}>
        <div className="space-y-3">{rules.map(r=><div key={r.rule_code} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-3"><div><p className="text-sm font-semibold text-slate-800">{r.name}</p><p className="mt-1 text-xs text-slate-500">{r.description}</p></div><label className="flex items-center gap-2 text-xs font-semibold text-slate-600"><input type="checkbox" checked={Boolean(r.is_enabled)} onChange={e=>runAction(()=>api.put(`/intelligence/automation/rules/${r.rule_code}`,{isEnabled:e.target.checked,config:r.config}),"Automation rule updated.")}/> Enabled</label></div>)}</div>
      </Panel>}
      <div className="grid gap-5 xl:grid-cols-2">
        {can("notifications.view") && <Panel title="Operational notifications" subtitle={`${notifications.filter(n=>!n.read_at).length} unread notifications`}>
          {!notifications.length?<Empty text="No notifications yet. Run automation checks to detect operational issues."/>:<div className="space-y-2">{notifications.map(n=><div key={n.id} className="flex gap-3 rounded-xl border border-slate-100 p-3"><span className={`mt-0.5 rounded-lg p-2 ${n.severity==="critical"?"bg-rose-50 text-rose-600":n.severity==="warning"?"bg-amber-50 text-amber-600":"bg-blue-50 text-blue-600"}`}><Bell size={15}/></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="text-sm font-semibold text-slate-800">{n.title}</p><Badge value={n.severity}/></div><p className="mt-1 text-xs leading-5 text-slate-500">{n.message}</p><p className="mt-1 text-[10px] text-slate-400">{dateText(n.created_at)}</p></div>{!n.read_at&&can("notifications.manage")&&<Btn size="sm" variant="ghost" onClick={()=>runAction(()=>api.patch(`/intelligence/notifications/${n.id}/read`),"Notification marked as read.")}><CheckCircle2 size={14}/></Btn>}</div>)}</div>}
        </Panel>}
        {can("automation.run") && !can("automation.manage") && <Panel title="Manual automation" subtitle="You can run the configured operational checks, but cannot change rule configuration."><Btn onClick={()=>runAction(()=>api.post("/intelligence/automation/run"),"Automation checks completed.")} disabled={busy}><Zap size={15}/> Run checks now</Btn></Panel>}
      {can("automation.manage") && <Panel title="Automation run history" subtitle="Recent execution results">
          {!runs.length?<Empty/>:<div className="space-y-2">{runs.map(r=><div key={r.id} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3"><div><p className="text-xs font-bold text-slate-800">{r.rule_code}</p><p className="mt-1 text-[10px] text-slate-500">{dateText(r.started_at)} · scanned {number(r.items_scanned)} · alerts {number(r.notifications_created)}</p></div><Badge value={r.run_status}/></div>)}</div>}
        </Panel>}
      </div>
    </div>}

    {tab === "integrations" && <div className="space-y-5">
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><strong>External API is disabled by default.</strong><p className="mt-1 text-xs leading-5">Keep ENABLE_EXTERNAL_API=false until every transactional table is tenant-scoped and cross-organization isolation tests pass. Current deployment remains single-workspace.</p></div>
      <div className="grid gap-5 xl:grid-cols-2">
        <Panel title="API key management" subtitle="Create scoped read-only API keys for external inventory integrations.">
          <form onSubmit={createKey} className="space-y-3"><label className="block text-xs font-medium text-slate-600">Key name<input required className={`${inputClass} mt-1`} value={keyForm.name} onChange={e=>setKeyForm({...keyForm,name:e.target.value})} placeholder="ERP reporting integration"/></label><div className="flex flex-wrap gap-4 text-xs text-slate-600"><label className="flex items-center gap-2"><input type="checkbox" checked={keyForm.scopes.includes("inventory.read")} onChange={e=>setKeyForm({...keyForm,scopes:e.target.checked?[...keyForm.scopes,"inventory.read"]:keyForm.scopes.filter(s=>s!=="inventory.read")})}/> Inventory read</label><label className="flex items-center gap-2"><input type="checkbox" checked={keyForm.scopes.includes("analytics.read")} onChange={e=>setKeyForm({...keyForm,scopes:e.target.checked?[...keyForm.scopes,"analytics.read"]:keyForm.scopes.filter(s=>s!=="analytics.read")})}/> Analytics read</label></div><Btn type="submit" disabled={busy||!keyForm.scopes.length||!externalApiUiEnabled}><KeyRound size={15}/> Create API key</Btn></form>
          {!externalApiUiEnabled && <p className="mt-2 text-xs text-amber-700">API key creation is disabled in this frontend build. Keep backend ENABLE_EXTERNAL_API=false until tenant isolation is verified. Do not enable it only from the browser.</p>}
          {newKey&&<div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3"><p className="text-xs font-bold text-amber-900">Copy this API key now. It is only displayed once.</p><code className="mt-2 block break-all text-xs text-amber-900">{newKey.key}</code><Btn size="sm" variant="secondary" className="mt-2" onClick={()=>navigator.clipboard?.writeText(newKey.key)}>Copy key</Btn></div>}
          <div className="mt-5 space-y-2">{keys.map(k=><div key={k.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3"><div><p className="text-sm font-semibold text-slate-800">{k.key_name}</p><p className="mt-1 text-[10px] text-slate-500">{k.key_prefix}… · last used {dateText(k.last_used_at)}</p></div><div className="flex items-center gap-2"><Badge value={k.status}/>{k.status==="active"&&<Btn size="sm" variant="danger" onClick={()=>runAction(()=>api.delete(`/intelligence/api-keys/${k.id}`),"API key revoked.")}>Revoke</Btn>}</div></div>)}</div>
        </Panel>
        <Panel title="Webhook endpoints" subtitle="Outbound webhook delivery requires HTTPS and an explicit host allowlist on the backend.">
          <form onSubmit={createWebhook} className="space-y-3"><label className="block text-xs font-medium text-slate-600">Name<input required className={`${inputClass} mt-1`} value={webhookForm.name} onChange={e=>setWebhookForm({...webhookForm,name:e.target.value})} placeholder="Operations event receiver"/></label><label className="block text-xs font-medium text-slate-600">HTTPS target URL<input required type="url" className={`${inputClass} mt-1`} value={webhookForm.targetUrl} onChange={e=>setWebhookForm({...webhookForm,targetUrl:e.target.value})} placeholder="https://hooks.example.com/bcode"/></label><div className="flex flex-wrap gap-3 text-xs text-slate-600">{["inventory.low_stock","inventory.slow_moving","sales.invoice.overdue","warranty.expiring"].map(ev=><label key={ev} className="flex items-center gap-1.5"><input type="checkbox" checked={webhookForm.events.includes(ev)} onChange={e=>setWebhookForm({...webhookForm,events:e.target.checked?[...webhookForm.events,ev]:webhookForm.events.filter(x=>x!==ev)})}/>{ev}</label>)}</div><Btn type="submit" disabled={busy||!webhookForm.events.length}><Webhook size={15}/> Create webhook</Btn></form>
          {newSecret&&<div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3"><p className="text-xs font-bold text-amber-900">Save signing secret now. It is shown only once.</p><code className="mt-2 block break-all text-xs text-amber-900">{newSecret.signingSecret}</code><Btn size="sm" variant="secondary" className="mt-2" onClick={()=>navigator.clipboard?.writeText(newSecret.signingSecret)}>Copy secret</Btn></div>}
          <div className="mt-5 space-y-2">{webhooks.map(w=><div key={w.id} className="rounded-xl border border-slate-100 p-3"><div className="flex items-center justify-between gap-2"><p className="text-sm font-semibold text-slate-800">{w.name}</p><Badge value={w.status}/></div><p className="mt-1 break-all text-[10px] text-slate-500">{w.targetUrl}</p><div className="mt-2 flex gap-2"><Btn size="sm" variant="secondary" onClick={()=>runAction(()=>api.post(`/intelligence/webhooks/${w.id}/test`),"Test event queued.")}>Queue test</Btn><Btn size="sm" variant="danger" onClick={()=>runAction(()=>api.delete(`/intelligence/webhooks/${w.id}`),"Webhook deactivated.")}>Deactivate</Btn></div></div>)}</div>
        </Panel>
      </div>
      <Panel title="Webhook delivery log" subtitle="Delivery attempts and HTTP response status"><div className="overflow-x-auto"><table className="w-full min-w-[580px] text-left text-xs"><thead className="text-slate-400"><tr><th className="pb-2">Endpoint</th><th className="pb-2">Event</th><th className="pb-2">Status</th><th className="pb-2">HTTP</th><th className="pb-2">Attempts</th></tr></thead><tbody className="divide-y divide-slate-100">{deliveries.map(d=><tr key={d.id}><td className="py-2.5">{d.endpoint_name}</td><td className="py-2.5">{d.event_type}</td><td className="py-2.5"><Badge value={d.status}/></td><td className="py-2.5">{d.http_status||"—"}</td><td className="py-2.5">{d.attempts}</td></tr>)}</tbody></table>{!deliveries.length&&<Empty text="No webhook deliveries yet."/>}</div><Btn className="mt-3" onClick={()=>runAction(()=>api.post("/intelligence/webhooks/dispatch-pending"),"Pending webhook deliveries processed.")}><Zap size={14}/> Dispatch pending deliveries</Btn></Panel>
    </div>}

    {tab === "workspace" && <div className="grid gap-5 xl:grid-cols-2">
      {canAny(["organization.view", "organization.manage"]) && <Panel title="Workspace settings" subtitle="Current single-workspace profile and defaults.">
        {can("organization.manage") && <form onSubmit={saveWorkspace} className="grid gap-3 sm:grid-cols-2">{[["name","Workspace name"],["email","Email"],["phone","Phone"],["website","Website"],["currency","Default currency"],["timezone","Timezone"]].map(([k,label])=><label key={k} className="text-xs font-medium text-slate-600">{label}<input className={`${inputClass} mt-1`} value={workspaceForm[k]} onChange={e=>setWorkspaceForm({...workspaceForm,[k]:e.target.value})}/></label>)}<div className="sm:col-span-2"><Btn type="submit" disabled={busy}>Save workspace</Btn></div></form>}
        {workspace&&<div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-600"><p><strong>Workspace code:</strong> {workspace.organization_code}</p><p className="mt-1"><strong>Mode:</strong> {workspace.workspace_mode}</p><p className="mt-1">This installation is still single-workspace for transactional data. Multi-organization data isolation must be enabled before hosting separate companies in one database.</p></div>}
      </Panel>}
      {canAny(["organization.view", "organization.manage"]) && <Panel title="Workspace members" subtitle="Add existing B-Code users to the current workspace.">
        {can("organization.manage") && <form onSubmit={addMember} className="mb-4 flex flex-wrap gap-2"><input required type="email" className={`${inputClass} min-w-[180px] flex-1`} placeholder="Existing user email" value={memberForm.email} onChange={e=>setMemberForm({...memberForm,email:e.target.value})}/><select className={inputClass+" w-auto"} value={memberForm.memberRole} onChange={e=>setMemberForm({...memberForm,memberRole:e.target.value})}><option value="member">Member</option><option value="viewer">Viewer</option><option value="admin">Admin</option></select><Btn type="submit" disabled={busy}><Plus size={14}/> Add member</Btn></form>}
        <div className="space-y-2">{members.map(m=><div key={m.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-3"><div><p className="text-sm font-semibold text-slate-800">{m.username}</p><p className="text-xs text-slate-500">{m.email}</p></div><Badge value={m.member_role}/></div>)}</div>
      </Panel>}
      {canAny(["subscription.view", "subscription.manage"]) && <Panel title="Subscription plans" subtitle="Plan selection creates an internal billing record; payment gateway is not connected.">
        <div className="grid gap-3 sm:grid-cols-2">{plans.map(p=><div key={p.id} className="rounded-xl border border-slate-200 p-4"><p className="font-bold text-slate-900">{p.name}</p><p className="mt-1 text-lg font-bold text-blue-700">{money(p.price,p.currency)}<span className="text-xs font-normal text-slate-400"> / {p.billing_interval}</span></p><p className="mt-2 text-xs text-slate-500">{p.description}</p>{can("subscription.manage") && <Btn className="mt-3 w-full" variant={subscription?.plan_code===p.plan_code?"secondary":"primary"} disabled={busy||subscription?.plan_code===p.plan_code} onClick={()=>runAction(()=>api.post("/intelligence/subscriptions/select",{planCode:p.plan_code,billingInterval:p.billing_interval}),"Plan selection processed.")}>{subscription?.plan_code===p.plan_code?"Current plan":"Select plan"}</Btn>}</div>)}</div>
        {subscription&&<p className="mt-3 text-xs text-slate-500">Current plan: <strong>{subscription.plan_name}</strong> · Status: <Badge value={subscription.status}/></p>}
      </Panel>}
      {canAny(["subscription.view", "subscription.manage"]) && <Panel title="Subscription billing invoices" subtitle="Internal billing records. No payment provider integration.">
        {!invoices.length?<Empty/>:<div className="space-y-2">{invoices.map(i=><div key={i.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-3"><div><p className="text-sm font-semibold text-slate-800">{i.invoice_number}</p><p className="text-[10px] text-slate-500">Due {dateText(i.due_date)} · {money(i.total_amount,i.currency)}</p></div><div className="flex items-center gap-2"><Badge value={i.status}/>{can("subscription.manage") && ["open","overdue"].includes(i.status)&&<Btn size="sm" variant="secondary" onClick={()=>{const ref=window.prompt("Manual payment reference");if(ref)runAction(()=>api.post(`/intelligence/billing/invoices/${i.id}/mark-paid`,{paymentReference:ref}),"Billing invoice marked paid.");}}>Mark paid</Btn>}</div></div>)}</div>}
      </Panel>}
    </div>}

    {tab === "security" && <Panel title="Security event log" subtitle="Audit events for API keys, webhooks, workspace and billing changes."><div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-xs"><thead className="text-slate-400"><tr><th className="pb-3">Date</th><th className="pb-3">Actor</th><th className="pb-3">Event</th><th className="pb-3">Severity</th><th className="pb-3">IP</th></tr></thead><tbody className="divide-y divide-slate-100">{securityEvents.map(e=><tr key={e.id}><td className="py-3">{dateText(e.created_at)}</td><td className="py-3">{e.username||"System"}</td><td className="py-3 font-semibold text-slate-700">{e.event_type}</td><td className="py-3"><Badge value={e.severity}/></td><td className="py-3">{e.ip_address||"—"}</td></tr>)}</tbody></table>{!securityEvents.length&&<Empty text="No security events recorded yet."/>}</div></Panel>}

    {loading&&<div className="fixed bottom-5 right-5 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-xs font-medium text-white shadow-xl"><Loader2 size={15} className="animate-spin"/>Refreshing intelligence data…</div>}
    <p className="text-[11px] leading-5 text-slate-400">Financial figures are operational management estimates, not statutory accounting statements. Demand recommendations use a simple trailing 90-day rate and must be reviewed by a purchasing manager. Webhook delivery is manual/worker-triggered and requires explicit HTTPS host allowlisting.</p>
  </div>;
}
