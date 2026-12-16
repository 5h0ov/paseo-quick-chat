import type { PluginWorkspaceSnapshot } from "@getpaseo/plugin";
import { type PluginSidebarItemProps, useWorkspace, useWorkspaces } from "@getpaseo/plugin/client";
import { SidebarRow } from "@getpaseo/plugin/client/ui";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { chatIndicator, isChatsWorkspace, type ChatsLocation } from "./chats-workspace";
import { CHATS_SCREEN } from "./screens";
import type { Theme } from "./ui";

function ChatsStatus({ workspace, theme }: { workspace: PluginWorkspaceSnapshot["ref"]; theme: Theme }) {
  const status = useWorkspace(workspace, chatIndicator);
  if (!status) return null;
  if (!status.color) return <ActivityIndicator accessibilityLabel={status.label} color={theme.colors.accent} size="small" />;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={status.label}
      style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: theme.colors[status.color] }}
    />
  );
}

export function ChatsSidebarItem({
  workspace,
  host,
  theme,
  currentScreen,
  openScreen,
}: PluginSidebarItemProps & { workspace: () => Promise<ChatsLocation> }) {
  const [location, setLocation] = useState<ChatsLocation | null>(null);
  useEffect(() => {
    // Share the lookup with the composer pills. Keep the shortcut usable if it fails.
    void workspace().then(setLocation, () => setLocation(null));
  }, [workspace]);

  const [chats] = useWorkspaces({ hosts: [host.id], where: (item) => isChatsWorkspace(item, location) });

  return (
    <SidebarRow
      icon="MessagesSquare"
      active={currentScreen?.screenId === CHATS_SCREEN}
      onPress={() => openScreen({ screenId: CHATS_SCREEN })}
      trailing={chats && <ChatsStatus workspace={chats} theme={theme} />}
    />
  );
}
