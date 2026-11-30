import { find } from "linkifyjs";
import type { ReactNode } from "react";

export function LinkedText({ children }: { children: string }) {
  const parts: ReactNode[] = [];
  let cursor = 0;

  for (const link of find(children, "url", { defaultProtocol: "https" })) {
    if (!/^https?:\/\//i.test(link.href)) continue;

    parts.push(children.slice(cursor, link.start));
    parts.push(
      <a key={link.start} href={link.href} target="_blank" rel="noreferrer" className="underline [overflow-wrap:anywhere]">
        {link.value}
      </a>
    );
    cursor = link.end;
  }

  return <>{parts}{children.slice(cursor)}</>;
}
