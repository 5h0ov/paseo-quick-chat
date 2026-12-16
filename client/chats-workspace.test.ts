import { expect, it } from "vitest";
import { chatIndicator, isChatsWorkspace } from "./chats-workspace";

it("shows a finished reply until Paseo marks it read", () => {
  expect(chatIndicator({ indicator: "running", indicatorLabel: "Working" })).toEqual({ color: null, label: "Working" });
  expect(chatIndicator({ indicator: "attention", indicatorLabel: "Ready to review" })).toEqual({
    color: "statusSuccess",
    label: "Ready to review",
  });
  expect(chatIndicator({ indicator: "done", indicatorLabel: "Done" })).toBeNull();
});

it("follows the hidden workspace when it is recreated in the same folder", () => {
  const location = { workspaceId: "old", directory: "C:\\home\\.paseo\\quick-chat" };
  const item = { id: "new", background: true, archivingAt: null, directory: "C:/home/.paseo/quick-chat" };
  expect(isChatsWorkspace(item, location)).toBe(true);
  expect(isChatsWorkspace({ ...item, background: false }, location)).toBe(false);
  expect(isChatsWorkspace({ ...item, directory: item.directory + "/other" }, location)).toBe(false);
});
