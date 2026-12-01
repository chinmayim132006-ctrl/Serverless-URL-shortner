export function SquircleIcon({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0 drop-shadow-[0_2px_6px_rgba(0,113,227,0.28)]"
    >
      <defs>
        <linearGradient id="snaplink_bg" x1="20" y1="2" x2="20" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B9CFF" />
          <stop offset="52%" stopColor="#0071E3" />
          <stop offset="100%" stopColor="#0052B4" />
        </linearGradient>
        <linearGradient id="snaplink_gloss" x1="20" y1="2" x2="20" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.46" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="snaplink_stroke" x1="20" y1="1.5" x2="20" y2="38.5" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#003B82" stopOpacity="0.35" />
        </linearGradient>
      </defs>
      {/* macOS continuous squircle silhouette */}
      <path
        d="M20 2C31.4 2 38 4.6 38 20C38 35.4 31.4 38 20 38C8.6 38 2 35.4 2 20C2 4.6 8.6 2 20 2Z"
        fill="url(#snaplink_bg)"
        stroke="url(#snaplink_stroke)"
        strokeWidth="1"
      />
      {/* Top glossy glass sheen */}
      <path
        d="M20 3C30.4 3 36.4 5.2 36.8 17.5C31.2 20.3 25.7 21.4 20 21.4C14.3 21.4 8.8 20.3 3.2 17.5C3.6 5.2 9.6 3 20 3Z"
        fill="url(#snaplink_gloss)"
      />
      {/* Crisp SF-style interlocking link glyph */}
      <g stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17.2 22.8L22.8 17.2" />
        <path d="M20.5 14.5L22.6 12.4C24.5 10.5 27.5 10.5 29.4 12.4C31.3 14.3 31.3 17.3 29.4 19.2L26.9 21.7C25.2 23.4 22.5 23.6 20.6 22.2" />
        <path d="M19.5 25.5L17.4 27.6C15.5 29.5 12.5 29.5 10.6 27.6C8.7 25.7 8.7 22.7 10.6 20.8L13.1 18.3C14.8 16.6 17.5 16.4 19.4 17.8" />
      </g>
    </svg>
  );
}
