import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Home, LogOut, CheckSquare, Users, MessageSquare } from 'lucide-react';
import { logout } from '../lib/store';
import { cn } from '../lib/utils';
import { useAuth } from './AuthProvider';

export const Sidebar: React.FC<{ isOpen?: boolean; onClose?: () => void }> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const handleLogout = async () => {
    await logout();
    navigate('/auth');
  };

  if (!user) return null;

  return (
    <aside className={cn("app-sidebar", isOpen && "open")}>
      {/* Brand Header */}
      <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div className="sh-flex sh-items-center sh-gap-2">
          <img src="/logo.png" alt="Fight Club Logo" style={{ width: '40px', height: '40px', objectFit: 'contain' }} />
          <span style={{ fontWeight: 600, fontSize: '1.25rem', color: 'var(--foreground)' }}>Fight Club</span>
        </div>
        {onClose && (
          <button className="sh-button sh-button-ghost mobile-close-btn" onClick={onClose} style={{ padding: '0.25rem', height: 'auto', display: 'none' }}>
            <span style={{ fontSize: '1.5rem', lineHeight: 1 }}>&times;</span>
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <div style={{ padding: '1.5rem 1rem', flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5rem', overflowY: 'auto' }}>
        <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--muted-foreground)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem', paddingLeft: '0.5rem' }}>
          Overview
        </div>
        
        <NavLink 
          to={user.role === 'CAPTAIN' ? '/captain' : '/member/dashboard'}
          onClick={onClose}
          className={({ isActive }) => cn(
            "sh-flex sh-items-center sh-gap-2 sh-button sh-button-ghost",
            isActive && "sh-button-secondary font-medium",
            "justify-start text-muted-foreground w-full"
          )}
          style={{ justifyContent: 'flex-start', color: 'var(--foreground)' }}
        >
          <Home size={18} style={{ color: 'var(--muted-foreground)' }} /> Dashboard
        </NavLink>

        {user.role === 'CAPTAIN' && (
          <NavLink 
            to="/captain/team" // Using updated route
            onClick={onClose}
            className={({ isActive }) => cn(
              "sh-flex sh-items-center sh-gap-2 sh-button sh-button-ghost",
              isActive ? "sh-button-secondary font-medium" : "text-muted-foreground",
              "justify-start w-full"
            )}
            style={{ justifyContent: 'flex-start', color: 'var(--foreground)' }}
          >
            <Users size={18} style={{ color: 'var(--muted-foreground)' }} /> Team Members
          </NavLink>
        )}

        <NavLink 
          to={user.role === 'CAPTAIN' ? '/captain/tasks' : '/member/active'}
          onClick={onClose}
          className={({ isActive }) => cn(
            "sh-flex sh-items-center sh-gap-2 sh-button sh-button-ghost",
            isActive ? "sh-button-secondary font-medium" : "text-muted-foreground",
            "justify-start w-full"
          )}
          style={{ justifyContent: 'flex-start', color: 'var(--foreground)' }}
        >
          <CheckSquare size={18} style={{ color: 'var(--muted-foreground)' }} /> {user.role === 'CAPTAIN' ? 'Manage Tasks' : 'Active Tasks'}
        </NavLink>

        <div style={{ margin: '1rem 0 0.5rem', borderTop: '1px solid var(--border)' }} />

        <NavLink 
          to="/chat"
          onClick={onClose}
          className={({ isActive }) => cn(
            "sh-flex sh-items-center sh-gap-2 sh-button sh-button-ghost",
            isActive ? "sh-button-secondary font-medium" : "text-muted-foreground",
            "justify-start w-full"
          )}
          style={{ justifyContent: 'flex-start', color: '#5865F2' }} // Discord color hint
        >
          <MessageSquare size={18} style={{ color: '#5865F2' }} /> Team Discord
        </NavLink>
      </div>

      {/* User Profile Footer */}
      <div style={{ padding: '1rem', borderTop: '1px solid var(--border)' }}>
        <div className="sh-flex sh-items-center sh-gap-2 sh-mb-4" style={{ padding: '0.5rem' }}>
          <div style={{ 
            width: '32px', height: '32px', 
            borderRadius: '9999px', 
            backgroundColor: 'var(--secondary)', 
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 600, color: 'var(--foreground)', fontSize: '0.875rem'
          }}>
            {user?.name?.charAt(0) || 'U'}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 500, fontSize: '0.875rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.name}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--muted-foreground)' }}>{user.role === 'CAPTAIN' ? 'Team Captain' : 'Team Member'}</div>
          </div>
        </div>
        
        <button 
          onClick={handleLogout}
          className="sh-button sh-button-outline sh-w-full"
          style={{ justifyContent: 'center', color: 'var(--muted-foreground)' }}
        >
          <LogOut size={16} style={{ marginRight: '0.5rem' }} /> Log out
        </button>
      </div>
    </aside>
  );
};

