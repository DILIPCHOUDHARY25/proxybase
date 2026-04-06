import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { getUsers, createUser, deleteUser } from '../../api/admin.api.js';
import { Modal } from '../../components/ui/Modal.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Avatar } from '../../components/ui/Avatar.jsx';
import { CopyButton } from '../../components/ui/CopyButton.jsx';
import { SkeletonCard } from '../../components/ui/Skeleton.jsx';
import { genUsername, genPassword } from '../../utils/generators.js';
import { formatDate } from '../../utils/format.js';

const pageVariants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.25, ease: 'easeOut' } },
};

const containerVariants = { animate: { transition: { staggerChildren: 0.05 } } };
const cardVariants = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.22 } },
};

export default function Users() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [credentials, setCredentials] = useState(null); // shown once
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    getUsers().then(setUsers).finally(() => setLoading(false));
  }, []);

  const handleCreate = async () => {
    if (!name.trim()) { setCreateError('Name is required.'); return; }
    setCreating(true); setCreateError('');
    const username = genUsername(name);
    const password = genPassword();
    try {
      const user = await createUser({ name, username, password });
      setUsers(prev => [{ ...user, proxyCount: 0, vpsCount: 0 }, ...prev]);
      setCredentials({ name: user.name, username: user.username, password });
      setName('');
    } catch (err) {
      setCreateError(err.response?.data?.error || 'Failed to create user.');
    } finally { setCreating(false); }
  };

  const handleDelete = async (id) => {
    setDeletingId(id);
    try {
      await deleteUser(id);
      setUsers(prev => prev.filter(u => u.id !== id));
    } catch { }
    finally { setDeletingId(null); setConfirmDelete(null); }
  };

  const appUrl = window.location.origin;

  return (
    <motion.div variants={pageVariants} initial="initial" animate="animate" style={{ padding: '32px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '28px' }}>
        <h1 className="font-display" style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)' }}>
          Users <span style={{ color: 'var(--text-muted)', fontWeight: 400, fontSize: '16px' }}>({users.length})</span>
        </h1>
        <Button onClick={() => setShowCreate(true)}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
          Create User
        </Button>
      </div>

      {/* User grid */}
      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '16px' }}>
          {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : users.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)' }}>
          No customers yet. Create one to get started.
        </div>
      ) : (
        <motion.div
          variants={containerVariants}
          animate="animate"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '16px' }}
        >
          {users.map(user => (
            <motion.div key={user.id} variants={cardVariants} className="card" style={{ padding: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
                <Avatar name={user.name} size={38} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {user.name}
                  </div>
                  <div className="font-mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    @{user.username}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
                <span className="pill pill-proxy">{user.proxyCount} {user.proxyCount === 1 ? 'Proxy' : 'Proxies'}</span>
                <span className="pill pill-vps">{user.vpsCount} VPS</span>
              </div>
              <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: '14px' }}>
                Joined {formatDate(user.created_at)}
              </div>
              <div style={{ display: 'flex', gap: '6px' }}>
                <Button size="sm" variant="ghost" style={{ flex: 1 }} onClick={() => navigate(`/admin/users/${user.id}`)}>
                  View →
                </Button>
                {confirmDelete === user.id ? (
                  <>
                    <Button size="sm" variant="danger" loading={deletingId === user.id} onClick={() => handleDelete(user.id)}>Confirm</Button>
                    <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(null)}>✕</Button>
                  </>
                ) : (
                  <Button size="sm" variant="danger" onClick={() => setConfirmDelete(user.id)}>Delete</Button>
                )}
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* Create User Modal */}
      <Modal isOpen={showCreate && !credentials} onClose={() => { setShowCreate(false); setName(''); setCreateError(''); }} title="Create Customer">
        <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '16px', lineHeight: 1.6 }}>
          Enter the customer's full name. A username and password will be auto-generated for them.
        </p>
        <div style={{ marginBottom: '16px' }}>
          <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>Full Name</label>
          <input className="input-base" placeholder="John Smith" value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleCreate()} />
        </div>
        {createError && <p style={{ fontSize: '12px', color: 'var(--danger)', marginBottom: '12px' }}>{createError}</p>}
        <div style={{ display: 'flex', gap: '8px' }}>
          <Button variant="ghost" style={{ flex: 1 }} onClick={() => { setShowCreate(false); setName(''); }}>Cancel</Button>
          <Button style={{ flex: 1 }} loading={creating} onClick={handleCreate}>Generate Credentials</Button>
        </div>
      </Modal>

      {/* Credentials Modal — shown ONCE */}
      <Modal isOpen={!!credentials} onClose={() => { setCredentials(null); setShowCreate(false); }} title="Customer Credentials">
        <p style={{ fontSize: '12px', color: 'var(--warning)', marginBottom: '16px', background: 'rgba(245,158,11,0.07)', border: '0.5px solid rgba(245,158,11,0.2)', borderRadius: 8, padding: '10px 12px' }}>
          ⚠️ Save this password now — it will never be shown again!
        </p>
        <div className="cred-card" style={{ marginBottom: '16px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {[['Name', credentials?.name, false], ['Username', credentials?.username, true], ['Password', credentials?.password, true]].map(([label, val, mono]) => (
              <div key={label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', width: 70 }}>{label}</span>
                <span className={mono ? 'font-mono' : ''} style={{ fontSize: '13px', color: 'var(--text-primary)', flex: 1 }}>{val}</span>
              </div>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <CopyButton
            text={`*ProxyBase Login*\nUsername: ${credentials?.username}\nPassword: ${credentials?.password}\nLogin: ${appUrl}`}
            size="default"
            className="w-full"
          />
          <div style={{ display: 'flex', gap: '8px' }}>
            <CopyButton text={`${credentials?.username}:${credentials?.password}`} size="sm" />
            <Button variant="ghost" style={{ flex: 1 }} onClick={() => { setCredentials(null); setShowCreate(false); }}>
              Done
            </Button>
          </div>
        </div>
      </Modal>
    </motion.div>
  );
}
