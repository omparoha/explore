import { lazy, Suspense, useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';

const LandingPage = lazy(() => import('./pages/LandingPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const DestinationDetailsPage = lazy(() => import('./pages/DestinationDetailsPage'));
const TripPlannerPage = lazy(() => import('./pages/TripPlannerPage'));
const MyTripsPage = lazy(() => import('./pages/MyTripsPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const ChatAssistantModal = lazy(() => import('./components/ChatAssistantDrawer'));

function PageLoader() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16">
      <div className="space-y-4 animate-pulse">
        <div className="h-10 w-64 rounded-xl bg-slate-200" />
        <div className="h-56 rounded-2xl bg-slate-200" />
      </div>
    </div>
  );
}

export default function App() {
  const [chatOpen, setChatOpen] = useState(false);
  const [chatDestination, setChatDestination] = useState('');

  const openAssistant = (destinationName = '') => {
    if (typeof destinationName === 'string') {
      setChatDestination(destinationName);
    }
    setChatOpen(true);
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar onOpenChat={() => openAssistant('')} />

      <main className="flex-1">
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<LandingPage onOpenChat={() => openAssistant('')} />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage onOpenChat={() => openAssistant('')} />
                </ProtectedRoute>
              }
            />
            <Route
              path="/destinations/:name"
              element={<DestinationDetailsPage onOpenChat={openAssistant} />}
            />
            <Route
              path="/planner"
              element={<TripPlannerPage onOpenChat={openAssistant} />}
            />
            <Route
              path="/trips"
              element={
                <ProtectedRoute>
                  <MyTripsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="*"
              element={
                <div className="mx-auto max-w-xl px-4 py-24 text-center">
                  <h1 className="font-display text-3xl font-extrabold text-slate-900">Page not found</h1>
                  <p className="mt-2 text-slate-600">The destination or route you requested does not exist.</p>
                </div>
              }
            />
          </Routes>
        </Suspense>
      </main>

      <Footer />

      {chatOpen && (
        <Suspense fallback={null}>
          <ChatAssistantModal
            isOpen={chatOpen}
            onClose={() => setChatOpen(false)}
            initialDestination={chatDestination}
          />
        </Suspense>
      )}
    </div>
  );
}
