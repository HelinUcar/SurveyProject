/** S harfi çizen bir akış çizgisi; ucundaki nokta seçilen cevap. */
export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="9" className="fill-accent" />
      <path
        d="M17 9h-4a3.5 3.5 0 0 0 0 7h6a3.5 3.5 0 0 1 0 7h-9"
        fill="none"
        stroke="#fff"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="22.3" cy="9" r="2.1" fill="#8fe0d6" />
    </svg>
  );
}

export default function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark />
      <span className="text-[17px] font-semibold tracking-tight text-ink">SurveyFlow</span>
    </span>
  );
}
