export const Skeleton = ({ width = '100%', height = '16px', className = '', style = {} }) => (
  <div
    className={`skeleton ${className}`}
    style={{ width, height, ...style }}
  />
);

export const SkeletonCard = () => (
  <div className="card" style={{ padding: '20px' }}>
    <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '16px' }}>
      <Skeleton width="40px" height="40px" style={{ borderRadius: '50%' }} />
      <div style={{ flex: 1 }}>
        <Skeleton width="60%" height="14px" style={{ marginBottom: '6px' }} />
        <Skeleton width="40%" height="11px" />
      </div>
    </div>
    <Skeleton height="12px" style={{ marginBottom: '8px' }} />
    <Skeleton width="70%" height="12px" />
  </div>
);

export const SkeletonRow = () => (
  <tr>
    {Array.from({ length: 7 }).map((_, i) => (
      <td key={i} style={{ padding: '14px' }}>
        <Skeleton width={i === 0 ? '80%' : '60%'} height="12px" />
      </td>
    ))}
  </tr>
);

export const SkeletonStatCard = () => (
  <div className="card stat-card" style={{ padding: '20px' }}>
    <Skeleton width="70%" height="11px" style={{ marginBottom: '16px' }} />
    <Skeleton width="50%" height="28px" style={{ marginBottom: '8px' }} />
    <Skeleton width="40%" height="10px" />
  </div>
);

export default Skeleton;
