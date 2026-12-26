import { cn } from "@/lib/utils/cn";

type Tone = "neutral" | "steel" | "amber" | "sage" | "rose" | "accent" | "lilac";

const TONES: Record<Tone, string> = {
  neutral: "border-line bg-raised text-muted",
  steel: "border-steel/25 bg-steel/10 text-steel",
  amber: "border-amber/25 bg-amber/10 text-amber",
  sage: "border-sage/25 bg-sage/10 text-sage",
  rose: "border-rose/25 bg-rose/10 text-rose",
  accent: "border-accent/30 bg-accent/10 text-accent",
  lilac: "border-lilac/25 bg-lilac/10 text-lilac",
};

const VALUE_TONES: Record<string, Tone> = {
  idea: "neutral", draft: "neutral", planned: "neutral", todo: "neutral", not_started: "neutral", low: "neutral", planning: "neutral",
  script: "lilac", pre_production: "lilac", in_development: "lilac", medium: "steel",
  filming: "steel", editing: "steel", in_progress: "steel",
  review: "amber", upcoming: "amber", paused: "amber", high: "amber",
  approved: "accent", confirmed: "accent",
  published: "sage", active: "sage", completed: "sage", done: "sage", delivered: "sage",
  delayed: "rose", cancelled: "rose", discontinued: "rose", urgent: "rose", blocked: "rose",
};

export function toneOf(value: string | null | undefined): Tone {
  return (value && VALUE_TONES[value]) || "neutral";
}

export function Badge({
  children,
  tone = "neutral",
  className,
  dot = false,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
  dot?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-[22px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-1.5 text-[11.5px] font-medium",
        TONES[tone],
        className,
      )}
    >
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden />}
      {children}
    </span>
  );
}
