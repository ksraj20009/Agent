export function AgentGateLogo({
  size = 36,
  danger = false,
}: {
  size?: number;
  danger?: boolean;
}) {
  const gradStart = danger ? "#DC2626" : "#FF4500";
  const gradEnd = danger ? "#991B1B" : "#FF9500";
  const id = danger ? "aw-shield-danger" : "aw-shield-orange";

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
        <linearGradient id={id} x1="6" y1="3" x2="34" y2="37" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={gradStart} />
          <stop offset="100%" stopColor={gradEnd} />
        </linearGradient>
      </defs>
      {/* Solid Blaze Orange / Crimson shield badge */}
      <path
        d="M20 2.5L5.5 8.2V19C5.5 28 11.6 35.4 20 37.8C28.4 35.4 34.5 28 34.5 19V8.2L20 2.5Z"
        fill={`url(#${id})`}
      />
      {/* Crisp architectural inner wall border */}
      <path
        d="M20 6L8.8 10.4V18.8C8.8 25.9 13.5 31.8 20 33.9C26.5 31.8 31.2 25.9 31.2 18.8V10.4L20 6Z"
        stroke="rgba(255,255,255,0.42)"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Bold white firewall gate pillars */}
      <path
        d="M14.2 13.5V26.2M25.8 13.5V26.2"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Horizontal lock bar */}
      <path
        d="M12.2 19.8H27.8"
        stroke="#FFFFFF"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      {/* Core sensor node */}
      <circle cx="20" cy="19.8" r="3.1" fill={danger ? "#991B1B" : "#FF4500"} stroke="#FFFFFF" strokeWidth="2" />
      <circle cx="20" cy="12" r="1.5" fill="#FFFFFF" />
    </svg>
  );
}
