"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, UploadCloud, XCircle } from "lucide-react";
import { useToast } from "@/components/feedback/toaster";
import { registerUpload, type UploadInput } from "@/lib/actions/uploads";
import { formatBytes, MAX_FILE_BYTES } from "@/lib/storage-rules";
import { uploadToStudio } from "@/lib/upload-client";
import type { WorkspaceKind } from "@/lib/types";
import { cn } from "@/lib/utils/cn";
import { usePrefs } from "@/components/prefs/prefs-provider";

type Status = "uploading" | "done" | "error";

export function Uploader({
  workspace,
  workspaceId,
  folder,
  collection,
  accept = "image/*,video/*,application/pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip",
  link = {},
  label = "Drop files here or browse",
  hint,
  compact = false,
}: {
  workspace: WorkspaceKind;
  workspaceId: string;
  folder: string;
  collection: UploadInput["collection"];
  accept?: string;
  link?: Pick<UploadInput, "productId" | "portfolioItemId" | "contentItemId">;
  label?: string;
  hint?: string;
  compact?: boolean;
}) {
  const { t } = usePrefs();
  const router = useRouter();
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [items, setItems] = useState<{ name: string; size: number; status: Status; error?: string }[]>([]);
  const busy = items.some((i) => i.status === "uploading");

  async function handle(files: FileList | File[]) {
    const list = Array.from(files);
    if (list.length === 0) return;
    const start = items.length;
    setItems((all) => [...all, ...list.map((f) => ({ name: f.name, size: f.size, status: "uploading" as Status }))]);
    let ok = 0;
    await Promise.all(
      list.map(async (file, i) => {
        const idx = start + i;
        try {
          const up = await uploadToStudio(file, workspaceId, folder);
          const res = await registerUpload({
            workspace,
            storagePath: up.path,
            name: up.name,
            mimeType: up.mimeType,
            size: up.size,
            collection,
            ...link,
          });
          if (!res.ok) throw new Error(res.message);
          ok++;
          setItems((all) => all.map((x, j) => (j === idx ? { ...x, status: "done" } : x)));
        } catch (e) {
          const msg = e instanceof Error ? e.message : t("Upload failed.");
          setItems((all) => all.map((x, j) => (j === idx ? { ...x, status: "error", error: msg } : x)));
        }
      }),
    );
    if (ok) {
      toast(t(ok === 1 ? "{n} file uploaded." : "{n} files uploaded.", { n: ok }));
      router.refresh();
    }
    if (ok < list.length) toast("Some files couldn't be uploaded.", "error");
    if (input.current) input.current.value = "";
  }

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          void handle(e.dataTransfer.files);
        }}
        className={cn(
          "flex flex-col items-center justify-center rounded-xl border border-dashed text-center transition-colors",
          compact ? "px-4 py-5" : "px-6 py-8",
          drag ? "border-accent/60 bg-accent/5" : "border-line bg-canvas/60",
        )}
      >
        <UploadCloud className="mb-2 size-5 text-accent" strokeWidth={1.6} />
        <p className="text-[13px] text-ink">
          {t(label).replace(" or browse", "").replace(t(" or browse"), "")}{" "}
          <button type="button" onClick={() => input.current?.click()} disabled={busy} className="text-accent underline-offset-2 hover:underline">
            {t("or browse")}
          </button>
        </p>
        <p className="mt-1 text-[11.5px] text-faint">{hint ? t(hint) : t("Up to {size} per file. Stored privately.", { size: formatBytes(MAX_FILE_BYTES) })}</p>
        <input
          ref={input}
          type="file"
          multiple
          accept={accept}
          className="sr-only"
          onChange={(e) => e.target.files && handle(e.target.files)}
          aria-label={t("Choose files to upload")}
        />
      </div>
      {items.length > 0 && (
        <ul className="mt-2 space-y-1">
          {items.map((it, i) => (
            <li key={i} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[12px]">
              {it.status === "uploading" ? (
                <Loader2 className="size-3.5 animate-spin text-faint" />
              ) : it.status === "done" ? (
                <CheckCircle2 className="size-3.5 text-sage" />
              ) : (
                <XCircle className="size-3.5 text-rose" />
              )}
              <span className="min-w-0 flex-1 truncate text-muted">{it.name}</span>
              <span className={cn("shrink-0", it.status === "error" ? "max-w-[55%] truncate text-rose" : "tabular text-faint")} title={it.error}>
                {it.status === "error" ? it.error : formatBytes(it.size)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
