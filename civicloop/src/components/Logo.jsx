export default function Logo({ light = false, size = 32 }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
        <rect width="64" height="64" rx="6" fill={light ? '#ffffff' : '#14306b'} />
        <path d="M32 14a18 18 0 1 0 17.3 23" fill="none" stroke={light ? '#14306b' : '#fff'} strokeWidth="6" strokeLinecap="round" />
        <path d="M33 6l14 8-12 11z" fill={light ? '#14306b' : '#fff'} />
        <circle cx="32" cy="32" r="5" fill={light ? '#14306b' : '#fff'} />
      </svg>
      <span className={`font-heading text-xl font-bold ${light ? 'text-white' : 'text-navy'}`}>CivicLoop</span>
    </span>
  );
}
