import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Activity, BarChart3, Barcode, BrainCircuit, Building2, ChevronDown,
  ChevronRight, ClipboardCheck, Coins, LayoutDashboard, LogOut, Menu,
  Search, Settings, ShieldCheck, ShoppingCart, UserCircle, Warehouse, X,
} from "lucide-react";
import { useUser } from "../context/UserContext";

const NAV_LINK = "workspace-nav-link group flex min-h-10 items-center gap-3 rounded-lg px-3 text-[12px] font-medium transition";

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logoutUser, isAdmin, hasPermission, hasAnyPermission } = useUser();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  const admin = Boolean(user) && (typeof isAdmin === "function" ? isAdmin() : user?.role === "admin");
  const can = useCallback((code) => admin || (typeof hasPermission === "function" && hasPermission(code)), [admin, hasPermission]);
  const canAny = useCallback((codes) => admin || (typeof hasAnyPermission === "function" && hasAnyPermission(codes)), [admin, hasAnyPermission]);

  // Keep hook order stable while the authenticated user is being restored.
  const groups = useMemo(() => {
    const workspace = [{ to: "/dashboard", label: "Dashboard", icon: LayoutDashboard }];
    const deviceTools = [
      { to: "/barcode", label: "Barcode Generator", icon: Barcode },
      { to: "/filterimei", label: "IMEI & Identifier Search", icon: Search },
    ];
    const businessOperations = [
      ...(canAny(["suppliers.view", "procurement.requisitions.view", "procurement.orders.view", "procurement.receipts.view"])
        ? [{ to: "/admin/procurement", label: "Procurement", icon: Building2 }] : []),
      ...(can("inventory.view") ? [{ to: "/admin/inventory", label: "Inventory Management", icon: Warehouse }] : []),
      ...(can("stocktake.view") ? [{ to: "/admin/stocktaking", label: "Stocktaking", icon: ClipboardCheck }] : []),
      ...(canAny(["customers.view", "sales.orders.view", "sales.invoices.view", "sales.payments.view", "sales.shipments.view", "sales.returns.view", "warranty.view", "service.records.view"])
        ? [{ to: "/admin/sales", label: "Sales Management", icon: ShoppingCart }] : []),
    ];
    const insights = [
      ...(can("analytics.view") ? [{ to: "/admin/analytics", label: "Business Analytics", icon: BarChart3 }] : []),
      ...(canAny(["intelligence.view", "intelligence.financial.view", "intelligence.inventory.view", "notifications.view", "automation.manage", "automation.run", "integrations.manage", "organization.view", "organization.manage", "subscription.view", "subscription.manage", "security.events.view"])
        ? [{ to: "/admin/intelligence", label: "Business Intelligence", icon: BrainCircuit }] : []),
    ];
    const administration = [
      ...(can("rbac.roles.view") ? [{ to: "/admin/access", label: "Roles & Access", icon: ShieldCheck }] : []),
      ...(admin ? [{ to: "/admin/coins", label: "User Credits", icon: Coins }] : []),
    ];
    return [
      { label: "Workspace", items: workspace },
      { label: "Device tools", items: deviceTools },
      { label: "Business operations", items: businessOperations },
      { label: "Insights", items: insights },
      { label: "Administration", items: administration },
    ].filter((group) => group.items.length > 0);
  }, [admin, can, canAny]);

  const allItems = groups.flatMap((group) => group.items);
  const activeItem = allItems.find((item) => item.to === location.pathname);
  const currentLabel = activeItem?.label || (location.pathname === "/profilepage" ? "My profile" : "Workspace");
  const currentGroup = groups.find((group) => group.items.some((item) => item.to === location.pathname))?.label || "Account";
  const roleLabel = admin ? "Administrator" : (user?.roleNames?.[0] || "Workspace member");
  const userInitial = String(user?.username || user?.email || "U").trim().charAt(0).toUpperCase() || "U";

  useEffect(() => {
    const handleOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) setProfileOpen(false);
    };
    const handleKey = (event) => {
      if (event.key === "Escape") {
        setProfileOpen(false);
        setSidebarOpen(false);
      }
    };
    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  useEffect(() => {
    setSidebarOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  if (!user) return null;

  const logout = () => {
    setProfileOpen(false);
    logoutUser();
    navigate("/", { replace: true });
  };

  const renderLink = (item) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        end
        className={({ isActive }) => `${NAV_LINK} ${isActive ? "workspace-nav-link-active" : "workspace-nav-link-idle"}`}
        aria-label={item.label}
      >
        <Icon size={17} strokeWidth={1.8} className="shrink-0" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate">{item.label}</span>
        {location.pathname === item.to && <ChevronRight size={14} className="workspace-nav-chevron" aria-hidden="true" />}
      </NavLink>
    );
  };

  return (
    <>
      <header className="workspace-topbar fixed inset-x-0 top-0 z-40 flex h-[60px] items-center justify-between px-4 sm:px-6 md:ml-[240px]">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="workspace-mobile-menu inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 md:hidden"
            aria-label="Open navigation"
            aria-expanded={sidebarOpen}
          >
            <Menu size={20} />
          </button>
          <div className="hidden min-w-0 items-center gap-2.5 sm:flex">
            <span className="text-[11px] font-bold uppercase tracking-[0.11em] text-slate-500">B-Code workspace</span>
            <ChevronRight size={14} className="text-slate-300" />
            <span className="truncate text-[13px] font-semibold text-slate-800">{currentLabel}</span>
          </div>
          <div className="sm:hidden">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">{currentGroup}</p>
            <p className="text-sm font-semibold text-slate-800">{currentLabel}</p>
          </div>
        </div>

        <div className="relative ml-3" ref={profileRef}>
          <button
            type="button"
            onClick={() => setProfileOpen((open) => !open)}
            className={`workspace-profile-trigger flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-left ${profileOpen ? "is-open" : ""}`}
            aria-haspopup="menu"
            aria-expanded={profileOpen}
          >
            {user.avatar
              ? <img src={user.avatar} alt="" className="h-9 w-9 rounded-full border border-slate-200 object-cover" />
              : <span className="workspace-avatar flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold">{userInitial}</span>}
            <span className="hidden min-w-0 sm:block">
              <span className="block max-w-36 truncate text-[13px] font-semibold text-slate-800">{user.username || "User"}</span>
              <span className="mt-0.5 block max-w-36 truncate text-[11px] text-slate-500">{roleLabel}</span>
            </span>
            <ChevronDown size={15} className={`text-slate-400 transition-transform ${profileOpen ? "rotate-180" : ""}`} />
          </button>

          {profileOpen && (
            <div className="workspace-profile-menu absolute right-0 mt-2 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white py-1.5" role="menu">
              <div className="border-b border-slate-100 px-4 py-3.5">
                <p className="truncate text-sm font-semibold text-slate-900">{user.username || "Workspace user"}</p>
                <p className="mt-0.5 truncate text-xs text-slate-500">{user.email || ""}</p>
                <span className="mt-2 inline-flex rounded-md bg-slate-100 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-600">{roleLabel}</span>
              </div>
              <button type="button" role="menuitem" onClick={() => { setProfileOpen(false); navigate("/profilepage"); }} className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
                <UserCircle size={16} className="text-slate-400" /> My profile
              </button>
              <button type="button" role="menuitem" onClick={() => { setProfileOpen(false); navigate("/profilepage"); }} className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
                <Settings size={16} className="text-slate-400" /> Account settings
              </button>
              <button type="button" role="menuitem" onClick={logout} className="mt-1 flex w-full items-center gap-3 border-t border-slate-100 px-4 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50">
                <LogOut size={16} /> Sign out
              </button>
            </div>
          )}
        </div>
      </header>

      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation overlay"
          className="workspace-sidebar-backdrop fixed inset-0 z-50 bg-slate-950/45 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`workspace-sidebar fixed inset-y-0 left-0 z-[60] flex w-[240px] flex-col px-3.5 pb-4 pt-5 text-white transition-transform duration-200 md:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center justify-between px-2 pb-6">
          <button type="button" onClick={() => navigate("/dashboard")} className="flex min-w-0 items-center gap-3 text-left" aria-label="B-Code home">
            <img src="/bcode-mark.svg" alt="" className="h-10 w-10 shrink-0 rounded-xl shadow-sm" />
            <span className="min-w-0">
              <span className="block text-[20px] font-extrabold leading-5 tracking-[-0.065em] text-slate-900">B-Code<span className="workspace-brand-dot">.</span></span>
              <span className="mt-1.5 block whitespace-nowrap text-[8px] font-bold uppercase tracking-[0.22em] text-slate-400">Device operations</span>
            </span>
          </button>
          <button type="button" className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white md:hidden" onClick={() => setSidebarOpen(false)} aria-label="Close sidebar"><X size={18} /></button>
        </div>

        <div className="workspace-sidebar-scroll min-h-0 flex-1 space-y-6 overflow-y-auto px-1 pb-3">
          {groups.map((group) => (
            <section key={group.label}>
              <div className="mb-2.5 flex items-center justify-between px-2.5">
                <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500">{group.label}</p>
                {group.label === "Business operations" && <Activity size={13} className="text-slate-500" />}
                {group.label === "Administration" && <ShieldCheck size={13} className="text-slate-500" />}
              </div>
              <nav className="space-y-1" aria-label={group.label}>{group.items.map(renderLink)}</nav>
            </section>
          ))}
        </div>

        <div className="workspace-sidebar-footer mx-1 mt-3 rounded-xl p-3.5">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_0_3px_rgba(52,211,153,0.12)]" />
            <span className="text-[11px] font-semibold text-slate-200">Operations workspace</span>
          </div>
          <p className="mt-2 text-[10px] leading-[1.65] text-slate-400">A connected view of device, inventory, procurement and sales activity.</p>
        </div>
      </aside>
    </>
  );
}
