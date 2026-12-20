import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle, Archive, ArrowDownUp, Building2, Check, ChevronLeft, ChevronRight,
  CirclePlus, Download, Eye, FileSpreadsheet, HardDrive, Loader2, MapPin,
  Package, Pencil, RefreshCw, Search, Trash2, Upload, Warehouse, X,
} from "lucide-react";
import api, { getApiError } from "../lib/api";

const STATUS_LABELS = {
  received: "Received", in_stock: "In stock", reserved: "Reserved", sold: "Sold",
  under_repair: "Under repair", returned: "Returned", retired: "Retired", missing: "Missing",
};
const CONDITION_LABELS = { new: "New", like_new: "Like new", good: "Good", fair: "Fair", damaged: "Damaged", unknown: "Unknown" };
const MOVEMENT_LABELS = {
  transfer: "Location transfer", status_change: "Status change", reserved: "Reserved", sold: "Sold",
  returned: "Returned", repair_sent: "Sent to repair", repair_completed: "Repair completed", adjustment: "Adjustment",
};
const STATUS_STYLES = {
  received: "bg-sky-50 text-sky-700 ring-sky-200", in_stock: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  reserved: "bg-amber-50 text-amber-700 ring-amber-200", sold: "bg-violet-50 text-violet-700 ring-violet-200",
  under_repair: "bg-orange-50 text-orange-700 ring-orange-200", returned: "bg-cyan-50 text-cyan-700 ring-cyan-200",
  retired: "bg-slate-100 text-slate-600 ring-slate-200", missing: "bg-rose-50 text-rose-700 ring-rose-200",
};

const initialDeviceForm = {
  deviceCode: "", brand: "", model: "", variant: "", color: "", storageCapacityGb: "",
  condition: "new", status: "received", currentLocationId: "", supplierName: "",
  purchaseReference: "", purchaseDate: "", purchaseCost: "", currency: "IDR", notes: "",
  isTestData: false, imei1: "", imei2: "", eid: "", serialNumber: "", meid: "",
};

function cx(...classes) { return classes.filter(Boolean).join(" "); }
function dateValue(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
}
function money(value, currency = "IDR") {
  if (value === null || value === undefined || value === "") return "—";
  return new Intl.NumberFormat("id-ID", { style: "currency", currency, maximumFractionDigits: 0 }).format(Number(value) || 0);
}
function masked(value) {
  const text = String(value || "");
  if (!text) return "—";
  if (text.length <= 4) return "•".repeat(text.length);
  return `${"•".repeat(Math.min(text.length - 4, 10))}${text.slice(-4)}`;
}

function Button({ children, onClick, variant = "primary", disabled = false, type = "button", className = "" }) {
  const variants = {
    primary: "bg-blue-600 text-white hover:bg-blue-700 shadow-sm shadow-blue-600/20",
    secondary: "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
    soft: "bg-blue-50 text-blue-700 hover:bg-blue-100",
    danger: "bg-rose-50 text-rose-700 hover:bg-rose-100",
    dark: "bg-slate-900 text-white hover:bg-slate-800",
  };
  return <button type={type} disabled={disabled} onClick={onClick} className={cx("inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50", variants[variant], className)}>{children}</button>;
}

function Panel({ children, className = "" }) {
  return <section className={cx("rounded-2xl border border-slate-200 bg-white shadow-sm", className)}>{children}</section>;
}

function Modal({ title, subtitle, onClose, children, width = "max-w-2xl" }) {
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className={cx("my-6 w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl", width)}>
        <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
          <div><h2 className="text-lg font-bold text-slate-900">{title}</h2>{subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}</div>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X size={18} /></button>
        </div>
        <div className="max-h-[75vh] overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, placeholder = "", type = "text", required = false, children, hint, min, step, disabled = false }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold text-slate-600">{label}{required && <span className="ml-1 text-rose-500">*</span>}</span>
      {children || <input type={type} min={min} step={step} required={required} disabled={disabled} value={value ?? ""} onChange={onChange} placeholder={placeholder} className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-50 disabled:bg-slate-50" />}
      {hint && <span className="block text-[11px] text-slate-400">{hint}</span>}
    </label>
  );
}

function SelectField({ label, value, onChange, options, required = false, hint }) {
  return (
    <Field label={label} required={required} hint={hint}>
      <select value={value ?? ""} onChange={onChange} required={required} className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-50">
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </Field>
  );
}

function StatusBadge({ status }) {
  const label = STATUS_LABELS[status] || status || "Unknown";
  return <span className={cx("inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset", STATUS_STYLES[status] || "bg-slate-100 text-slate-600 ring-slate-200")}>{label}</span>;
}

function EmptyState({ icon: Icon = Package, title, description, action }) {
  return <div className="flex flex-col items-center justify-center px-6 py-14 text-center"><span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500"><Icon size={22} /></span><h3 className="font-semibold text-slate-800">{title}</h3><p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>{action && <div className="mt-4">{action}</div>}</div>;
}

function DeviceForm({ initial, locations, onSubmit, onCancel, saving, edit = false }) {
  const [form, setForm] = useState(initial || initialDeviceForm);
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const submit = (event) => {
    event.preventDefault();
    const identifiers = [
      ["IMEI_1", form.imei1], ["IMEI_2", form.imei2], ["EID", form.eid],
      ["SERIAL_NUMBER", form.serialNumber], ["MEID", form.meid],
    ].filter(([, value]) => String(value || "").trim()).map(([type, value], index) => ({
      type, value: String(value).trim(), origin: form.isTestData ? "synthetic_test" : "user_entered", isPrimary: index === 0,
    }));
    const payload = {
      ...form,
      storageCapacityGb: form.storageCapacityGb ? Number(form.storageCapacityGb) : null,
      currentLocationId: form.currentLocationId ? Number(form.currentLocationId) : null,
      purchaseCost: form.purchaseCost === "" ? null : Number(form.purchaseCost),
      identifiers,
    };
    delete payload.imei1; delete payload.imei2; delete payload.eid; delete payload.serialNumber; delete payload.meid;
    if (edit) delete payload.identifiers;
    onSubmit(payload);
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">Device information</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Device code" value={form.deviceCode} onChange={(e) => update("deviceCode", e.target.value)} placeholder="Auto-generated when blank" disabled={edit} hint={edit ? "Device code cannot be changed." : "Format custom code: DEV-..."} />
          <Field label="Brand" value={form.brand} onChange={(e) => update("brand", e.target.value)} placeholder="e.g. Apple" required />
          <Field label="Model" value={form.model} onChange={(e) => update("model", e.target.value)} placeholder="e.g. iPhone 15 Pro" required />
          <Field label="Variant" value={form.variant} onChange={(e) => update("variant", e.target.value)} placeholder="e.g. 256GB" />
          <Field label="Color" value={form.color} onChange={(e) => update("color", e.target.value)} placeholder="e.g. Natural Titanium" />
          <Field label="Storage capacity (GB)" type="number" min="1" value={form.storageCapacityGb} onChange={(e) => update("storageCapacityGb", e.target.value)} placeholder="256" />
          <SelectField label="Condition" value={form.condition} onChange={(e) => update("condition", e.target.value)} options={Object.entries(CONDITION_LABELS).map(([value, label]) => ({ value, label }))} />
          {!edit && <SelectField label="Initial status" value={form.status} onChange={(e) => update("status", e.target.value)} options={[{ value: "received", label: "Received" }, { value: "in_stock", label: "In stock" }]} />}
          {!edit && <SelectField label="Storage location" value={form.currentLocationId} onChange={(e) => update("currentLocationId", e.target.value)} options={[{ value: "", label: "No location assigned" }, ...locations.filter((item) => item.status === "active").map((item) => ({ value: String(item.id), label: `${item.warehouse_name || item.warehouseName || item.warehouse_code || "Warehouse"} · ${item.location_code} — ${item.name}` }))]} />}
        </div>
      </div>

      {!edit && <div>
        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">Device identifiers</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="IMEI 1" value={form.imei1} onChange={(e) => update("imei1", e.target.value)} placeholder="15-digit IMEI" />
          <Field label="IMEI 2" value={form.imei2} onChange={(e) => update("imei2", e.target.value)} placeholder="Optional" />
          <Field label="EID" value={form.eid} onChange={(e) => update("eid", e.target.value)} placeholder="32-digit EID" />
          <Field label="Serial number" value={form.serialNumber} onChange={(e) => update("serialNumber", e.target.value)} placeholder="Serial number" />
          <Field label="MEID" value={form.meid} onChange={(e) => update("meid", e.target.value)} placeholder="Optional" />
        </div>
        <label className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
          <input type="checkbox" checked={form.isTestData} onChange={(e) => update("isTestData", e.target.checked)} className="mt-0.5 rounded border-amber-300" />
          <span><strong>Mark as synthetic test data.</strong> Use this only for clearly fictional/demo identifiers. Format checks do not verify registration or ownership.</span>
        </label>
      </div>}

      <div>
        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">Procurement details</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Supplier" value={form.supplierName} onChange={(e) => update("supplierName", e.target.value)} placeholder="Supplier name" />
          <Field label="Purchase reference" value={form.purchaseReference} onChange={(e) => update("purchaseReference", e.target.value)} placeholder="PO / invoice number" />
          <Field label="Purchase date" type="date" value={form.purchaseDate} onChange={(e) => update("purchaseDate", e.target.value)} />
          <Field label="Purchase cost" type="number" min="0" step="0.01" value={form.purchaseCost} onChange={(e) => update("purchaseCost", e.target.value)} placeholder="0" />
          <SelectField label="Currency" value={form.currency} onChange={(e) => update("currency", e.target.value)} options={[{ value: "IDR", label: "IDR — Indonesian Rupiah" }, { value: "USD", label: "USD — US Dollar" }, { value: "SGD", label: "SGD — Singapore Dollar" }]} />
          <div className="sm:col-span-2"><Field label="Notes" value={form.notes} onChange={(e) => update("notes", e.target.value)} placeholder="Additional notes" /></div>
        </div>
      </div>

      {form.status === "in_stock" && !form.currentLocationId && !edit && <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">Perangkat dengan status In stock wajib mempunyai lokasi aktif.</p>}
      <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={saving || (!edit && form.status === "in_stock" && !form.currentLocationId)}>{saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}{edit ? "Save changes" : "Register device"}</Button>
      </div>
    </form>
  );
}

function MovementForm({ device, locations, onSubmit, onCancel, saving }) {
  const [movementType, setMovementType] = useState("transfer");
  const [toLocationId, setToLocationId] = useState("");
  const [toStatus, setToStatus] = useState("in_stock");
  const [referenceNo, setReferenceNo] = useState("");
  const [notes, setNotes] = useState("");
  const [saleDate, setSaleDate] = useState(new Date().toISOString().slice(0, 10));
  const [salePrice, setSalePrice] = useState("");
  const [currency, setCurrency] = useState("IDR");
  const submit = (event) => {
    event.preventDefault();
    const payload = { movementType, referenceNo, notes };
    if (toLocationId) payload.toLocationId = Number(toLocationId);
    if (["status_change", "adjustment"].includes(movementType)) payload.toStatus = toStatus;
    if (movementType === "sold") Object.assign(payload, { saleDate, salePrice: salePrice === "" ? null : Number(salePrice), currency });
    onSubmit(payload);
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="rounded-xl bg-slate-50 p-3"><p className="text-sm font-semibold text-slate-800">{device.device_code}</p><p className="text-xs text-slate-500">{device.brand} {device.model} · Current status: {STATUS_LABELS[device.status] || device.status}</p></div>
      <SelectField label="Movement type" value={movementType} onChange={(e) => { setMovementType(e.target.value); setToLocationId(""); }} options={[
        { value: "transfer", label: "Transfer location" }, { value: "reserved", label: "Reserve device" },
        { value: "sold", label: "Mark as sold" }, { value: "returned", label: "Record return" },
        { value: "repair_sent", label: "Send to repair" }, { value: "repair_completed", label: "Complete repair" },
        { value: "status_change", label: "General status change" }, { value: "adjustment", label: "Inventory adjustment" },
      ]} />
      {(["transfer", "returned", "repair_sent", "repair_completed"].includes(movementType) || (["status_change", "adjustment"].includes(movementType) && !["missing", "retired"].includes(toStatus))) && <SelectField label={movementType === "transfer" || movementType === "returned" ? "Destination location" : "Location (optional when allowed)"} value={toLocationId} onChange={(e) => setToLocationId(e.target.value)} options={[{ value: "", label: "Keep current / no destination" }, ...locations.filter((item) => item.status === "active").map((item) => ({ value: String(item.id), label: `${item.warehouse_name || item.warehouse_code || "Warehouse"} · ${item.location_code} — ${item.name}` }))]} />}
      {movementType === "transfer" && <p className="text-xs text-slate-500">Transfer hanya mengubah lokasi. Status perangkat akan dipertahankan.</p>}
      {["status_change", "adjustment"].includes(movementType) && <SelectField label="Target status" value={toStatus} onChange={(e) => { setToStatus(e.target.value); if (["missing", "retired"].includes(e.target.value)) setToLocationId(""); }} options={[
        { value: "in_stock", label: "In stock" }, { value: "missing", label: "Missing" }, { value: "retired", label: "Retired" },
      ]} />}
      {movementType === "sold" && <div className="grid gap-3 sm:grid-cols-2"><Field label="Sale date" type="date" value={saleDate} onChange={(e) => setSaleDate(e.target.value)} /><Field label="Sale price" type="number" min="0" step="0.01" value={salePrice} onChange={(e) => setSalePrice(e.target.value)} placeholder="0" /><SelectField label="Currency" value={currency} onChange={(e) => setCurrency(e.target.value)} options={[{ value: "IDR", label: "IDR" }, { value: "USD", label: "USD" }, { value: "SGD", label: "SGD" }]} /></div>}
      <Field label="Reference number" value={referenceNo} onChange={(e) => setReferenceNo(e.target.value)} placeholder="Transfer / invoice reference" />
      <Field label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Reason or additional notes" />
      <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end"><Button variant="secondary" onClick={onCancel}>Cancel</Button><Button type="submit" disabled={saving || (["transfer", "returned"].includes(movementType) && !toLocationId) || (["status_change", "adjustment"].includes(movementType) && toStatus === "in_stock" && !toLocationId)}>{saving ? <Loader2 size={16} className="animate-spin" /> : <ArrowDownUp size={16} />}Record movement</Button></div>
    </form>
  );
}

export default function InventoryManagement() {
  const [activeTab, setActiveTab] = useState("devices");
  const [devices, setDevices] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [locations, setLocations] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 0 });
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [warehouseFilter, setWarehouseFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);
  const [modal, setModal] = useState(null);
  const [importHistory, setImportHistory] = useState([]);
  const [currentBatch, setCurrentBatch] = useState(null);
  const [importRows, setImportRows] = useState([]);
  const [importBusy, setImportBusy] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);

  const showNotice = useCallback((type, message) => {
    setNotice({ type, message });
    window.setTimeout(() => setNotice(null), 5000);
  }, []);

  const loadDevices = useCallback(async (nextPage = 1) => {
    setLoading(true);
    try {
      const response = await api.get("/inventory/devices", { params: { page: nextPage, limit: pagination.limit, search: search || undefined, status: statusFilter || undefined, warehouseId: warehouseFilter || undefined } });
      setDevices(response.data.data || []);
      setPagination(response.data.pagination || { page: nextPage, limit: 10, total: 0, totalPages: 0 });
    } catch (error) { showNotice("error", getApiError(error, "Could not load inventory.")); }
    finally { setLoading(false); }
  }, [pagination.limit, search, statusFilter, warehouseFilter, showNotice]);

  const loadWarehouses = useCallback(async () => {
    try {
      const response = await api.get("/inventory/warehouses");
      const items = response.data.data || [];
      setWarehouses(items);
      const locationResults = await Promise.all(items.map(async (warehouse) => {
        try {
          const result = await api.get(`/inventory/warehouses/${warehouse.id}/locations`);
          return (result.data.data || []).map((location) => ({ ...location, warehouse_id: warehouse.id, warehouse_code: warehouse.warehouse_code, warehouse_name: warehouse.name }));
        } catch { return []; }
      }));
      setLocations(locationResults.flat());
    } catch (error) { showNotice("error", getApiError(error, "Could not load warehouses.")); }
  }, [showNotice]);

  const loadImportHistory = useCallback(async () => {
    try {
      const response = await api.get("/inventory/import", { params: { page: 1, limit: 10 } });
      setImportHistory(response.data.data || []);
    } catch (error) { showNotice("error", getApiError(error, "Could not load import history.")); }
  }, [showNotice]);

  const loadBatch = async (batchId) => {
    try {
      const response = await api.get(`/inventory/import/${batchId}`);
      setCurrentBatch(response.data.data?.batch || null);
      setImportRows(response.data.data?.rows || []);
    } catch (error) { showNotice("error", getApiError(error, "Could not load the batch details.")); }
  };

  useEffect(() => { loadWarehouses(); }, [loadWarehouses]);
  useEffect(() => { loadDevices(1); }, [loadDevices]);
  useEffect(() => { if (activeTab === "imports") loadImportHistory(); }, [activeTab, loadImportHistory]);

  const refreshAll = async () => {
    setRefreshing(true);
    await Promise.all([loadDevices(pagination.page), loadWarehouses(), activeTab === "imports" ? loadImportHistory() : Promise.resolve()]);
    setRefreshing(false);
  };

  const openDeviceDetail = async (device) => {
    setModal({ type: "detail", loading: true });
    try {
      const response = await api.get(`/inventory/devices/${device.id}`);
      setModal({ type: "detail", device: response.data.data });
    } catch (error) { setModal(null); showNotice("error", getApiError(error, "Could not load the device details.")); }
  };

  const handleCreateDevice = async (payload) => {
    setSaving(true);
    try {
      await api.post("/inventory/devices", payload);
      setModal(null); showNotice("success", "Device registered.");
      await Promise.all([loadDevices(1), loadWarehouses()]);
    } catch (error) { showNotice("error", getApiError(error, "Could not register the device.")); }
    finally { setSaving(false); }
  };

  const handleUpdateDevice = async (payload) => {
    setSaving(true);
    try {
      await api.put(`/inventory/devices/${modal.device.id}`, payload);
      setModal(null); showNotice("success", "Informasi perangkat diperbarui."); await loadDevices(pagination.page);
    } catch (error) { showNotice("error", getApiError(error, "Could not update the device.")); }
    finally { setSaving(false); }
  };

  const handleArchive = async (device) => {
    if (!window.confirm(`Arsipkan perangkat ${device.device_code}? Perangkat tidak dihapus permanen.`)) return;
    try { await api.delete(`/inventory/devices/${device.id}`); showNotice("success", "Device archived."); await loadDevices(pagination.page); }
    catch (error) { showNotice("error", getApiError(error, "Could not archive the device.")); }
  };

  const handleMovement = async (payload) => {
    setSaving(true);
    try {
      await api.post(`/inventory/devices/${modal.device.id}/movements`, payload);
      setModal(null); showNotice("success", "Device movement recorded."); await Promise.all([loadDevices(pagination.page), loadWarehouses()]);
    } catch (error) { showNotice("error", getApiError(error, "Could not record the device movement.")); }
    finally { setSaving(false); }
  };

  const downloadBlob = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = filename; document.body.appendChild(anchor); anchor.click(); anchor.remove(); URL.revokeObjectURL(url);
  };

  const downloadTemplate = async () => {
    try {
      const response = await api.get("/inventory/import/template", { responseType: "blob" });
      downloadBlob(response.data, "bcode_inventory_import_template.xlsx");
    } catch (error) { showNotice("error", getApiError(error, "Could not download the template.")); }
  };

  const uploadImport = async (event) => {
    event.preventDefault();
    if (!selectedFile) return;
    setImportBusy(true);
    try {
      const formData = new FormData(); formData.append("file", selectedFile);
      const response = await api.post("/inventory/import/preview", formData, { headers: { "Content-Type": "multipart/form-data" } });
      const batch = response.data.data;
      setSelectedFile(null);
      await loadBatch(batch.id);
      await loadImportHistory();
      showNotice("success", "Import preview ready. Review the validation results before you commit.");
    } catch (error) { showNotice("error", getApiError(error, "Could not process the import file.")); }
    finally { setImportBusy(false); }
  };

  const commitImport = async () => {
    if (!currentBatch || !window.confirm(`Commit ${currentBatch.valid_rows} baris valid dari ${currentBatch.batch_code}? Data akan masuk ke inventaris.`)) return;
    setImportBusy(true);
    try {
      const response = await api.post(`/inventory/import/${currentBatch.id}/commit`, {}, { timeout: 180000 });
      showNotice("success", `${response.data.data?.importedRows || 0} devices imported.`);
      await Promise.all([loadBatch(currentBatch.id), loadImportHistory(), loadDevices(1), loadWarehouses()]);
    } catch (error) { showNotice("error", getApiError(error, "Commit import gagal.")); }
    finally { setImportBusy(false); }
  };

  const deleteBatch = async () => {
    if (!currentBatch || !window.confirm(`Hapus preview batch ${currentBatch.batch_code}?`)) return;
    try { await api.delete(`/inventory/import/${currentBatch.id}`); setCurrentBatch(null); setImportRows([]); await loadImportHistory(); showNotice("success", "Preview batch dihapus."); }
    catch (error) { showNotice("error", getApiError(error, "Could not delete the batch.")); }
  };

  const createWarehouse = async (event) => {
    event.preventDefault(); setSaving(true);
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    try { await api.post("/inventory/warehouses", payload); setModal(null); showNotice("success", "Warehouse created."); await loadWarehouses(); }
    catch (error) { showNotice("error", getApiError(error, "Could not create the warehouse.")); }
    finally { setSaving(false); }
  };

  const createLocation = async (event) => {
    event.preventDefault(); setSaving(true);
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    try { await api.post(`/inventory/warehouses/${modal.warehouse.id}/locations`, payload); setModal(null); showNotice("success", "Location created."); await loadWarehouses(); }
    catch (error) { showNotice("error", getApiError(error, "Could not create the location.")); }
    finally { setSaving(false); }
  };

  const toggleWarehouse = async (warehouse) => {
    const nextStatus = warehouse.status === "active" ? "inactive" : "active";
    if (!window.confirm(`${nextStatus === "inactive" ? "Nonaktifkan" : "Aktifkan"} ${warehouse.name}?`)) return;
    try { await api.patch(`/inventory/warehouses/${warehouse.id}/status`, { status: nextStatus }); showNotice("success", `Status gudang menjadi ${nextStatus}.`); await loadWarehouses(); }
    catch (error) { showNotice("error", getApiError(error, "Could not change the warehouse status.")); }
  };

  const totalLocations = locations.length;
  const activeWarehouses = warehouses.filter((item) => item.status === "active").length;

  return (
    <div className="mx-auto max-w-[1500px] space-y-6">
      <div className="workspace-page-heading flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-blue-600"><Warehouse size={14} /> Operations / Inventory</div><h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Inventory Management</h1><p className="mt-1 text-sm text-slate-500">Manage devices, warehouse locations and bulk inventory records in one workspace.</p></div>
        <div className="flex flex-wrap gap-2"><Button variant="secondary" onClick={refreshAll} disabled={refreshing}>{refreshing ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}Refresh</Button>{activeTab === "devices" && <Button onClick={() => setModal({ type: "create" })}><CirclePlus size={17} /> Register device</Button>}{activeTab === "warehouses" && <Button onClick={() => setModal({ type: "warehouse" })}><CirclePlus size={17} /> Add warehouse</Button>}</div>
      </div>

      {notice && <div className={cx("flex items-start gap-2 rounded-xl border px-4 py-3 text-sm", notice.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-rose-200 bg-rose-50 text-rose-800")}><AlertCircle size={17} className="mt-0.5 shrink-0" />{notice.message}</div>}

      <div className="grid gap-3 sm:grid-cols-3">
        <Panel className="p-4"><div className="flex items-center justify-between"><span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Registered devices</span><HardDrive className="text-blue-600" size={19} /></div><p className="mt-2 text-2xl font-bold text-slate-900">{pagination.total.toLocaleString("id-ID")}</p><p className="mt-1 text-xs text-slate-400">Records in current inventory</p></Panel>
        <Panel className="p-4"><div className="flex items-center justify-between"><span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Active warehouses</span><Building2 className="text-violet-600" size={19} /></div><p className="mt-2 text-2xl font-bold text-slate-900">{activeWarehouses.toLocaleString("id-ID")}</p><p className="mt-1 text-xs text-slate-400">Across configured locations</p></Panel>
        <Panel className="p-4"><div className="flex items-center justify-between"><span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Storage locations</span><MapPin className="text-emerald-600" size={19} /></div><p className="mt-2 text-2xl font-bold text-slate-900">{totalLocations.toLocaleString("id-ID")}</p><p className="mt-1 text-xs text-slate-400">Active and inactive locations</p></Panel>
      </div>

      <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm sm:w-fit">
        {[{ id: "devices", label: "Devices", icon: Package }, { id: "warehouses", label: "Warehouses", icon: Warehouse }, { id: "imports", label: "Excel imports", icon: FileSpreadsheet }].map((tab) => { const Icon = tab.icon; return <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={cx("inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition", activeTab === tab.id ? "bg-slate-900 text-white shadow" : "text-slate-500 hover:bg-slate-100 hover:text-slate-800")}><Icon size={16} />{tab.label}</button>; })}
      </div>

      {activeTab === "devices" && (
        <Panel>
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center lg:justify-between">
            <div><h2 className="font-bold text-slate-900">Device registry</h2><p className="mt-0.5 text-xs text-slate-500">Search, filter and manage registered devices.</p></div>
            <div className="grid gap-2 sm:grid-cols-3">
              <div className="relative sm:col-span-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search device..." className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-50" /></div>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400"><option value="">All statuses</option>{Object.entries(STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
              <select value={warehouseFilter} onChange={(e) => setWarehouseFilter(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400"><option value="">All warehouses</option>{warehouses.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
            </div>
          </div>
          {loading ? <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500"><Loader2 size={18} className="animate-spin" />Loading inventory...</div> : devices.length === 0 ? <EmptyState title="No devices found" description="Register a device or adjust the search and filters to see matching inventory." action={<Button onClick={() => setModal({ type: "create" })}><CirclePlus size={16} /> Register device</Button>} /> : (
            <>
              <div className="overflow-x-auto"><table className="w-full min-w-[920px] text-left"><thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500"><tr><th className="px-5 py-3 font-bold">Device</th><th className="px-4 py-3 font-bold">Identifiers</th><th className="px-4 py-3 font-bold">Location</th><th className="px-4 py-3 font-bold">Condition</th><th className="px-4 py-3 font-bold">Status</th><th className="px-4 py-3 font-bold">Added</th><th className="px-5 py-3 text-right font-bold">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">{devices.map((device) => <tr key={device.id} className="transition hover:bg-slate-50/70"><td className="px-5 py-4"><p className="text-sm font-semibold text-slate-900">{device.brand} {device.model}</p><p className="mt-0.5 font-mono text-[11px] text-slate-500">{device.device_code}</p><p className="mt-0.5 text-xs text-slate-400">{device.variant || device.color || "No variant"}</p></td><td className="px-4 py-4"><div className="space-y-1">{(device.identifiers || []).slice(0, 2).map((identifier, index) => <p key={`${identifier.type}-${index}`} className="text-xs text-slate-600"><span className="mr-1.5 text-[10px] font-bold text-slate-400">{identifier.type.replace("_", " ")}</span>{identifier.maskedValue}</p>)}{(device.identifiers || []).length === 0 && <span className="text-xs text-slate-400">No identifier</span>}</div></td><td className="px-4 py-4"><p className="text-xs font-medium text-slate-700">{device.warehouse_name || "Unassigned"}</p><p className="mt-0.5 text-xs text-slate-400">{device.location_code || "—"}</p></td><td className="px-4 py-4 text-xs text-slate-600">{CONDITION_LABELS[device.device_condition] || device.device_condition || "—"}</td><td className="px-4 py-4"><StatusBadge status={device.status} /></td><td className="px-4 py-4 text-xs text-slate-500">{dateValue(device.created_at)}</td><td className="px-5 py-4"><div className="flex justify-end gap-1"><button title="View details" onClick={() => openDeviceDetail(device)} className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-700"><Eye size={16} /></button><button title="Edit device" onClick={() => setModal({ type: "edit", device })} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"><Pencil size={16} /></button><button title="Record movement" onClick={() => setModal({ type: "movement", device })} className="rounded-lg p-2 text-slate-500 hover:bg-violet-50 hover:text-violet-700"><ArrowDownUp size={16} /></button><button title="Archive device" onClick={() => handleArchive(device)} className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-700"><Archive size={16} /></button></div></td></tr>)}</tbody></table></div>
              <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between"><span>Showing {devices.length} of {pagination.total} devices</span><div className="flex items-center gap-2"><button disabled={pagination.page <= 1} onClick={() => loadDevices(pagination.page - 1)} className="rounded-lg border border-slate-200 p-2 disabled:opacity-30"><ChevronLeft size={15} /></button><span>Page {pagination.page} of {Math.max(1, pagination.totalPages)}</span><button disabled={pagination.page >= pagination.totalPages} onClick={() => loadDevices(pagination.page + 1)} className="rounded-lg border border-slate-200 p-2 disabled:opacity-30"><ChevronRight size={15} /></button></div></div>
            </>
          )}
        </Panel>
      )}

      {activeTab === "warehouses" && (
        <div className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
          <Panel>
            <div className="flex items-center justify-between border-b border-slate-100 p-5"><div><h2 className="font-bold text-slate-900">Warehouse locations</h2><p className="mt-1 text-xs text-slate-500">Manage storage sites and their active locations.</p></div><Button onClick={() => setModal({ type: "warehouse" })}><CirclePlus size={16} /> Add warehouse</Button></div>
            {warehouses.length === 0 ? <EmptyState icon={Warehouse} title="No warehouse configured" description="Create your first warehouse to start registering devices." /> : <div className="divide-y divide-slate-100">{warehouses.map((warehouse) => <div key={warehouse.id} className="p-5"><div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><div className="flex items-start gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><Warehouse size={19} /></span><div><p className="font-semibold text-slate-900">{warehouse.name}</p><p className="mt-0.5 font-mono text-[11px] text-slate-400">{warehouse.warehouse_code}</p><p className="mt-1 text-xs text-slate-500">{[warehouse.city, warehouse.province].filter(Boolean).join(", ") || warehouse.address_line || "No address"}</p></div></div><div className="flex items-center gap-2"><span className={cx("rounded-full px-2.5 py-1 text-[11px] font-semibold", warehouse.status === "active" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500")}>{warehouse.status}</span><Button variant="secondary" onClick={() => setModal({ type: "location", warehouse })}><CirclePlus size={15} /> Add location</Button><Button variant="soft" onClick={() => toggleWarehouse(warehouse)}>{warehouse.status === "active" ? "Deactivate" : "Activate"}</Button></div></div><div className="mt-4 grid gap-2 sm:grid-cols-3"><div className="rounded-lg bg-slate-50 p-3"><p className="text-[10px] font-semibold uppercase text-slate-400">Locations</p><p className="mt-1 text-lg font-bold text-slate-800">{Number(warehouse.location_count || 0)}</p></div><div className="rounded-lg bg-slate-50 p-3"><p className="text-[10px] font-semibold uppercase text-slate-400">Devices</p><p className="mt-1 text-lg font-bold text-slate-800">{Number(warehouse.device_count || 0)}</p></div><div className="rounded-lg bg-slate-50 p-3"><p className="text-[10px] font-semibold uppercase text-slate-400">Contact</p><p className="mt-1 truncate text-sm font-semibold text-slate-800">{warehouse.contact_name || "Not set"}</p></div></div><div className="mt-3 flex flex-wrap gap-2">{locations.filter((location) => Number(location.warehouse_id) === Number(warehouse.id)).map((location) => <span key={location.id} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-600"><MapPin size={12} className="text-slate-400" />{location.location_code} · {location.name}<span className={cx("ml-1 h-1.5 w-1.5 rounded-full", location.status === "active" ? "bg-emerald-500" : "bg-slate-300")} /></span>)}</div></div>)}</div>}
          </Panel>
          <Panel className="h-fit p-5"><h2 className="font-bold text-slate-900">Warehouse operations</h2><p className="mt-1 text-xs text-slate-500">A few guidelines for keeping your inventory structure consistent.</p><div className="mt-5 space-y-4"><div className="flex gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><Building2 size={17} /></span><div><p className="text-sm font-semibold text-slate-800">Organize by warehouse</p><p className="mt-1 text-xs leading-5 text-slate-500">Use a unique code for each physical storage site, such as WH-JKT or WH-SBY.</p></div></div><div className="flex gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700"><MapPin size={17} /></span><div><p className="text-sm font-semibold text-slate-800">Create storage locations</p><p className="mt-1 text-xs leading-5 text-slate-500">Represent racks, shelves or bins with unique location codes inside each warehouse.</p></div></div><div className="flex gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><ArrowDownUp size={17} /></span><div><p className="text-sm font-semibold text-slate-800">Track every transfer</p><p className="mt-1 text-xs leading-5 text-slate-500">Use the device movement action to record transfers so stock history remains traceable.</p></div></div></div></Panel>
        </div>
      )}

      {activeTab === "imports" && (
        <div className="space-y-4">
          <Panel className="p-5"><div className="flex flex-col justify-between gap-4 md:flex-row md:items-center"><div><h2 className="font-bold text-slate-900">Bulk inventory import</h2><p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500">Upload an Excel or CSV file to validate device records before they are added. Only valid rows can be committed. Duplicate and invalid rows are skipped.</p></div><Button variant="secondary" onClick={downloadTemplate}><Download size={16} /> Download template</Button></div><form onSubmit={uploadImport} className="mt-5 flex flex-col gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 sm:flex-row sm:items-center"><label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm"><FileSpreadsheet size={20} /></span><span className="min-w-0"><span className="block text-sm font-semibold text-slate-800">{selectedFile?.name || "Choose an inventory file"}</span><span className="block text-xs text-slate-500">XLSX, XLS or CSV · Maximum 10 MB · 2,000 data rows</span></span><input type="file" accept=".xlsx,.xls,.csv" onChange={(e) => setSelectedFile(e.target.files?.[0] || null)} className="sr-only" /></label><Button type="submit" disabled={!selectedFile || importBusy}>{importBusy ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}Upload & validate</Button></form></Panel>

          {currentBatch && <Panel className="overflow-hidden"><div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center"><div><div className="flex flex-wrap items-center gap-2"><h2 className="font-bold text-slate-900">Import preview · {currentBatch.batch_code}</h2><span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold uppercase text-blue-700">{currentBatch.status}</span></div><p className="mt-1 text-xs text-slate-500">{currentBatch.original_file_name} · Created {dateValue(currentBatch.created_at)}</p></div><div className="flex flex-wrap gap-2">{currentBatch.status === "previewed" && <><Button variant="danger" onClick={deleteBatch}><Trash2 size={15} /> Delete preview</Button><Button onClick={commitImport} disabled={importBusy || Number(currentBatch.valid_rows) === 0}>{importBusy ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}Commit valid rows</Button></>}</div></div><div className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-4"><div className="rounded-xl bg-slate-50 p-3"><p className="text-[10px] uppercase text-slate-400">Total rows</p><p className="mt-1 text-xl font-bold text-slate-900">{currentBatch.total_rows}</p></div><div className="rounded-xl bg-emerald-50 p-3"><p className="text-[10px] uppercase text-emerald-700">Valid</p><p className="mt-1 text-xl font-bold text-emerald-800">{currentBatch.valid_rows}</p></div><div className="rounded-xl bg-rose-50 p-3"><p className="text-[10px] uppercase text-rose-700">Invalid</p><p className="mt-1 text-xl font-bold text-rose-800">{currentBatch.invalid_rows}</p></div><div className="rounded-xl bg-amber-50 p-3"><p className="text-[10px] uppercase text-amber-700">Duplicate</p><p className="mt-1 text-xl font-bold text-amber-800">{currentBatch.duplicate_rows}</p></div></div><div className="overflow-x-auto"><table className="w-full min-w-[800px] text-left"><thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500"><tr><th className="px-4 py-3">Row</th><th className="px-4 py-3">Device</th><th className="px-4 py-3">Location</th><th className="px-4 py-3">Identifiers</th><th className="px-4 py-3">Validation</th><th className="px-4 py-3">Message</th></tr></thead><tbody className="divide-y divide-slate-100">{importRows.map((row) => <tr key={row.id}><td className="px-4 py-3 text-xs text-slate-500">{row.sourceRowNumber}</td><td className="px-4 py-3"><p className="text-xs font-semibold text-slate-800">{row.device?.brand || "—"} {row.device?.model || ""}</p><p className="font-mono text-[10px] text-slate-400">{row.device?.deviceCode || "Auto code"}</p></td><td className="px-4 py-3 text-xs text-slate-600">{row.device?.warehouseCode || "—"} / {row.device?.locationCode || "—"}</td><td className="px-4 py-3"><div className="space-y-1">{(row.device?.identifiers || []).map((item, index) => <p key={index} className="text-[10px] text-slate-500">{item.type}: {item.value}</p>)}</div></td><td className="px-4 py-3"><span className={cx("rounded-full px-2 py-1 text-[10px] font-bold uppercase", row.rowStatus === "valid" ? "bg-emerald-50 text-emerald-700" : row.rowStatus === "duplicate" ? "bg-amber-50 text-amber-700" : "bg-rose-50 text-rose-700")}>{row.rowStatus}</span></td><td className="max-w-xs px-4 py-3 text-xs text-rose-600">{row.errorMessage || "—"}</td></tr>)}</tbody></table></div></Panel>}

          <Panel><div className="border-b border-slate-100 p-5"><h2 className="font-bold text-slate-900">Import history</h2><p className="mt-1 text-xs text-slate-500">Previously uploaded inventory batches.</p></div>{importHistory.length === 0 ? <EmptyState icon={FileSpreadsheet} title="No import history" description="Your uploaded inventory batches will appear here." /> : <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left"><thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500"><tr><th className="px-5 py-3">Batch</th><th className="px-4 py-3">File</th><th className="px-4 py-3">Records</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Created</th><th className="px-5 py-3 text-right">Action</th></tr></thead><tbody className="divide-y divide-slate-100">{importHistory.map((batch) => <tr key={batch.id} className="hover:bg-slate-50"><td className="px-5 py-3 font-mono text-xs font-semibold text-slate-700">{batch.batch_code}</td><td className="max-w-[240px] truncate px-4 py-3 text-xs text-slate-600">{batch.original_file_name}</td><td className="px-4 py-3 text-xs text-slate-600">{batch.total_rows} <span className="text-emerald-600">({batch.valid_rows} valid)</span></td><td className="px-4 py-3"><span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-600">{batch.status}</span></td><td className="px-4 py-3 text-xs text-slate-500">{dateValue(batch.created_at)}</td><td className="px-5 py-3 text-right"><Button variant="soft" onClick={() => loadBatch(batch.id)}><Eye size={14} /> Preview</Button></td></tr>)}</tbody></table></div>}</Panel>
        </div>
      )}

      {modal?.type === "create" && <Modal title="Register new device" subtitle="Add a device and its identifiers to the inventory." onClose={() => setModal(null)} width="max-w-4xl"><DeviceForm locations={locations} onSubmit={handleCreateDevice} onCancel={() => setModal(null)} saving={saving} /></Modal>}
      {modal?.type === "edit" && <Modal title="Edit device" subtitle={`${modal.device.device_code} · Update device information.`} onClose={() => setModal(null)} width="max-w-3xl"><DeviceForm edit locations={locations} initial={{ ...initialDeviceForm, deviceCode: modal.device.device_code, brand: modal.device.brand, model: modal.device.model, variant: modal.device.variant || "", color: modal.device.color || "", storageCapacityGb: modal.device.storage_capacity_gb || "", condition: modal.device.device_condition || "unknown", supplierName: modal.device.supplier_name || "", purchaseReference: modal.device.purchase_reference || "", purchaseDate: modal.device.purchase_date ? String(modal.device.purchase_date).slice(0, 10) : "", purchaseCost: modal.device.purchase_cost || "", currency: modal.device.currency || "IDR", notes: modal.device.notes || "", isTestData: Boolean(modal.device.is_test_data) }} onSubmit={handleUpdateDevice} onCancel={() => setModal(null)} saving={saving} /></Modal>}
      {modal?.type === "movement" && <Modal title="Record inventory movement" subtitle="Every movement is saved to the device history." onClose={() => setModal(null)}><MovementForm device={modal.device} locations={locations} onSubmit={handleMovement} onCancel={() => setModal(null)} saving={saving} /></Modal>}
      {modal?.type === "detail" && <Modal title="Device details" subtitle="Device record and registered identifiers." onClose={() => setModal(null)} width="max-w-3xl">{modal.loading ? <div className="flex items-center justify-center py-10 text-slate-500"><Loader2 className="mr-2 animate-spin" />Loading device...</div> : modal.device && <div className="space-y-5"><div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start"><div><p className="text-xl font-bold text-slate-900">{modal.device.brand} {modal.device.model}</p><p className="mt-1 font-mono text-xs text-slate-500">{modal.device.device_code}</p></div><StatusBadge status={modal.device.status} /></div><div className="grid gap-3 sm:grid-cols-3">{[["Condition", CONDITION_LABELS[modal.device.device_condition] || modal.device.device_condition], ["Storage", modal.device.storage_capacity_gb ? `${modal.device.storage_capacity_gb} GB` : "—"], ["Location", `${modal.device.warehouse_name || "Unassigned"} · ${modal.device.location_code || "—"}`], ["Supplier", modal.device.supplier_name || "—"], ["Purchase cost", money(modal.device.purchase_cost, modal.device.currency)], ["Created", dateValue(modal.device.created_at)]].map(([label, value]) => <div key={label} className="rounded-xl bg-slate-50 p-3"><p className="text-[10px] font-semibold uppercase text-slate-400">{label}</p><p className="mt-1 break-words text-sm font-semibold text-slate-800">{value}</p></div>)}</div><div><h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Identifiers · masked</h3><div className="overflow-hidden rounded-xl border border-slate-200">{(modal.device.identifiers || []).length ? modal.device.identifiers.map((identifier) => <div key={identifier.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 last:border-0"><div><p className="text-xs font-semibold text-slate-700">{identifier.type}</p><p className="mt-1 font-mono text-xs text-slate-500">{masked(identifier.value)}</p></div><span className="text-[10px] text-slate-400">{identifier.formatStatus || "not checked"}</span></div>) : <p className="px-4 py-5 text-sm text-slate-400">No identifiers registered.</p>}</div></div></div>}</Modal>}
      {modal?.type === "warehouse" && <Modal title="Create warehouse" subtitle="Add a new physical storage site." onClose={() => setModal(null)}><form onSubmit={createWarehouse} className="space-y-4"><div className="grid gap-3 sm:grid-cols-2"><Field label="Warehouse code" placeholder="WH-JKT" required><input name="warehouseCode" required placeholder="WH-JKT" className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm uppercase outline-none focus:border-blue-400" /></Field><Field label="Warehouse name" placeholder="Jakarta Warehouse" required><input name="name" required placeholder="Jakarta Warehouse" className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-blue-400" /></Field><Field label="City"><input name="city" placeholder="Jakarta" className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-blue-400" /></Field><Field label="Province"><input name="province" placeholder="DKI Jakarta" className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-blue-400" /></Field><Field label="Address"><input name="addressLine" placeholder="Street address" className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-blue-400" /></Field><Field label="Contact name"><input name="contactName" placeholder="Warehouse manager" className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-blue-400" /></Field><Field label="Contact phone"><input name="contactPhone" placeholder="+62..." className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-blue-400" /></Field><Field label="Country code"><input name="countryCode" defaultValue="ID" maxLength={2} className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm uppercase outline-none focus:border-blue-400" /></Field></div><Field label="Description"><textarea name="description" rows="2" placeholder="Optional description" className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-blue-400" /></Field><div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}Create warehouse</Button></div></form></Modal>}
      {modal?.type === "location" && <Modal title="Add storage location" subtitle={`Create a location inside ${modal.warehouse.name}.`} onClose={() => setModal(null)}><form onSubmit={createLocation} className="space-y-4"><Field label="Location code"><input name="locationCode" required placeholder="RACK-A01" className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm uppercase outline-none focus:border-blue-400" /></Field><Field label="Location name"><input name="name" required placeholder="Rack A / Shelf 01" className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-blue-400" /></Field><SelectField label="Location type" value={modal.locationType || "general"} onChange={(e) => setModal((current) => ({ ...current, locationType: e.target.value }))} options={[{ value: "general", label: "General" }, { value: "zone", label: "Zone" }, { value: "rack", label: "Rack" }, { value: "shelf", label: "Shelf" }, { value: "bin", label: "Bin" }]} /><Field label="Description"><input name="description" placeholder="Optional details" className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-blue-400" /></Field><div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}Create location</Button></div><input type="hidden" name="locationType" value={modal.locationType || "general"} /></form></Modal>}
    </div>
  );
}
