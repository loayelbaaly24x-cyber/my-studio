"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import { usePrefs } from "@/components/prefs/prefs-provider";

export interface Column<T> {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  align?: "left" | "right";
  className?: string;
}

/** Clickable rows; the first column holds a real button for keyboard users. */
export function DataTable<T extends { id: string }>({
  rows,
  columns,
  onOpen,
  footer,
  minWidth = 760,
}: {
  rows: T[];
  columns: Column<T>[];
  onOpen?: (row: T) => void;
  footer?: ReactNode;
  minWidth?: number;
}) {
  const { t } = usePrefs();
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-card">
      <div className="overflow-x-auto">
        <table className="w-full text-[13px]" style={{ minWidth }}>
          <thead className="border-b border-line-soft bg-sidebar/50">
            <tr>
              {columns.map((c) => (
                <th
                  key={c.key}
                  scope="col"
                  className={cn("px-4 py-2.5 text-[11.5px] font-medium text-faint", c.align === "right" ? "text-end" : "text-start", c.className)}
                >
                  {t(c.header)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line-soft">
            {rows.map((row) => (
              <tr key={row.id} onClick={onOpen ? () => onOpen(row) : undefined} className={cn(onOpen && "cursor-pointer transition-colors hover:bg-raised/50")}>
                {columns.map((c, i) => (
                  <td key={c.key} className={cn("px-4 py-3", c.align === "right" && "tabular text-end", c.className)}>
                    {i === 0 && onOpen ? (
                      <button
                        type="button"
                        className="block max-w-full text-start"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpen(row);
                        }}
                      >
                        {c.cell(row)}
                      </button>
                    ) : (
                      c.cell(row)
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {footer ? <div className="border-t border-line-soft px-4 py-2.5 text-[11.5px] text-faint">{footer}</div> : null}
    </div>
  );
}

export function Muted({ children }: { children: ReactNode }) {
  return <span className="text-muted">{children}</span>;
}

export function Dash() {
  return <span className="text-faint">—</span>;
}
