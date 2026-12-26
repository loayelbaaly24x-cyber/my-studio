"use client";

import { useCallback, useMemo, useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, ListTodo, Plus } from "lucide-react";
import { useToast } from "@/components/feedback/toaster";
import { EntityDrawer, type Row } from "@/components/forms/entity-drawer";
import type { RelationOption } from "@/components/forms/fields";
import { Badge, toneOf } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterSelect, SearchInput, Segmented, Toolbar } from "@/components/ui/toolbar";
import { WorkspaceTag } from "@/components/ui/workspace-tag";
import { patchEntity } from "@/lib/actions/entities";
import { PRIORITIES, TASK_STATUSES, WORKSPACE_OPTIONS, labelOf } from "@/lib/entities/options";
import { addDays } from "@/lib/format";
import type { Tables, WorkspaceKind } from "@/lib/types";
import { cn } from "@/lib/utils/cn";
import { usePrefs } from "@/components/prefs/prefs-provider";

export type TaskRow = Tables<"tasks"> & { workspace: WorkspaceKind; content_title: string | null };
type View = "all" | "today" | "upcoming" | "overdue" | "completed";

const PRIORITY_RANK: Record<string, number> = { urgent: 0, high: 1, medium: 2, low: 3 };

export function TasksManager({
  tasks,
  content,
  timeZone,
  today,
  startNew,
  initialView = "all",
  openId,
}: {
  tasks: TaskRow[];
  content: RelationOption[];
  timeZone: string;
  today: string;
  startNew?: boolean;
  initialView?: View;
  openId?: string;
}) {
  const { t, f } = usePrefs();
  const router = useRouter();
  const toast = useToast();
  const [, start] = useTransition();
  const [view, setView] = useState<View>(initialView);
  const [workspace, setWorkspace] = useState("");
  const [priority, setPriority] = useState("");
  const [query, setQuery] = useState("");
  const [form, setForm] = useState<{ open: boolean; record: Row | null }>(() => {
    const found = openId ? tasks.find((t) => t.id === openId) : undefined;
    return { open: Boolean(startNew || found), record: found ?? null };
  });
  const close = useCallback(() => setForm({ open: false, record: null }), []);
  const [optimistic, setDone] = useOptimistic(tasks, (state, change: { id: string; status: TaskRow["status"] }) =>
    state.map((t) => (t.id === change.id ? { ...t, status: change.status } : t)),
  );

  const counts = useMemo(() => {
    const open = optimistic.filter((t) => t.status !== "done");
    return {
      all: open.length,
      today: open.filter((t) => t.due_date === today).length,
      upcoming: open.filter((t) => t.due_date && t.due_date > today).length,
      overdue: open.filter((t) => t.due_date && t.due_date < today).length,
      completed: optimistic.length - open.length,
    };
  }, [optimistic, today]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const weekAhead = addDays(today, 7);
    return optimistic
      .filter((t) => {
        if (workspace && t.workspace !== workspace) return false;
        if (priority && t.priority !== priority) return false;
        if (q && ![t.title, t.description, t.content_title].some((v) => v?.toLowerCase().includes(q))) return false;
        switch (view) {
          case "today": return t.status !== "done" && t.due_date === today;
          case "upcoming": return t.status !== "done" && Boolean(t.due_date && t.due_date > today);
          case "overdue": return t.status !== "done" && Boolean(t.due_date && t.due_date < today);
          case "completed": return t.status === "done";
          default: return t.status !== "done";
        }
      })
      .sort((a, b) => {
        if (view === "completed") return (b.completed_at ?? "").localeCompare(a.completed_at ?? "");
        const da = a.due_date ?? "9999", db = b.due_date ?? "9999";
        return da.localeCompare(db) || PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      })
      .map((t) => ({ ...t, soon: Boolean(t.due_date && t.due_date >= today && t.due_date <= weekAhead) }));
  }, [optimistic, view, workspace, priority, query, today]);

  function toggle(t: TaskRow) {
    const next = t.status === "done" ? "todo" : "done";
    start(async () => {
      setDone({ id: t.id, status: next });
      const res = await patchEntity("task", t.id, { status: next });
      if (!res.ok) toast(res.message, "error");
      else if (next === "done") toast("Task completed.", "success");
      router.refresh();
    });
  }

  const views: { value: View; label: string; count: number }[] = [
    { value: "all", label: "All open", count: counts.all },
    { value: "today", label: "Today", count: counts.today },
    { value: "upcoming", label: "Upcoming", count: counts.upcoming },
    { value: "overdue", label: "Overdue", count: counts.overdue },
    { value: "completed", label: "Completed", count: counts.completed },
  ];

  return (
    <>
      <div className="mb-3 overflow-x-auto pb-1">
        <Segmented label={t("Task view")} value={view} onChange={setView} items={views} />
      </div>
      <Toolbar>
        <SearchInput value={query} onChange={setQuery} placeholder={t("Search tasks")} />
        <FilterSelect label={t("Workspace")} value={workspace} onChange={setWorkspace} options={WORKSPACE_OPTIONS} />
        <FilterSelect label={t("Priority")} value={priority} onChange={setPriority} options={PRIORITIES} />
        <Button variant="primary" className="ms-auto" onClick={() => setForm({ open: true, record: null })}>
          <Plus className="size-4" strokeWidth={2} /> {t("New task")}
        </Button>
      </Toolbar>

      {tasks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-card/50">
          <EmptyState
            icon={ListTodo}
            title={t("No tasks yet")}
            description={t("Add to-dos for either workspace. Give them a due date to see them under Today, Upcoming or Overdue.")}
            action={<Button variant="primary" onClick={() => setForm({ open: true, record: null })}><Plus className="size-4" /> {t("Add task")}</Button>}
          />
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-xl border border-line bg-card">
          <EmptyState compact icon={ListTodo} title={t(view === "overdue" ? "Nothing overdue" : view === "today" ? "Nothing due today" : "No tasks here")} />
        </div>
      ) : (
        <ul className="divide-y divide-line-soft overflow-hidden rounded-xl border border-line bg-card">
          {rows.map((task) => {
            const done = task.status === "done";
            const overdue = !done && task.due_date && task.due_date < today;
            return (
              <li key={task.id} className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-raised/40">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={done}
                  aria-label={t(done ? "Mark \"{name}\" as not done" : "Mark \"{name}\" as done", { name: task.title })}
                  onClick={() => toggle(task)}
                  className={cn(
                    "mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-[5px] border transition-colors",
                    done ? "border-sage bg-sage text-card" : "border-control hover:border-accent",
                  )}
                >
                  {done && <Check className="size-3" strokeWidth={3} />}
                </button>
                <button type="button" onClick={() => setForm({ open: true, record: task })} className="min-w-0 flex-1 text-start">
                  <p className={cn("text-[13.5px]", done ? "text-faint line-through" : "text-ink")}>{task.title}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11.5px]">
                    <WorkspaceTag kind={task.workspace} />
                    {task.due_date && (
                      <span className={cn(overdue ? "text-rose" : task.soon ? "text-amber" : "text-faint")}>
                        {overdue ? `${t("Overdue")} · ` : ""}
                        {f.relativeDay(task.due_date, today)}
                      </span>
                    )}
                    {task.content_title && <span className="truncate text-faint">↳ {task.content_title}</span>}
                  </div>
                </button>
                <div className="flex shrink-0 items-center gap-1.5">
                  {task.status !== "todo" && !done && <Badge tone={toneOf(task.status)}>{t(labelOf(TASK_STATUSES, task.status))}</Badge>}
                  {(task.priority === "high" || task.priority === "urgent") && <Badge tone={toneOf(task.priority)}>{t(labelOf(PRIORITIES, task.priority))}</Badge>}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <EntityDrawer
        entity="task"
        open={form.open}
        onClose={close}
        record={form.record}
        workspace="choose"
        defaultWorkspace={(form.record?.workspace as WorkspaceKind | undefined) || (workspace as WorkspaceKind) || "personal_brand"}
        relations={{ content }}
        timeZone={timeZone}
      />
    </>
  );
}
