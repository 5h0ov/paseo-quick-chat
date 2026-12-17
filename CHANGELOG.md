# Changelog

## 0.5.1 (2026-12-17)

- The host arrow beside **Quick chats** lines up with the arrows of the projects below, and stays in place when a dot appears.

## 0.5.0 (2026-12-17)

- With more than one host in Paseo, an arrow beside **Quick chats** lists your hosts, shows each one's chat status and opens its chats. Nothing changes with a single host.
- A dot beside the arrow means another host has an unread reply (green), needs your input (amber) or has a failed chat (red).

Thanks to [@wooly99](https://github.com/wooly99) for both ([#2](https://github.com/5h0ov/paseo-quick-chat/pull/2)).

## 0.4.0 (2026-12-16)

- Requires Paseo 0.20 or later.
- **Quick chats** in the sidebar shows a spinner while chats are working, a green dot when replies are ready to read, amber when one needs your input and red when one failed. Thanks to [@wooly99](https://github.com/wooly99) ([#1](https://github.com/5h0ov/paseo-quick-chat/pull/1)).
- Folder search on a Mac skips your own Library folder (app data).
- Folder search on Linux also looks on drives mounted under `/media` and `/run/media`, tells `Notes` from `notes`, and under WSL adds the Windows drives in the background so they don't hold up a search.
- The **Connect to project** button uses Paseo's newer composer pill API.

## 0.3.0 (2026-12-05)

- Requires Paseo 0.17.1 or later.
- The no-project note now uses Paseo's plugin instructions, added each time a chat's session opens instead of saved on the agent. Turning it off in Open Preferences also applies to existing chats, and it reaches resumed sessions and chats switched to another provider.
- Smaller screenshots (WebP): the package is about a third of its previous size.
- Built against the Paseo 0.19 plugin SDK; tested on Paseo 0.19.

## 0.2.0 (2026-11-20)

- Requires Paseo 0.15 or later: uses its renamed plugin hooks (the old ones are removed after 2027-04-30).
- Built against the Paseo 0.16 plugin SDK; tested on Paseo 0.16.2.

## 0.1.0 (2026-10-30)

First version.

- Chats without a project, from the sidebar or the command center, listed in one place.
- Connect a chat to a project later: its conversation carries over to a new agent there.
- Pick an open project or search for any folder, on every drive; spaces, "-", "_" and capitals don't matter.
- Works in Paseo's desktop, web and mobile apps.
