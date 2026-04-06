import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { getUserDetail, resetUserPassword } from '../../api/admin.api.js';
import { Button } from '../../components/ui/Button.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { Avatar } from '../../components/ui/Avatar.jsx';
import { StatusPill } from '../../components/ui/StatusPill.jsx';
import { CopyButton } from '../../components/ui/CopyButton.jsx';
import { Skeleton } from '../../components/ui/Skeleton.jsx';
import { genPassword } from '../../utils/generators.js';
import { formatDate } from '../../utils/format.js';

const pageVariants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.25, ease: 'easeOut' } },
};

export default function UserDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showReset, setShowReset] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [resetting, setResetting] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState('');

  useEffect(() => {
    getUserDetail(id).then(setDetail).finally(() => setLoading(false));
  }, [id]);

  const handleReset = async () => {
    const pwd = genPassword();
    setResetting(true); setResetError('');
    try {
      await resetUserPassword(id, pwd);
      setNewPassword(pwd);
      setResetSuccess(pwd);
    } catch (err) {
      setResetError(err.response?.data?.error || 'Failed to reset password.');
    } finally { setResetting(false); }
  };

  if (loading) {
    return (
      <div style={{ padding: '32px' }}>
        <Skeleton width="200px" height="20px" style={{ marginBottom: '12px' }} />
        <Skeleton width="100%" height="120px" style={{ marginBottom: '16px' }} />
      </div>
    );
  }

  const { user, proxies, vps } = detail || {};

  return (
    <motion.div variants={pageVariants} initial="initial" animate="animate" style={{ padding: '32px' }}>
      {/* Back */}
      <button onClick={() => navigate('/admin/users')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '20px' }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6" /></svg>
        Back to Users
      </button>

      {/* User info */}
      <div className="card" style={{ padding: '24px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
        <Avatar name={user?.name} size={52} />
        <div style={{ flex: 1 }}>
          <h1 className="font-display" style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)' }}>{user?.name}</h1>
          <div className="font-mono" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>@{user?.username}</div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
            Joined {formatDate(user?.created_at)}
          </div>
        </div>
        <Button variant="ghost" onClick={() => setShowReset(true)}>
          Reset Password
        </Button>
      </div>

      {/* Proxies */}
      <h2 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '12px' }}>
        Assigned Proxies ({proxies?.length || 0})
      </h2>
      {proxies?.length === 0 ? (
        <div className="card" style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px', marginBottom: '20px' }}>
          No proxies assigned.
        </div>
      ) : (
        <div className="card table-wrap" style={{ marginBottom: '20px' }}>
          <table>
            <thead><tr><th>Proxy</th><th>Protocol</th><th>Location</th><th>Due Date</th><th>Status</th></tr></thead>
            <tbody>
              {proxies?.map(p => (
                <tr key={p.id}>
                  <td><code className="font-mono" style={{ fontSize: '12px' }}>{p.ip}:{p.port}</code></td>
                  <td><span className="pill pill-proxy">{p.protocol}</span></td>
                  <td style={{ color: 'var(--text-secondary)' }}>{p.location || '—'}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{formatDate(p.due_date)}</td>
                  <td><StatusPill dueDate={p.due_date} renewalPending={p.renewal_pending} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* VPS */}
      <h2 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '12px' }}>
        Assigned VPS ({vps?.length || 0})
      </h2>
      {vps?.length === 0 ? (
        <div className="card" style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
          No VPS assigned.
        </div>
      ) : (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>IP</th><th>OS</th><th>Location</th><th>Due Date</th><th>Status</th></tr></thead>
            <tbody>
              {vps?.map(v => (
                <tr key={v.id}>
                  <td><code className="font-mono" style={{ fontSize: '12px' }}>{v.ip}</code></td>
                  <td style={{ color: 'var(--text-secondary)' }}>{v.os || '—'}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{v.location || '—'}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{formatDate(v.due_date)}</td>
                  <td><StatusPill dueDate={v.due_date} renewalPending={v.renewal_pending} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Reset Password Modal */}
      <Modal isOpen={showReset} onClose={() => { setShowReset(false); setNewPassword(''); setResetSuccess(''); setResetError(''); }} title="Reset Password">
        {resetSuccess ? (
          <>
            <p style={{ fontSize: '12px', color: 'var(--warning)', marginBottom: '16px', background: 'rgba(245,158,11,0.07)', border: '0.5px solid rgba(245,158,11,0.2)', borderRadius: 8, padding: '10px 12px' }}>
              ⚠️ Copy this password — it will not be shown again.
            </p>
            <div className="cred-card" style={{ marginBottom: '16px' }}>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>New Password</div>
              <code className="font-mono" style={{ fontSize: '15px', color: 'var(--text-primary)' }}>{resetSuccess}</code>
            </div>
            <CopyButton text={resetSuccess} />
            <Button variant="ghost" style={{ marginTop: '10px', width: '100%' }} onClick={() => { setShowReset(false); setResetSuccess(''); }}>Done</Button>
          </>
        ) : (
          <>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px' }}>
              A new random password will be generated for <strong style={{ color: 'var(--text-primary)' }}>{user?.name}</strong>. Their current password will be replaced immediately.
            </p>
            {resetError && <p style={{ fontSize: '12px', color: 'var(--danger)', marginBottom: '12px' }}>{resetError}</p>}
            <div style={{ display: 'flex', gap: '8px' }}>
              <Button variant="ghost" style={{ flex: 1 }} onClick={() => setShowReset(false)}>Cancel</Button>
              <Button variant="warning" style={{ flex: 1 }} loading={resetting} onClick={handleReset}>Generate New Password</Button>
            </div>
          </>
        )}
      </Modal>
    </motion.div>
  );
}
