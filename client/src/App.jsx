import React, { lazy, Suspense, useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthContext, AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import { Loader2 } from 'lucide-react';

const LandingPage = lazy(() => import('./pages/LandingPage'));
const Admin = lazy(() => import('./pages/Admin'));
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';

// Route-level code splitting for heavy application pages
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Resumes = lazy(() => import('./pages/Resumes'));
const NewSession = lazy(() => import('./pages/NewSession'));
const InterviewSession = lazy(() => import('./pages/InterviewSession'));
const LiveInterviewSession = lazy(() => import('./pages/LiveInterviewSession'));
const SessionDetail = lazy(() => import('./pages/SessionDetail'));
const Analytics = lazy(() => import('./pages/Analytics'));
const CareerHub = lazy(() => import('./pages/CareerHub'));
const CoverLetterGenerator = lazy(() => import('./pages/CoverLetterGenerator'));
const PlacementDrive = lazy(() => import('./pages/PlacementDrive'));
const TechnicalRound = lazy(() => import('./pages/TechnicalRound'));
const Profile = lazy(() => import('./pages/Profile'));

function RouteFallback() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-[#0B2E22]">
      <Loader2 className="w-8 h-8 animate-spin text-[#0B2E22] mb-2" />
      <span className="text-xs font-medium text-[#0B2E22]/70">Loading view...</span>
    </div>
  );
}

function MainLayout() {
  const { user } = useContext(AuthContext);
  const location = useLocation();
  const isLandingPage = location.pathname === '/';
  const isAuthPage = ['/login', '/register', '/forgot-password'].includes(location.pathname);
  const useSidebarLayout = Boolean(user) && !isLandingPage && !isAuthPage;

  return (
    <div
      className={`min-h-screen bg-[#FAFAF7] text-[#0B2E22] selection:bg-[#C6F432] selection:text-[#0B2E22] flex font-sans-body ${
        useSidebarLayout ? 'flex-col lg:flex-row' : 'flex-col'
      }`}
    >
      {!isLandingPage && <Navbar sidebarMode={useSidebarLayout} />}

      <main className="flex-1 min-w-0">
        <Suspense fallback={<RouteFallback />}>
          <Routes>
          {/* Public Landing & Auth Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          <Route path="/admin" element={<ProtectedRoute adminOnly><Admin /></ProtectedRoute>} />
          {/* Protected Application Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/resumes"
            element={
              <ProtectedRoute>
                <Resumes />
              </ProtectedRoute>
            }
          />
          <Route
            path="/new-session"
            element={
              <ProtectedRoute>
                <NewSession />
              </ProtectedRoute>
            }
          />
          <Route
            path="/interview/:id"
            element={
              <ProtectedRoute>
                <InterviewSession />
              </ProtectedRoute>
            }
          />
          <Route
            path="/interview/:id/live"
            element={
              <ProtectedRoute>
                <LiveInterviewSession />
              </ProtectedRoute>
            }
          />
          <Route
            path="/session/:id"
            element={
              <ProtectedRoute>
                <SessionDetail />
              </ProtectedRoute>
            }
          />
          <Route
            path="/analytics"
            element={
              <ProtectedRoute>
                <Analytics />
              </ProtectedRoute>
            }
          />
          <Route
            path="/career-hub"
            element={
              <ProtectedRoute>
                <CareerHub />
              </ProtectedRoute>
            }
          />
          <Route
            path="/cover-letter"
            element={
              <ProtectedRoute>
                <CoverLetterGenerator />
              </ProtectedRoute>
            }
          />
          <Route
            path="/placement-drive"
            element={
              <ProtectedRoute>
                <PlacementDrive />
              </ProtectedRoute>
            }
          />
          <Route
            path="/placement/technical/:sessionId"
            element={
              <ProtectedRoute>
                <TechnicalRound />
              </ProtectedRoute>
            }
          />
          <Route
            path="/placement"
            element={<Navigate to="/placement-drive" replace />}
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />

          {/* Legacy Applications Route Redirect to Career Hub */}
          <Route
            path="/applications"
            element={<Navigate to="/career-hub?tab=applications" replace />}
          />

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </Suspense>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <MainLayout />
      </Router>
    </AuthProvider>
  );
}
