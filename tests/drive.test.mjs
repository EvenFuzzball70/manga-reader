import assert from "node:assert/strict";
import { test } from "node:test";
import { loadTs } from "./load-ts.mjs";

function driveFixture(handler = () => Response.json({ id: "new-id", files: [{ id: "found" }] })) {
  const calls = [];
  const env = { driveClientId: "client", driveClientSecret: "secret", refreshToken: "refresh", rootFolderId: "root-folder" };
  const drive = loadTs("src/lib/drive.ts", { "server-only": {}, "./env": { env } }, {
    Headers,
    crypto: globalThis.crypto,
    fetch: async (input, init) => {
      const url = String(input);
      calls.push({ url, init });
      if (url === "https://oauth2.googleapis.com/token") return Response.json({ access_token: "token", expires_in: 3600 });
      return handler(url, init);
    },
  });
  return { drive, calls };
}

test("Drive URLs keep their fixed origin and encode ids and query values", async () => {
  const { drive, calls } = driveFixture((url) => {
    if (url.includes("fields=mimeType")) return Response.json({ mimeType: "image/png", parents: ["root-folder"], trashed: false });
    if (url.includes("alt=media")) return new Response("content");
    if (url.includes("/files?")) return Response.json({ files: [{ id: "found" }] });
    return Response.json({ id: "new-id" });
  });
  const id = "file_123-XYZ";
  assert.deepEqual(await drive.getFileMeta(id), { mimeType: "image/png", parents: ["root-folder"], trashed: false });
  assert.equal(calls.at(-1).url, `https://www.googleapis.com/drive/v3/files/${id}?fields=mimeType,parents,trashed`);
  assert.equal(await drive.downloadText(id), "content");
  assert.equal(calls.at(-1).url, `https://www.googleapis.com/drive/v3/files/${id}?alt=media`);
  await drive.downloadStream(id);
  assert.equal(calls.at(-1).url, `https://www.googleapis.com/drive/v3/files/${id}?alt=media`);
  await drive.trashFile(id);
  assert.equal(calls.at(-1).url, `https://www.googleapis.com/drive/v3/files/${id}`);
  assert.equal(calls.at(-1).init.method, "PATCH");
  assert.equal(await drive.saveJson([], { id, name: "pages.json", parentId: "root-folder" }), id);
  assert.equal(calls.at(-1).url, `https://www.googleapis.com/upload/drive/v3/files/${id}?uploadType=media`);

  assert.equal(await drive.findFileId("index.json", "root-folder"), "found");
  const findUrl = new URL(calls.at(-1).url);
  assert.equal(findUrl.origin, "https://www.googleapis.com");
  assert.equal(findUrl.pathname, "/drive/v3/files");
  assert.equal(findUrl.searchParams.get("q"), "name = 'index.json' and 'root-folder' in parents and trashed = false");
  assert.equal(findUrl.searchParams.get("fields"), "files(id)");
  assert.equal(findUrl.searchParams.get("pageSize"), "1");
});

test("Drive rejects malformed ids and parent ids before making any request", async () => {
  const { drive, calls } = driveFixture();
  for (const id of ["", "../token", "id?alt=media", "id/child", "id#frag", "id with space", "%2e%2e", "abc\\def"]) {
    await assert.rejects(drive.getFileMeta(id), /Drive ID/, id);
    await assert.rejects(drive.downloadStream(id), /Drive ID/, id);
    await assert.rejects(drive.downloadText(id), /Drive ID/, id);
    await assert.rejects(drive.trashFile(id), /Drive ID/, id);
    if (id) await assert.rejects(drive.saveJson({}, { id, name: "pages.json", parentId: "root-folder" }), /Drive ID/, id);
    await assert.rejects(drive.createFolder("chapter", id), /Drive ID/, id);
    await assert.rejects(drive.createUploadSession({ name: "page.webp", parentId: id, mimeType: "image/webp", origin: "https://example.test" }), /Drive ID/, id);
    await assert.rejects(drive.saveJson([], { id: null, name: "pages.json", parentId: id }), /Drive ID/, id);
    await assert.rejects(drive.findFileId("index.json", id), /Drive ID/, id);
    assert.equal(await drive.isDriveFolderIn(id, "root-folder"), false, id);
  }
  assert.equal(calls.length, 0);
});

test("Drive accepts underscores and hyphens in valid ids", async () => {
  const { drive, calls } = driveFixture(() => Response.json({ mimeType: "application/vnd.google-apps.folder", parents: ["root-folder"], trashed: false }));
  assert.equal(await drive.isDriveFolderIn("folder_1-A", "root-folder"), true);
  assert.equal(calls.at(-1).url, "https://www.googleapis.com/drive/v3/files/folder_1-A?fields=mimeType,parents,trashed");
  assert.equal(await drive.isDriveFolderIn("root-folder", "root-folder"), false);
});
