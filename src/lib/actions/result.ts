export interface ActionResult {
  ok: boolean;
  message: string;
  field?: string;
  id?: string;
}

export const idle: ActionResult = { ok: false, message: "" };

interface PgError {
  code?: string;
  message?: string;
  details?: string | null;
}

/** Turns database errors into messages a person can act on. */
export function friendlyDbError(error: PgError): string {
  switch (error.code) {
    case "23505":
      if (error.message?.includes("sku")) return "That SKU is already used by another product.";
      if (error.message?.includes("content_analytics")) return "There is already an entry for this content, platform and date.";
      return "This record already exists.";
    case "23503":
      return "A linked record belongs to the other workspace or no longer exists. Pick another one.";
    case "23514":
      if (error.message?.includes("date") || error.message?.includes("delivery") || error.message?.includes("ends_at") || error.message?.includes("deadline"))
        return "Check the dates: an end date can't be before its start date.";
      return "Some values are out of range. Check amounts, dates and links.";
    case "42501":
      return "You don't have permission to change this.";
    case "22P02":
      return "One of the values has the wrong format.";
    default:
      return "Something went wrong while saving. Try again.";
  }
}
