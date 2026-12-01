import type { ReactNode } from "react";

export function SectionHeading({
  index,
  label,
  title,
  id,
  children,
}: {
  index: string;
  label: string;
  title: string;
  id: string;
  children?: ReactNode;
}) {
  return (
    <div className="max-w-3xl">
      <p className="font-mono text-xs font-medium tracking-[0.14em] text-primary uppercase">
        <span aria-hidden>{index} · </span>
        {label}
      </p>
      <h2
        id={id}
        className="mt-2 text-2xl font-semibold tracking-tight text-ink-strong sm:text-3xl"
      >
        {title}
      </h2>
      {children && <div className="mt-2 text-base text-muted-foreground">{children}</div>}
    </div>
  );
}
