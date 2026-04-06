import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getMyProxies, getMyVps, requestProxyRenewal, requestVpsRenewal, changePassword } from '../../api/user.api.js';
import { Topbar } from '../../components/Topbar.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { CopyButton } from '../../components/ui/CopyButton.jsx';
import { StatusPill } from '../../components/ui/StatusPill.jsx';
import { SkeletonCard } from '../../components/ui/Skeleton.jsx';
import { formatDate, daysLeft, getStatus, formatPrice } from '../../utils/format.js';
import { passwordStrength, strengthLabels, strengthColors } from '../../utils/generators.js';

const pageVariants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.25, ease: 'easeOut' } },
};
const containerVariants = { animate: { transition: { staggerChildren: 0.05 } } };
const cardVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.22 } },
};

// ── Proxy Card ────────────────────────────────────────────────────────────────
const ProxyCard = ({ proxy, onRenew, renewingId }) => {
  const [showPw, setShowPw] = useState(false);
  const [confirmRenew, setConfirmRenew] = useState(false);
  const status = getStatus(proxy.due_date, proxy.renewal_pending);
  const days = daysLeft(proxy.due_date);
  const fullString = `${proxy.ip}:${proxy.port}:${proxy.proxy_username}:${proxy.proxy_password}`;

  return (
    <motion.div
      variants={cardVariants}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="card"
      style={{ padding: '18px 20px', marginBottom: '12px' }}
    >
      {/* Top row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
        <span className={`pill pill-${proxy.protocol === 'SOCKS5' ? 'vps' : 'proxy'}`}>{proxy.protocol}</span>
        <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{proxy.location}</span>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <StatusPill dueDate={proxy.due_date} renewalPending={proxy.renewal_pending} />
          {(status === 'expiring' || status === 'expired') && !proxy.renewal_pending && (
            <Button size="sm" variant="warning" onClick={() => setConfirmRenew(true)}>
              Renew
            </Button>
          )}
        </div>
      </div>

      {/* Credentials block */}
      <div style={{ background: 'rgba(0,0,0,0.2)', borderRadius: 8, padding: '12px 14px', display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
        <code className="font-mono" style={{ fontSize: '12px', color: 'var(--text-primary)', flex: 1, wordBreak: 'break-all' }}>
          {proxy.ip}:{proxy.port}:{proxy.proxy_username}:{showPw ? proxy.proxy_password : '••••••••'}
        </code>
        <button onClick={() => setShowPw(v => !v)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', flexShrink: 0 }}>
          {showPw
            ? <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" /><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" /><line x1="1" y1="1" x2="23" y2="23" /></svg>
            : <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
          }
        </button>
        <CopyButton text={fullString} size="sm" />
      </div>

      {/* Bottom row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
          Due: {formatDate(proxy.due_date)}
          {days !== null && days <= 30 && (
            <span style={{ color: days < 0 ? 'var(--danger)' : days <= 14 ? 'var(--warning)' : 'var(--text-muted)', marginLeft: '4px' }}>
              ({days < 0 ? `${Math.abs(days)}d overdue` : `${days}d left`})
            </span>
          )}
        </span>
        {formatPrice(proxy.price) && (
          <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{formatPrice(proxy.price)}</span>
        )}
      </div>

      {/* Confirm renew dialog */}
      <AnimatePresence>
        {confirmRenew && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            style={{ overflow: 'hidden', marginTop: '12px', borderTop: '0.5px solid var(--border)', paddingTop: '12px' }}
          >
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '10px' }}>
              Request renewal for this proxy? Admin will be notified and will process it manually.
            </p>
            <div style={{ display: 'flex', gap: '8px' }}>
              <Button size="sm" variant="ghost" onClick={() => setConfirmRenew(false)}>Cancel</Button>
              <Button size="sm" variant="warning" loading={renewingId === proxy.id} onClick={() => { onRenew(proxy.id); setConfirmRenew(false); }}>
                Confirm Request
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// ── VPS Card ──────────────────────────────────────────────────────────────────
const VpsCard = ({ vps, onRenew, renewingId }) => {
  const [showPw, setShowPw] = useState(false);
  const [confirmRenew, setConfirmRenew] = useState(false);
  const status = getStatus(vps.due_date, vps.renewal_pending);
  const days = daysLeft(vps.due_date);
  const sshCmd = `ssh ${vps.root_username || 'root'}@${vps.ip}`;

  return (
    <motion.div variants={cardVariants} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="card" style={{ padding: '20px', marginBottom: '12px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', marginBottom: '14px' }}>
        <div style={{ width: 38, height: 38, borderRadius: 10, background: 'linear-gradient(135deg, var(--accent-indigo), #7c3aed)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><rect x="2" y="3" width="20" height="14" rx="2" /><line x1="8" y1="21" x2="16" y2="21" /><line x1="12" y1="17" x2="12" y2="21" /></svg>
        </div>
        <div style={{ flex: 1 }}>
          <code className="font-mono" style={{ fontSize: '16px', fontWeight: 500, color: 'var(--text-primary)' }}>{vps.ip}</code>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
            {vps.os} {vps.location ? `· ${vps.location}` : ''}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <StatusPill dueDate={vps.due_date} renewalPending={vps.renewal_pending} />
          {(status === 'expiring' || status === 'expired') && !vps.renewal_pending && (
            <Button size="sm" variant="warning" onClick={() => setConfirmRenew(true)}>Renew</Button>
          )}
        </div>
      </div>

      {/* Specs chips */}
      {(vps.cpu || vps.ram || vps.storage) && (
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '14px' }}>
          {vps.cpu && <span className="pill" style={{ background: 'rgba(255,255,255,0.04)', color: 'var(--text-secondary)', border: '0.5px solid var(--border)' }}>{vps.cpu}</span>}
          {vps.ram && <span className="pill" style={{ background: 'rgba(255,255,255,0.04)', color: 'var(--text-secondary)', border: '0.5px solid var(--border)' }}>{vps.ram}</span>}
          {vps.storage && <span className="pill" style={{ background: 'rgba(255,255,255,0.04)', color: 'var(--text-secondary)', border: '0.5px solid var(--border)' }}>{vps.storage}</span>}
        </div>
      )}

      {/* SSH Command */}
      <div style={{ marginBottom: '8px' }}>
        <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>SSH Command</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(0,0,0,0.2)', borderRadius: 6, padding: '8px 12px' }}>
          <code className="font-mono" style={{ fontSize: '12px', color: 'var(--text-primary)', flex: 1 }}>{sshCmd}</code>
          <CopyButton text={sshCmd} size="sm" />
        </div>
      </div>

      {/* Username */}
      <div style={{ marginBottom: '8px' }}>
        <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Username</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(0,0,0,0.2)', borderRadius: 6, padding: '8px 12px' }}>
          <code className="font-mono" style={{ fontSize: '12px', color: 'var(--text-primary)', flex: 1 }}>{vps.root_username || 'root'}</code>
          <CopyButton text={vps.root_username || 'root'} size="sm" />
        </div>
      </div>

      {/* Password */}
      <div style={{ marginBottom: '12px' }}>
        <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Password</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(0,0,0,0.2)', borderRadius: 6, padding: '8px 12px' }}>
          <code className="font-mono" style={{ fontSize: '12px', color: 'var(--text-primary)', flex: 1 }}>
            {showPw ? vps.root_password : '••••••••••••'}
          </code>
          <button onClick={() => setShowPw(v => !v)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', flexShrink: 0 }}>
            {showPw
              ? <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" /><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" /><line x1="1" y1="1" x2="23" y2="23" /></svg>
              : <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
            }
          </button>
          <CopyButton text={vps.root_password} size="sm" />
        </div>
      </div>

      {/* Footer */}
      <div style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', gap: '12px' }}>
        <span>Due: {formatDate(vps.due_date)}{days !== null && days <= 30 ? ` (${days < 0 ? `${Math.abs(days)}d overdue` : `${days}d left`})` : ''}</span>
        {formatPrice(vps.price) && <span>{formatPrice(vps.price)}</span>}
      </div>

      {/* Confirm renew */}
      <AnimatePresence>
        {confirmRenew && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
            style={{ overflow: 'hidden', marginTop: '12px', borderTop: '0.5px solid var(--border)', paddingTop: '12px' }}>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '10px' }}>
              Request renewal for this VPS? Admin will be notified.
            </p>
            <div style={{ display: 'flex', gap: '8px' }}>
              <Button size="sm" variant="ghost" onClick={() => setConfirmRenew(false)}>Cancel</Button>
              <Button size="sm" variant="warning" loading={renewingId === vps.id} onClick={() => { onRenew(vps.id); setConfirmRenew(false); }}>
                Confirm Request
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// ── Dashboard ─────────────────────────────────────────────────────────────────
export default function Dashboard() {
  const [proxies, setProxies] = useState([]);
  const [vpsItems, setVpsItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('proxies');
  const [renewingId, setRenewingId] = useState(null);
  const [showChangePw, setShowChangePw] = useState(false);

  // Change password form
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');
  const [changingPw, setChangingPw] = useState(false);

  useEffect(() => {
    Promise.all([getMyProxies(), getMyVps()]).then(([p, v]) => {
      setProxies(p); setVpsItems(v);
    }).finally(() => setLoading(false));
  }, []);

  const handleProxyRenew = async (id) => {
    setRenewingId(id);
    try {
      await requestProxyRenewal(id);
      setProxies(prev => prev.map(p => p.id === id ? { ...p, renewal_pending: true } : p));
    } catch { } finally { setRenewingId(null); }
  };

  const handleVpsRenew = async (id) => {
    setRenewingId(id);
    try {
      await requestVpsRenewal(id);
      setVpsItems(prev => prev.map(v => v.id === id ? { ...v, renewal_pending: true } : v));
    } catch { } finally { setRenewingId(null); }
  };

  const handleChangePw = async (e) => {
    e.preventDefault();
    setPwError(''); setPwSuccess('');
    if (newPw !== confirmPw) { setPwError('Passwords do not match.'); return; }
    if (newPw.length < 8) { setPwError('New password must be at least 8 characters.'); return; }
    setChangingPw(true);
    try {
      await changePassword(currentPw, newPw);
      setPwSuccess('Password changed successfully!');
      setCurrentPw(''); setNewPw(''); setConfirmPw('');
      setTimeout(() => { setShowChangePw(false); setPwSuccess(''); }, 2000);
    } catch (err) {
      setPwError(err.response?.data?.error || 'Failed to change password.');
    } finally { setChangingPw(false); }
  };

  // Expiring banner
  const allResources = [...proxies, ...vpsItems];
  const expiring = allResources.filter(r => {
    const d = daysLeft(r.due_date);
    return d !== null && d <= 14 && d >= 0;
  });

  const strength = passwordStrength(newPw);

  return (
    <motion.div variants={pageVariants} initial="initial" animate="animate" style={{ minHeight: '100vh', background: 'var(--bg-base)' }}>
      <div className="noise-overlay" />
      <div className="orb orb-blue" style={{ width: 400, height: 400, top: '-100px', right: '10%', opacity: 0.5, animationDelay: '0s' }} />
      <div className="orb orb-indigo" style={{ width: 350, height: 350, bottom: '-60px', left: '5%', opacity: 0.5, animationDelay: '-4s' }} />

      <div style={{ position: 'relative', zIndex: 1 }}>
        <Topbar onChangePassword={() => setShowChangePw(true)} />

        <div style={{ maxWidth: '800px', margin: '0 auto', padding: '32px 24px' }}>
          {/* Expiring banner */}
          {expiring.length > 0 && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="expiry-banner" style={{ marginBottom: '24px' }}>
              <div style={{ fontSize: '13px', fontWeight: 500, color: 'var(--warning)', marginBottom: '2px' }}>
                ⚠️ {expiring.length} resource{expiring.length > 1 ? 's' : ''} expiring soon
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                {expiring.map(r => r.ip).join(', ')} — click Renew to request an extension.
              </div>
            </motion.div>
          )}

          {/* Tab switcher */}
          <div style={{ display: 'flex', gap: '4px', marginBottom: '24px', background: 'rgba(255,255,255,0.02)', borderRadius: 10, padding: '4px', width: 'fit-content' }}>
            {[['proxies', 'Proxies', proxies.length], ['vps', 'VPS', vpsItems.length]].map(([tab, label, count]) => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                style={{
                  padding: '8px 20px', borderRadius: 7, border: 'none', cursor: 'pointer', fontSize: '14px', fontWeight: 500,
                  background: activeTab === tab ? 'rgba(255,255,255,0.07)' : 'transparent',
                  color: activeTab === tab ? 'var(--text-primary)' : 'var(--text-secondary)',
                  transition: 'all 0.15s', display: 'flex', alignItems: 'center', gap: '6px',
                }}>
                {label}
                <span style={{ background: activeTab === tab ? 'var(--accent-blue)' : 'rgba(255,255,255,0.08)', color: '#fff', borderRadius: '8px', fontSize: '10px', fontWeight: 600, padding: '1px 6px' }}>
                  {count}
                </span>
              </button>
            ))}
          </div>

          {/* Content */}
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)}
            </div>
          ) : activeTab === 'proxies' ? (
            <motion.div variants={containerVariants} animate="animate">
              {proxies.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)' }}>
                  No proxies assigned to your account yet.
                </div>
              ) : (
                proxies.map(p => <ProxyCard key={p.id} proxy={p} onRenew={handleProxyRenew} renewingId={renewingId} />)
              )}
            </motion.div>
          ) : (
            <motion.div variants={containerVariants} animate="animate">
              {vpsItems.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)' }}>
                  No VPS servers assigned to your account yet.
                </div>
              ) : (
                vpsItems.map(v => <VpsCard key={v.id} vps={v} onRenew={handleVpsRenew} renewingId={renewingId} />)
              )}
            </motion.div>
          )}
        </div>
      </div>

      {/* Change Password Modal */}
      <Modal isOpen={showChangePw} onClose={() => { setShowChangePw(false); setPwError(''); setPwSuccess(''); setCurrentPw(''); setNewPw(''); setConfirmPw(''); }} title="Change Password">
        {pwSuccess ? (
          <div style={{ textAlign: 'center', padding: '10px 0 4px' }}>
            <div style={{ fontSize: '32px', marginBottom: '10px' }}>✓</div>
            <p style={{ color: 'var(--success)', fontWeight: 500 }}>{pwSuccess}</p>
          </div>
        ) : (
          <form onSubmit={handleChangePw}>
            <div style={{ marginBottom: '14px' }}>
              <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>Current Password</label>
              <input type="password" className="input-base" value={currentPw} onChange={e => setCurrentPw(e.target.value)} required />
            </div>
            <div style={{ marginBottom: '8px' }}>
              <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>New Password</label>
              <input type="password" className="input-base" value={newPw} onChange={e => setNewPw(e.target.value)} required />
              {newPw && (
                <div className="strength-bar" style={{ marginTop: '6px' }}>
                  <div className="strength-fill" style={{ width: `${(strength / 4) * 100}%`, background: strengthColors[strength] }} />
                </div>
              )}
              {newPw && <span style={{ fontSize: '10px', color: strengthColors[strength], marginTop: '3px', display: 'block' }}>{strengthLabels[strength]}</span>}
            </div>
            <div style={{ marginBottom: '18px' }}>
              <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>Confirm New Password</label>
              <input type="password" className="input-base" value={confirmPw} onChange={e => setConfirmPw(e.target.value)} required />
            </div>
            {pwError && <p style={{ fontSize: '12px', color: 'var(--danger)', marginBottom: '12px' }}>{pwError}</p>}
            <div style={{ display: 'flex', gap: '8px' }}>
              <Button variant="ghost" type="button" style={{ flex: 1 }} onClick={() => setShowChangePw(false)}>Cancel</Button>
              <Button type="submit" style={{ flex: 1 }} loading={changingPw}>Update Password</Button>
            </div>
          </form>
        )}
      </Modal>
    </motion.div>
  );
}
