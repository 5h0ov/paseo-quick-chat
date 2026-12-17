import type { PluginWorkspaceSnapshot } from "@getpaseo/plugin";
import { type PluginPopoverProps, type PluginSidebarItemProps, useHosts, useWorkspace, useWorkspaces } from "@getpaseo/plugin/client";
import { Icon, ScrollView, SidebarRow } from "@getpaseo/plugin/client/ui";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { chatIndicator, isChatsWorkspace, isQuickChatTarget, otherHostIndicator, quickChatHosts, type ChatsLocation } from "./chats-workspace";
import { CHATS_SCREEN } from "./screens";
import type { Theme } from "./ui";

function ChatsStatus({ workspace, theme }: { workspace: PluginWorkspaceSnapshot["ref"]; theme: Theme }) {
  const status = useWorkspace(workspace, chatIndicator);
  if (!status) return null;
  if (!status.color) return <ActivityIndicator accessibilityLabel={status.label} color={theme.colors.accent} size="small" />;
  return <StatusDot color={theme.colors[status.color]} label={status.label} />;
}

function StatusDot({ color, label }: { color: string; label?: string }) {
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }}
    />
  );
}

function HostMenu({ host, theme, layout, openScreen }: PluginPopoverProps) {
  const hosts = useHosts();
  const [hovered, setHovered] = useState<string | null>(null);
  const workspaces = useWorkspaces({ where: isQuickChatTarget });
  const { colors } = theme;
  const choices = quickChatHosts(host.id, hosts, workspaces);
  return (
    <ScrollView style={{ maxHeight: layout.compact ? 360 : 400 }} contentContainerStyle={{ padding: 6, gap: 2 }}>
      {choices.map(({ serverId, label, workspace, selected, disabled, hint }) => (
        <Pressable
          key={serverId}
          accessibilityRole="button"
          disabled={disabled}
          accessibilityState={{ selected, disabled }}
          accessibilityLabel={hint ? `${label}, ${hint}` : `Open Quick chats on ${label}`}
          onPress={() => openScreen({ screenId: CHATS_SCREEN, params: selected ? {} : { fromHost: host.id, targetHost: serverId } })}
          onHoverIn={() => setHovered(serverId)}
          onHoverOut={() => setHovered(null)}
          style={({ pressed }) => ({
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
            paddingHorizontal: 10,
            minHeight: layout.compact ? 44 : 36,
            borderRadius: 7,
            backgroundColor: pressed || hovered === serverId ? colors.surface2 : selected ? colors.surface1 : "transparent",
          })}
        >
          <Icon name="Monitor" size={16} color={colors.foregroundMuted} />
          <Text numberOfLines={1} style={{ flex: 1, color: disabled ? colors.foregroundMuted : colors.foreground, fontSize: theme.fontSize?.base ?? 14 }}>
            {label}
          </Text>
          {hint && <Text style={{ color: colors.foregroundMuted, fontSize: theme.fontSize?.sm ?? 12 }}>{hint}</Text>}
          {workspace && <ChatsStatus workspace={workspace} theme={theme} />}
          {selected && <Icon name="Check" size={16} color={colors.accent} />}
        </Pressable>
      ))}
    </ScrollView>
  );
}

export function ChatsSidebarItem({
  workspace,
  host,
  layout,
  theme,
  currentScreen,
  openScreen,
  openPopover,
}: PluginSidebarItemProps & { workspace: () => Promise<ChatsLocation> }) {
  const hosts = useHosts();
  const [location, setLocation] = useState<ChatsLocation | null>(null);
  useEffect(() => {
    // Share the lookup with the composer pills. Keep the shortcut usable if it fails.
    void workspace().then(setLocation, () => setLocation(null));
  }, [workspace]);

  const [chats] = useWorkspaces({ hosts: [host.id], where: (item) => isChatsWorkspace(item, location) });
  const status = chats && <ChatsStatus workspace={chats} theme={theme} />;
  const canSwitch = hosts.some((item) => item.serverId !== host.id);
  const others = useWorkspaces({
    hosts: hosts.filter((item) => item.serverId !== host.id && item.status === "online").map((item) => item.serverId),
    where: isQuickChatTarget,
    groupBy: (item) => item.indicator,
  });
  const notice = otherHostIndicator(others);
  const [hovered, setHovered] = useState(false);
  const switchLabel = `Switch Quick chats host, current host: ${host.label}`;

  return (
    <SidebarRow
      icon="MessagesSquare"
      active={currentScreen?.screenId === CHATS_SCREEN}
      onPress={() => openScreen({ screenId: CHATS_SCREEN })}
      trailing={canSwitch ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          {status}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={notice ? `${switchLabel}. ${notice.label}` : switchLabel}
            onPress={() => openPopover(HostMenu)}
            onHoverIn={() => setHovered(true)}
            onHoverOut={() => setHovered(false)}
            style={({ pressed }) => ({
              flexDirection: "row",
              alignItems: "center",
              gap: 3,
              paddingHorizontal: 5,
              minHeight: layout.compact ? 44 : 26,
              minWidth: layout.compact ? 44 : 26,
              justifyContent: "center",
              borderRadius: 6,
              backgroundColor: pressed || hovered ? theme.colors.surface2 : "transparent",
            })}
          >
            {/* No host name here: beside a dot it pushes "Quick chats" onto a second line. The menu has it. */}
            <Icon name="ChevronDown" size={14} color={theme.colors.foregroundMuted} />
            {notice && <StatusDot color={theme.colors[notice.color]} label={notice.label} />}
          </Pressable>
        </View>
      ) : status}
    />
  );
}
