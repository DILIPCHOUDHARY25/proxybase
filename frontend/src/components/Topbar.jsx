import { useAuth } from '../hooks/useAuth.js';
import { Avatar } from './ui/Avatar.jsx';
import { Button } from './ui/Button.jsx';

export const Topbar = ({ onChangePassword }) => {
  const { user, logout } = useAuth();

  return (
    <header style={{
      height: '60px',
      background: 'var(--bg-surface)',
      borderBottom: '0.5px solid var(--border)',
      display: 'flex',
      alignItems: 'center',
      padding: '0 24px',
      gap: '16px',
      position: 'sticky', top: 0, zIndex: 20,
    }}>
      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginRight: 'auto' }}>
        <div style={{
          width: 28, height: 28, borderRadius: 7,
          background: 'linear-gradient(135deg, var(--accent-blue), var(--accent-indigo))',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 0 10px rgba(99,102,241,0.35)',
        }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
            <circle cx="12" cy="12" r="10" /><line x1="2" y1="12" x2="22" y2="12" />
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
          </svg>
        </div>
        <span className="font-display" style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
          ProxyBase
        </span>
      </div>

      {/* Username */}
      <span className="font-mono" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
        @{user?.username}
      </span>

      {/* Change password */}
      <Button variant="ghost" size="sm" onClick={onChangePassword}>
        Change Password
      </Button>

      {/* Avatar + Signout */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Avatar name={user?.name || user?.username} size={30} />
        <button
          onClick={logout}
          title="Sign out"
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '4px' }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" />
          </svg>
        </button>
      </div>
    </header>
  );
};

export default Topbar;
