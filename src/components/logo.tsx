export function AgentGateLogo({
  size = 34,
  danger = false,
}: {
  size?: number;
  danger?: boolean;
}) {
  const accent = danger ? "#FF3B5C" : "#00FFB2";
  const ring = danger ? "#FF3B5C" : "#7B2FFF";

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
        <linearGradient id={`ag-bg-${danger ? "r" : "v"}`} x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={ring} stopOpacity="0.35" />
          <stop offset="100%" stopColor="#0A0F2C" stopOpacity="0.95" />
        </linearGradient>
      </defs>
      {/* Shield outline */}
      <path
        d="M20 3L6 8.5V18.8C6 27.6 11.9 35.1 20 37.5C28.1 35.1 34 27.6 34 18.8V8.5L20 3Z"
        fill={`url(#ag-bg-${danger ? "r" : "v"})`}
        stroke={ring}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Inner gate bars */}
      <path
        d="M14 13.5V26.5M26 13.5V26.5"
        stroke="#EEF2FF"
        strokeWidth="2"
        strokeLinecap="round"
        strokeOpacity="0.88"
      />
      {/* Horizontal firewall crossbar / latch */}
      <path
        d="M12.5 20H27.5"
        stroke={accent}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Core sensor node */}
      <circle cx="20" cy="20" r="3" fill="#0A0F2C" stroke={accent} strokeWidth="2" />
      <circle cx="20" cy="12" r="1.6" fill={accent} />
    </svg>
  );
}
