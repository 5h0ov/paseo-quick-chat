import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { folderSearch, isSlowRoot, listFolders, rank, searchRoots } from "./folders";

describe("on other systems", () => {
  let home: string;
  const make = (...folders: string[]) => Promise.all(folders.map((folder) => mkdir(join(home, folder), { recursive: true })));
  beforeEach(async () => {
    home = await mkdtemp(join(tmpdir(), "quick-chat-"));
  });
  afterEach(() => rm(home, { recursive: true, force: true }));

  // ~/Library is app data on a Mac, full of folders named after apps; a project of that name must still show.
  it("skips a Mac's own Library folder, not a project called library", async () => {
    await make("Library/Caches", "code/library");
    const found = await listFolders([home], "darwin", home);
    expect(found.sort()).toEqual([join(home, "code"), join(home, "code", "library")].sort());
  });

  // Desktop Linux mounts drives in several places, and most systems lack some of them.
  it("searches every mounted disk on Linux", async () => {
    await make("mnt/data", "media/usb");
    const mounts = [join(home, "mnt"), join(home, "missing"), join(home, "media")];
    expect(await searchRoots("linux", "/home/alex", mounts)).toEqual(["/home/alex", join(home, "mnt", "data"), join(home, "media", "usb")]);
  });

  // Under WSL, /mnt/c is the whole Windows disk and can take minutes to list.
  it("doesn't keep a search waiting for Windows' drives under WSL, and finds their folders later", async () => {
    let finish = (_folders: string[]): void => undefined;
    const drive = new Promise<string[]>((resolve) => (finish = resolve));
    const search = folderSearch(
      async () => ["/home/alex", "/mnt/c"],
      (roots) => (roots.includes("/mnt/c") ? drive : Promise.resolve(["/home/alex/notes-app"])),
      (root) => isSlowRoot(root, true),
    );
    expect(await search.find("notes")).toEqual(["/home/alex/notes-app"]);
    finish(["/mnt/c/code/notes-web"]);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect((await search.find("notes")).sort()).toEqual(["/home/alex/notes-app", "/mnt/c/code/notes-web"]);
    search.close();
  });
});

describe("rank", () => {
  // Paseo's fuzzy search matches any path with the letters in order, so a search for
  // "photo-editor" put unrelated folders ahead of the project's own.
  const found = [
    "C:\\Users\\alex\\go\\pkg\\mod\\example.com\\pathtool@v1.0.0",
    "C:\\Users\\alex\\Videos\\photos_to_edit_later",
    "D:\\Projects\\Photo Editor Pro\\assets",
    "D:\\Projects\\PhotoEditor",
    "D:\\Projects\\Photo Editor Pro",
  ];

  it("shows folders named like the search, exact first, and drops loose matches", () => {
    expect(rank(found, "photo-editor")).toEqual([
      "D:\\Projects\\PhotoEditor",
      "D:\\Projects\\Photo Editor Pro",
      "D:\\Projects\\Photo Editor Pro\\assets",
    ]);
  });

  // Cargo's build folders repeat the crate name and sat right under the project.
  it("puts build output after the project it was built from", () => {
    const folders = [
      "D:\\cargo-target\\debug\\build\\notes-app-1a2b3c4d5e6f7a8b",
      "C:\\Users\\alex\\code\\notes-app\\assets",
      "C:\\Users\\alex\\code\\notes-app",
    ];
    expect(rank(folders, "notes-app")).toEqual([folders[2], folders[1], folders[0]]);
  });
});
