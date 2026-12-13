import { lazy, useEffect } from 'react'
import { HashRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import AppShell from './components/layout/AppShell'
import { ROUTE_LOADERS, prefetchAllRoutes } from './components/layout/routeModules'

const PosPage = lazy(ROUTE_LOADERS['/pos'])
const DashboardPage = lazy(ROUTE_LOADERS['/dashboard'])
const AnalyticsPage = lazy(ROUTE_LOADERS['/analytics'])
const InventoryPage = lazy(ROUTE_LOADERS['/inventory'])
const ReportsPage = lazy(ROUTE_LOADERS['/reports'])
const TablesPage = lazy(ROUTE_LOADERS['/tables'])
const DeliveryPage = lazy(ROUTE_LOADERS['/delivery'])
const ShiftPage = lazy(ROUTE_LOADERS['/shift'])
const SettingsPage = lazy(ROUTE_LOADERS['/settings'])
const MenuPage = lazy(ROUTE_LOADERS['/menu'])
const OrdersPage = lazy(ROUTE_LOADERS['/orders'])
const KitchenPage = lazy(ROUTE_LOADERS['/kitchen'])
const CustomersPage = lazy(ROUTE_LOADERS['/customers'])

export default function App() {
  // Warm every route chunk once the first screen has painted. Small timeout
  // keeps it off the critical path; nav hover/focus prefetch below covers
  // impatient taps before this fires.
  useEffect(() => {
    const id = requestAnimationFrame(() => prefetchAllRoutes())
    return () => cancelAnimationFrame(id)
  }, [])

  return (
    <HashRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/pos" element={<PosPage />} />
          <Route path="/tables" element={<TablesPage />} />
          <Route path="/delivery" element={<DeliveryPage />} />
          <Route path="/kitchen" element={<KitchenPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/menu" element={<MenuPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/inventory" element={<InventoryPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/shift" element={<ShiftPage />} />
          <Route path="/customers" element={<CustomersPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}
