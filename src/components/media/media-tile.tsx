"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, Film, Loader2, Trash2 } from "lucide-react";
import { useConfirm } from "@/components/feedback/confirm";
import { useToast } from "@/components/feedback/toaster";
import { deleteEntity } from "@/lib/actions/entities";
import { cn } from "@/lib/utils/cn";
import { usePrefs } from "@/components/prefs/prefs-provider";

export interface MediaItem {
  id: string;
  name: string;
  kind: string;
  url: string | null;
}

/** Thumbnail for a stored image/video with an inline delete. */
export function MediaTile({
  item,
  className,
  aspect = "aspect-[4/5]",
  contain = false,
}: {
  item: MediaItem;
  className?: string;
  aspect?: string;
  /** Fit the whole image (logos) instead of cropping. */
  contain?: boolean;
}) {
  const { t } = usePrefs();
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const [busy, setBusy] = useState(false);

  async function remove() {
    const ok = await confirm({ title: t("Delete this file?"), message: t("\"{name}\" will be removed from storage.", { name: item.name }) });
    if (!ok) return;
    setBusy(true);
    const res = await deleteEntity("asset", item.id);
    setBusy(false);
    toast(res.message, res.ok ? "success" : "error");
    if (res.ok) router.refresh();
  }

  return (
    <figure className={cn("group relative overflow-hidden rounded-lg border border-line bg-raised", aspect, className)}>
      {item.url && item.kind === "image" ? (
        // eslint-disable-next-line @next/next/no-img-element -- signed private URLs, not optimisable
        <img src={item.url} alt={item.name} className={cn("size-full", contain ? "object-contain p-3" : "object-cover")} loading="lazy" />
      ) : item.url && item.kind === "video" ? (
        <video src={item.url} className="size-full object-cover" controls preload="metadata" aria-label={item.name} />
      ) : (
        <div className="grid size-full place-items-center text-faint">
          {item.kind === "video" ? <Film className="size-6" /> : <FileText className="size-6" />}
        </div>
      )}
      <button
        type="button"
        onClick={remove}
        disabled={busy}
        className="absolute end-1.5 top-1.5 grid size-7 place-items-center rounded-md bg-black/60 text-white/80 opacity-100 backdrop-blur transition-opacity hover:text-rose focus:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
        aria-label={t("Delete {name}", { name: item.name })}
      >
        {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}
      </button>
    </figure>
  );
}
