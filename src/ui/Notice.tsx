import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

/** Aviso con algo que hacer al lado. */
export function Notice({ icon: Icon, action, children }: { icon: LucideIcon; action: ReactNode; children: ReactNode }) {
  return (
    <div className="notice">
      <Icon aria-hidden="true" />
      <p>{children}</p>
      {action}
    </div>
  );
}
