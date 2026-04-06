import { getStatus } from '../../utils/format.js';

const labels = {
  active: 'Active',
  expiring: 'Expiring Soon',
  expired: 'Expired',
  pending: 'Renewal Pending',
};

const dots = {
  active: '#34d399',
  expiring: '#fbbf24',
  expired: '#f87171',
  pending: '#818cf8',
};

export const StatusPill = ({ dueDate, renewalPending, status: statusProp }) => {
  const status = statusProp || getStatus(dueDate, renewalPending);
  return (
    <span className={`pill pill-${status}`}>
      <span style={{
        width: 5, height: 5, borderRadius: '50%',
        background: dots[status], display: 'inline-block', flexShrink: 0,
      }} />
      {labels[status]}
    </span>
  );
};

export default StatusPill;
