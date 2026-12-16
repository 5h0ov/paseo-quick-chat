import type { PluginWorkspaceSnapshot } from "@getpaseo/plugin";
import type { PluginClientContext } from "@getpaseo/plugin/client";
import { openChats } from "../shared/rpc";

export interface ChatsLocation {
  workspaceId: string;
  directory: string;
}

/** Paseo clears "attention" when replies are read. Running and waiting use a spinner. */
export function chatIndicator({ indicator, indicatorLabel }: Pick<PluginWorkspaceSnapshot, "indicator" | "indicatorLabel">) {
  if (indicator === "done") return null;
  const colors = {
    attention: "statusSuccess",
    needs_input: "statusWarning",
    failed: "statusDanger",
    running: null,
    waiting: null,
  } as const;
  return { color: colors[indicator], label: indicatorLabel ?? undefined };
}

/**
 * The Quick chats workspace and folder, looked up once and shared. A failed lookup isn't
 * remembered, so the next caller tries again.
 */
export function chatsWorkspace(client: Pick<PluginClientContext, "rpc">): () => Promise<ChatsLocation> {
  let pending: Promise<ChatsLocation> | null = null;
  return () => {
    pending ??= client.rpc(openChats, {}).catch((error: unknown) => {
      pending = null;
      throw error;
    });
    return pending;
  };
}

// On Windows the app and the daemon can use different separators for the same folder.
const norm = (value: string) => value.replace(/[\\/]+/g, "/").replace(/\/$/, "").toLowerCase();

/** Archiving and reopening Quick chats gives the same folder a new workspace ID. */
export function isChatsWorkspace(item: Pick<PluginWorkspaceSnapshot, "background" | "archivingAt" | "directory" | "id">, location: ChatsLocation | null) {
  if (!location || !item.background || item.archivingAt) return false;
  return item.id === location.workspaceId || norm(item.directory) === norm(location.directory);
}

/** Quick chats are the agents anywhere in the chats folder, whichever workspace they're in. */
export function isChat(cwd: string | null | undefined, directory: string): boolean {
  if (!cwd) return false;
  const child = norm(cwd);
  const root = norm(directory);
  return child === root || child.startsWith(`${root}/`);
}
