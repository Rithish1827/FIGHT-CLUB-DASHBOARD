import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { Auth } from './pages/Auth';
import { CaptainTasks } from './pages/CaptainTasks';
import { CaptainTeam } from './pages/CaptainTeam';
import { CaptainDashboard } from './pages/CaptainDashboard';
import { MemberDashboard } from './pages/MemberDashboard';
import { MemberActiveTasks } from './pages/MemberActiveTasks';
import { Chat } from './pages/Chat';
import { Projects } from './pages/Projects';
import { ErrorBoundary } from './components/ErrorBoundary';

import { useState } from 'react';
import { Menu } from 'lucide-react';

const AppLayout = ({ children }: { children: React.ReactNode }) => {
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isAuthPage = location.pathname === '/auth';

  if (isAuthPage) {
    return <>{children}</>;
  }

  return (
    <div className="app-layout">
      {/* Mobile top bar */}
      <div className="mobile-topbar" style={{ display: 'none' }}>
        <button className="sh-button sh-button-ghost" onClick={() => setSidebarOpen(!sidebarOpen)} style={{ padding: '0.5rem' }}>
          <Menu size={24} color="var(--primary)" />
        </button>
        <span style={{ fontWeight: 600, fontSize: '1.25rem', color: 'var(--foreground)' }}>Fight Club</span>
        <div style={{ width: '40px' }} /> {/* Right placeholder for balance */}
      </div>

      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      
      {/* Overlay */}
      {sidebarOpen && (
        <div 
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <main className="app-main">
        {children}
      </main>
    </div>
  );
};

import { AuthProvider } from './components/AuthProvider';
import { StickFightBackground } from './components/StickFightBackground';
import { Toaster } from 'react-hot-toast';

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <StickFightBackground />
        <Toaster position="top-right" toastOptions={{
          style: {
            background: 'var(--card)',
            color: 'var(--card-foreground)',
            border: '1px solid var(--border)'
          }
        }} />
        <Router>
          <Routes>
            <Route path="/" element={<Navigate to="/auth" replace />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/captain" element={<Navigate to="/captain/dashboard" replace />} />
            <Route path="/captain/dashboard" element={
              <AppLayout>
                <CaptainDashboard />
              </AppLayout>
            } />
            <Route path="/captain/tasks" element={
              <AppLayout>
                <CaptainTasks />
              </AppLayout>
            } />
            <Route path="/captain/team" element={
              <AppLayout>
                <CaptainTeam />
              </AppLayout>
            } />
            <Route path="/captain/projects" element={
              <AppLayout>
                <Projects />
              </AppLayout>
            } />
            <Route path="/member" element={<Navigate to="/member/active" replace />} />
            <Route path="/member/dashboard" element={
              <AppLayout>
                <MemberDashboard />
              </AppLayout>
            } />
            <Route path="/member/active" element={
              <AppLayout>
                <MemberActiveTasks />
              </AppLayout>
            } />
            <Route path="/member/project" element={
              <AppLayout>
                <Projects />
              </AppLayout>
            } />
            <Route path="/chat" element={
              <AppLayout>
                <div className="chat-page-container">
                  <Chat />
                </div>
              </AppLayout>
            } />

            <Route path="*" element={<Navigate to="/auth" replace />} />
          </Routes>
        </Router>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
