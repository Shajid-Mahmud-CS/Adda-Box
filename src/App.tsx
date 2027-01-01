import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Layout } from '@/components/layout/Layout';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { ToastViewport } from '@/components/ui/Toast';
import { useSessionStore } from '@/store/useSessionStore';

import { HomePage } from '@/pages/HomePage';
import { MatchingPage } from '@/pages/MatchingPage';
import { ChatPage } from '@/pages/ChatPage';
import { GlobePage } from '@/pages/GlobePage';
import { HowItWorksPage } from '@/pages/HowItWorksPage';
import { SafetyPage } from '@/pages/SafetyPage';
import { AboutPage } from '@/pages/AboutPage';
import { PrivacyPage } from '@/pages/PrivacyPage';
import { TermsPage } from '@/pages/TermsPage';
import { GuidelinesPage } from '@/pages/GuidelinesPage';
import { ContactPage } from '@/pages/ContactPage';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { SettingsPage } from '@/pages/SettingsPage';
import { HistoryPage } from '@/pages/HistoryPage';
import { AdminPage } from '@/pages/AdminPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

function AppShell() {
  const initAuth = useSessionStore((s) => s.initAuth);

  useEffect(() => {
    void initAuth();
  }, [initAuth]);

  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Layout hideFooter><HomePage /></Layout>} />
        <Route path="/matching" element={<Layout><MatchingPage /></Layout>} />
        <Route path="/chat" element={<Layout hideFooter><ChatPage /></Layout>} />
        <Route path="/globe" element={<Layout hideFooter><GlobePage /></Layout>} />
        <Route path="/how-it-works" element={<Layout hideFooter><HowItWorksPage /></Layout>} />
        <Route path="/safety" element={<Layout><SafetyPage /></Layout>} />
        <Route path="/about" element={<Layout><AboutPage /></Layout>} />
        <Route path="/privacy" element={<Layout><PrivacyPage /></Layout>} />
        <Route path="/terms" element={<Layout><TermsPage /></Layout>} />
        <Route path="/guidelines" element={<Layout><GuidelinesPage /></Layout>} />
        <Route path="/contact" element={<Layout><ContactPage /></Layout>} />
        <Route path="/login" element={<Layout><LoginPage /></Layout>} />
        <Route path="/register" element={<Layout><RegisterPage /></Layout>} />
        <Route path="/settings" element={<Layout><SettingsPage /></Layout>} />
        <Route
          path="/profile"
          element={<Layout><ProtectedRoute><ProfilePage /></ProtectedRoute></Layout>}
        />
        <Route
          path="/history"
          element={<Layout><ProtectedRoute><HistoryPage /></ProtectedRoute></Layout>}
        />
        <Route
          path="/admin"
          element={<Layout><ProtectedRoute requireAdmin><AdminPage /></ProtectedRoute></Layout>}
        />
        <Route path="/not-found" element={<Layout><NotFoundPage /></Layout>} />
        <Route path="*" element={<Navigate to="/not-found" replace />} />
      </Routes>
      <ToastViewport />
    </>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </QueryClientProvider>
  );
}
