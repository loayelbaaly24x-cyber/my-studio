"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CornerDownLeft, Loader2, Search } from "lucide-react";
import { WorkspaceTag } from "@/components/ui/workspace-tag";
import { searchStudio, type SearchHit } from "@/lib/actions/search";
import { cn } from "@/lib/utils/cn";
import { usePrefs } from "@/components/prefs/prefs-provider";

export const OPEN_SEARCH_EVENT = "studio:open-search";

export function openSearch() {
  window.dispatchEvent(new Event(OPEN_SEARCH_EVENT));
}

const JUMPS: { title: string; href: string; group: string }[] = [
  { title: "Dashboard", href: "/dashboard", group: "Go to" },
  { title: "Calendar", href: "/calendar", group: "Go to" },
  { title: "Tasks", href: "/tasks", group: "Go to" },
  { title: "Assets", href: "/assets", group: "Go to" },
  { title: "Personal Brand · Content", href: "/personal-brand/content", group: "Go to" },
  { title: "Personal Brand · Scripts", href: "/personal-brand/scripts", group: "Go to" },
  { title: "QATFA · Products", href: "/qatfa/products", group: "Go to" },
  { title: "QATFA · Finance", href: "/qatfa/finance", group: "Go to" },
  { title: "New content item", href: "/personal-brand/content?new=1", group: "Create" },
  { title: "New task", href: "/tasks?new=1", group: "Create" },
  { title: "New product", href: "/qatfa/products?new=1", group: "Create" },
  { title: "Record income", href: "/qatfa/finance?new=income", group: "Create" },
  { title: "Record expense", href: "/qatfa/finance?new=expense", group: "Create" },
];

export function CommandPalette() {
  const { t } = usePrefs();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [active, setActive] = useState(0);
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const seq = useRef(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_SEARCH_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_SEARCH_EVENT, onOpen);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => input.current?.focus(), 10);
    return () => {
      document.body.style.overflow = "";
      clearTimeout(t);
    };
  }, [open]);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    const id = ++seq.current;
    const t = setTimeout(() => {
      start(async () => {
        const res = await searchStudio(term);
        if (id === seq.current) {
          setHits(res);
          setActive(0);
        }
      });
    }, 180);
    return () => clearTimeout(t);
  }, [q]);

  const term = q.trim();
  const items = useMemo(() => {
    if (term.length < 2) {
      const lower = term.toLowerCase();
      return JUMPS.filter((j) => !lower || j.title.toLowerCase().includes(lower) || t(j.title).includes(term)).map((j) => ({ key: j.href, title: j.title, subtitle: null as string | null, group: j.group, href: j.href, workspace: null as SearchHit["workspace"] | null }));
    }
    return hits.map((h) => ({ key: `${h.group}:${h.id}`, title: h.title, subtitle: h.subtitle, group: h.group, href: h.href, workspace: h.workspace as SearchHit["workspace"] | null }));
  }, [term, hits, t]);

  function close() {
    setOpen(false);
    setQ("");
    setHits([]);
    setActive(0);
  }
  function go(href: string) {
    close();
    router.push(href);
  }

  if (!open) return null;

  let lastGroup = "";
  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center px-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label={t("Search")}>
      <button type="button" aria-label={t("Close search")} className="absolute inset-0 bg-black/60 backdrop-blur-[2px]" onClick={close} />
      <div className="relative w-full max-w-[600px] overflow-hidden rounded-xl border border-line bg-card shadow-[var(--shadow-pop)]">
        <div className="flex items-center gap-3 border-b border-line-soft px-4">
          {pending ? <Loader2 className="size-4 animate-spin text-faint" /> : <Search className="size-4 text-faint" />}
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") close();
              else if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(items.length - 1, a + 1)); }
              else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
              else if (e.key === "Enter" && items[active]) go(items[active].href);
            }}
            placeholder={t("Search content, scripts, products, tasks, files\u2026")}
            className="h-12 flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-faint"
            aria-label={t("Search everything")}
            role="combobox"
            aria-expanded="true"
            aria-controls="studio-search-results"
            aria-activedescendant={items[active] ? `hit-${active}` : undefined}
          />
          <kbd className="hidden rounded border border-line px-1.5 py-0.5 text-[10.5px] text-faint sm:block">{t("Esc")}</kbd>
        </div>
        <ul id="studio-search-results" role="listbox" className="max-h-[52vh] overflow-y-auto py-1.5">
          {items.length === 0 ? (
            <li className="px-4 py-8 text-center text-[13px] text-faint">{pending ? "Searching…" : `Nothing found for “${term}”.`}</li>
          ) : (
            items.map((it, i) => {
              const header = it.group !== lastGroup ? t(it.group) : null;
              lastGroup = it.group;
              return (
                <li key={it.key} role="presentation">
                  {header && <p className="px-4 pb-1 pt-2.5 text-[10.5px] font-medium uppercase tracking-[0.14em] text-faint">{header}</p>}
                  <button
                    id={`hit-${i}`}
                    role="option"
                    aria-selected={i === active}
                    type="button"
                    onMouseEnter={() => setActive(i)}
                    onClick={() => go(it.href)}
                    className={cn("flex w-full items-center gap-3 px-4 py-2 text-start", i === active && "bg-raised")}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] text-ink">{it.workspace ? it.title : t(it.title)}</span>
                      {it.subtitle && <span className="block truncate text-[11.5px] text-faint">{t(it.subtitle)}</span>}
                    </span>
                    {it.workspace && <WorkspaceTag kind={it.workspace} />}
                    {i === active && <CornerDownLeft className="size-3.5 text-faint rtl:-scale-x-100" />}
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </div>
  );
}
