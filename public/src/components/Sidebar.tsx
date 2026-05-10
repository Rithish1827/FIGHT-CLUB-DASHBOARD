import React, { useState, useEffect, useRef } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { Home, LogOut, CheckSquare, Users, MessageSquare, Folder, Moon, Sun, Code } from 'lucide-react';
import { logout, subscribeToChat, subscribeToMyTasks, getAvailableRoomsForUser } from '../lib/store';
import { cn } from '../lib/utils';
import { useAuth } from './AuthProvider';
import toast from 'react-hot-toast';

const showBrowserNotification = async (title: string, options: NotificationOptions, onClick?: () => void) => {
  if (!('Notification' in window) || window.Notification.permission !== 'granted') return;
  try {
    const notification = new window.Notification(title, options);
    if (onClick) {
      notification.onclick = () => {
        window.focus();
        onClick();
        notification.close();
      };
    }
  } catch (e) {
    if ('serviceWorker' in navigator) {
      try {
        const registration = await navigator.serviceWorker.ready;
        if (registration) {
          await registration.showNotification(title, options);
        }
      } catch (swError) {
        console.error('Service Worker Notification failed:', swError);
      }
    }
  }
};

export const Sidebar: React.FC<{ isOpen?: boolean; onClose?: () => void }> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, setUser } = useAuth();
  
  const [unreadCount, setUnreadCount] = useState(0);
  const [projectUnreadCount, setProjectUnreadCount] = useState(0);
  const [unreadTasksCount, setUnreadTasksCount] = useState(0);

  const [isDark, setIsDark] = useState(() => {
    return document.documentElement.classList.contains('dark') || localStorage.getItem('theme') === 'dark';
  });

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  const toggleTheme = () => setIsDark(!isDark);

  const globalReadTimeRef = useRef(0);
  const projectReadTimeRef = useRef(0);
  const globalPrevCountRef = useRef(0);
  const projectPrevCountRef = useRef(0);

  const knownTaskIdsRef = useRef<Set<string>>(new Set());
  const initialTaskLoadRef = useRef(true);

  // Initialize read times from local storage on user change
  useEffect(() => {
    if (!user) return;
    globalReadTimeRef.current = parseInt(localStorage.getItem(`read_global_${user.id}`) || '0', 10);
    if (user.teamId) {
        projectReadTimeRef.current = parseInt(localStorage.getItem(`read_project_${user.teamId}_${user.id}`) || '0', 10);
    }
  }, [user]);

  // Update read times when route changes
  useEffect(() => {
    if (!user) return;
    
    // Set initially when landing on the path
    if (location.pathname === '/chat') {
      setUnreadCount(0);
      globalPrevCountRef.current = 0;
      localStorage.setItem(`read_global_${user.id}`, Date.now().toString());
    }
    if ((location.pathname === '/member/project' && user.role === 'MEMBER') || (location.pathname === '/captain/projects' && user.role === 'CAPTAIN')) {
      setProjectUnreadCount(0);
      projectPrevCountRef.current = 0;
      if (user.teamId) {
        localStorage.setItem(`read_project_${user.teamId}_${user.id}`, Date.now().toString());
      }
    }
    if (location.pathname === '/member/active' || location.pathname === '/captain/tasks') {
      setUnreadTasksCount(0);
      localStorage.setItem(`read_tasks_${user.id}`, Date.now().toString());
    }

    // Update storage when leaving the path so no notifications trigger for messages already seen while on the tab
    return () => {
      if (location.pathname === '/chat') {
        localStorage.setItem(`read_global_${user.id}`, Date.now().toString());
      }
      if ((location.pathname === '/member/project' && user.role === 'MEMBER') || (location.pathname === '/captain/projects' && user.role === 'CAPTAIN')) {
        setProjectUnreadCount(0);
        projectPrevCountRef.current = 0;
        if (user.teamId) {
          localStorage.setItem(`read_project_${user.teamId}_${user.id}`, Date.now().toString());
        }
      }
      if (location.pathname === '/member/active' || location.pathname === '/captain/tasks') {
        localStorage.setItem(`read_tasks_${user.id}`, Date.now().toString());
      }
    };
  }, [location.pathname, user]);

  useEffect(() => {
    if (!user) return;
    
    if ('Notification' in window && window.Notification.permission === 'default') {
      try {
        window.Notification.requestPermission().catch(() => {});
      } catch (e) {
        console.warn("Notification request disabled", e);
      }
    }

    const unsubGlobal = subscribeToChat('global', (messages) => {
      if (window.location.pathname === '/chat') {
        setUnreadCount(0);
        globalPrevCountRef.current = 0;
        localStorage.setItem(`read_global_${user.id}`, Date.now().toString());
        return;
      }

      const currentRead = parseInt(localStorage.getItem(`read_global_${user.id}`) || '0', 10);
      const unreadMsgs = messages.filter(m => m.createdAt > currentRead && m.userId !== user.id);
      
      const c = unreadMsgs.length;
      if (c > globalPrevCountRef.current) {
         const msg = `You have ${c - globalPrevCountRef.current} new message(s) in Team Discord!`;
         toast((t) => (
           <div 
             onClick={() => { toast.dismiss(t.id); navigate('/chat'); }}
             style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column' }}
           >
             <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
               <span>💬</span>
               <span style={{ fontWeight: 500 }}>{msg}</span>
             </div>
             <span style={{ fontSize: '0.75rem', color: 'var(--muted-foreground)', marginTop: '0.25rem', paddingLeft: '1.5rem' }}>Click to view</span>
           </div>
         ));
         showBrowserNotification(`Team Discord`, { body: msg, icon: '/logo.png' }, () => navigate('/chat'));
      }
      
      setUnreadCount(c);
      globalPrevCountRef.current = c;
    });

    let unsubs: (() => void)[] = [];
    let projectCountsRef: Record<string, number> = {};

    getAvailableRoomsForUser(user).then(rooms => {
      const projectRooms = rooms.filter(r => r.id !== 'global');
      
      projectRooms.forEach(room => {
        const unsub = subscribeToChat(room.id, (messages) => {
          const isViewingProject = (window.location.pathname === '/member/project' && user.role === 'MEMBER') || 
                                   (window.location.pathname === '/captain/projects' && user.role === 'CAPTAIN');
          
          if (isViewingProject) {
            setProjectUnreadCount(0);
            projectPrevCountRef.current = 0;
            localStorage.setItem(`read_project_${room.id}_${user.id}`, Date.now().toString());
            return;
          }

          let storedRead = parseInt(localStorage.getItem(`read_project_${room.id}_${user.id}`) || '0', 10);
          const unreadMsgs = messages.filter(m => m.createdAt > storedRead && m.userId !== user.id);
          projectCountsRef[room.id] = unreadMsgs.length;

          const total = Object.values(projectCountsRef).reduce((a, b) => a + b, 0);
          
          if (total > projectPrevCountRef.current) {
             const msg = `You have ${total - projectPrevCountRef.current} new message(s) in Project Discord!`;
             const route = user.role === 'CAPTAIN' ? '/captain/projects' : '/member/project';
             toast((t) => (
               <div 
                 onClick={() => { toast.dismiss(t.id); navigate(route); }}
                 style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column' }}
               >
                 <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                   <span>💬</span>
                   <span style={{ fontWeight: 500 }}>{msg}</span>
                 </div>
                 <span style={{ fontSize: '0.75rem', color: 'var(--muted-foreground)', marginTop: '0.25rem', paddingLeft: '1.5rem' }}>Click to view</span>
               </div>
             ));
             showBrowserNotification(`Project Discord`, { body: msg, icon: '/logo.png' }, () => navigate(route));
          }
          
          setProjectUnreadCount(total);
          projectPrevCountRef.current = total;
        });
        unsubs.push(unsub);
      });
    });

    return () => {
      unsubGlobal();
      unsubs.forEach(fn => fn());
    };
  }, [user]);

  useEffect(() => {
    if (!user || user.role !== 'MEMBER') return;

    const unsubscribe = subscribeToMyTasks(user.id, (tasks) => {
      const pendingTasks = tasks.filter(t => t.status === 'PENDING');
      const storedRead = parseInt(localStorage.getItem(`read_tasks_${user.id}`) || '0', 10);
      const unreadTasks = pendingTasks.filter(t => t.createdAt > storedRead);
      
      let newTasksCount = 0;
      pendingTasks.forEach(t => {
        if (!knownTaskIdsRef.current.has(t.id)) {
          knownTaskIdsRef.current.add(t.id);
          if (!initialTaskLoadRef.current) newTasksCount++;
        }
      });
      
      if (newTasksCount > 0) {
        const route = user.role === 'CAPTAIN' ? '/captain/tasks' : '/member/active';
        toast((t) => (
          <div 
            onClick={() => { toast.dismiss(t.id); navigate(route); }}
            style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column' }}
          >
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <span>📋</span>
              <span style={{ fontWeight: 500 }}>New Task Assigned!</span>
            </div>
            <span style={{ fontSize: '0.75rem', color: 'var(--muted-foreground)', marginTop: '0.25rem', paddingLeft: '1.5rem' }}>Click to view</span>
          </div>
        ));
        showBrowserNotification(`New Task Assigned!`, { body: `You have new assignments.`, icon: '/logo.png' }, () => navigate(route));
      }

      initialTaskLoadRef.current = false;
      
      if (window.location.pathname !== '/member/active' && window.location.pathname !== '/captain/tasks') {
        setUnreadTasksCount(unreadTasks.length);
      }
    });

    return () => unsubscribe();
  }, [user]);
  

  const handleLogout = async () => {
    try {
      await logout();
    } catch (e) {
      console.error('Logout error', e);
    }
    // Force clear the session from the context to prevent weird redirects
    setUser(null);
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
            "justify-start w-full relative"
          )}
          style={{ justifyContent: 'flex-start', color: 'var(--foreground)' }}
        >
          <CheckSquare size={18} style={{ color: 'var(--muted-foreground)' }} /> 
          <span style={{ flex: 1, textAlign: 'left' }}>{user.role === 'CAPTAIN' ? 'Manage Tasks' : 'Active Tasks'}</span>
          {user.role === 'MEMBER' && unreadTasksCount > 0 && (
            <span style={{ 
              backgroundColor: 'var(--primary)', 
              color: 'white', 
              fontSize: '0.7rem', 
              fontWeight: 'bold', 
              padding: '2px 6px', 
              borderRadius: '999px',
              marginLeft: 'auto'
            }}>
              {unreadTasksCount}
            </span>
          )}
        </NavLink>

        <NavLink 
          to={user.role === 'CAPTAIN' ? '/captain/projects' : '/member/project'}
          onClick={onClose}
          className={({ isActive }) => cn(
            "sh-flex sh-items-center sh-gap-2 sh-button sh-button-ghost",
            isActive ? "sh-button-secondary font-medium" : "text-muted-foreground",
            "justify-start w-full relative"
          )}
          style={{ justifyContent: 'flex-start', color: 'var(--foreground)' }}
        >
          <Folder size={18} style={{ color: 'var(--muted-foreground)' }} /> 
          <span style={{ flex: 1, textAlign: 'left' }}>{user.role === 'CAPTAIN' ? 'Project Teams' : 'My Project'}</span>
          {projectUnreadCount > 0 && (
            <span style={{ 
              backgroundColor: '#ef4444', 
              color: 'white', 
              fontSize: '0.7rem', 
              fontWeight: 'bold', 
              padding: '2px 6px', 
              borderRadius: '999px',
              marginLeft: 'auto'
            }}>
              {projectUnreadCount}
            </span>
          )}
        </NavLink>

        <NavLink 
          to="/practice"
          onClick={onClose}
          className={({ isActive }) => cn(
            "sh-flex sh-items-center sh-gap-2 sh-button sh-button-ghost",
            isActive ? "sh-button-secondary font-medium" : "text-muted-foreground",
            "justify-start w-full relative"
          )}
          style={{ justifyContent: 'flex-start', color: 'var(--foreground)' }}
        >
          <Code size={18} style={{ color: 'var(--muted-foreground)' }} /> 
          <span style={{ flex: 1, textAlign: 'left' }}>Coding Practice</span>
        </NavLink>

        <div style={{ margin: '1rem 0 0.5rem', borderTop: '1px solid var(--border)' }} />

        <NavLink 
          to="/chat"
          onClick={onClose}
          className={({ isActive }) => cn(
            "sh-flex sh-items-center sh-gap-2 sh-button sh-button-ghost",
            isActive ? "sh-button-secondary font-medium" : "text-muted-foreground",
            "justify-start w-full relative"
          )}
          style={{ justifyContent: 'flex-start', color: '#5865F2' }} // Discord color hint
        >
          <MessageSquare size={18} style={{ color: '#5865F2' }} /> 
          <span style={{ flex: 1, textAlign: 'left' }}>Team Discord</span>
          {unreadCount > 0 && (
            <span style={{ 
              backgroundColor: '#ef4444', 
              color: 'white', 
              fontSize: '0.7rem', 
              fontWeight: 'bold', 
              padding: '2px 6px', 
              borderRadius: '999px',
              marginLeft: 'auto'
            }}>
              {unreadCount}
            </span>
          )}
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
        
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            onClick={toggleTheme}
            className="sh-button sh-button-outline"
            style={{ padding: '0 0.75rem', color: 'var(--foreground)' }}
            title={`Switch to ${isDark ? 'Light' : 'Dark'} Mode`}
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          
          <button 
            onClick={handleLogout}
            className="sh-button sh-button-outline"
            style={{ flex: 1, justifyContent: 'center', color: 'var(--muted-foreground)' }}
          >
            <LogOut size={16} style={{ marginRight: '0.5rem' }} /> Log out
          </button>
        </div>
      </div>
    </aside>
  );
};

