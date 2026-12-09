/** AideUI mark: an "A" whose crossbar is a switched-on toggle. Legs follow the text colour. */
export function AideUILogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" className={className} aria-hidden="true" focusable="false">
      <polygon points="208,64 304,64 148,448 56,448" fill="currentColor" />
      <polygon points="208,64 304,64 456,448 364,448" fill="currentColor" />
      <rect x="78.08" y="276" width="355.84" height="96" rx="48" fill="var(--fg-blue-500, #3553FF)" />
      <circle cx="385.92" cy="324" r="32" fill="#FFFFFF" />
    </svg>
  );
}
