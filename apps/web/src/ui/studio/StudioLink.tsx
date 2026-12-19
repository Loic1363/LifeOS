import type { ReactElement, ReactNode } from "react";
import { isPlainClick } from "../plain-click";
import type { SourceEntry } from "./source-entries";

export interface StudioLinkProps {
  entry: SourceEntry;
  current: boolean;
  className: string | undefined;
  onOpen: (key: string) => void;
  children: ReactNode;
}

export function StudioLink({
  entry,
  current,
  className,
  onOpen,
  children,
}: StudioLinkProps): ReactElement {
  return (
    <a
      className={className}
      href={entry.href}
      aria-current={current ? "page" : undefined}
      onClick={(event) => {
        if (isPlainClick(event)) {
          event.preventDefault();
          onOpen(entry.key);
        }
      }}
    >
      {children}
    </a>
  );
}
