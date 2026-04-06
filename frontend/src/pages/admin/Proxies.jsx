import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getProxies, syncProxies, assignProxy, deleteProxy, getUsers } from '../../api/admin.api.js';
import { StatusPill } from '../../components/ui/StatusPill.jsx';
import { CopyButton } from '../../components/ui/CopyButton.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Avatar } from '../../components/ui/Avatar.jsx';
import { SkeletonRow } from '../../components/ui/Skeleton.jsx';
import { formatDate, getStatus } from '../../utils/format.js';

const pageVariants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.25, ease: 'easeOut' } },
};

const containerVariants = { animate: { transition: { staggerChildren: 0.04 } } };
const rowVariants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.18 } },
};

export default function Proxies() {
  const [proxies, setProxies] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState('');
  const [drawer, setDrawer] = useState(null); // proxy object or null
  const [assigning, setAssigning] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [filterProtocol, setFilterProtocol] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  useEffect(() => {
    Promise.all([getProxies(), getUsers()]).then(([p, u]) => {
      setProxies(p);
      setUsers(u);
    }).finally(() => setLoading(false));
  }, []);

  const handleSync = async () => {
    setSyncing(true); setSyncMsg('');
    try {
      const data = await syncProxies();
      setProxies(data);
      setSyncMsg(`Synced ${data.length} proxies`);
      setTimeout(() => setSyncMsg(''), 4000);
    } catch (e) {
      setSyncMsg('Sync failed: ' + (e.response?.data?.error || e.message));
    } finally { setSyncing(false); }
  };

  const handleAssign = async () => {
    if (!drawer) return;
    setAssigning(true);
    try {
      const updated = await assignProxy(drawer.id, selectedUserId || null);
      setProxies(prev => prev.map(p => p.id === drawer.id ? { ...p, ...updated } : p));
      setDrawer(null);
    } catch { /* ignore */ }
    finally { setAssigning(false); }
  };

  const handleDelete = async (id) => {
    setDeletingId(id);
    try {
      await deleteProxy(id);
      setProxies(prev => prev.filter(p => p.id !== id));
    } catch { /* ignore */ }
    finally { setDeletingId(null); setConfirmDelete(null); }
  };

  const filteredProxies = proxies.filter(p => {
    const status = getStatus(p.due_date, p.renewal_pending);
    if (filterProtocol !== 'all' && p.protocol !== filterProtocol) return false;
    if (filterStatus !== 'all' && status !== filterStatus) return false;
    return true;
  });

  const filteredUsers = users.filter(u =>
    u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
    u.username.toLowerCase().includes(userSearch.toLowerCase())
  );

  const proxyString = (p) => `${p.ip}:${p.port}:${p.proxy_username || ''}:***`;

  return (
    <motion.div variants={pageVariants} initial="initial" animate="animate" style={{ padding: '32px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
        <h1 className="font-display" style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)' }}>
          Proxies <span style={{ color: 'var(--text-muted)', fontWeight: 400, fontSize: '16px' }}>({proxies.length})</span>
        </h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {syncMsg && (
            <span style={{ fontSize: '12px', color: syncMsg.includes('fail') ? 'var(--danger)' : 'var(--success)' }}>
              {syncMsg}
            </span>
          )}
          <Button onClick={handleSync} loading={syncing} variant="primary">
            {!syncing && (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                style={{ animation: syncing ? 'spin 1s linear infinite' : 'none' }}>
                <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
                <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
              </svg>
            )}
            {syncing ? 'Syncing...' : 'Sync from proxy-seller'}
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
        {['all', 'HTTP', 'SOCKS5'].map(p => (
          <button key={p} onClick={() => setFilterProtocol(p)}
            className="btn btn-ghost btn-sm"
            style={{ color: filterProtocol === p ? 'var(--text-primary)' : undefined, borderColor: filterProtocol === p ? 'rgba(255,255,255,0.2)' : undefined }}>
            {p === 'all' ? 'All Protocols' : p}
          </button>
        ))}
        <div style={{ borderLeft: '0.5px solid var(--border)', margin: '0 4px' }} />
        {['all', 'active', 'expiring', 'expired', 'pending'].map(s => (
          <button key={s} onClick={() => setFilterStatus(s)}
            className="btn btn-ghost btn-sm"
            style={{ color: filterStatus === s ? 'var(--text-primary)' : undefined, borderColor: filterStatus === s ? 'rgba(255,255,255,0.2)' : undefined }}>
            {s.charAt(0).toUpperCase() + s.slice(1)}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Proxy String</th>
              <th>Protocol</th>
              <th>Location</th>
              <th>Assigned To</th>
              <th>Due Date</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <motion.tbody variants={containerVariants} animate="animate">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
            ) : filteredProxies.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '48px 0', color: 'var(--text-muted)' }}>
                  {proxies.length === 0
                    ? 'No proxies yet. Click "Sync from proxy-seller" to get started.'
                    : 'No proxies match the current filters.'}
                </td>
              </tr>
            ) : (
              filteredProxies.map(proxy => (
                <motion.tr key={proxy.id} variants={rowVariants}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <code className="font-mono" style={{ fontSize: '12px', color: 'var(--text-primary)' }}>
                        {proxy.ip}:{proxy.port}:{proxy.proxy_username || 'user'}:***
                      </code>
                      <CopyButton text={`${proxy.ip}:${proxy.port}:${proxy.proxy_username}:***`} size="sm" />
                    </div>
                  </td>
                  <td>
                    <span className={`pill ${proxy.protocol === 'SOCKS5' ? 'pill-vps' : 'pill-proxy'}`}>
                      {proxy.protocol}
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>{proxy.location || '—'}</td>
                  <td>
                    {proxy.users ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Avatar name={proxy.users.name} size={22} />
                        <span style={{ fontSize: '12px', color: 'var(--text-primary)' }}>{proxy.users.name}</span>
                      </div>
                    ) : (
                      <span style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontSize: '12px' }}>— Unassigned</span>
                    )}
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>{formatDate(proxy.due_date)}</td>
                  <td><StatusPill dueDate={proxy.due_date} renewalPending={proxy.renewal_pending} /></td>
                  <td>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <Button size="sm" variant="ghost" onClick={() => { setDrawer(proxy); setSelectedUserId(proxy.assigned_to || ''); setUserSearch(''); }}>
                        {proxy.assigned_to ? 'Reassign' : 'Assign'}
                      </Button>
                      {confirmDelete === proxy.id ? (
                        <>
                          <Button size="sm" variant="danger" loading={deletingId === proxy.id} onClick={() => handleDelete(proxy.id)}>Confirm</Button>
                          <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(null)}>Cancel</Button>
                        </>
                      ) : (
                        <Button size="sm" variant="danger" onClick={() => setConfirmDelete(proxy.id)}>Delete</Button>
                      )}
                    </div>
                  </td>
                </motion.tr>
              ))
            )}
          </motion.tbody>
        </table>
      </div>

      {/* Assign Drawer */}
      <AnimatePresence>
        {drawer && (
          <>
            <motion.div className="drawer-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(null)} />
            <motion.div className="drawer" initial={{ x: 400 }} animate={{ x: 0 }} exit={{ x: 400 }} transition={{ type: 'spring', stiffness: 350, damping: 35 }}>
              <div style={{ padding: '24px', borderBottom: '0.5px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)' }}>Assign Proxy</h3>
                <button onClick={() => setDrawer(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                </button>
              </div>
              <div style={{ padding: '20px', flex: 1, overflowY: 'auto' }}>
                <code className="font-mono" style={{ fontSize: '12px', color: 'var(--text-secondary)', background: 'rgba(255,255,255,0.04)', padding: '8px 12px', borderRadius: 8, display: 'block', marginBottom: '20px' }}>
                  {drawer.ip}:{drawer.port}
                </code>

                <div style={{ marginBottom: '12px' }}>
                  <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
                    Select customer
                  </label>
                  <input
                    className="input-base"
                    placeholder="Search by name or username..."
                    value={userSearch}
                    onChange={e => setUserSearch(e.target.value)}
                    style={{ marginBottom: '8px' }}
                  />
                </div>

                {/* Unassign option */}
                <button
                  onClick={() => setSelectedUserId('')}
                  style={{
                    width: '100%', padding: '10px 12px', borderRadius: 8, cursor: 'pointer',
                    background: selectedUserId === '' ? 'rgba(255,255,255,0.06)' : 'transparent',
                    border: `0.5px solid ${selectedUserId === '' ? 'rgba(255,255,255,0.15)' : 'transparent'}`,
                    color: 'var(--text-secondary)', textAlign: 'left', fontSize: '13px', marginBottom: '4px',
                  }}
                >
                  — Unassigned
                </button>

                {filteredUsers.map(u => (
                  <button
                    key={u.id}
                    onClick={() => setSelectedUserId(u.id)}
                    style={{
                      width: '100%', padding: '10px 12px', borderRadius: 8, cursor: 'pointer',
                      background: selectedUserId === u.id ? 'rgba(59,130,246,0.08)' : 'transparent',
                      border: `0.5px solid ${selectedUserId === u.id ? 'rgba(59,130,246,0.2)' : 'transparent'}`,
                      textAlign: 'left', display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px',
                    }}
                  >
                    <Avatar name={u.name} size={28} />
                    <div>
                      <div style={{ fontSize: '13px', color: 'var(--text-primary)', fontWeight: 500 }}>{u.name}</div>
                      <div className="font-mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>@{u.username}</div>
                    </div>
                  </button>
                ))}
              </div>
              <div style={{ padding: '16px 20px', borderTop: '0.5px solid var(--border)', display: 'flex', gap: '8px' }}>
                <Button variant="ghost" style={{ flex: 1 }} onClick={() => setDrawer(null)}>Cancel</Button>
                <Button style={{ flex: 1 }} loading={assigning} onClick={handleAssign}>
                  {selectedUserId ? 'Assign' : 'Unassign'}
                </Button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
