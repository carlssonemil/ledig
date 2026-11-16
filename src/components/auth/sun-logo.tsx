export function SunLogo() {
  return (
    <div className="mb-10 flex items-center gap-2.5">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="4.2" fill="var(--accent)" />
        <g stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round">
          <path d="M12 2.4v2.2" /><path d="M12 19.4v2.2" />
          <path d="M2.4 12h2.2" /><path d="M19.4 12h2.2" />
          <path d="M5.2 5.2l1.6 1.6" /><path d="M17.2 17.2l1.6 1.6" />
          <path d="M18.8 5.2l-1.6 1.6" /><path d="M6.8 17.2l-1.6 1.6" />
        </g>
      </svg>
      <span
        className="font-semibold text-ink"
        style={{ fontSize: "16px", letterSpacing: "-0.015em" }}
      >
        Semester
      </span>
    </div>
  )
}
