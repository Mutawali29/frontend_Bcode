import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, AlertCircle, Building2, Check, CheckCircle2, ClipboardCheck,
  ClipboardList, FileText, Package, Plus, RefreshCw, Search, ShieldCheck,
  Truck, Warehouse, X, LoaderCircle, Save, Ban, Eye, Pencil, UserCog,
} from "lucide-react";
import api, { getApiError } from "../lib/api";
import { useUser } from "../context/UserContext";

const cn = (...parts) => parts.filter(Boolean).join(" ");
const money = (value, currency = "IDR") => {
  const number = Number(value || 0);
  try { return new Intl.NumberFormat("id-ID", { style: "currency", currency, maximumFractionDigits: 0 }).format(number); }
  catch { return `${currency} ${number.toLocaleString("id-ID")}`; }
};
const date = (value) => value ? new Date(value).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }) : "—";
const statusClass = (status) => {
  const value = String(status || "").toLowerCase();
  if (["active", "approved", "completed", "received", "in_stock", "applied"].includes(value)) return "bg-emerald-50 text-emerald-700 ring-emerald-200";
  if (["pending_approval", "partially_received", "open", "draft", "reserved"].includes(value)) return "bg-amber-50 text-amber-700 ring-amber-200";
  if (["rejected", "cancelled", "inactive", "missing", "failed"].includes(value)) return "bg-rose-50 text-rose-700 ring-rose-200";
  return "bg-slate-100 text-slate-600 ring-slate-200";
};

function Badge({ children, status }) {
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ring-inset", statusClass(status || children))}>{String(status || children || "—").replaceAll("_", " ")}</span>;
}
function Field({ label, children, hint }) {
  return <label className="block space-y-1.5"><span className="text-xs font-semibold text-slate-600">{label}</span>{children}{hint && <span className="block text-[11px] text-slate-400">{hint}</span>}</label>;
}
const inputClass = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-50";
function Modal({ title, subtitle, onClose, children, wide = false }) {
  return <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className={cn("max-h-[92vh] w-full overflow-y-auto rounded-2xl bg-white shadow-2xl", wide ? "max-w-3xl" : "max-w-xl")}>
      <div className="sticky top-0 z-10 flex items-start justify-between border-b border-slate-100 bg-white px-5 py-4">
        <div><h2 className="text-lg font-bold text-slate-900">{title}</h2>{subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}</div>
        <button type="button" onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X size={18}/></button>
      </div>
      <div className="p-5">{children}</div>
    </div>
  </div>;
}
function Button({ children, onClick, type = "button", variant = "primary", disabled = false, size = "md" }) {
  const styles = variant === "secondary" ? "ops-button-secondary" : variant === "danger" ? "ops-button-danger" : variant === "ghost" ? "ops-button-quiet" : "ops-button-primary";
  return <button type={type} disabled={disabled} onClick={onClick} className={cn("ops-button inline-flex items-center justify-center gap-2 font-semibold transition disabled:cursor-not-allowed disabled:opacity-50", size === "sm" ? "ops-button-sm" : "ops-button-md", styles)}>{children}</button>;
}
function Empty({ title, description }) {
  return <div className="ops-empty-state"><span className="ops-empty-icon"><Package size={22}/></span><p className="mt-3 text-sm font-semibold text-slate-800">{title}</p><p className="mt-1 text-xs text-slate-500">{description}</p></div>;
}
function Table({ columns, rows, emptyTitle = "No records found", emptyDescription = "Records will appear here once they are available." }) {
  if (!rows?.length) return <Empty title={emptyTitle} description={emptyDescription}/>;
  return <div className="ops-table-frame overflow-x-auto"><table className="ops-table w-full min-w-[760px] text-left text-sm"><thead><tr>{columns.map((column) => <th key={column.key}>{column.label}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr key={row.id ?? index}>{columns.map((column) => <td key={column.key}>{column.render ? column.render(row) : (row[column.key] ?? "—")}</td>)}</tr>)}</tbody></table></div>;
}

const initialSupplier = { supplierCode: "", name: "", contactPerson: "", email: "", phone: "", city: "", province: "", countryCode: "ID", paymentTermsDays: 0, notes: "" };
const initialReq = { purpose: "", neededBy: "", notes: "", brand: "", model: "", variant: "", requestedQty: 1, estimatedUnitCost: 0, currency: "IDR" };
const initialPo = { supplierId: "", requisitionId: "", orderDate: new Date().toISOString().slice(0, 10), expectedDate: "", currency: "IDR", additionalCost: 0, defaultUnitCost: "", brand: "", model: "", variant: "", orderedQty: 1, unitCost: 0, notes: "" };

export default function BusinessOperations({ section = "procurement" }) {
  const { user, permissions = [], hasPermission, isAdmin } = useUser();
  const legacyAdmin = typeof isAdmin === "function" ? isAdmin() : user?.role === "admin";
  const can = useCallback((code) => legacyAdmin || (typeof hasPermission === "function" ? hasPermission(code) : permissions.includes(code)), [legacyAdmin, hasPermission, permissions]);
  const tabs = useMemo(() => {
    const sectionTabs = {
      procurement: [
        { id: "suppliers", label: "Suppliers", icon: Building2, permission: "suppliers.view" },
        { id: "requisitions", label: "Purchase Requests", icon: ClipboardList, permission: "procurement.requisitions.view" },
        { id: "orders", label: "Purchase Orders", icon: FileText, permission: "procurement.orders.view" },
        { id: "receipts", label: "Goods Receipts", icon: Truck, permission: "procurement.receipts.view" },
      ],
      stocktaking: [
        { id: "stocktake", label: "Stocktaking", icon: ClipboardCheck, permission: "stocktake.view" },
      ],
      administration: [
        { id: "access", label: "Roles & Access", icon: ShieldCheck, permission: "rbac.roles.view" },
      ],
    };
    return (sectionTabs[section] || sectionTabs.procurement).filter((tab) => can(tab.permission));
  }, [can, section]);

  const [activeTab, setActiveTab] = useState(section === "stocktaking" ? "stocktake" : section === "administration" ? "access" : "suppliers");
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState("");
  const [suppliers, setSuppliers] = useState([]);
  const [requisitions, setRequisitions] = useState([]);
  const [orders, setOrders] = useState([]);
  const [receipts, setReceipts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [locations, setLocations] = useState([]);
  const [stockSessions, setStockSessions] = useState([]);
  const [stockSession, setStockSession] = useState(null);
  const [roles, setRoles] = useState([]);
  const [accessUsers, setAccessUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState("");
  const [selectedRoleCodes, setSelectedRoleCodes] = useState([]);
  const [supplierForm, setSupplierForm] = useState(initialSupplier);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [reqForm, setReqForm] = useState(initialReq);
  const [poForm, setPoForm] = useState(initialPo);
  const [selectedPo, setSelectedPo] = useState(null);
  const [receiptForm, setReceiptForm] = useState({ warehouseId: "", lines: {}, chargesAmount: 0, reference: "", notes: "" });
  const [stockForm, setStockForm] = useState({ warehouseId: "", title: "", notes: "" });
  const [countState, setCountState] = useState({});
  const [unexpectedForm, setUnexpectedForm] = useState({ identifierType: "SERIAL_NUMBER", identifier: "", brand: "", model: "", countedLocationId: "", notes: "" });

  const notify = (message) => { setNotice(message); setError(""); window.setTimeout(() => setNotice(""), 4500); };
  const fail = (err, fallback) => { setError(getApiError(err, fallback)); setNotice(""); };

  const loadSuppliers = useCallback(async () => {
    if (!can("suppliers.view")) return;
    const { data } = await api.get("/procurement/suppliers", { params: { page: 1, limit: 100, search: search || undefined } });
    setSuppliers(data.data || []);
  }, [can, search]);
  const loadRequisitions = useCallback(async () => {
    if (!can("procurement.requisitions.view")) return;
    const { data } = await api.get("/procurement/requisitions", { params: { page: 1, limit: 100, search: search || undefined } });
    setRequisitions(data.data || []);
  }, [can, search]);
  const loadOrders = useCallback(async () => {
    if (!can("procurement.orders.view")) return;
    const { data } = await api.get("/procurement/purchase-orders", { params: { page: 1, limit: 100, search: search || undefined } });
    setOrders(data.data || []);
  }, [can, search]);
  const loadReceipts = useCallback(async () => {
    if (!can("procurement.receipts.view")) return;
    const { data } = await api.get("/procurement/receipts", { params: { page: 1, limit: 100, search: search || undefined } });
    setReceipts(data.data || []);
  }, [can, search]);
  const loadWarehouses = useCallback(async () => {
    if (!can("warehouses.view") && !can("stocktake.create")) return;
    const { data } = await api.get("/inventory/warehouses", { params: { page: 1, limit: 100 } });
    setWarehouses(data.data || []);
  }, [can]);
  const loadStockSessions = useCallback(async () => {
    if (!can("stocktake.view")) return;
    const { data } = await api.get("/stocktaking/sessions", { params: { page: 1, limit: 100, search: search || undefined } });
    setStockSessions(data.data || []);
  }, [can, search]);
  const loadAccess = useCallback(async () => {
    if (!can("rbac.roles.view")) return;
    const [roleResponse, userResponse] = await Promise.all([
      api.get("/access/roles"),
      api.get("/access/users", { params: { page: 1, limit: 100, search: search || undefined } }),
    ]);
    setRoles(roleResponse.data.data || []);
    setAccessUsers(userResponse.data.data || []);
  }, [can, search]);

  const reload = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const jobs = [];
      if (activeTab === "suppliers") jobs.push(loadSuppliers());
      if (activeTab === "requisitions") jobs.push(loadRequisitions());
      if (activeTab === "orders") jobs.push(loadOrders());
      if (activeTab === "receipts") jobs.push(loadReceipts());
      if (activeTab === "stocktake") { jobs.push(loadStockSessions(), loadWarehouses()); }
      if (activeTab === "access") jobs.push(loadAccess());
      await Promise.all(jobs);
    } catch (err) { fail(err, "Could not load Business Operations data."); }
    finally { setLoading(false); }
  }, [activeTab, loadSuppliers, loadRequisitions, loadOrders, loadReceipts, loadStockSessions, loadWarehouses, loadAccess]);

  useEffect(() => { if (!tabs.some((tab) => tab.id === activeTab)) setActiveTab(tabs[0]?.id || "suppliers"); }, [tabs, activeTab]);
  useEffect(() => { reload(); }, [reload]);

  const runAction = async (action, successMessage, refresh = reload) => {
    setBusy(true); setError("");
    try { await action(); notify(successMessage); await refresh(); }
    catch (err) { fail(err, "Operasi gagal diproses."); }
    finally { setBusy(false); }
  };

  const openSupplier = (supplier = null) => {
    setEditingSupplier(supplier);
    setSupplierForm(supplier ? {
      supplierCode: supplier.supplier_code || "", name: supplier.name || "", contactPerson: supplier.contact_person || "",
      email: supplier.email || "", phone: supplier.phone || "", city: supplier.city || "", province: supplier.province || "",
      countryCode: supplier.country_code || "ID", paymentTermsDays: supplier.payment_terms_days || 0, notes: supplier.notes || "",
    } : initialSupplier);
    setModal("supplier");
  };
  const submitSupplier = async (event) => {
    event.preventDefault();
    await runAction(async () => {
      if (editingSupplier) await api.put(`/procurement/suppliers/${editingSupplier.id}`, supplierForm);
      else await api.post("/procurement/suppliers", supplierForm);
      setModal(""); setEditingSupplier(null);
    }, editingSupplier ? "Supplier diperbarui." : "Supplier added.");
  };
  const toggleSupplier = async (supplier) => runAction(
    () => api.patch(`/procurement/suppliers/${supplier.id}/status`, { status: supplier.status === "active" ? "inactive" : "active" }),
    "Status supplier diperbarui."
  );

  const submitRequisition = async (event) => {
    event.preventDefault();
    await runAction(async () => {
      await api.post("/procurement/requisitions", {
        purpose: reqForm.purpose, neededBy: reqForm.neededBy || null, notes: reqForm.notes,
        items: [{ brand: reqForm.brand, model: reqForm.model, variant: reqForm.variant, requestedQty: Number(reqForm.requestedQty), estimatedUnitCost: Number(reqForm.estimatedUnitCost), currency: reqForm.currency }],
      });
      setReqForm(initialReq); setModal("");
    }, "Purchase request created.");
  };
  const requisitionAction = (row, action) => runAction(
    () => api.post(`/procurement/requisitions/${row.id}/${action}`, action === "reject" ? { reason: window.prompt("Reason for rejection:") || "Not approved" } : {}),
    `Purchase request updated: ${action}.`
  );

  const submitPurchaseOrder = async (event) => {
    event.preventDefault();
    await runAction(async () => {
      const payload = {
        supplierId: Number(poForm.supplierId), orderDate: poForm.orderDate, expectedDate: poForm.expectedDate || null,
        currency: poForm.currency, additionalCost: Number(poForm.additionalCost), notes: poForm.notes,
      };
      if (poForm.requisitionId) {
        payload.requisitionId = Number(poForm.requisitionId);
        if (poForm.defaultUnitCost !== "") payload.defaultUnitCost = Number(poForm.defaultUnitCost);
      } else {
        payload.items = [{ brand: poForm.brand, model: poForm.model, variant: poForm.variant, orderedQty: Number(poForm.orderedQty), unitCost: Number(poForm.unitCost), currency: poForm.currency }];
      }
      await api.post("/procurement/purchase-orders", payload);
      setPoForm(initialPo); setModal("");
    }, "Draft purchase order created.");
  };
  const purchaseOrderAction = (row, action) => runAction(
    () => api.post(`/procurement/purchase-orders/${row.id}/${action}`, action === "reject" ? { reason: window.prompt("Reason for rejection:") || "Not approved" } : {}),
    `Purchase order updated: ${action}.`
  );
  const openReceipt = async (row) => {
    setBusy(true); setError("");
    try {
      const [poResponse, warehouseResponse] = await Promise.all([
        api.get(`/procurement/purchase-orders/${row.id}`),
        api.get("/inventory/warehouses", { params: { status: "active" } }),
      ]);
      const po = poResponse.data.data;
      setWarehouses(warehouseResponse.data.data || []);
      setSelectedPo(po);
      const lines = {};
      (po.items || []).forEach((item) => { lines[item.id] = { acceptedQty: Math.max(0, Number(item.ordered_qty) - Number(item.received_qty)), rejectedQty: 0, locationId: "", rejectionReason: "", identifierType: "SERIAL_NUMBER", identifiersText: "" }; });
      setReceiptForm({ warehouseId: "", lines, reference: "", notes: "" });
      setModal("receipt");
    } catch (err) { fail(err, "Could not open the purchase order details."); }
    finally { setBusy(false); }
  };
  const loadReceiptLocations = async (warehouseId) => {
    setReceiptForm((previous) => ({ ...previous, warehouseId }));
    if (!warehouseId) { setLocations([]); return; }
    try { const { data } = await api.get(`/inventory/warehouses/${warehouseId}/locations`); setLocations(data.data || []); }
    catch (err) { fail(err, "Could not load warehouse locations."); }
  };
  const updateReceiptLine = (itemId, patch) => setReceiptForm((previous) => ({ ...previous, lines: { ...previous.lines, [itemId]: { ...previous.lines[itemId], ...patch } } }));
  const submitReceipt = async (event) => {
    event.preventDefault();
    if (!selectedPo) return;
    const items = (selectedPo.items || []).map((poItem) => {
      const line = receiptForm.lines[poItem.id] || {};
      const acceptedQty = Number(line.acceptedQty || 0);
      const rejectedQty = Number(line.rejectedQty || 0);
      const identifiers = String(line.identifiersText || "").split(/\r?\n/).map((value) => value.trim()).filter(Boolean);
      return {
        purchaseOrderItemId: poItem.id, acceptedQty, rejectedQty, locationId: Number(line.locationId),
        rejectionReason: line.rejectionReason,
        devices: identifiers.map((value) => ({
          brand: poItem.brand, model: poItem.model, variant: poItem.variant,
          identifiers: [{ type: line.identifierType || "SERIAL_NUMBER", value, origin: "device_label", isPrimary: true }],
        })),
      };
    }).filter((line) => line.acceptedQty + line.rejectedQty > 0);
    if (!items.length) { setError("Isi minimal satu baris penerimaan."); return; }
    if (!receiptForm.warehouseId) { setError("Choose a receiving warehouse."); return; }
    await runAction(async () => {
      await api.post(`/procurement/purchase-orders/${selectedPo.id}/receipts`, {
        warehouseId: Number(receiptForm.warehouseId), supplierDeliveryReference: receiptForm.reference,
        notes: receiptForm.notes,
        charges: Number(receiptForm.chargesAmount || 0) > 0 ? [{ chargeType: "shipping", description: "Inbound freight / handling", amount: Number(receiptForm.chargesAmount), allocationMethod: "per_unit", currency: selectedPo.currency }] : [],
        items,
      });
      setModal(""); setSelectedPo(null);
    }, "Goods receipt processed.", async () => { await Promise.all([loadOrders(), loadReceipts()]); });
  };

  const openStockSession = async (sessionId) => {
    setBusy(true); setError("");
    try {
      const { data } = await api.get(`/stocktaking/sessions/${sessionId}`);
      setStockSession(data.data);
      const locationResponse = await api.get(`/inventory/warehouses/${data.data.warehouse_id}/locations`, { params: { status: "active" } });
      setLocations(locationResponse.data.data || []);
      const initial = {};
      (data.data.items || []).forEach((item) => {
        if (item.device_id) initial[item.device_id] = { found: false, locationId: String(item.expected_location_id || ""), condition: item.expected_condition || "unknown", notes: "" };
      });
      setCountState(initial);
    } catch (err) { fail(err, "Could not load the stocktake details."); }
    finally { setBusy(false); }
  };
  const createStockSession = async (event) => {
    event.preventDefault();
    await runAction(async () => {
      await api.post("/stocktaking/sessions", { warehouseId: Number(stockForm.warehouseId), title: stockForm.title, notes: stockForm.notes });
      setStockForm({ warehouseId: "", title: "", notes: "" }); setModal("");
    }, "Stocktake session created.");
  };
  const saveCounts = async () => {
    if (!stockSession) return;
    const items = Object.entries(countState).filter(([, value]) => value.found).map(([deviceId, value]) => ({ deviceId: Number(deviceId), countedLocationId: Number(value.locationId), condition: value.condition, notes: value.notes }));
    if (!items.length) { setError("Belum ada perangkat yang ditandai ditemukan. Perangkat yang belum dihitung akan ditandai missing saat sesi disubmit."); return; }
    await runAction(async () => {
      await api.post(`/stocktaking/sessions/${stockSession.id}/counts`, { items });
      await openStockSession(stockSession.id);
    }, "Stock count saved.", loadStockSessions);
  };
  const submitStockSession = async () => {
    if (!stockSession) return;
    const confirmed = window.confirm("Submit sesi stocktake? Perangkat yang belum ditandai ditemukan akan diajukan sebagai missing untuk approval.");
    if (!confirmed) return;
    await runAction(async () => { await api.post(`/stocktaking/sessions/${stockSession.id}/submit`, {}); await openStockSession(stockSession.id); }, "Stocktake submitted.", loadStockSessions);
  };
  const decideStockSession = async (decision) => {
    if (!stockSession) return;
    const body = decision === "reject" ? { reason: window.prompt("Reason for rejection:") || "Perlu pemeriksaan ulang" } : {};
    await runAction(async () => { await api.post(`/stocktaking/sessions/${stockSession.id}/${decision}`, body); await openStockSession(stockSession.id); }, `Stocktake updated: ${decision}.`, loadStockSessions);
  };
  const recordUnexpected = async (event) => {
    event.preventDefault();
    if (!stockSession) return;
    await runAction(async () => {
      await api.post(`/stocktaking/sessions/${stockSession.id}/unexpected`, { ...unexpectedForm, countedLocationId: Number(unexpectedForm.countedLocationId) });
      setUnexpectedForm({ identifierType: "SERIAL_NUMBER", identifier: "", brand: "", model: "", countedLocationId: "", notes: "" });
      setModal(""); await openStockSession(stockSession.id);
    }, "Unregistered device recorded.", loadStockSessions);
  };

  const selectAccessUser = async (userId) => {
    setSelectedUser(userId); setSelectedRoleCodes([]);
    if (!userId) return;
    try { const { data } = await api.get(`/access/users/${userId}/roles`); setSelectedRoleCodes((data.data.roles || []).filter((role) => role.assignment_status === "active").map((role) => role.role_code)); }
    catch (err) { fail(err, "Could not load user roles."); }
  };
  const saveAccessRoles = async () => {
    if (!selectedUser) return;
    await runAction(async () => { await api.put(`/access/users/${selectedUser}/roles`, { roleCodes: selectedRoleCodes }); }, "User roles updated.", async () => { await Promise.all([loadAccess(), selectAccessUser(selectedUser)]); });
  };

  const visibleTabs = tabs;
  const metricSets = {
    suppliers: [
      { label: "Suppliers in view", value: suppliers.length, note: "Records matching the current search", icon: Building2 },
      { label: "Active relationships", value: suppliers.filter((row) => row.status === "active").length, note: "Suppliers currently active", icon: CheckCircle2 },
      { label: "Linked purchase orders", value: suppliers.reduce((sum, row) => sum + Number(row.purchase_order_count || 0), 0), note: "Orders linked to these suppliers", icon: FileText },
    ],
    requisitions: [
      { label: "Requests in view", value: requisitions.length, note: "Internal purchase requests", icon: ClipboardList },
      { label: "Awaiting approval", value: requisitions.filter((row) => row.status === "pending_approval").length, note: "Require an approval decision", icon: Activity },
      { label: "Draft requests", value: requisitions.filter((row) => row.status === "draft").length, note: "Not yet submitted", icon: FileText },
    ],
    orders: [
      { label: "Purchase orders", value: orders.length, note: "Orders matching the current search", icon: FileText },
      { label: "Awaiting approval", value: orders.filter((row) => row.status === "pending_approval").length, note: "Submitted for review", icon: Activity },
      { label: "Receiving in progress", value: orders.filter((row) => ["approved", "partially_received"].includes(row.status)).length, note: "Approved orders not fully received", icon: Truck },
    ],
    receipts: [
      { label: "Receipt records", value: receipts.length, note: "Goods receipt documents", icon: Truck },
      { label: "Completed receipts", value: receipts.filter((row) => ["received", "completed"].includes(row.status)).length, note: "Recorded into the workflow", icon: CheckCircle2 },
      { label: "Open receipts", value: receipts.filter((row) => ["open", "draft", "pending"].includes(row.status)).length, note: "Still requiring attention", icon: Activity },
    ],
    stocktake: [
      { label: "Stocktake sessions", value: stockSessions.length, note: "Sessions matching the current search", icon: ClipboardCheck },
      { label: "Awaiting approval", value: stockSessions.filter((row) => row.status === "pending_approval").length, note: "Submitted for reconciliation", icon: Activity },
      { label: "Completed sessions", value: stockSessions.filter((row) => row.status === "completed" || row.status === "approved").length, note: "Reviewed and closed", icon: CheckCircle2 },
    ],
    access: [
      { label: "Workspace users", value: accessUsers.length, note: "Accounts matching the current search", icon: UserCog },
      { label: "Available roles", value: roles.length, note: "Role definitions in this workspace", icon: ShieldCheck },
      { label: "Role assignments", value: accessUsers.reduce((sum, row) => sum + Number(row.role_count || row.active_role_count || 0), 0), note: "Assignments reported by user records", icon: CheckCircle2 },
    ],
  };
  const activeMetrics = metricSets[activeTab] || [];
  useEffect(() => {
    if (!visibleTabs.some((tab) => tab.id === activeTab)) {
      setActiveTab(visibleTabs[0]?.id || "suppliers");
    }
  }, [visibleTabs, activeTab]);

  if (!visibleTabs.length) {
    const message = section === "stocktaking"
      ? "Akun ini belum memiliki izin untuk melihat sesi stocktaking."
      : section === "administration"
        ? "Akun ini belum memiliki izin untuk melihat Roles & Access."
        : "Akun ini belum memiliki izin untuk melihat modul Procurement.";
    return <div className="ops-access-notice"><ShieldCheck size={22}/><div><h2>Access not available</h2><p>{message} Hubungi administrator untuk mendapatkan role yang sesuai.</p></div></div>;
  }

  const header = {
    suppliers: ["Supplier Directory", "Manage supplier records, contact details and relationship status."],
    requisitions: ["Purchase Requisitions", "Create and manage internal purchasing requests."],
    orders: ["Purchase Orders", "Manage purchase orders and the goods receiving process."],
    receipts: ["Goods Receipts", "Review goods received into your device inventory."],
    stocktake: ["Stocktaking & Reconciliation", "Count physical devices and submit inventory adjustments for approval."],
    access: ["Roles & Access Control", "Assign workspace permissions based on staff responsibilities."],
  }[activeTab] || ["Business Operations", "Operational management"];

  const sectionEyebrow = section === "stocktaking"
    ? "B-CODE / INVENTORY CONTROL"
    : section === "administration"
      ? "B-CODE / ADMINISTRATION"
      : "B-CODE / PROCUREMENT";

  return <div className="ops-page mx-auto">
    <header className="ops-page-header">
      <div className="ops-title-block">
        <div className="ops-eyebrow"><span className="ops-eyebrow-mark"/><span>{sectionEyebrow.replace("B-CODE / ", "")}</span><span className="ops-eyebrow-divider">/</span><span className="ops-eyebrow-context">Workspace</span></div>
        <h1>{header[0]}</h1>
        <p>{header[1]}</p>
      </div>
      <div className="ops-page-tools">
        <label className="ops-search-control"><Search size={16}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search records" aria-label="Search records"/></label>
        <Button variant="secondary" onClick={reload} disabled={loading}><RefreshCw size={15} className={loading ? "animate-spin" : ""}/><span className="hidden sm:inline">Refresh</span></Button>
      </div>
    </header>

    {notice && <div className="ops-feedback ops-feedback-success"><CheckCircle2 size={17}/>{notice}</div>}
    {error && <div className="ops-feedback ops-feedback-error"><AlertCircle size={17}/>{error}</div>}

    {visibleTabs.length > 1 && <div className="ops-tabbar" role="tablist" aria-label="Procurement sections">
      {visibleTabs.map((tab) => { const Icon = tab.icon; return <button key={tab.id} role="tab" aria-selected={activeTab === tab.id} onClick={() => { setActiveTab(tab.id); setStockSession(null); }} className={cn("ops-tab", activeTab === tab.id && "is-active")}><Icon size={16}/><span>{tab.label}</span></button>; })}
    </div>}

    {activeMetrics.length > 0 && <section className="ops-overview" aria-label="Current module summary">
      <div className="ops-overview-heading"><span>At a glance</span><span className="ops-overview-period">Current result set{search ? " · filtered" : ""}</span></div>
      <div className="ops-metric-grid">{activeMetrics.map((metric) => { const Icon = metric.icon; return <article className="ops-metric" key={metric.label}><span className="ops-metric-icon"><Icon size={17}/></span><div className="ops-metric-copy"><p>{metric.label}</p><strong>{loading ? "—" : new Intl.NumberFormat("en-US").format(Number(metric.value || 0))}</strong><small>{metric.note}</small></div></article>; })}</div>
    </section>}

    {activeTab === "suppliers" && <section className="ops-section">
      <div className="ops-section-heading"><div><span className="ops-section-kicker">DIRECTORY</span><h2>Supplier records</h2><p>Maintain your supplier base and review purchasing relationships.</p></div><div className="ops-section-actions"><span className="ops-result-count">{loading ? "Updating…" : `${suppliers.length} records`}</span>{can("suppliers.create") && <Button onClick={() => openSupplier()}><Plus size={16}/> Add supplier</Button>}</div></div>
      <Table rows={suppliers} columns={[
        { key: "supplier_code", label: "Supplier ID", render: (row) => <span className="ops-code">{row.supplier_code || "—"}</span> },
        { key: "name", label: "Supplier", render: (row) => <div className="ops-supplier-cell"><span className="ops-supplier-monogram">{String(row.name || "S").trim().charAt(0).toUpperCase()}</span><span className="ops-supplier-copy"><strong>{row.name}</strong><small>{row.email || row.phone || "No contact details"}</small></span></div> },
        { key: "city", label: "Location", render: (row) => <span className="ops-secondary-value">{[row.city, row.province].filter(Boolean).join(", ") || "—"}</span> },
        { key: "payment_terms_days", label: "Payment terms", render: (row) => <span className="ops-secondary-value">{row.payment_terms_days ? `${row.payment_terms_days} days` : "On receipt"}</span> },
        { key: "purchase_order_count", label: "Orders", render: (row) => <span className="ops-count-value">{Number(row.purchase_order_count || 0)}</span> },
        { key: "status", label: "Status", render: (row) => <Badge status={row.status}/> },
        { key: "actions", label: "", render: (row) => <div className="ops-row-actions">{can("suppliers.update") && <Button size="sm" variant="secondary" onClick={() => openSupplier(row)}><Pencil size={13}/> Edit</Button>}{can("suppliers.deactivate") && <Button size="sm" variant="ghost" onClick={() => toggleSupplier(row)}>{row.status === "active" ? "Deactivate" : "Activate"}</Button>}</div> },
      ]}/>
    </section>}

    {activeTab === "requisitions" && <section className="ops-section space-y-4">
      <div className="ops-section-heading"><div><span className="ops-section-kicker">REQUEST PIPELINE</span><h2>Purchase requests</h2><p>Internal requests awaiting review or conversion to a purchase order.</p></div>{can("procurement.requisitions.create") && <Button onClick={() => setModal("requisition")}><Plus size={16}/> New request</Button>}</div>
      <Table rows={requisitions} columns={[
        { key: "request_number", label: "Request No.", render: (row) => <span className="font-semibold text-slate-800">{row.request_number}</span> },
        { key: "purpose", label: "Purpose" }, { key: "requested_by_username", label: "Requested by" }, { key: "item_count", label: "Items" }, { key: "needed_by", label: "Needed by", render: (row) => date(row.needed_by) },
        { key: "status", label: "Status", render: (row) => <Badge status={row.status}/> },
        { key: "actions", label: "Actions", render: (row) => <div className="flex flex-wrap gap-1">{row.status === "draft" && can("procurement.requisitions.submit") && <Button size="sm" onClick={() => requisitionAction(row, "submit")}>Submit</Button>}{row.status === "pending_approval" && can("procurement.requisitions.approve") && <><Button size="sm" onClick={() => requisitionAction(row, "approve")}><Check size={13}/> Approve</Button><Button size="sm" variant="danger" onClick={() => requisitionAction(row, "reject")}>Reject</Button></>}</div> },
      ]}/>
    </section>}

    {activeTab === "orders" && <section className="ops-section space-y-4">
      <div className="ops-section-heading"><div><span className="ops-section-kicker">ORDER MANAGEMENT</span><h2>Purchase orders</h2><p>Supplier commitments, approval status and goods receiving.</p></div>{can("procurement.orders.create") && <Button onClick={async () => { await Promise.all([loadSuppliers(), loadRequisitions()]); setModal("purchaseOrder"); }}><Plus size={16}/> Create PO</Button>}</div>
      <Table rows={orders} columns={[
        { key: "po_number", label: "PO Number", render: (row) => <span className="font-semibold text-slate-800">{row.po_number}</span> }, { key: "supplier_name", label: "Supplier" }, { key: "order_date", label: "Order date", render: (row) => date(row.order_date) },
        { key: "item_count", label: "Lines" }, { key: "total_amount", label: "Total", render: (row) => money(row.total_amount, row.currency) }, { key: "status", label: "Status", render: (row) => <Badge status={row.status}/> },
        { key: "actions", label: "Actions", render: (row) => <div className="flex flex-wrap gap-1">{row.status === "draft" && can("procurement.orders.submit") && <Button size="sm" onClick={() => purchaseOrderAction(row, "submit")}>Submit</Button>}{row.status === "pending_approval" && can("procurement.orders.approve") && <><Button size="sm" onClick={() => purchaseOrderAction(row, "approve")}>Approve</Button><Button size="sm" variant="danger" onClick={() => purchaseOrderAction(row, "reject")}>Reject</Button></>}{["approved", "partially_received"].includes(row.status) && can("procurement.receipts.create") && <Button size="sm" onClick={() => openReceipt(row)}><Truck size={13}/> Receive</Button>}{["draft", "pending_approval", "approved"].includes(row.status) && can("procurement.orders.cancel") && <Button size="sm" variant="ghost" onClick={() => purchaseOrderAction(row, "cancel")}>Cancel</Button>}</div> },
      ]}/>
    </section>}

    {activeTab === "receipts" && <section className="ops-section space-y-4"><div className="ops-section-heading"><div><span className="ops-section-kicker">INBOUND LOGISTICS</span><h2>Goods receipt notes</h2><p>Record and review deliveries against approved purchase orders.</p></div></div>
      <Table rows={receipts} columns={[
        { key: "receipt_number", label: "Receipt No.", render: (row) => <span className="font-semibold">{row.receipt_number}</span> }, { key: "po_number", label: "Purchase Order" }, { key: "supplier_name", label: "Supplier" }, { key: "warehouse_name", label: "Warehouse" },
        { key: "received_at", label: "Received", render: (row) => date(row.received_at) }, { key: "total_accepted_qty", label: "Accepted" }, { key: "total_rejected_qty", label: "Rejected" }, { key: "received_by_username", label: "Received by" },
      ]}/>
    </section>}

    {activeTab === "stocktake" && <section className="space-y-4">
      <div className="flex items-center justify-between"><div><h2 className="font-bold text-slate-900">Stocktake Sessions</h2><p className="text-xs text-slate-500">Pencocokan perangkat fisik dengan catatan sistem.</p></div>{can("stocktake.create") && <Button onClick={() => setModal("stocktake")}><Plus size={16}/> New stocktake</Button>}</div>
      <Table rows={stockSessions} columns={[
        { key: "session_code", label: "Session", render: (row) => <button className="font-semibold text-blue-700 hover:underline" onClick={() => openStockSession(row.id)}>{row.session_code}</button> }, { key: "title", label: "Title" }, { key: "warehouse_name", label: "Warehouse" }, { key: "total_items", label: "Expected" }, { key: "counted_items", label: "Counted" }, { key: "missing_items", label: "Missing" }, { key: "unexpected_items", label: "Unexpected" }, { key: "status", label: "Status", render: (row) => <Badge status={row.status}/> },
        { key: "actions", label: "Action", render: (row) => <Button size="sm" variant="secondary" onClick={() => openStockSession(row.id)}><Eye size={13}/> Open</Button> },
      ]}/>
      {stockSession && <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex items-center gap-2"><h3 className="text-lg font-bold text-slate-900">{stockSession.session_code}</h3><Badge status={stockSession.status}/></div><p className="mt-1 text-sm text-slate-500">{stockSession.title} · {stockSession.warehouse_name}</p></div><Button variant="ghost" onClick={() => setStockSession(null)}><X size={15}/> Close detail</Button></div>
        <div className="grid gap-3 sm:grid-cols-3"><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Snapshot items</p><p className="mt-1 text-xl font-bold">{stockSession.items?.length || 0}</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Counted</p><p className="mt-1 text-xl font-bold">{stockSession.items?.filter((item) => item.count_status !== "pending").length || 0}</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Adjustments</p><p className="mt-1 text-xl font-bold">{stockSession.adjustments?.length || 0}</p></div></div>
        {stockSession.status === "open" && <>
          <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="font-bold text-slate-800">Physical device count</h4><Button size="sm" variant="secondary" onClick={() => setModal("unexpected")}><Plus size={13}/> Add unexpected device</Button></div>
          <div className="overflow-x-auto rounded-xl border border-slate-200"><table className="w-full min-w-[800px] text-sm"><thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="px-3 py-3 text-left">Found</th><th className="px-3 py-3 text-left">Device</th><th className="px-3 py-3 text-left">Expected location</th><th className="px-3 py-3 text-left">Counted location</th><th className="px-3 py-3 text-left">Condition</th></tr></thead><tbody className="divide-y divide-slate-100">{(stockSession.items || []).filter((item) => item.device_id).map((item) => { const value = countState[item.device_id] || { found: false, locationId: String(item.expected_location_id || ""), condition: item.expected_condition || "unknown" }; return <tr key={item.id}><td className="px-3 py-3"><input aria-label="Device found" type="checkbox" checked={value.found} onChange={(event) => setCountState((state) => ({ ...state, [item.device_id]: { ...value, found: event.target.checked } }))}/></td><td className="px-3 py-3"><p className="font-semibold">{item.device_code}</p><p className="text-xs text-slate-500">{item.brand} {item.model}</p></td><td className="px-3 py-3 text-xs">{item.expected_location_code || "—"}</td><td className="px-3 py-3"><select disabled={!value.found} value={value.locationId} onChange={(event) => setCountState((state) => ({ ...state, [item.device_id]: { ...value, locationId: event.target.value } }))} className={cn(inputClass, "min-w-40 py-2")}><option value="">Choose location</option>{locations.map((location) => <option key={location.id} value={location.id}>{location.location_code} · {location.name}</option>)}</select></td><td className="px-3 py-3"><select disabled={!value.found} value={value.condition} onChange={(event) => setCountState((state) => ({ ...state, [item.device_id]: { ...value, condition: event.target.value } }))} className={cn(inputClass, "min-w-32 py-2")}><option value="new">New</option><option value="like_new">Like new</option><option value="good">Good</option><option value="fair">Fair</option><option value="damaged">Damaged</option><option value="unknown">Unknown</option></select></td></tr>; })}</tbody></table></div>
          <div className="flex flex-wrap justify-end gap-2"><Button variant="secondary" onClick={saveCounts} disabled={busy}><Save size={14}/> Save counts</Button><Button onClick={submitStockSession} disabled={busy}><CheckCircle2 size={14}/> Submit stocktake</Button></div>
        </>}
        {stockSession.status === "pending_approval" && can("stocktake.approve") && <div className="flex justify-end gap-2"><Button variant="danger" onClick={() => decideStockSession("reject")} disabled={busy}><Ban size={14}/> Reject adjustments</Button><Button onClick={() => decideStockSession("approve")} disabled={busy}><Check size={14}/> Approve & apply</Button></div>}
        {stockSession.adjustments?.length > 0 && <div><h4 className="mb-2 font-bold text-slate-800">Adjustment review</h4><Table rows={stockSession.adjustments} columns={[{ key: "adjustment_code", label: "Code" }, { key: "adjustment_type", label: "Type" }, { key: "reason", label: "Reason" }, { key: "status", label: "Status", render: (row) => <Badge status={row.status}/> }]}/></div>}
      </div>}
    </section>}

    {activeTab === "access" && <section className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
      <div className="space-y-3"><div><h2 className="font-bold text-slate-900">Application roles</h2><p className="text-xs text-slate-500">Role menentukan izin operasional yang dapat digunakan staf.</p></div><div className="grid gap-3 sm:grid-cols-2">{roles.map((role) => <div key={role.id} className="rounded-2xl border border-slate-200 bg-white p-4"><div className="flex items-start justify-between gap-2"><div><p className="font-bold text-slate-800">{role.role_name}</p><p className="mt-1 font-mono text-[11px] text-blue-600">{role.role_code}</p></div><Badge status={role.status}/></div><p className="mt-2 min-h-10 text-xs leading-5 text-slate-500">{role.description || "No description"}</p><p className="mt-3 text-xs font-semibold text-slate-600">{role.assigned_users} assigned users</p></div>)}</div></div>
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5"><div className="flex items-center gap-2"><UserCog className="text-blue-600"/><div><h2 className="font-bold text-slate-900">Assign user roles</h2><p className="text-xs text-slate-500">Pilih satu pengguna dan tetapkan role.</p></div></div>
        <Field label="User"><select value={selectedUser} onChange={(event) => selectAccessUser(event.target.value)} className={inputClass}><option value="">Select user</option>{accessUsers.map((item) => <option key={item.id} value={item.id}>{item.username} · {item.email} {item.legacy_role === "admin" ? "(Legacy admin)" : ""}</option>)}</select></Field>
        {selectedUser && <><div className="space-y-2">{roles.filter((role) => role.status === "active").map((role) => <label key={role.role_code} className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-100 p-3 hover:bg-slate-50"><input type="checkbox" className="mt-1" checked={selectedRoleCodes.includes(role.role_code)} onChange={(event) => setSelectedRoleCodes((list) => event.target.checked ? [...list, role.role_code] : list.filter((code) => code !== role.role_code))}/><span><span className="block text-sm font-semibold text-slate-800">{role.role_name}</span><span className="block text-xs text-slate-500">{role.description}</span></span></label>)}</div><Button onClick={saveAccessRoles} disabled={busy || !can("rbac.roles.manage")}><Save size={15}/> Save role assignment</Button>{!can("rbac.roles.manage") && <p className="text-xs text-amber-700">Akun ini memiliki akses lihat role, tetapi tidak memiliki permission untuk mengubah penugasan.</p>}</>}
      </div>
    </section>}

    {loading && <div className="fixed bottom-5 right-5 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-xl"><LoaderCircle size={16} className="animate-spin"/> Loading data...</div>}

    {modal === "supplier" && <Modal title={editingSupplier ? "Edit supplier" : "Add supplier"} subtitle="Data supplier digunakan pada purchase order dan goods receiving." onClose={() => setModal("")}>
      <form onSubmit={submitSupplier} className="grid gap-4 sm:grid-cols-2"><Field label="Supplier code"><input required maxLength={40} value={supplierForm.supplierCode} onChange={(e) => setSupplierForm({ ...supplierForm, supplierCode: e.target.value.toUpperCase() })} className={inputClass} placeholder="SUP-001"/></Field><Field label="Supplier name"><input required maxLength={160} value={supplierForm.name} onChange={(e) => setSupplierForm({ ...supplierForm, name: e.target.value })} className={inputClass}/></Field><Field label="Contact person"><input value={supplierForm.contactPerson} onChange={(e) => setSupplierForm({ ...supplierForm, contactPerson: e.target.value })} className={inputClass}/></Field><Field label="Email"><input type="email" value={supplierForm.email} onChange={(e) => setSupplierForm({ ...supplierForm, email: e.target.value })} className={inputClass}/></Field><Field label="Phone"><input value={supplierForm.phone} onChange={(e) => setSupplierForm({ ...supplierForm, phone: e.target.value })} className={inputClass}/></Field><Field label="City"><input value={supplierForm.city} onChange={(e) => setSupplierForm({ ...supplierForm, city: e.target.value })} className={inputClass}/></Field><Field label="Province"><input value={supplierForm.province} onChange={(e) => setSupplierForm({ ...supplierForm, province: e.target.value })} className={inputClass}/></Field><Field label="Payment terms (days)"><input type="number" min="0" max="365" value={supplierForm.paymentTermsDays} onChange={(e) => setSupplierForm({ ...supplierForm, paymentTermsDays: Number(e.target.value) })} className={inputClass}/></Field><div className="sm:col-span-2"><Field label="Notes"><textarea rows="3" value={supplierForm.notes} onChange={(e) => setSupplierForm({ ...supplierForm, notes: e.target.value })} className={inputClass}/></Field></div><div className="flex justify-end gap-2 sm:col-span-2"><Button variant="secondary" onClick={() => setModal("")}>Cancel</Button><Button type="submit" disabled={busy}><Save size={15}/> Save supplier</Button></div></form>
    </Modal>}

    {modal === "requisition" && <Modal title="Create purchase request" subtitle="Buat permintaan internal sebelum pembelian disetujui." onClose={() => setModal("")}>
      <form onSubmit={submitRequisition} className="grid gap-4 sm:grid-cols-2"><div className="sm:col-span-2"><Field label="Purpose"><input value={reqForm.purpose} onChange={(e) => setReqForm({ ...reqForm, purpose: e.target.value })} className={inputClass} placeholder="Restock smartphone inventory"/></Field></div><Field label="Brand"><input required value={reqForm.brand} onChange={(e) => setReqForm({ ...reqForm, brand: e.target.value })} className={inputClass}/></Field><Field label="Model"><input required value={reqForm.model} onChange={(e) => setReqForm({ ...reqForm, model: e.target.value })} className={inputClass}/></Field><Field label="Variant"><input value={reqForm.variant} onChange={(e) => setReqForm({ ...reqForm, variant: e.target.value })} className={inputClass}/></Field><Field label="Quantity"><input type="number" min="1" required value={reqForm.requestedQty} onChange={(e) => setReqForm({ ...reqForm, requestedQty: e.target.value })} className={inputClass}/></Field><Field label="Estimated unit cost"><input type="number" min="0" required value={reqForm.estimatedUnitCost} onChange={(e) => setReqForm({ ...reqForm, estimatedUnitCost: e.target.value })} className={inputClass}/></Field><Field label="Needed by"><input type="date" value={reqForm.neededBy} onChange={(e) => setReqForm({ ...reqForm, neededBy: e.target.value })} className={inputClass}/></Field><div className="sm:col-span-2"><Field label="Notes"><textarea rows="2" value={reqForm.notes} onChange={(e) => setReqForm({ ...reqForm, notes: e.target.value })} className={inputClass}/></Field></div><div className="flex justify-end gap-2 sm:col-span-2"><Button variant="secondary" onClick={() => setModal("")}>Cancel</Button><Button type="submit" disabled={busy}><Save size={15}/> Save request</Button></div></form>
    </Modal>}

    {modal === "purchaseOrder" && <Modal title="Create purchase order" subtitle="Buat PO langsung dengan satu baris produk. Untuk multi-line PO gunakan API atau perluasan form selanjutnya." onClose={() => setModal("")}>
      <form onSubmit={submitPurchaseOrder} className="grid gap-4 sm:grid-cols-2"><div className="sm:col-span-2"><Field label="Supplier"><select required value={poForm.supplierId} onChange={(e) => setPoForm({ ...poForm, supplierId: e.target.value })} className={inputClass}><option value="">Select active supplier</option>{suppliers.filter((item) => item.status === "active").map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.supplier_code} · {supplier.name}</option>)}</select></Field></div><div className="sm:col-span-2"><Field label="Source purchase request (optional)"><select value={poForm.requisitionId} onChange={(e) => setPoForm({ ...poForm, requisitionId: e.target.value })} className={inputClass}><option value="">Create direct purchase order</option>{requisitions.filter((item) => item.status === "approved").map((item) => <option key={item.id} value={item.id}>{item.request_number} · {item.purpose || "Approved request"}</option>)}</select></Field><p className="mt-1 text-[11px] text-slate-400">If selected, PO lines are copied from the approved request.</p></div><Field label="Order date"><input type="date" required value={poForm.orderDate} onChange={(e) => setPoForm({ ...poForm, orderDate: e.target.value })} className={inputClass}/></Field><Field label="Expected date"><input type="date" value={poForm.expectedDate} onChange={(e) => setPoForm({ ...poForm, expectedDate: e.target.value })} className={inputClass}/></Field>{poForm.requisitionId ? <Field label="Default unit cost (optional)"><input type="number" min="0" value={poForm.defaultUnitCost} onChange={(e) => setPoForm({ ...poForm, defaultUnitCost: e.target.value })} className={inputClass} placeholder="Uses estimated request cost"/></Field> : <><Field label="Brand"><input required value={poForm.brand} onChange={(e) => setPoForm({ ...poForm, brand: e.target.value })} className={inputClass}/></Field><Field label="Model"><input required value={poForm.model} onChange={(e) => setPoForm({ ...poForm, model: e.target.value })} className={inputClass}/></Field><Field label="Variant"><input value={poForm.variant} onChange={(e) => setPoForm({ ...poForm, variant: e.target.value })} className={inputClass}/></Field><Field label="Quantity"><input type="number" min="1" required value={poForm.orderedQty} onChange={(e) => setPoForm({ ...poForm, orderedQty: e.target.value })} className={inputClass}/></Field><Field label="Unit cost"><input type="number" min="0" required value={poForm.unitCost} onChange={(e) => setPoForm({ ...poForm, unitCost: e.target.value })} className={inputClass}/></Field></>}<Field label="Additional PO cost"><input type="number" min="0" value={poForm.additionalCost} onChange={(e) => setPoForm({ ...poForm, additionalCost: e.target.value })} className={inputClass}/></Field><div className="sm:col-span-2"><Field label="Notes"><textarea rows="2" value={poForm.notes} onChange={(e) => setPoForm({ ...poForm, notes: e.target.value })} className={inputClass}/></Field></div><div className="flex justify-end gap-2 sm:col-span-2"><Button variant="secondary" onClick={() => setModal("")}>Cancel</Button><Button type="submit" disabled={busy || !suppliers.some((item) => item.id === Number(poForm.supplierId) && item.status === "active") || (!poForm.requisitionId && (!poForm.brand.trim() || !poForm.model.trim()))}><Save size={15}/> Save draft PO</Button></div></form>
    </Modal>}

    {modal === "receipt" && selectedPo && <Modal wide title={`Receive goods · ${selectedPo.po_number}`} subtitle="Tentukan jumlah diterima/ditolak dan satu identifier aktual untuk setiap unit yang diterima." onClose={() => setModal("")}>
      <form onSubmit={submitReceipt} className="space-y-4"><Field label="Receiving warehouse"><select required value={receiptForm.warehouseId} onChange={(e) => loadReceiptLocations(e.target.value)} className={inputClass}><option value="">Select warehouse</option>{warehouses.filter((item) => item.status === "active").map((warehouse) => <option key={warehouse.id} value={warehouse.id}>{warehouse.warehouse_code} · {warehouse.name}</option>)}</select></Field><Field label="Supplier delivery reference"><input value={receiptForm.reference} onChange={(e) => setReceiptForm({ ...receiptForm, reference: e.target.value })} className={inputClass} placeholder="Delivery note / surat jalan"/></Field>
        {(selectedPo.items || []).map((item) => { const line = receiptForm.lines[item.id] || {}; return <div key={item.id} className="rounded-xl border border-slate-200 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-semibold">{item.brand} {item.model} {item.variant}</p><p className="text-xs text-slate-500">Ordered {item.ordered_qty} · Received {item.received_qty} · Remaining {Number(item.ordered_qty) - Number(item.received_qty)}</p></div><Badge status={Number(item.received_qty) >= Number(item.ordered_qty) ? "received" : "open"}/></div><div className="mt-3 grid gap-3 sm:grid-cols-3"><Field label="Accepted qty"><input type="number" min="0" max={Number(item.ordered_qty) - Number(item.received_qty)} value={line.acceptedQty ?? 0} onChange={(e) => updateReceiptLine(item.id, { acceptedQty: e.target.value })} className={inputClass}/></Field><Field label="Rejected qty"><input type="number" min="0" max={Number(item.ordered_qty) - Number(item.received_qty)} value={line.rejectedQty ?? 0} onChange={(e) => updateReceiptLine(item.id, { rejectedQty: e.target.value })} className={inputClass}/></Field><Field label="Storage location"><select required value={line.locationId || ""} onChange={(e) => updateReceiptLine(item.id, { locationId: e.target.value })} className={inputClass}><option value="">Select location</option>{locations.map((location) => <option key={location.id} value={location.id}>{location.location_code} · {location.name}</option>)}</select></Field></div><div className="mt-3 grid gap-3 sm:grid-cols-2"><Field label="Identifier type"><select value={line.identifierType || "SERIAL_NUMBER"} onChange={(e) => updateReceiptLine(item.id, { identifierType: e.target.value })} className={inputClass}><option value="SERIAL_NUMBER">Serial Number</option><option value="IMEI_1">IMEI 1</option><option value="IMEI_2">IMEI 2</option></select></Field><Field label="Identifiers per accepted unit" hint="Enter one identifier per line. The number of lines must match the accepted quantity."><textarea rows="3" value={line.identifiersText || ""} onChange={(e) => updateReceiptLine(item.id, { identifiersText: e.target.value })} className={inputClass} placeholder="SN-DEVICE-001&#10;SN-DEVICE-002"/></Field></div>{Number(line.rejectedQty || 0) > 0 && <Field label="Rejection reason"><input value={line.rejectionReason || ""} onChange={(e) => updateReceiptLine(item.id, { rejectionReason: e.target.value })} className={inputClass}/></Field>}</div>; })}
        <div className="grid gap-3 sm:grid-cols-2"><Field label={`Additional landed cost (${selectedPo.currency})`} hint="Will be allocated across accepted units by quantity."><input type="number" min="0" value={receiptForm.chargesAmount || 0} onChange={(e) => setReceiptForm({ ...receiptForm, chargesAmount: e.target.value })} className={inputClass}/></Field><Field label="Notes"><textarea rows="2" value={receiptForm.notes} onChange={(e) => setReceiptForm({ ...receiptForm, notes: e.target.value })} className={inputClass}/></Field></div><div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setModal("")}>Cancel</Button><Button type="submit" disabled={busy || !locations.length}><Truck size={15}/> Confirm receiving</Button></div></form>
    </Modal>}

    {modal === "stocktake" && <Modal title="Create stocktake session" subtitle="Snapshot mencatat perangkat yang tercatat pada gudang saat sesi dimulai." onClose={() => setModal("")}>
      <form onSubmit={createStockSession} className="space-y-4"><Field label="Warehouse"><select required value={stockForm.warehouseId} onChange={(e) => { setStockForm({ ...stockForm, warehouseId: e.target.value }); api.get(`/inventory/warehouses/${e.target.value}/locations`).then(({ data }) => setLocations(data.data || [])).catch((err) => fail(err, "Could not load locations.")); }} className={inputClass}><option value="">Select warehouse</option>{warehouses.filter((item) => item.status === "active").map((item) => <option key={item.id} value={item.id}>{item.warehouse_code} · {item.name}</option>)}</select></Field><Field label="Session title"><input required value={stockForm.title} onChange={(e) => setStockForm({ ...stockForm, title: e.target.value })} className={inputClass} placeholder="Monthly stocktake December 2026"/></Field><Field label="Notes"><textarea rows="3" value={stockForm.notes} onChange={(e) => setStockForm({ ...stockForm, notes: e.target.value })} className={inputClass}/></Field><div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setModal("")}>Cancel</Button><Button type="submit" disabled={busy}><ClipboardCheck size={15}/> Create session</Button></div></form>
    </Modal>}

    {modal === "unexpected" && stockSession && <Modal title="Record unexpected device" subtitle="Gunakan data identifier dari perangkat fisik dan catat sebagai temuan untuk ditinjau." onClose={() => setModal("")}>
      <form onSubmit={recordUnexpected} className="space-y-3"><Field label="Identifier type"><select value={unexpectedForm.identifierType} onChange={(e) => setUnexpectedForm({ ...unexpectedForm, identifierType: e.target.value })} className={inputClass}><option value="SERIAL_NUMBER">Serial Number</option><option value="IMEI_1">IMEI 1</option><option value="IMEI_2">IMEI 2</option><option value="EID">EID</option><option value="MEID">MEID</option></select></Field><Field label="Identifier"><input required value={unexpectedForm.identifier} onChange={(e) => setUnexpectedForm({ ...unexpectedForm, identifier: e.target.value })} className={inputClass}/></Field><div className="grid grid-cols-2 gap-3"><Field label="Brand"><input required value={unexpectedForm.brand} onChange={(e) => setUnexpectedForm({ ...unexpectedForm, brand: e.target.value })} className={inputClass}/></Field><Field label="Model"><input required value={unexpectedForm.model} onChange={(e) => setUnexpectedForm({ ...unexpectedForm, model: e.target.value })} className={inputClass}/></Field></div><Field label="Counted location"><select required value={unexpectedForm.countedLocationId} onChange={(e) => setUnexpectedForm({ ...unexpectedForm, countedLocationId: e.target.value })} className={inputClass}><option value="">Select location</option>{locations.map((location) => <option key={location.id} value={location.id}>{location.location_code} · {location.name}</option>)}</select></Field><Field label="Notes"><textarea rows="2" value={unexpectedForm.notes} onChange={(e) => setUnexpectedForm({ ...unexpectedForm, notes: e.target.value })} className={inputClass}/></Field><div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setModal("")}>Cancel</Button><Button type="submit" disabled={busy}>Save finding</Button></div></form>
    </Modal>}
  </div>;
}
