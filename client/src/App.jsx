import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import { GoogleOAuthProvider } from '@react-oauth/google';
import Navbar from './components/Navbar';

const CitizenLogin = lazy(() => import('./pages/CitizenLogin'));
const CitizenRegister = lazy(() => import('./pages/CitizenRegister'));
const CitizenForgotPassword = lazy(() => import('./pages/CitizenForgotPassword'));
const OfficerPortal = lazy(() => import('./pages/OfficerPortal'));
const OfficerForgotPassword = lazy(() => import('./pages/OfficerForgotPassword'));
const OfficerResetPassword = lazy(() => import('./pages/OfficerResetPassword'));
const CitizenDashboard = lazy(() => import('./pages/CitizenDashboard'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const OfficerDashboard = lazy(() => import('./pages/OfficerDashboard'));
const SubmitComplaint = lazy(() => import('./pages/SubmitComplaint'));
const TrackTicket = lazy(() => import('./pages/TrackTicket'));

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

const PageLoader = () => (
  <div className="min-h-[60vh] flex items-center justify-center">
    <div className="h-8 w-8 rounded-full border-4 border-govBlue/20 border-t-govBlue animate-spin" />
  </div>
);

function AppContent() {
  const location = useLocation();
  const hideNavbarPaths = ['/citizen/login', '/citizen/register', '/citizen/forgot-password', '/officer/login', '/officer/register', '/officer/forgot-password', '/officer/reset-password'];
  const shouldHideNavbar = hideNavbarPaths.includes(location.pathname);

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      {!shouldHideNavbar && <Navbar />}
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />

          {/* Citizen Portal */}
          <Route path="/citizen/login" element={<CitizenLogin />} />
          <Route path="/citizen/register" element={<CitizenRegister />} />
          <Route path="/citizen/forgot-password" element={<CitizenForgotPassword />} />

          {/* Officer Portal (Unified) */}
          <Route path="/officer/login" element={<OfficerPortal />} />
          <Route path="/officer/register" element={<OfficerPortal />} />
          <Route path="/officer/forgot-password" element={<OfficerForgotPassword />} />
          <Route path="/officer/reset-password" element={<OfficerResetPassword />} />

          {/* Legacy Redirects */}
          <Route path="/login" element={<Navigate to="/citizen/login" replace />} />
          <Route path="/register" element={<Navigate to="/citizen/register" replace />} />

          <Route path="/dashboard" element={<CitizenDashboard />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/officer" element={<OfficerDashboard />} />
          <Route path="/submit" element={<SubmitComplaint />} />
          <Route path="/complaint" element={<Navigate to="/submit" replace />} />
          <Route path="/track" element={<TrackTicket />} />
          <Route path="/track-grievance" element={<Navigate to="/track" replace />} />
        </Routes>
      </Suspense>
    </div>
  );
}

function App() {
  const content = (
    <Router>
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

