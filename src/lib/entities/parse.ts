import { z } from "zod";
import type { Field } from "./registry";
import { zonedLocalToUtc } from "./time";

/** Minimal reader so the same rules validate FormData and plain patch objects. */
export interface ValueReader {
  has(name: string): boolean;
  get(name: string): string | null;
  getAll(name: string): string[];
}

export function formReader(fd: FormData): ValueReader {
  return {
    has: (n) => fd.has(n),
    get: (n) => {
      const v = fd.get(n);
      return typeof v === "string" ? v : null;
    },
    getAll: (n) => fd.getAll(n).filter((v): v is string => typeof v === "string"),
  };
}

export function objectReader(obj: Record<string, unknown>): ValueReader {
  const asString = (v: unknown): string | null => {
    if (v === null || v === undefined) return "";
    if (typeof v === "string") return v;
    if (typeof v === "number" || typeof v === "boolean") return String(v);
    return JSON.stringify(v);
  };
  return {
    has: (n) => Object.hasOwn(obj, n),
    get: (n) => asString(obj[n]),
    getAll: (n) => {
      const v = obj[n];
      return Array.isArray(v) ? v.map((x) => String(x)) : v == null || v === "" ? [] : [String(v)];
    },
  };
}

export class FieldError extends Error {
  constructor(
    public field: string,
    public label: string,
    public detail: string,
    public vars?: Record<string, string | number>,
  ) {
    super(`${label}: ${detail}`);
  }
}

const httpUrl = z.url({ protocol: /^https?$/, message: "Use a full link starting with https://" });
const MONEY = /^\d{1,12}(\.\d{1,2})?$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const HEX = /^#[0-9a-fA-F]{6}$/;
const UUID = z.uuid();

type Value = string | number | boolean | null | string[] | Record<string, unknown>[];

function fail(field: Field, message: string, vars?: Record<string, string | number>): never {
  throw new FieldError(field.name, field.label, message, vars);
}

function parseField(field: Field, r: ValueReader, timeZone: string): Value {
  const raw = (r.get(field.name) ?? "").trim();
  const empty = raw === "";
  const max = field.max ?? 20000;

  if (field.required && empty && !["multiselect", "tags", "lines", "checklist", "pairs", "checkbox"].includes(field.kind)) {
    fail(field, "required.");
  }

  switch (field.kind) {
    case "text":
    case "textarea":
    case "suggest":
      if (raw.length > max) fail(field, "keep it under {max} characters.", { max });
      return empty ? null : raw;
    case "url":
      if (empty) return null;
      if (!httpUrl.safeParse(raw).success) fail(field, "use a full link starting with https://");
      return raw;
    case "date":
      if (empty) return null;
      if (!DATE.test(raw) || Number.isNaN(Date.parse(raw))) fail(field, "enter a valid date.");
      return raw;
    case "datetime": {
      if (empty) return null;
      const v = DATE.test(raw) ? `${raw}T00:00` : raw;
      if (!DATETIME.test(v)) fail(field, "enter a valid date and time.");
      return zonedLocalToUtc(v, timeZone);
    }
    case "integer": {
      if (empty) return field.defaultZero ? 0 : null;
      if (!/^\d{1,12}$/.test(raw.replace(/,/g, ""))) fail(field, "enter a whole number (0 or more).");
      const n = Number(raw.replace(/,/g, ""));
      if (field.required && n <= 0) fail(field, "must be more than 0.");
      return n;
    }
    case "decimal": {
      if (empty) return null;
      if (!/^\d{1,6}(\.\d{1,2})?$/.test(raw)) fail(field, "enter a number with up to 2 decimals.");
      return raw;
    }
    case "money": {
      if (empty) return field.defaultZero ? "0" : null;
      const v = raw.replace(/,/g, "");
      if (!MONEY.test(v)) fail(field, "enter an amount like 1250 or 1250.50.");
      if (field.required && Number(v) <= 0) fail(field, "must be more than 0.");
      return v; // sent as a string so numeric precision is kept end to end
    }
    case "select":
      if (empty) return field.default ?? null;
      if (!field.options.some((o) => o.value === raw)) fail(field, "choose one of the options.");
      return raw;
    case "multiselect": {
      const values = [...new Set(r.getAll(field.name).map((v) => v.trim()).filter(Boolean))];
      for (const v of values) if (!field.options.some((o) => o.value === v)) fail(field, "unknown option.");
      if (field.required && values.length === 0) fail(field, "choose at least one.");
      return values;
    }
    case "tags": {
      const values = [...new Set(raw.split(",").map((t) => t.trim()).filter(Boolean))];
      if (values.length > 50 || values.some((t) => t.length > 60)) fail(field, "too many or too long tags.");
      return values;
    }
    case "lines": {
      const values = raw.split(/\r?\n/).map((t) => t.trim()).filter(Boolean);
      if (values.length > 50) fail(field, "too many lines.");
      if (field.urls) for (const v of values) if (!httpUrl.safeParse(v).success) fail(field, "\"{v}\" is not a full link.", { v: v.slice(0, 40) });
      return values;
    }
    case "relation":
      if (empty) {
        if (field.required) fail(field, "required.");
        return null;
      }
      if (!UUID.safeParse(raw).success) fail(field, "invalid selection.");
      return raw;
    case "checkbox":
      return raw === "on" || raw === "true";
    case "checklist": {
      const parsed = safeJson(raw || "[]");
      const schema = z.array(z.object({ label: z.string().trim().min(1).max(200), done: z.boolean() })).max(60);
      const res = schema.safeParse(parsed);
      if (!res.success) fail(field, "invalid checklist.");
      return res.data;
    }
    case "pairs": {
      const [k1, k2] = field.keys;
      const parsed = safeJson(raw || "[]");
      const res = z.array(z.record(z.string(), z.string())).max(40).safeParse(parsed);
      if (!res.success) fail(field, "invalid list.");
      return res.data
        .map((row) => ({ [k1]: (row[k1] ?? "").trim(), [k2]: (row[k2] ?? "").trim() }))
        .filter((row) => row[k1] || row[k2])
        .map((row) => {
          if ((row[k1] ?? "").length > 120 || (row[k2] ?? "").length > 500) fail(field, "an entry is too long.");
          if (field.second === "color" && !HEX.test(row[k2] ?? "")) fail(field, "\"{v}\" is not a hex color like #3B2A20.", { v: row[k2] ?? "" });
          if (field.second === "url" && !httpUrl.safeParse(row[k2]).success) fail(field, "\"{v}\" is not a full link.", { v: row[k2] ?? "" });
          return row;
        });
    }
  }
}

function safeJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Validates and converts input for the given fields. With `partial`, only
 * fields present in the input are read (used for inline updates).
 */
export function parseFields(
  fields: Field[],
  reader: ValueReader,
  opts: { timeZone: string; partial?: boolean },
): Record<string, Value> {
  const out: Record<string, Value> = {};
  for (const field of fields) {
    if (opts.partial && !reader.has(field.name)) continue;
    out[field.name] = parseField(field, reader, opts.timeZone);
  }
  return out;
}
