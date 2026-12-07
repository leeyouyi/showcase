/** 自繪 Logo：光環 + 圓點，代表「讓專案狀態一目了然」 */
const Logo = ({ size = 32 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
    <rect width="64" height="64" rx="16" fill="var(--lm-primary, #0f766e)" />
    <circle cx="32" cy="32" r="12" fill="#fbbf24" />
    <g stroke="#fbbf24" strokeWidth="4" strokeLinecap="round">
      <path d="M32 8v6M32 50v6M8 32h6M50 32h6M15 15l4 4M45 45l4 4M15 49l4-4M45 19l4-4" />
    </g>
  </svg>
);
export default Logo;
