import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';

import { useAuthStore } from './store/useAuthStore';
import { useThemeStore } from './store/useThemeStore';

import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { NonAdminRoute, ProtectedRoute } from './components/layout/ProtectedRoute';
import { ChatbotWidget } from './components/chatbot/ChatbotWidget';

import { LandingPage } from './pages/LandingPage';
import { ProductsPage } from './pages/ProductsPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { StudioPage } from './pages/StudioPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { ProfilePage } from './pages/ProfilePage';
import { CustomerDashboardPage } from './pages/CustomerDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminLoginPage } from './pages/AdminLoginPage';

export default function App() {
  const bootstrapAuth = useAuthStore((s) => s.bootstrapAuth);
  const user = useAuthStore((s) => s.user);
  const initTheme = useThemeStore((s) => s.initTheme);

  useEffect(() => {
    initTheme();
    bootstrapAuth();
  }, [initTheme, bootstrapAuth]);

  const isAdmin = user?.role === 'admin';

  return (
    <BrowserRouter>
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        <Navbar />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<NonAdminRoute><LandingPage /></NonAdminRoute>} />
            <Route path="/products" element={<NonAdminRoute><ProductsPage /></NonAdminRoute>} />
            <Route path="/products/:slug" element={<NonAdminRoute><ProductDetailPage /></NonAdminRoute>} />
            <Route path="/studio" element={<NonAdminRoute><StudioPage /></NonAdminRoute>} />
            <Route path="/login" element={<NonAdminRoute><LoginPage /></NonAdminRoute>} />
            <Route path="/register" element={<NonAdminRoute><RegisterPage /></NonAdminRoute>} />
            <Route path="/forgot-password" element={<NonAdminRoute><ForgotPasswordPage /></NonAdminRoute>} />
            <Route path="/reset-password" element={<NonAdminRoute><ResetPasswordPage /></NonAdminRoute>} />

            <Route path="/admin/login" element={<AdminLoginPage />} />

            <Route
              path="/profile"
              element={
                <ProtectedRoute allowedRoles={['customer']}>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/*"
              element={
                <ProtectedRoute allowedRoles={['customer']}>
                  <CustomerDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/*"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to={isAdmin ? '/admin' : '/'} replace />} />
          </Routes>
        </main>
        <Footer />
        {!isAdmin && <ChatbotWidget />}
        <Toaster richColors position="top-right" />
      </div>
    </BrowserRouter>
  );
}
