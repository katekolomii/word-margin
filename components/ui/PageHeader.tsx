import type { ReactNode } from "react";

/** Page width and padding. Every signed-in page uses it as its <main>. */
export function PageShell({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-[1120px] px-4 py-8 sm:px-6 lg:px-10 lg:py-10">{children}</main>
  );
}

/** Section name, page title and an optional action on the right. */
export function PageHeader({
  section,
  title,
  children,
}: {
  section?: string;
  title: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        {section && <p className="mb-1 text-sm text-text3">{section}</p>}
        <h1 className="font-serif font-semibold text-[32px] leading-[1.15] text-text sm:text-[40px]">{title}</h1>
      </div>
      {children}
    </header>
  );
}

/** Title of a card or a group on the page. Lato: Playfair starts at 24px. */
export function SectionTitle({
  children,
  id,
  step,
}: {
  children: ReactNode;
  id?: string;
  /** Number of the step this title opens. It gets the focus when the step opens. */
  step?: number;
}) {
  return (
    <h2
      id={id}
      data-step-title={step}
      tabIndex={step === undefined ? undefined : -1}
      className="text-lg font-bold text-text"
    >
      {children}
    </h2>
  );
}
