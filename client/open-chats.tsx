import { type PluginClientContext, type PluginScreenProps, useHosts, useWorkspaces } from "@getpaseo/plugin/client";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { openChats } from "../shared/rpc";
import { isQuickChatTarget } from "./chats-workspace";
import { CHATS_SCREEN } from "./screens";
import { Button, describe, useText } from "./ui";

type Rpc = PluginClientContext["rpc"];

/**
 * The sidebar entry: sets up the Quick chats workspace if needed, then hands over to Paseo's own
 * workspace view, so chats use the native new-agent tab and chat UI.
 */
export function OpenChats({ theme, navigation, rpc, params, host, openScreen }: PluginScreenProps & { rpc: Rpc }) {
  const text = useText(theme);
  const [error, setError] = useState<string | null>(null);
  const hosts = useHosts();
  // Paseo preserves params when the user picks a different installation in the header.
  // Let that installation run its own setup RPC, including for a first visit.
  const target = params.fromHost === host.id ? params.targetHost : undefined;
  const [remote] = useWorkspaces({ hosts: target ? [target] : [], where: isQuickChatTarget });
  const destination = hosts.find((item) => item.serverId === target);
  const online = destination?.status === "online";
  const [attempt, setAttempt] = useState(0);
  // A screen can stay mounted behind the workspace. Reconnecting mustn't navigate a second time.
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    let live = true;
    setError(null);
    async function open() {
      try {
        if (!navigation) throw new Error("This Paseo can't open it from here.");
        if (target) {
          if (!online || !remote) return;
          navigation.openWorkspace({ serverId: remote.hostId, workspaceId: remote.id });
        } else {
          const { workspaceId } = await rpc(openChats, {});
          if (!live) return;
          navigation.openWorkspace({ workspaceId });
        }
        opened.current = true;
      } catch (failure) {
        if (live) setError(describe(failure));
      }
    }
    void open();
    return () => { live = false; };
  }, [rpc, navigation, attempt, target, online, remote]);

  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 24, backgroundColor: theme.colors.surface0 }}>
      {target && (!online || !remote) ? (
        <>
          <Text style={text.title}>{destination?.label ?? "Host unavailable"}</Text>
          <Text style={[text.muted, { textAlign: "center", maxWidth: 420 }]}>
            {online
              ? "Choose this host in the picker above to set up Quick chats. If it isn't listed, install or enable Quick Chat on that host."
              : "This host is unavailable. Reconnect to open its chats or choose another host."}
          </Text>
          <Button theme={theme} label={`Open on ${host.label}`} onPress={() => openScreen({ screenId: CHATS_SCREEN })} />
        </>
      ) : error ? (
        <>
          <Text style={[text.danger, { textAlign: "center" }]}>Couldn't open Quick chats: {error}</Text>
          <Button theme={theme} label="Try again" onPress={() => setAttempt(attempt + 1)} />
        </>
      ) : (
        <>
          <ActivityIndicator color={theme.colors.foregroundMuted} />
          <Text style={text.muted}>Opening Quick chats…</Text>
        </>
      )}
    </View>
  );
}
