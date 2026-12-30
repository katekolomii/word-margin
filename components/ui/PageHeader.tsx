import type { ReactNode } from "react";

/** Page width and padding. Every signed-in page uses it as its <main>. */
export function PageShell({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-[1120px] px-4 py-8 sm:px-6 lg:px-12 lg:py-12">{children}</main>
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
        <h1 className="font-serif text-[32px] font-normal leading-[1.15] text-text sm:text-[40px]">{title}</h1>
      </div>
      {children}
    </header>
  );
}

/** Title of a card or a group on the page. */
export function SectionTitle({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <h2 id={id} className="font-serif text-xl font-normal text-text">
      {children}
    </h2>
  );
}
