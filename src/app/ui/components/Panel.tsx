import type { ReactNode } from 'react';

/** `aside` sits right-aligned in the title row (e.g. the coin balance). */
export function Panel({
  title,
  aside,
  children,
}: {
  title?: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="panel">
      {title && aside ? (
        <div className="panel-head">
          <h2 className="panel-title">{title}</h2>
          {aside}
        </div>
      ) : title ? (
        <h2 className="panel-title">{title}</h2>
      ) : null}
      {children}
    </section>
  );
}
