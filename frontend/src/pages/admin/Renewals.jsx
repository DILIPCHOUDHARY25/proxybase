import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getRenewals, completeRenewal } from '../../api/admin.api.js';
import { Button } from '../../components/ui/Button.jsx';
import { Avatar } from '../../components/ui/Avatar.jsx';
import { SkeletonCard } from '../../components/ui/Skeleton.jsx';
import { formatDate } from '../../utils/format.js';

const pageVariants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.25, ease: 'easeOut' } },
};

export default function Renewals() {
  const [renewals, setRenewals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('pending');
  const [drawer, setDrawer] = useState(null);
  const [months, setMonths] = useState(1);
  const [completing, setCompleting] = useState(false);

  useEffect(() => {
    getRenewals().then(setRenewals).finally(() => setLoading(false));
  }, []);

  const pending = renewals.filter(r => r.status === 'pending');
  const done = renewals.filter(r => r.status === 'done');

  const handleComplete = async () => {
    if (!drawer) return;
    setCompleting(true);
    try {
      const updated = await completeRenewal(drawer.id, months);
      setRenewals(prev => prev.map(r => r.id === drawer.id ? { ...r, status: 'done', renewed_at: updated.renewed_at, extended_months: months } : r));
      setDrawer(null);
    } catch { } finally { setCompleting(false); }
  };

  // Preview new due date
  const getNewDueDate = (r) => {
    if (!r) return '';
    const base = new Date();
    base.setMonth(base.getMonth() + months);
    return base.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const list = activeTab === 'pending' ? pending : done;

  return (
    <motion.div variants={pageVariants} initial="initial" animate="animate" style={{ padding: '32px' }}>
      <div style={{ marginBottom: '24px' }}>
        <h1 className="font-display" style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>
          Renewals
        </h1>
        <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
          Manage customer renewal requests
        </p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '20px', background: 'rgba(255,255,255,0.02)', borderRadius: 10, padding: '4px', width: 'fit-content' }}>
        {[['pending', 'Pending', pending.length], ['done', 'Completed', done.length]].map(([tab, label, count]) => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            style={{
              padding: '7px 18px', borderRadius: 7, border: 'none', cursor: 'pointer', fontSize: '13px', fontWeight: 500,
              background: activeTab === tab ? 'rgba(255,255,255,0.07)' : 'transparent',
              color: activeTab === tab ? 'var(--text-primary)' : 'var(--text-secondary)',
              transition: 'all 0.15s',
              display: 'flex', alignItems: 'center', gap: '6px',
            }}>
            {label}
            {count > 0 && (
              <span style={{ background: activeTab === tab ? 'var(--accent-blue)' : 'rgba(255,255,255,0.1)', color: '#fff', borderRadius: '8px', fontSize: '10px', fontWeight: 600, padding: '1px 6px' }}>
                {count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* List */}
      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : list.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)' }}>
          {activeTab === 'pending' ? 'No pending renewals. All clear! ✓' : 'No completed renewals yet.'}
        </div>
      ) : (
        <AnimatePresence>
          {list.map(r => (
            <motion.div
              key={r.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: 30 }}
              className="card"
              style={{ padding: '16px 20px', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '14px' }}
            >
              <Avatar name={r.users?.name} size={38} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '3px' }}>
                  {r.users?.name}
                  <span className="font-mono" style={{ fontSize: '10px', color: 'var(--text-muted)', marginLeft: '8px' }}>@{r.users?.username}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <code className="font-mono" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{r.ip}</code>
                  <span className={`pill pill-${r.resource_type === 'proxy' ? 'proxy' : 'vps'}`}>{r.resource_type.toUpperCase()}</span>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                  Requested {formatDate(r.requested_at)}
                </div>
                {r.status === 'done' && (
                  <div style={{ fontSize: '11px', color: 'var(--success)' }}>
                    ✓ Renewed {r.extended_months ? `+${r.extended_months}mo` : ''}
                  </div>
                )}
              </div>
              {activeTab === 'pending' && (
                <Button variant="success" size="sm" onClick={() => { setDrawer(r); setMonths(1); }}>
                  Mark as Renewed
                </Button>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      )}

      {/* Renewal Drawer */}
      <AnimatePresence>
        {drawer && (
          <>
            <motion.div className="drawer-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(null)} />
            <motion.div className="drawer" initial={{ x: 400 }} animate={{ x: 0 }} exit={{ x: 400 }} transition={{ type: 'spring', stiffness: 350, damping: 35 }}>
              <div style={{ padding: '24px', borderBottom: '0.5px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)' }}>Confirm Renewal</h3>
                <button onClick={() => setDrawer(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                </button>
              </div>
              <div style={{ padding: '24px', flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
                  <Avatar name={drawer.users?.name} size={40} />
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>{drawer.users?.name}</div>
                    <code className="font-mono" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{drawer.ip}</code>
                  </div>
                </div>

                <div style={{ marginBottom: '24px' }}>
                  <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '12px' }}>
                    Extend by: <strong style={{ color: 'var(--text-primary)' }}>{months} {months === 1 ? 'month' : 'months'}</strong>
                  </label>
                  <input
                    type="range"
                    min={1} max={12} value={months}
                    onChange={e => setMonths(parseInt(e.target.value))}
                    style={{ width: '100%', accentColor: 'var(--accent-blue)' }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                    <span>1 mo</span><span>12 mo</span>
                  </div>
                </div>

                <div style={{ background: 'rgba(59,130,246,0.05)', border: '0.5px solid rgba(59,130,246,0.15)', borderRadius: 8, padding: '12px 16px' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>New due date</div>
                  <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)' }}>{getNewDueDate(drawer)}</div>
                </div>
              </div>
              <div style={{ padding: '16px 24px', borderTop: '0.5px solid var(--border)', display: 'flex', gap: '8px' }}>
                <Button variant="ghost" style={{ flex: 1 }} onClick={() => setDrawer(null)}>Cancel</Button>
                <Button variant="success" style={{ flex: 1 }} loading={completing} onClick={handleComplete}>
                  Confirm Renewal
                </Button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
