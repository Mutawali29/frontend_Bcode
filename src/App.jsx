import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { UserProvider } from "./context/UserContext";
import { ViewProvider } from "./context/ViewContext";
import Login from "./components/Login";
import Register from "./components/Register";
import Navbar from "./components/Navbar";
import Dashboard from "./pages/Dashboard";
import Barcode from "./pages/Barcode";
import FilterImei from "./pages/FilterImei";
import ProfilePage from "./pages/ProfilePage";
import AdminCoinsManagement from "./pages/AdminCoinsManagement";
import InventoryManagement from "./pages/InventoryManagement";
import BusinessAnalytics from "./pages/BusinessAnalytics";
import BusinessOperations from "./pages/BusinessOperations";
import BusinessIntelligence from "./pages/BusinessIntelligence";
import SalesManagement from "./pages/SalesManagement";
import StripePaymentReturn from "./pages/StripePaymentReturn";
import NotFound from "./pages/NotFound";
import ErrorBoundary from "./components/ErrorBoundary";
import OfflineBanner from "./components/OfflineBanner";
import PrivateRoutes from "./utils/PrivateRoutes";
import AdminOnlyRoute from "./components/AdminOnlyRoute";

const Layout = ({ children }) => (
  <ViewProvider>
    <div className="workspace-shell min-h-screen">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[120] focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:shadow-lg">Skip to content</a>
      <Navbar />
      <main id="main-content" className="workspace-main min-h-screen min-w-0">
        <div className="workspace-content"><OfflineBanner /><ErrorBoundary>{children}</ErrorBoundary></div>
      </main>
    </div>
  </ViewProvider>
);

function App() {
  return (
    <UserProvider>
      <Router>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Customer return route must remain public. Stripe webhook is backend-only. */}
          <Route path="/payment/return" element={<StripePaymentReturn />} />

          {/* All workspace routes require an authenticated session. */}
          <Route element={<PrivateRoutes />}>
            <Route path="/dashboard" element={<Layout><Dashboard /></Layout>} />
            <Route path="/barcode" element={<Layout><Barcode /></Layout>} />
            <Route path="/filterimei" element={<Layout><FilterImei /></Layout>} />
            <Route path="/profilepage" element={<Layout><ProfilePage /></Layout>} />

            {/* Administration */}
            <Route
              path="/admin/coins"
              element={<Layout><AdminOnlyRoute><AdminCoinsManagement /></AdminOnlyRoute></Layout>}
            />
            <Route
              path="/admin/access"
              element={<Layout><AdminOnlyRoute permission="rbac.roles.view"><BusinessOperations section="administration" /></AdminOnlyRoute></Layout>}
            />

            {/* Business operations */}
            <Route
              path="/admin/procurement"
              element={<Layout><AdminOnlyRoute anyOf={["suppliers.view", "procurement.requisitions.view", "procurement.orders.view", "procurement.receipts.view"]}><BusinessOperations section="procurement" /></AdminOnlyRoute></Layout>}
            />
            <Route
              path="/admin/stocktaking"
              element={<Layout><AdminOnlyRoute permission="stocktake.view"><BusinessOperations section="stocktaking" /></AdminOnlyRoute></Layout>}
            />
            <Route
              path="/admin/inventory"
              element={<Layout><AdminOnlyRoute permission="inventory.view"><InventoryManagement /></AdminOnlyRoute></Layout>}
            />
            <Route
              path="/admin/sales"
              element={<Layout><AdminOnlyRoute anyOf={["customers.view", "sales.orders.view", "sales.invoices.view", "sales.payments.view", "sales.shipments.view", "sales.returns.view", "warranty.view", "service.records.view"]}><SalesManagement /></AdminOnlyRoute></Layout>}
            />

            {/* Insights */}
            <Route
              path="/admin/analytics"
              element={<Layout><AdminOnlyRoute permission="analytics.view"><BusinessAnalytics /></AdminOnlyRoute></Layout>}
            />
            <Route
              path="/admin/intelligence"
              element={<Layout><AdminOnlyRoute anyOf={["intelligence.view", "intelligence.financial.view", "intelligence.inventory.view", "notifications.view", "automation.manage", "automation.run", "integrations.manage", "organization.view", "organization.manage", "subscription.view", "subscription.manage", "security.events.view"]}><BusinessIntelligence /></AdminOnlyRoute></Layout>}
            />

            {/* Backward compatibility for old bookmarks. */}
            <Route path="/admin/operations" element={<Navigate to="/admin/procurement" replace />} />
          </Route>

          {/* Unknown URLs retain the application's existing fallback behavior. */}
          <Route path="*" element={<Layout><NotFound /></Layout>} />
        </Routes>
      </Router>
    </UserProvider>
  );
}

export default App;
