import { ReactNode } from "react";

export function BackButton({
  onClick,
  children,
}: {
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className="flex min-h-[44px] items-center gap-2 border-0 bg-transparent px-0 py-0 text-sm font-bold text-slate-500 transition-colors hover:text-slate-900"
    >
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
        <path
          d="M10 3L5 8L10 13"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {children}
    </button>
  );
}

/** Marks the selected choice, together with the maroon border from `.choice--selected`. */
export function ChoiceTick() {
  return (
    <span className="choice__tick" aria-hidden="true">
      <svg width="14" height="14" viewBox="0 0 18 18" fill="none">
        <path d="M3 9L7 13L15 5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export function Heading({
  children,
  size = "clamp(2.125rem, 7vw, 3.25rem)",
}: {
  children: ReactNode;
  size?: string;
}) {
  return (
    <h1
      className="font-cormorant leading-tight tracking-tight text-slate-900"
      style={{
        fontSize: size,
        fontWeight: 500,
        letterSpacing: "-0.02em",
        margin: 0,
      }}
    >
      {children}
    </h1>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="mb-4 text-sm font-black uppercase tracking-widest text-amber-800">
      {children}
    </p>
  );
}

export function SubLine({ children }: { children: ReactNode }) {
  return (
    <p className="font-cormorant mt-4 max-w-xl text-xl italic leading-relaxed text-slate-600">
      {children}
    </p>
  );
}
