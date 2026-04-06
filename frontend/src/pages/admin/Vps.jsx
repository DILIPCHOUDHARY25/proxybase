import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getVps, createVps, assignVps, deleteVps, getUsers } from '../../api/admin.api.js';
import { StatusPill } from '../../components/ui/StatusPill.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { Avatar } from '../../components/ui/Avatar.jsx';
import { SkeletonRow } from '../../components/ui/Skeleton.jsx';
import { formatDate } from '../../utils/format.js';

const pageVariants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.25, ease: 'easeOut' } },
};

const EMPTY_FORM = { ip: '', os: '', cpu: '', ram: '', storage: '', location: '', rootUsername: 'root', password: '', purchasedOn: '', dueDate: '', price: '' };

export default function Vps() {
  const [vpsItems, setVpsItems] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState('');
  const [drawer, setDrawer] = useState(null);
  const [assigning, setAssigning] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    Promise.all([getVps(), getUsers()]).then(([v, u]) => {
      setVpsItems(v); setUsers(u);
    }).finally(() => setLoading(false));
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setAdding(true); setAddError('');
    try {
      const data = await createVps(form);
      setVpsItems(prev => [data, ...prev]);
      setShowAdd(false); setForm(EMPTY_FORM);
    } catch (err) {
      setAddError(err.response?.data?.error || 'Failed to add VPS');
    } finally { setAdding(false); }
  };

  const handleAssign = async () => {
    if (!drawer) return;
    setAssigning(true);
    try {
      const updated = await assignVps(drawer.id, selectedUserId || null);
      setVpsItems(prev => prev.map(v => v.id === drawer.id ? { ...v, ...updated } : v));
      setDrawer(null);
    } catch { } finally { setAssigning(false); }
  };

  const handleDelete = async (id) => {
    setDeletingId(id);
    try {
      await deleteVps(id);
      setVpsItems(prev => prev.filter(v => v.id !== id));
    } catch { } finally { setDeletingId(null); setConfirmDelete(null); }
  };

  const filteredUsers = users.filter(u =>
    u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
    u.username.toLowerCase().includes(userSearch.toLowerCase())
  );

  const inp = (field) => ({ value: form[field], onChange: e => setForm(f => ({ ...f, [field]: e.target.value })) });

  return (
    <motion.div variants={pageVariants} initial="initial" animate="animate" style={{ padding: '32px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
        <h1 className="font-display" style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)' }}>
          VPS Servers <span style={{ color: 'var(--text-muted)', fontWeight: 400, fontSize: '16px' }}>({vpsItems.length})</span>
        </h1>
        <Button onClick={() => setShowAdd(true)}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
          Add VPS
        </Button>
      </div>

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>IP Address</th>
              <th>OS / Specs</th>
              <th>Location</th>
              <th>Assigned To</th>
              <th>Due Date</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => <SkeletonRow key={i} />)
            ) : vpsItems.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '48px 0', color: 'var(--text-muted)' }}>
                  No VPS servers yet. Click "+ Add VPS" to add one.
                </td>
              </tr>
            ) : (
              vpsItems.map(v => (
                <tr key={v.id}>
                  <td>
                    <code className="font-mono" style={{ fontSize: '12px', color: 'var(--text-primary)' }}>{v.ip}</code>
                  </td>
                  <td>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{v.os || '—'}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{[v.cpu, v.ram, v.storage].filter(Boolean).join(' · ')}</div>
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>{v.location || '—'}</td>
                  <td>
                    {v.users ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Avatar name={v.users.name} size={22} />
                        <span style={{ fontSize: '12px', color: 'var(--text-primary)' }}>{v.users.name}</span>
                      </div>
                    ) : (
                      <span style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontSize: '12px' }}>— Unassigned</span>
                    )}
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>{formatDate(v.due_date)}</td>
                  <td><StatusPill dueDate={v.due_date} renewalPending={v.renewal_pending} /></td>
                  <td>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <Button size="sm" variant="ghost" onClick={() => { setDrawer(v); setSelectedUserId(v.assigned_to || ''); setUserSearch(''); }}>
                        {v.assigned_to ? 'Reassign' : 'Assign'}
                      </Button>
                      {confirmDelete === v.id ? (
                        <>
                          <Button size="sm" variant="danger" loading={deletingId === v.id} onClick={() => handleDelete(v.id)}>Confirm</Button>
                          <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(null)}>Cancel</Button>
                        </>
                      ) : (
                        <Button size="sm" variant="danger" onClick={() => setConfirmDelete(v.id)}>Delete</Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add VPS Modal */}
      <Modal isOpen={showAdd} onClose={() => { setShowAdd(false); setAddError(''); setForm(EMPTY_FORM); }} title="Add VPS Server">
        <form onSubmit={handleAdd}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
            <div>
              <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '5px' }}>IP Address *</label>
              <input className="input-base mono" placeholder="192.168.1.1" required {...inp('ip')} />
            </div>
            <div>
              <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '5px' }}>Root Password *</label>
              <input className="input-base mono" type="password" placeholder="••••••••" required {...inp('password')} />
            </div>
            <div>
              <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '5px' }}>OS</label>
              <input className="input-base" placeholder="Ubuntu 22.04" {...inp('os')} />
            </div>
            <div>
              <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '5px' }}>Location</label>
              <input className="input-base" placeholder="US East" {...inp('location')} />
            </div>
            <div>
              <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '5px' }}>CPU</label>
              <input className="input-base" placeholder="4 vCPU" {...inp('cpu')} />
            </div>
            <div>
              <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '5px' }}>RAM</label>
              <input className="input-base" placeholder="8 GB" {...inp('ram')} />
            </div>
            <div>
              <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '5px' }}>Storage</label>
              <input className="input-base" placeholder="100 GB SSD" {...inp('storage')} />
            </div>
            <div>
              <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '5px' }}>Price/mo</label>
              <input className="input-base" type="number" step="0.01" placeholder="9.99" {...inp('price')} />
            </div>
            <div>
              <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '5px' }}>Due Date</label>
              <input className="input-base" type="date" {...inp('dueDate')} />
            </div>
            <div>
              <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '5px' }}>Root Username</label>
              <input className="input-base mono" placeholder="root" {...inp('rootUsername')} />
            </div>
          </div>
          {addError && <p style={{ fontSize: '12px', color: 'var(--danger)', marginBottom: '12px' }}>{addError}</p>}
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
            <Button variant="ghost" type="button" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button type="submit" loading={adding}>Add VPS</Button>
          </div>
        </form>
      </Modal>

      {/* Assign Drawer */}
      <AnimatePresence>
        {drawer && (
          <>
            <motion.div className="drawer-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(null)} />
            <motion.div className="drawer" initial={{ x: 400 }} animate={{ x: 0 }} exit={{ x: 400 }} transition={{ type: 'spring', stiffness: 350, damping: 35 }}>
              <div style={{ padding: '24px', borderBottom: '0.5px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)' }}>Assign VPS</h3>
                <button onClick={() => setDrawer(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                </button>
              </div>
              <div style={{ padding: '20px', flex: 1, overflowY: 'auto' }}>
                <code className="font-mono" style={{ fontSize: '12px', color: 'var(--text-secondary)', background: 'rgba(255,255,255,0.04)', padding: '8px 12px', borderRadius: 8, display: 'block', marginBottom: '20px' }}>
                  {drawer.ip} — {drawer.os}
                </code>
                <input className="input-base" placeholder="Search user..." value={userSearch} onChange={e => setUserSearch(e.target.value)} style={{ marginBottom: '8px' }} />
                <button onClick={() => setSelectedUserId('')}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 8, cursor: 'pointer', background: selectedUserId === '' ? 'rgba(255,255,255,0.06)' : 'transparent', border: `0.5px solid ${selectedUserId === '' ? 'rgba(255,255,255,0.15)' : 'transparent'}`, color: 'var(--text-secondary)', textAlign: 'left', fontSize: '13px', marginBottom: '4px' }}>
                  — Unassigned
                </button>
                {filteredUsers.map(u => (
                  <button key={u.id} onClick={() => setSelectedUserId(u.id)}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: 8, cursor: 'pointer', background: selectedUserId === u.id ? 'rgba(59,130,246,0.08)' : 'transparent', border: `0.5px solid ${selectedUserId === u.id ? 'rgba(59,130,246,0.2)' : 'transparent'}`, textAlign: 'left', display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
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
