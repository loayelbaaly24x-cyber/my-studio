import type { Database } from "@/lib/supabase/database.types";

type PublicSchema = Database["public"];
export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"];
export type Enums<T extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][T];

export type Profile = Tables<"profiles">;
export type Workspace = Tables<"workspaces">;
export type WorkspaceKind = Enums<"workspace_kind">;
export type ContentStatus = Enums<"content_status">;
export type ActivityEntry = Tables<"activity_log">;
