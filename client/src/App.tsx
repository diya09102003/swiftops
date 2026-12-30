import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { DataProvider } from './context/DataContext';
import ProtectedRoute from './components/auth/ProtectedRoute';
import DashboardShell from './components/layout/DashboardShell';
import RiderPage from './pages/RiderPage';
import ResetPage from './pages/ResetPage';
import LoginPage from './pages/LoginPage';
import ControlTower from './pages/ControlTower';
import OrdersPage from './pages/OrdersPage';
import FleetPage from './pages/FleetPage';
import SurgeControl from './pages/SurgeControl';
import AnalyticsPage from './pages/AnalyticsPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/rider" element={<RiderPage />} />
        <Route path="/reset" element={<ResetPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedRoute><DataProvider><DashboardShell /></DataProvider></ProtectedRoute>}>
          <Route path="/" element={<ControlTower />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/riders" element={<FleetPage />} />
          <Route path="/surge-control" element={<ProtectedRoute allow="CITY_MANAGER"><SurgeControl /></ProtectedRoute>} />
          <Route path="/analytics" element={<AnalyticsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
