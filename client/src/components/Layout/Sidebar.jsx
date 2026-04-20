import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard, Users, ClipboardList, Building2,
  BarChart3, GraduationCap, FileText, LogOut, ShieldCheck,
} from 'lucide-react';

const adminNav = [
  { label: 'Dashboard', to: '/admin', icon: LayoutDashboard },
  { label: 'Students', to: '/admin/users', icon: Users },
  { label: 'Tests', to: '/admin/tests', icon: ClipboardList },
  { label: 'Test Centers', to: '/admin/centers', icon: Building2 },
  { label: 'Results', to: '/admin/results', icon: BarChart3 },
];

const studentNav = [
  { label: 'Dashboard', to: '/student', icon: LayoutDashboard },
  { label: 'My Results', to: '/student/results', icon: FileText },
];

export default function Sidebar() {
  const { user, logout, isAdmin } = useAuth();
  const nav = isAdmin ? adminNav : studentNav;
  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'U';

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-text">TestHub</div>
        <div className="logo-sub">Exam Management</div>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section-label">{isAdmin ? 'Administration' : 'Student Portal'}</div>
        {nav.map(({ label, to, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/admin' || to === '/student'}
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
          >
            <Icon className="nav-icon" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="user-card-sidebar" style={{ marginBottom: 10 }}>
          <div className="user-avatar">{initials}</div>
          <div className="user-info-sidebar">
            <div className="user-name-sidebar">{user?.name}</div>
            <div className="user-role-sidebar">{user?.role}</div>
          </div>
          {isAdmin && <ShieldCheck size={16} style={{ color: 'var(--accent-light)', flexShrink: 0 }} />}
        </div>
        <button
          onClick={logout}
          className="btn btn-ghost btn-sm"
          style={{ width: '100%', justifyContent: 'center' }}
        >
          <LogOut size={15} /> Logout
        </button>
      </div>
    </aside>
  );
}
