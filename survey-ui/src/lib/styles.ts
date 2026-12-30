const buttonBase =
  "inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50";

export const button = {
  primary: `${buttonBase} bg-accent text-white hover:bg-accent-strong`,
  secondary: `${buttonBase} border border-line bg-white text-ink hover:bg-soft`,
  danger: `${buttonBase} bg-danger text-white hover:bg-[#8f1e18]`,
};

export const field =
  "min-h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink placeholder:text-muted hover:border-[#c5d0d3] focus:border-accent focus:outline-none focus:ring-3 focus:ring-accent-soft";

/** Oku CSS'te çizilen açılır liste (bkz. index.css) */
export const select = `${field} truncate pr-10`;

export const iconButton =
  "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-soft hover:text-ink disabled:cursor-not-allowed disabled:opacity-35";

export const panel = "rounded-xl border border-line bg-white";
