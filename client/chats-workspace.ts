import type { PluginWorkspaceSnapshot } from "@getpaseo/plugin";
import type { PluginClientContext, PluginHostSummary } from "@getpaseo/plugin/client";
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

/** Other hosts have their own home directories. Only offer the plugin's live background workspace. */
export function isQuickChatTarget(item: Pick<PluginWorkspaceSnapshot, "background" | "archivingAt" | "directory" | "title">) {
  return item.background && !item.archivingAt && item.title === "Quick chats" && norm(item.directory).endsWith("/.paseo/quick-chat");
}

/** Keep disconnected hosts visible, but never offer a cached workspace on one. */
export function quickChatHosts(current: string, hosts: readonly PluginHostSummary[], workspaces: readonly PluginWorkspaceSnapshot["ref"][]) {
  return hosts.map(({ serverId, label, status }) => {
    const selected = serverId === current;
    const disabled = status !== "online";
    const workspace = disabled ? undefined : workspaces.find((ref) => ref.hostId === serverId);
    const hint = disabled ? (status === "connecting" ? "Connecting…" : "Offline") : !selected && !workspace ? "Not set up" : null;
    return { serverId, label, selected, disabled, workspace, hint };
  });
}

/** One dot for the other hosts. Use only Paseo's live status, so reading on any client clears it. */
export function otherHostIndicator(groups: readonly { key: string }[]) {
  if (groups.some(({ key }) => key === "needs_input")) {
    return { color: "statusWarning", label: "A quick chat needs input on another host" } as const;
  }
  if (groups.some(({ key }) => key === "failed")) {
    return { color: "statusDanger", label: "A quick chat failed on another host" } as const;
  }
  if (groups.some(({ key }) => key === "attention")) {
    return { color: "statusSuccess", label: "Unread Quick chats on another host" } as const;
  }
  return null;
}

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
