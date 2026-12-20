import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  BarChart3, Barcode, BrainCircuit, Building2, ChevronDown, ClipboardCheck, Coins,
  LayoutDashboard, LogOut, Menu, PanelLeftClose, Search, ShieldCheck, ShoppingCart,
  UserCircle, Warehouse, X,
} from "lucide-react";
import { useUser } from "../context/UserContext";
import CommandPalette from "./CommandPalette";

const NAV_KEY = "bcode.nav";
const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || "");

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, coins, logoutUser, isAdmin, hasPermission, hasAnyPermission } = useUser();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [rail, setRail] = useState(() => {
    try { return localStorage.getItem(NAV_KEY) === "rail"; } catch { return false; }
  });
  const profileRef = useRef(null);

  const admin = Boolean(user) && (typeof isAdmin === "function" ? isAdmin() : user?.role === "admin");
  const can = useCallback((code) => admin || (typeof hasPermission === "function" && hasPermission(code)), [admin, hasPermission]);
  const canAny = useCallback((codes) => admin || (typeof hasAnyPermission === "function" && hasAnyPermission(codes)), [admin, hasAnyPermission]);

  // Hook order stays stable while the authenticated user is being restored.
  const groups = useMemo(() => {
    const deviceTools = [
      { to: "/barcode", label: "Barcode Generator", hint: "Create device barcode labels", keywords: "label print code128 qr", icon: Barcode },
      { to: "/filterimei", label: "IMEI Tools", hint: "Clean, check and copy IMEI lists", keywords: "identifier imei serial luhn", icon: Search },
    ];
    const operations = [
      ...(canAny(["suppliers.view", "procurement.requisitions.view", "procurement.orders.view", "procurement.receipts.view"])
        ? [{ to: "/admin/procurement", label: "Procurement", hint: "Suppliers, requisitions and purchase orders", keywords: "supplier purchase order receipt", icon: Building2 }] : []),
      ...(can("inventory.view") ? [{ to: "/admin/inventory", label: "Inventory", hint: "Devices, warehouses and stock records", keywords: "stock device warehouse", icon: Warehouse }] : []),
      ...(can("stocktake.view") ? [{ to: "/admin/stocktaking", label: "Stocktaking", hint: "Physical counts and reconciliation", keywords: "count audit", icon: ClipboardCheck }] : []),
      ...(canAny(["customers.view", "sales.orders.view", "sales.invoices.view", "sales.payments.view", "sales.shipments.view", "sales.returns.view", "warranty.view", "service.records.view"])
        ? [{ to: "/admin/sales", label: "Sales", hint: "Customers, orders, shipments and after-sales", keywords: "order invoice shipment warranty return", icon: ShoppingCart }] : []),
    ];
    const insights = [
      ...(can("analytics.view") ? [{ to: "/admin/analytics", label: "Analytics", hint: "Inventory and movement reporting", keywords: "report chart", icon: BarChart3 }] : []),
      ...(canAny(["intelligence.view", "intelligence.financial.view", "intelligence.inventory.view", "notifications.view", "automation.manage", "automation.run", "integrations.manage", "organization.view", "organization.manage", "subscription.view", "subscription.manage", "security.events.view"])
        ? [{ to: "/admin/intelligence", label: "Intelligence", hint: "Business signals, automation and security events", keywords: "insight automation notification", icon: BrainCircuit }] : []),
    ];
    const administration = [
      ...(can("rbac.roles.view") ? [{ to: "/admin/access", label: "Roles & access", hint: "Staff roles and permissions", keywords: "rbac permission staff", icon: ShieldCheck }] : []),
      ...(admin ? [{ to: "/admin/coins", label: "User credits", hint: "Manage workspace credits", keywords: "coins balance", icon: Coins }] : []),
    ];
    return [
      { label: "Overview", items: [{ to: "/dashboard", label: "Dashboard", hint: "Stock position and recent activity", keywords: "home overview", icon: LayoutDashboard }] },
      { label: "Device tools", items: deviceTools },
      { label: "Operations", items: operations },
      { label: "Insights", items: insights },
      { label: "Administration", items: administration },
    ].filter((group) => group.items.length > 0);
  }, [admin, can, canAny]);

  const allItems = useMemo(() => groups.flatMap((group) => group.items.map((item) => ({ ...item, group: group.label }))), [groups]);
  const active = allItems.find((item) => item.to === location.pathname);
  const currentLabel = active?.label || (location.pathname === "/profilepage" ? "My profile" : "Workspace");
  const currentGroup = active?.group || "Account";
  const roleLabel = admin ? "Administrator" : (user?.roleNames?.[0] || "Workspace member");
  const initial = String(user?.username || user?.email || "U").trim().charAt(0).toUpperCase() || "U";

  const logout = useCallback(() => {
    setProfileOpen(false);
    logoutUser();
    navigate("/", { replace: true });
  }, [logoutUser, navigate]);

  const paletteItems = useMemo(() => [
    ...allItems.map((item) => ({ id: item.to, label: item.label, hint: item.hint, keywords: item.keywords, group: "Go to", icon: item.icon, run: () => navigate(item.to) })),
    { id: "profile", label: "My profile", hint: "Account details and password", keywords: "account settings avatar", group: "Account", icon: UserCircle, run: () => navigate("/profilepage") },
    { id: "signout", label: "Sign out", hint: "End this session", keywords: "logout", group: "Account", icon: LogOut, run: logout },
  ], [allItems, navigate, logout]);

  // Persist the rail preference and expose it to the layout through a data attribute.
  useEffect(() => {
    document.documentElement.dataset.nav = rail ? "rail" : "full";
    try { localStorage.setItem(NAV_KEY, rail ? "rail" : "full"); } catch { /* storage may be blocked */ }
  }, [rail]);

  useEffect(() => {
    const onPointer = (event) => { if (profileRef.current && !profileRef.current.contains(event.target)) setProfileOpen(false); };
    const onKey = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      } else if (event.key === "Escape") {
        setProfileOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onPointer); document.removeEventListener("keydown", onKey); };
  }, []);

  useEffect(() => { setMobileOpen(false); setProfileOpen(false); }, [location.pathname]);

  useEffect(() => { document.title = `${currentLabel} · B-Code`; }, [currentLabel]);

  if (!user) return null;

  return (
    <>
      <header className="topbar">
        <div className="flex min-w-0 items-center gap-2">
          <button type="button" className="topbar-icon-btn topbar-menu" onClick={() => setMobileOpen(true)} aria-label="Open navigation" aria-expanded={mobileOpen}>
            <Menu size={20} />
          </button>
          <nav className="crumbs" aria-label="Breadcrumb">
            <span className="crumb-group">{currentGroup}</span>
            <span className="crumb-group" aria-hidden="true">/</span>
            <strong aria-current="page">{currentLabel}</strong>
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button type="button" className="cmdk-trigger" onClick={() => setPaletteOpen(true)} aria-label="Search pages and actions">
            <Search size={16} aria-hidden="true" />
            <span className="cmdk-trigger-text">Search pages and actions</span>
            <span className="kbd">{isMac ? "⌘ K" : "Ctrl K"}</span>
          </button>
          <NavLinkCredits coins={coins} />
          <div className="relative" ref={profileRef}>
            <button type="button" className={`profile-trigger ${profileOpen ? "is-open" : ""}`} onClick={() => setProfileOpen((open) => !open)} aria-haspopup="menu" aria-expanded={profileOpen}>
              {user.avatar ? <img src={user.avatar} alt="" className="avatar" /> : <span className="avatar" aria-hidden="true">{initial}</span>}
              <span className="hidden min-w-0 leading-tight sm:block">
                <span className="block max-w-36 truncate text-[13px] font-semibold text-slate-900">{user.username || "User"}</span>
                <span className="block max-w-36 truncate text-[11.5px] text-slate-500">{roleLabel}</span>
              </span>
              <ChevronDown size={15} className={`hidden text-slate-400 transition-transform sm:block ${profileOpen ? "rotate-180" : ""}`} aria-hidden="true" />
            </button>
            {profileOpen && (
              <div className="profile-menu" role="menu">
                <div className="border-b border-slate-100 px-4 py-3.5">
                  <p className="truncate text-sm font-semibold text-slate-900">{user.username || "Workspace user"}</p>
                  {user.email && <p className="mt-0.5 truncate text-xs text-slate-500">{user.email}</p>}
                  <span className="mt-2 inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-[11.5px] font-medium text-slate-600">{roleLabel}</span>
                </div>
                <button type="button" role="menuitem" className="profile-menu-item" onClick={() => navigate("/profilepage")}><UserCircle size={16} /> My profile</button>
                <button type="button" role="menuitem" className="profile-menu-item is-danger" onClick={logout}><LogOut size={16} /> Sign out</button>
              </div>
            )}
          </div>
        </div>
        <span key={location.pathname} className="scan-progress" aria-hidden="true" />
      </header>

      {mobileOpen && <button type="button" aria-label="Close navigation" className="nav-backdrop" onClick={() => setMobileOpen(false)} />}

      <aside className={`nav-sidebar ${mobileOpen ? "is-open" : ""}`} aria-label="Main navigation">
        <div className="flex items-center">
          <button type="button" className="nav-brand" onClick={() => navigate("/dashboard")} aria-label="B-Code dashboard">
            <img src="/bcode-mark.svg" alt="" />
            <span className="nav-brand-text">
              <span className="nav-brand-name">B-Code</span>
              <span className="nav-brand-sub">Device operations</span>
            </span>
          </button>
          <button type="button" className="nav-close" onClick={() => setMobileOpen(false)} aria-label="Close navigation"><X size={18} /></button>
        </div>

        <div className="nav-scroll">
          {groups.map((group) => (
            <nav key={group.label} className="nav-group" aria-label={group.label}>
              <p className="nav-group-label">{group.label}</p>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink key={item.to} to={item.to} end data-tip={item.label} className={({ isActive }) => `nav-link ${isActive ? "is-active" : ""}`}>
                    <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
                    <span className="nav-link-label">{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          ))}
        </div>

        <div className="nav-foot">
          <button type="button" className="nav-collapse" onClick={() => setRail((value) => !value)} aria-pressed={rail} aria-label={rail ? "Expand sidebar" : "Collapse sidebar"}>
            <PanelLeftClose size={18} aria-hidden="true" />
            <span className="nav-collapse-text">Collapse sidebar</span>
          </button>
        </div>
      </aside>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} items={paletteItems} />
    </>
  );
}

function NavLinkCredits({ coins }) {
  const navigate = useNavigate();
  const { isAdmin } = useUser();
  const admin = typeof isAdmin === "function" && isAdmin();
  const content = <><Coins size={15} aria-hidden="true" /> Credits <strong>{Number(coins || 0).toLocaleString("en-US")}</strong></>;
  return admin
    ? <button type="button" className="credit-chip" onClick={() => navigate("/admin/coins")} title="Manage user credits">{content}</button>
    : <span className="credit-chip" title="Your available credits">{content}</span>;
}
