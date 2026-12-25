export function AgentWallLogo({
  size = 36,
  danger = false,
}: {
  size?: number;
  danger?: boolean;
}) {
  const start = danger ? "#EF4444" : "#FF5A1F";
  const end = danger ? "#991B1B" : "#D35400";
  const id = danger ? "aw-shield-red" : "aw-shield-signal";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id={id} x1="6" y1="2" x2="34" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={start} />
          <stop offset="100%" stopColor={end} />
        </linearGradient>
      </defs>
      {/* Geometric Orange-and-White Shield-Wall */}
      <path
        d="M20 2.5L5.5 8.2V19C5.5 28.2 11.7 35.5 20 38C28.3 35.5 34.5 28.2 34.5 19V8.2L20 2.5Z"
        fill={`url(#${id})`}
        stroke="#FFFFFF"
        strokeWidth="1.2"
        strokeOpacity="0.28"
        strokeLinejoin="round"
      />
      {/* Interlocking Wall Bars */}
      <path
        d="M12.5 13.5H27.5M12.5 19.8H27.5M12.5 26.1H27.5"
        stroke="#FFFFFF"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      <path
        d="M20 13.5V19.8M15.5 19.8V26.1M24.5 19.8V26.1"
        stroke="#FFFFFF"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <circle cx="20" cy="19.8" r="2.8" fill="#0B0D12" stroke="#FFFFFF" strokeWidth="1.8" />
    </svg>
  );
}

/** Backwards-compatible alias while internal references migrate to AgentWall. */
export { AgentWallLogo as AgentGateLogo };
