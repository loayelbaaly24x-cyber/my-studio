"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, FileText, Loader2, Plus, Trash2 } from "lucide-react";
import { useConfirm } from "@/components/feedback/confirm";
import { useToast } from "@/components/feedback/toaster";
import type { RelationOption } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchInput } from "@/components/ui/toolbar";
import { deleteEntity, patchEntity, saveEntity } from "@/lib/actions/entities";
import { idle } from "@/lib/actions/result";

import type { Tables, WorkspaceKind } from "@/lib/types";
import { cn } from "@/lib/utils/cn";
import { usePrefs } from "@/components/prefs/prefs-provider";

type Script = Tables<"scripts">;
type EditableKey = "title" | "content_item_id" | "introduction" | "hook" | "main_content" | "ending_cta" | "editing_notes" | "references";

const SECTIONS: { key: EditableKey; label: string; placeholder: string; spoken: boolean }[] = [
  { key: "hook", label: "Hook", placeholder: "The line that stops the scroll in the first 3 seconds.", spoken: true },
  { key: "introduction", label: "Introduction", placeholder: "Set the scene. Who you are, what this is about.", spoken: true },
  { key: "main_content", label: "Main content", placeholder: "The body of the video, beat by beat.", spoken: true },
  { key: "ending_cta", label: "Ending / CTA", placeholder: "How it ends and what you want people to do.", spoken: true },
  { key: "editing_notes", label: "Editing notes", placeholder: "Cuts, b-roll, music, colour, captions…", spoken: false },
  { key: "references", label: "References", placeholder: "Links and inspiration, one per line.", spoken: false },
];

function words(s: string | null | undefined) {
  return (s ?? "").trim().split(/\s+/).filter(Boolean).length;
}

export function ScriptsStudio({
  scripts,
  content,
  workspace,
  initialId,
  startNew,
}: {
  scripts: Script[];
  content: RelationOption[];
  workspace: WorkspaceKind;
  initialId?: string;
  startNew?: boolean;
}) {
  const { t, f } = usePrefs();
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(
    initialId && scripts.some((s) => s.id === initialId) ? initialId : null,
  );
  const [titles, setTitles] = useState<Record<string, string>>({});
  const [creating, setCreating] = useState(false);
  const createdOnce = useRef(false);

  const select = useCallback((id: string | null) => {
    setSelectedId(id);
    const url = new URL(window.location.href);
    if (id) url.searchParams.set("id", id);
    else url.searchParams.delete("id");
    url.searchParams.delete("new");
    window.history.replaceState(null, "", url);
  }, []);

  const create = useCallback(async () => {
    setCreating(true);
    const fd = new FormData();
    fd.set("workspace", workspace);
    fd.set("title", t("Untitled script"));
    const res = await saveEntity("script", idle, fd);
    setCreating(false);
    if (!res.ok || !res.id) {
      toast(res.message, "error");
      return;
    }
    router.refresh();
    select(res.id);
  }, [workspace, toast, router, select, t]);

  useEffect(() => {
    if (startNew && !createdOnce.current) {
      createdOnce.current = true;
      void create();
    }
  }, [startNew, create]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scripts.filter((s) => !q || [titles[s.id] ?? s.title, s.hook, s.main_content].some((v) => v?.toLowerCase().includes(q)));
  }, [scripts, query, titles]);

  const selected = scripts.find((s) => s.id === selectedId) ?? null;

  async function remove(s: Script) {
    const ok = await confirm({ title: t("Delete this script?"), message: t("\"{name}\" will be removed permanently.", { name: titles[s.id] ?? s.title }) });
    if (!ok) return;
    const res = await deleteEntity("script", s.id);
    toast(res.message, res.ok ? "success" : "error");
    if (res.ok) {
      select(null);
      router.refresh();
    }
  }

  return (
    <div className="grid gap-3 lg:grid-cols-[300px_minmax(0,1fr)]">
      {/* list */}
      <aside className={cn("rounded-xl border border-line bg-card", selected && "hidden lg:block")}>
        <div className="flex items-center gap-2 border-b border-line-soft p-3">
          <div className="flex-1">
            <SearchInput value={query} onChange={setQuery} placeholder={t("Search scripts")} />
          </div>
          <Button variant="primary" onClick={create} disabled={creating} aria-label={t("New script")} className="px-2.5">
            {creating ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" strokeWidth={2} />}
          </Button>
        </div>
        {scripts.length === 0 ? (
          <EmptyState compact icon={FileText} title={t("No scripts yet")} description={t("Write your first script. It saves as you type.")} />
        ) : (
          <ul className="max-h-[70vh] overflow-y-auto p-1.5">
            {filtered.map((s) => {
              const linked = content.find((c) => c.value === s.content_item_id);
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => select(s.id)}
                    className={cn(
                      "w-full rounded-lg px-3 py-2.5 text-start transition-colors",
                      s.id === selectedId ? "bg-raised" : "hover:bg-raised/50",
                    )}
                  >
                    <p className="truncate text-[13px] font-medium text-ink">{titles[s.id] ?? s.title}</p>
                    <p className="mt-0.5 truncate text-[11.5px] text-faint">
                      {linked ? `${linked.label} · ` : ""}
                      {f.timeAgo(s.updated_at)}
                    </p>
                  </button>
                </li>
              );
            })}
            {filtered.length === 0 && <li className="px-3 py-6 text-center text-[12px] text-faint">{t("No scripts match.")}</li>}
          </ul>
        )}
      </aside>

      {/* editor */}
      <section className={cn("min-w-0", !selected && "hidden lg:block")}>
        {selected ? (
          <ScriptEditor
            key={selected.id}
            script={selected}
            content={content}
            onBack={() => select(null)}
            onTitle={(t) => setTitles((all) => ({ ...all, [selected.id]: t }))}
            onDelete={() => remove(selected)}
          />
        ) : (
          <div className="grid h-full min-h-[420px] place-items-center rounded-xl border border-dashed border-line bg-card/40">
            <EmptyState
              icon={FileText}
              title={t(scripts.length ? "Pick a script to keep writing" : "A calm place to write")}
              description={t("Hook, intro, main content and CTA in one view, with automatic saving.")}
              action={
                <Button variant="primary" onClick={create} disabled={creating}>
                  <Plus className="size-4" /> {t("New script")}
                </Button>
              }
            />
          </div>
        )}
      </section>
    </div>
  );
}

function ScriptEditor({
  script,
  content,
  onBack,
  onTitle,
  onDelete,
}: {
  script: Script;
  content: RelationOption[];
  onBack: () => void;
  onTitle: (t: string) => void;
  onDelete: () => void;
}) {
  const { t } = usePrefs();
  const toast = useToast();
  const [values, setValues] = useState<Record<EditableKey, string>>(() => ({
    title: script.title,
    content_item_id: script.content_item_id ?? "",
    introduction: script.introduction ?? "",
    hook: script.hook ?? "",
    main_content: script.main_content ?? "",
    ending_cta: script.ending_cta ?? "",
    editing_notes: script.editing_notes ?? "",
    references: script.references ?? "",
  }));
  const [saveState, setSaveState] = useState<"saved" | "pending" | "saving" | "error">("saved");
  const dirty = useRef<Partial<Record<EditableKey, string>>>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flush = useCallback(async () => {
    const patch = dirty.current;
    if (Object.keys(patch).length === 0) return;
    if ("title" in patch && !patch.title?.trim()) return; // keep waiting for a title
    dirty.current = {};
    setSaveState("saving");
    const res = await patchEntity("script", script.id, patch);
    if (res.ok) setSaveState(Object.keys(dirty.current).length ? "pending" : "saved");
    else {
      dirty.current = { ...patch, ...dirty.current };
      setSaveState("error");
      toast(res.message, "error");
    }
  }, [script.id, toast]);

  const change = (key: EditableKey, value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    dirty.current[key] = value;
    if (key === "title") onTitle(value);
    setSaveState("pending");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, key === "content_item_id" ? 0 : 900);
  };

  // save on unmount / tab close
  useEffect(() => {
    const beforeUnload = (e: BeforeUnloadEvent) => {
      if (Object.keys(dirty.current).length) e.preventDefault();
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      if (timer.current) clearTimeout(timer.current);
      void flush();
    };
  }, [flush]);

  const spokenWords = SECTIONS.filter((s) => s.spoken).reduce((n, s) => n + words(values[s.key]), 0);
  const seconds = Math.round(spokenWords / 2.5);

  return (
    <article className="rounded-xl border border-line bg-card">
      <header className="flex flex-wrap items-center gap-2 border-b border-line-soft px-4 py-3 sm:px-6">
        <button type="button" onClick={onBack} className="grid size-8 place-items-center rounded-lg text-faint hover:bg-raised hover:text-ink lg:hidden" aria-label={t("Back to scripts")}>
          <ArrowLeft className="size-4" />
        </button>
        <span className="text-[12px] text-faint" aria-live="polite">
          {saveState === "saving" ? (
            <span className="inline-flex items-center gap-1.5"><Loader2 className="size-3 animate-spin" /> {t("Saving")}</span>
          ) : saveState === "pending" ? (
            t("Unsaved changes")
          ) : saveState === "error" ? (
            <span className="text-rose">{t("Not saved")}</span>
          ) : (
            <span className="inline-flex items-center gap-1.5"><Check className="size-3 text-sage" /> {t("Saved")}</span>
          )}
        </span>
        <span className="tabular ms-auto text-[12px] text-faint">
          {t("{n} words · ~{time} spoken", { n: spokenWords, time: seconds < 60 ? t("{s}s", { s: seconds }) : t("{m}m {s}s", { m: Math.floor(seconds / 60), s: seconds % 60 }) })}
        </span>
        <button type="button" onClick={onDelete} className="grid size-8 place-items-center rounded-lg text-faint hover:bg-raised hover:text-rose" aria-label={t("Delete script")}>
          <Trash2 className="size-4" />
        </button>
      </header>

      <div className="mx-auto max-w-[760px] px-4 py-6 sm:px-8 sm:py-8">
        <input
          value={values.title}
          onChange={(e) => change("title", e.target.value)}
          maxLength={200}
          aria-label={t("Script title")}
          placeholder={t("Script title")}
          className="w-full bg-transparent text-[22px] font-semibold tracking-[-0.02em] text-ink placeholder:text-faint focus:outline-none"
        />
        <label className="mt-3 flex items-center gap-2 text-[12.5px] text-muted">
          <span className="shrink-0">{t("Linked content")}</span>
          <select
            value={values.content_item_id}
            onChange={(e) => change("content_item_id", e.target.value)}
            className="h-8 min-w-0 flex-1 rounded-lg border border-line bg-canvas px-2 text-[12.5px] text-ink sm:max-w-xs"
          >
            <option value="">{t("Not linked")}</option>
            {content.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </label>

        <div className="mt-8 space-y-7">
          {SECTIONS.map((s) => (
            <section key={s.key}>
              <div className="mb-1.5 flex items-baseline justify-between">
                <h3 className="text-[11px] font-medium uppercase tracking-[0.14em] text-accent">{t(s.label)}</h3>
                <span className="tabular text-[11px] text-faint">{words(values[s.key]) || ""}</span>
              </div>
              <AutoTextarea
                value={values[s.key]}
                onChange={(v) => change(s.key, v)}
                placeholder={t(s.placeholder)}
                label={t(s.label)}
              />
            </section>
          ))}
        </div>
      </div>
    </article>
  );
}

function AutoTextarea({
  value,
  onChange,
  placeholder,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  label: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.max(56, el.scrollHeight)}px`;
  }, [value]);
  return (
    <textarea
      ref={ref}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={label}
      dir="auto"
      className="w-full resize-none rounded-lg border border-transparent bg-transparent px-0 py-1 text-[15px] leading-[1.75] text-ink placeholder:text-faint/80 transition-colors focus:outline-none"
    />
  );
}
