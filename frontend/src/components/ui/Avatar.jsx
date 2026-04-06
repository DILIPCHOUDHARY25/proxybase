const GRADIENTS = [
  'linear-gradient(135deg, #3b82f6, #6366f1)',
  'linear-gradient(135deg, #10b981, #3b82f6)',
  'linear-gradient(135deg, #f59e0b, #ef4444)',
  'linear-gradient(135deg, #6366f1, #ec4899)',
  'linear-gradient(135deg, #14b8a6, #6366f1)',
];

const getGradient = (name) => {
  const code = name?.charCodeAt(0) || 0;
  return GRADIENTS[code % GRADIENTS.length];
};

const getInitials = (name) => {
  if (!name) return '?';
  const parts = name.trim().split(' ');
  if (parts.length === 1) return parts[0][0]?.toUpperCase() || '?';
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const Avatar = ({ name, size = 36, style = {}, className = '' }) => {
  return (
    <div
      className={`avatar ${className}`}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.35,
        background: getGradient(name),
        color: '#fff',
        ...style,
      }}
    >
      {getInitials(name)}
    </div>
  );
};

export default Avatar;
