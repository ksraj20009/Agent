export function KillLatchLogo({
  size = 30,
  danger = false,
}: {
  size?: number;
  danger?: boolean;
}) {
  const fill = danger ? "#EF4444" : "#FF5A1F";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="32" height="32" rx="8" fill={fill} />
      <path
        d="M16 6.5L8.5 9.8V16.2C8.5 21 11.7 24.9 16 26.2C20.3 24.9 23.5 21 23.5 16.2V9.8L16 6.5Z"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M12.2 16.2H19.8M16 12.4V20"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

// Backwards-compatible aliases during transition
export const AgentGateLogo = KillLatchLogo;
export const AgentWallLogo = KillLatchLogo;
