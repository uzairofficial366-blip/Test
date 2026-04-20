import { Bell } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Header({ title }) {
  const { user } = useAuth();
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

  return (
    <header className="header">
      <div>
        <div className="header-title">{title}</div>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>{dateStr}</div>
      </div>
      <div className="header-actions">
        <button className="btn btn-icon btn-ghost" title="Notifications">
          <Bell size={18} />
        </button>
        {user?.rollNumber && (
          <span className="badge badge-purple">{user.rollNumber}</span>
        )}
      </div>
    </header>
  );
}
