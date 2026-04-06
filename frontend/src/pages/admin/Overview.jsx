import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { getStats, getRenewals, completeRenewal } from '../../api/admin.api.js';
import { SkeletonStatCard } from '../../components/ui/Skeleton.jsx';
import { Avatar } from '../../components/ui/Avatar.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { formatDate, daysLeft } from '../../utils/format.js';

const pageVariants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.25, ease: 'easeOut' } },
};

const StatCard = ({ label, value, accent, icon, subtitle }) => {
  return (
    <motion.div
      className={`card stat-card accent-${accent}`}
      style={{ padding: '20px' }}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
        <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 500 }}>
          {label}
        </span>
        <span style={{ opacity: 0.5 }}>{icon}</span>
      </div>
      <div className="font-display" style={{ fontSize: '32px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1 }}>
        {value ?? '—'}
      </div>
      {subtitle && (
        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '8px' }}>
          {subtitle}
        </div>
      )}
    </motion.div>
  );
};

export default function Overview() {
  const [stats, setStats] = useState(null);
  const [pending, setPending] = useState([]);
  const [loadingStats, setLoadingStats] = useState(true);
  const [completingId, setCompletingId] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([getStats(), getRenewals()]).then(([s, r]) => {
      setStats(s);
      setPending(r.filter(x => x.status === 'pending'));
    }).finally(() => setLoadingStats(false));
  }, []);

  const handleComplete = async (id) => {
    setCompletingId(id);
    try {
      await completeRenewal(id, 1);
      setPending(prev => prev.filter(p => p.id !== id));
      setStats(s => ({ ...s, pendingRenewals: (s.pendingRenewals || 1) - 1 }));
    } catch { /* ignore */ }
    finally { setCompletingId(null); }
  };

  const statsData = [
    {
      label: 'Total Proxies', accent: 'blue', value: stats?.totalProxies,
      subtitle: `${stats?.unassigned ?? 0} unassigned`,
      icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent-blue)" strokeWidth="1.8"><circle cx="12" cy="12" r="10" /><line x1="2" y1="12" x2="22" y2="12" /></svg>,
    },
    {
      label: 'VPS Servers', accent: 'indigo', value: stats?.totalVps,
      subtitle: 'Managed servers',
      icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent-indigo)" strokeWidth="1.8"><rect x="2" y="3" width="20" height="14" rx="2" /><line x1="8" y1="21" x2="16" y2="21" /><line x1="12" y1="17" x2="12" y2="21" /></svg>,
    },
    {
      label: 'Customers', accent: 'success', value: stats?.customers,
      subtitle: 'Active accounts',
      icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="1.8"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /></svg>,
    },
    {
      label: 'Expiring Soon', accent: 'warning', value: stats?.expiringSoon,
      subtitle: 'Within 14 days',
      icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--warning)" strokeWidth="1.8"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>,
    },
  ];

  return (
    <motion.div variants={pageVariants} initial="initial" animate="animate" style={{ padding: '32px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '28px' }}>
        <div>
          <h1 className="font-display" style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)' }}>
            Overview
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <Button variant="ghost" size="sm" onClick={() => navigate('/admin/users')}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
            Create User
          </Button>
          <Button size="sm" onClick={() => navigate('/admin/vps')}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
            Add VPS
          </Button>
        </div>
      </div>

      {/* Stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '28px' }}>
        {loadingStats ? (
          Array.from({ length: 4 }).map((_, i) => <SkeletonStatCard key={i} />)
        ) : (
          statsData.map(s => <StatCard key={s.label} {...s} />)
        )}
      </div>

      {/* Pending renewals */}
      {pending.length > 0 && (
        <div className="card" style={{ padding: '20px', marginBottom: '24px' }}>
          <h2 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '16px', color: 'var(--text-primary)' }}>
            Pending Renewals
            <span className="pill pill-pending" style={{ marginLeft: '10px' }}>{pending.length}</span>
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {pending.map(r => (
              <motion.div
                key={r.id}
                layout
                exit={{ opacity: 0, x: 20 }}
                style={{
                  display: 'flex', alignItems: 'center', gap: '12px',
                  padding: '12px', borderRadius: '8px',
                  background: 'rgba(255,255,255,0.02)',
                  border: '0.5px solid var(--border)',
                }}
              >
                <Avatar name={r.users?.name || r.users?.username} size={32} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)' }}>
                    {r.users?.name}
                  </div>
                  <div className="font-mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    {r.ip} · <span className={`pill pill-${r.resource_type === 'proxy' ? 'proxy' : 'vps'}`}>{r.resource_type.toUpperCase()}</span>
                  </div>
                </div>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  {formatDate(r.requested_at)}
                </span>
                <Button
                  size="sm"
                  variant="success"
                  loading={completingId === r.id}
                  onClick={() => handleComplete(r.id)}
                >
                  Mark Renewed
                </Button>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Quick links */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
        {[
          { label: 'Manage Proxies', desc: 'Sync, assign, and view all proxies', to: '/admin/proxies', color: 'var(--accent-blue)' },
          { label: 'Manage VPS', desc: 'Add and assign VPS servers', to: '/admin/vps', color: 'var(--accent-indigo)' },
          { label: 'Renewal Requests', desc: 'Review and process pending renewals', to: '/admin/renewals', color: 'var(--warning)' },
        ].map(item => (
          <button
            key={item.to}
            onClick={() => navigate(item.to)}
            className="card"
            style={{ padding: '18px', textAlign: 'left', cursor: 'pointer', border: 'none', background: 'rgba(255,255,255,0.02)' }}
          >
            <div style={{ fontSize: '13px', fontWeight: 600, color: item.color, marginBottom: '4px' }}>
              {item.label} →
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{item.desc}</div>
          </button>
        ))}
      </div>
    </motion.div>
  );
}
