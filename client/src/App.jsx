import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import LandingPage from './pages/LandingPage';
import { GoogleOAuthProvider } from '@react-oauth/google';
import Navbar from './components/Navbar';
import Footer from './components/Footer';

const CitizenLogin = lazy(() => import('./pages/CitizenLogin'));
const CitizenRegister = lazy(() => import('./pages/CitizenRegister'));
const CitizenForgotPassword = lazy(() => import('./pages/CitizenForgotPassword'));
const CitizenResetPassword = lazy(() => import('./pages/CitizenResetPassword'));
const OfficerPortal = lazy(() => import('./pages/OfficerPortal'));
const OfficerForgotPassword = lazy(() => import('./pages/OfficerForgotPassword'));
const OfficerResetPassword = lazy(() => import('./pages/OfficerResetPassword'));
const CitizenDashboard = lazy(() => import('./pages/CitizenDashboard'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const OfficerDashboard = lazy(() => import('./pages/OfficerDashboard'));
const SubmitComplaint = lazy(() => import('./pages/SubmitComplaint'));
const TrackTicket = lazy(() => import('./pages/TrackTicket'));
const NotFound = lazy(() => import('./pages/NotFound'));

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

const PageLoader = () => (
  <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 px-4" role="status" aria-live="polite">
    <div className="h-9 w-9 rounded-full border-4 border-slate-200 border-t-[#1E3A8A] animate-spin" />
  </div>
);

function AppContent() {
  const location = useLocation();
  const hideNavbarPaths = [
    '/citizen/login',
    '/citizen/register',
    '/citizen/forgot-password',
    '/citizen/reset-password',
    '/officer/login',
    '/officer/register',
    '/officer/forgot-password',
    '/officer/reset-password',
  ];
  const isAuthPage = hideNavbarPaths.includes(location.pathname);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 font-sans text-slate-900">
      {!isAuthPage && <Navbar />}
      <div className="flex-1 flex flex-col">
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />

            {/* Citizen Portal */}
            <Route path="/citizen/login" element={<CitizenLogin />} />
            <Route path="/citizen/register" element={<CitizenRegister />} />
            <Route path="/citizen/forgot-password" element={<CitizenForgotPassword />} />
            <Route path="/citizen/reset-password" element={<CitizenResetPassword />} />

            {/* Officer Portal (Unified) */}
            <Route path="/officer/login" element={<OfficerPortal />} />
            <Route path="/officer/register" element={<OfficerPortal />} />
            <Route path="/officer/forgot-password" element={<OfficerForgotPassword />} />
            <Route path="/officer/reset-password" element={<OfficerResetPassword />} />

            {/* Legacy Redirects */}
            <Route path="/login" element={<Navigate to="/citizen/login" replace />} />
            <Route path="/register" element={<Navigate to="/citizen/register" replace />} />

            <Route path="/dashboard" element={<CitizenDashboard />} />
            <Route path="/admin" element={<AdminDashboard />}>
              <Route index element={null} />
              <Route path="master-register" element={null} />
              <Route path="officers" element={null} />
              <Route path="departments" element={null} />
              <Route path="analytics" element={null} />
              <Route path="portal-config" element={null} />
              <Route path="settings" element={<Navigate to="/admin/portal-config" replace />} />
            </Route>
            <Route path="/officer" element={<OfficerDashboard />} />
            <Route path="/submit" element={<SubmitComplaint />} />
            <Route path="/complaint" element={<Navigate to="/submit" replace />} />
            <Route path="/track" element={<TrackTicket />} />
            <Route path="/track-grievance" element={<Navigate to="/track" replace />} />

            {/* 404 Fallback */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </div>
      <Footer />
    </div>
  );
}

function App() {
  const content = (
    <Router>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          style: {
            borderRadius: '12px',
            border: '1px solid #E2E8F0',
            background: '#FFFFFF',
            color: '#0F172A',
            fontSize: '14px',
            fontWeight: 500,
          },
        }}
      />
      <AppContent />
    </Router>
  );

  return clientId ? (
    <GoogleOAuthProvider clientId={clientId}>
      {content}
    </GoogleOAuthProvider>
  ) : content;
}

export default App;
