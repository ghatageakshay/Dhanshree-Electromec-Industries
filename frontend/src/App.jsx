import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './i18n/LanguageContext';
import { FloatingContactButtons } from './components/layout/FloatingContactButtons';
import { Footer } from './components/layout/Footer';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { Navbar } from './components/layout/Navbar';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { CustomerServicesPage } from './pages/CustomerServicesPage';
import { JobsPage } from './pages/JobsPage';
import { LandingPage } from './pages/LandingPage';
import {
  PrivacyPolicyPage,
  RefundPolicyPage,
  TermsPage,
} from './pages/LegalPages';
import { SubscriptionPage } from './pages/SubscriptionPage';
import { WorkerAuthPage } from './pages/WorkerAuthPage';
import { WorkerCategoriesPage } from './pages/WorkerCategoriesPage';
import { WorkerProfilePage } from './pages/WorkerProfilePage';

function AppShell() {
  const { pathname } = useLocation();
  const isAdminPanel = pathname === '/admin' || pathname.startsWith('/admin/');
  const hidePublicChrome = isAdminPanel && pathname !== '/admin/login';

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {!hidePublicChrome && <Navbar />}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<WorkerAuthPage mode="login" />} />
          <Route path="/register" element={<WorkerAuthPage mode="register" />} />
          <Route path="/jobs" element={<JobsPage />} />
          <Route path="/job-categories" element={<WorkerCategoriesPage />} />
          <Route path="/services" element={<CustomerServicesPage />} />
          <Route path="/subscription" element={<SubscriptionPage />} />
          <Route path="/profile" element={<WorkerProfilePage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/refund" element={<RefundPolicyPage />} />
        </Routes>
      </main>
      {!hidePublicChrome && <Footer />}
      <FloatingContactButtons />
      {!hidePublicChrome && <MobileBottomNav />}
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppShell />
        </BrowserRouter>
      </AuthProvider>
    </LanguageProvider>
  );
}
