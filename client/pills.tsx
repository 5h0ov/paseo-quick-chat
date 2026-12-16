import { type PluginClientContext, type PluginComposerPillPopoverProps, useWorkspaces } from "@getpaseo/plugin/client";
import { ComposerPill } from "@getpaseo/plugin/client/ui";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { type ChatsLocation, isChatsWorkspace } from "./chats-workspace";
import { ProjectPicker } from "./project-picker";
import { OPEN_AGENT_SCREEN } from "./screens";

/**
 * A "Connect to project" pill in the composer of every quick chat. Paseo mounts the pill for each
 * visible agent tab and says which workspace the agent is in, so the pill shows itself only in the
 * Quick chats workspace, also after that was archived and recreated under a new ID.
 */
export function contributePills(client: PluginClientContext, chatsWorkspace: () => Promise<ChatsLocation>): () => void {
  function Content({ theme, host, layout, agentId, close }: PluginComposerPillPopoverProps) {
    return (
      <View style={{ width: 440, maxWidth: "100%" }}>
        <ProjectPicker
          theme={theme}
          rpc={client.rpc}
          agentId={agentId}
          hostLabel={host.label}
          compact={layout.compact}
          onCancel={close}
          onConnected={(id) => {
            close();
            client.openScreen({ screenId: OPEN_AGENT_SCREEN, params: { agentId: id } });
          }}
        />
      </View>
    );
  }

  return client.addComposerPillItem({
    id: "connect",
    title: "Continue this chat in a project",
    Component: ({ host, workspaceId, openPopover }) => {
      const [location, setLocation] = useState<ChatsLocation | null>(null);
      const [chats] = useWorkspaces({ hosts: [host.id], where: (item) => item.id === workspaceId && isChatsWorkspace(item, location) });
      useEffect(() => {
        let live = true;
        chatsWorkspace().then(
          (found) => live && setLocation(found),
          (error: unknown) => console.warn("[Quick Chat] could not find the Quick chats workspace", error),
        );
        return () => {
          live = false;
        };
      }, []);
      if (!chats) return null;
      return (
        <ComposerPill icon="FolderInput" label="Connect to project" title="Continue this chat in a project" onPress={() => openPopover(Content)} />
      );
    },
  });
}
