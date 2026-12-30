import type { ReactNode } from "react";

/** A paper folder: a box with a cut tab on its top left. Only on the Dashboard. */
export function Folder({
  tab,
  labelledBy,
  interactive = false,
  className = "",
  children,
}: {
  tab: ReactNode;
  /** The id of the folder's title. Makes it a named section. */
  labelledBy?: string;
  /** True inside a link with the class `group`. */
  interactive?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const Box = labelledBy ? "section" : "div";
  return (
    <Box aria-labelledby={labelledBy} className={`folder ${className}`}>
      <div className="folder-tab">{tab}</div>
      <div
        className={`rounded-xl border border-border bg-bg2 p-5 sm:px-7 sm:py-6 ${
          interactive ? "transition-colors duration-150 group-hover:border-rose-line group-hover:bg-bg3" : ""
        }`}
      >
        {children}
      </div>
    </Box>
  );
}
