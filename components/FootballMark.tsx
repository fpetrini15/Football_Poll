export function FootballMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle cx="16" cy="16" r="15" fill="#1c3a2a" />
      <circle cx="16" cy="16" r="14.25" stroke="#c9a227" strokeWidth="1.5" />
      <ellipse
        cx="16"
        cy="16"
        rx="11"
        ry="7.2"
        transform="rotate(-28 16 16)"
        fill="#6b3a1f"
        stroke="#3d2112"
        strokeWidth="0.75"
      />
      <ellipse
        cx="16"
        cy="16"
        rx="9.2"
        ry="5.4"
        transform="rotate(-28 16 16)"
        fill="#8a4d28"
      />
      <path
        d="M13.1 18.15 18.7 14.9"
        stroke="#f4efe4"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <path
        d="M14.15 16.35 15.05 17.85M15.45 15.6 16.35 17.1M16.75 14.85 17.65 16.35"
        stroke="#f4efe4"
        strokeWidth="1.05"
        strokeLinecap="round"
      />
    </svg>
  );
}
