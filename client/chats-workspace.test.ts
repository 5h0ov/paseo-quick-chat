import { expect, it } from "vitest";
import { chatIndicator, isChatsWorkspace, isQuickChatTarget, otherHostIndicator, quickChatHosts } from "./chats-workspace";

it("shows a finished reply until Paseo marks it read", () => {
  expect(chatIndicator({ indicator: "running", indicatorLabel: "Working" })).toEqual({ color: null, label: "Working" });
  expect(chatIndicator({ indicator: "attention", indicatorLabel: "Ready to review" })).toEqual({
    color: "statusSuccess",
    label: "Ready to review",
  });
  expect(chatIndicator({ indicator: "done", indicatorLabel: "Done" })).toBeNull();
});

it("shows one remote notice, prioritises input and clears it when the host marks replies read", () => {
  const unread = { key: "attention" };
  const input = { key: "needs_input" };
  expect(otherHostIndicator([unread, input])?.color).toBe("statusWarning");
  expect(otherHostIndicator([input, unread])?.color).toBe("statusWarning");
  expect(otherHostIndicator([unread, { key: "failed" }])?.color).toBe("statusDanger");
  expect(otherHostIndicator([input, { key: "failed" }])?.color).toBe("statusWarning");
  expect(otherHostIndicator([unread, { key: "running" }])?.color).toBe("statusSuccess");
  expect(otherHostIndicator([{ key: "done" }, { key: "running" }, { key: "waiting" }])).toBeNull();
  expect(otherHostIndicator([])).toBeNull();
});

it("follows the hidden workspace when it is recreated in the same folder", () => {
  const location = { workspaceId: "old", directory: "C:\\home\\.paseo\\quick-chat" };
  const item = { id: "new", background: true, archivingAt: null, directory: "C:/home/.paseo/quick-chat" };
  expect(isChatsWorkspace(item, location)).toBe(true);
  expect(isChatsWorkspace({ ...item, background: false }, location)).toBe(false);
  expect(isChatsWorkspace({ ...item, directory: item.directory + "/other" }, location)).toBe(false);
});

it("recognises Quick chats on other hosts without matching ordinary projects or archived workspaces", () => {
  const item = { background: true, archivingAt: null, title: "Quick chats", directory: "/home/ada/.paseo/quick-chat" };
  expect(isQuickChatTarget(item)).toBe(true);
  expect(isQuickChatTarget({ ...item, directory: "D:\\Users\\bob\\.paseo\\quick-chat\\" })).toBe(true);
  expect(isQuickChatTarget({ ...item, background: false })).toBe(false);
  expect(isQuickChatTarget({ ...item, archivingAt: "now" })).toBe(false);
  expect(isQuickChatTarget({ ...item, title: "Another plugin" })).toBe(false);
  expect(isQuickChatTarget({ ...item, directory: "/home/ada/quick-chat" })).toBe(false);
  expect(isQuickChatTarget({ ...item, directory: item.directory + "-backup" })).toBe(false);
});

it("keeps status and destination on the same host, even with duplicate labels and workspace IDs", () => {
  const hosts = ["a", "b", "c"].map((serverId) => ({ serverId, label: "Laptop", status: "online" as const }));
  const refs = ["b", "a"].map((hostId) => ({ kind: "workspace" as const, key: hostId + ":1", hostId, id: "1" }));
  const menu = quickChatHosts("a", hosts, refs);
  expect(menu.map((item) => item.workspace?.hostId)).toEqual(["a", "b", undefined]);
  expect(menu[0]).toMatchObject({ selected: true, hint: null });
  expect(menu[2]).toMatchObject({ selected: false, disabled: false, hint: "Not set up" });
});

it("keeps the local shortcut available before setup and ignores stale workspaces on offline hosts", () => {
  const menu = quickChatHosts("a", [
    { serverId: "a", label: "Home", status: "online" },
    { serverId: "b", label: "Office", status: "offline" },
    { serverId: "c", label: "Server", status: "connecting" },
  ], [{ kind: "workspace", hostId: "b", key: "b:1", id: "1" }]);
  expect(menu[0]).toMatchObject({ selected: true, disabled: false, hint: null });
  expect(menu[1]).toMatchObject({ disabled: true, workspace: undefined, hint: "Offline" });
  expect(menu[2]).toMatchObject({ disabled: true, hint: "Connecting…" });
});
