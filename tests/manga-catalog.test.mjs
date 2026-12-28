import assert from "node:assert/strict";
import { test } from "node:test";
import { loadTs } from "./load-ts.mjs";
import { matchesMangaTitle } from "../src/lib/manga-titles.ts";
import { editionLabel } from "../src/lib/ui-locale.ts";

// Fictional records only; no Drive library, image requests, or database.
const mangas = [
  { slug: "cobalt-kite", title: "Cobalt Kite", aliases: ["Clockwork Lantern"], coverFileId: null, latestNumber: 7, languages: ["vi", "en"] },
  { slug: "cobalt-orchard", title: "Cobalt Orchard", aliases: [], coverFileId: null, languages: ["und"] },
  { slug: "ivory-compass", title: "Ivory Compass", aliases: ["Paper Sundial"], coverFileId: null, latestNumber: 2, languages: ["en"] },
];

// Literal expectations from these fixtures, not the production title matcher
// or edition-label helper. Row order, original titles, routes and editions
// stay the same when filtering; only the interface strings are localized.
const expected = {
  en: {
    label: "Search primary or alternate titles",
    placeholder: "Search titles…",
    noMatch: "No matching titles.",
    kite: ["/manga/cobalt-kite", "Cobalt Kite", "Chapter 7", "Vietnamese · English"],
    orchard: ["/manga/cobalt-orchard", "Cobalt Orchard", "No chapters", "Unspecified"],
    compass: ["/manga/ivory-compass", "Ivory Compass", "Chapter 2", "English"],
    all: "Titles: 3",
    primary: "Matching titles: 2",
    alias: "Matching titles: 1",
    none: "Matching titles: 0",
  },
  vi: {
    label: "Tìm truyện theo tên chính hoặc tên khác",
    placeholder: "Nhập tên truyện…",
    noMatch: "Không tìm thấy truyện phù hợp.",
    kite: ["/manga/cobalt-kite", "Cobalt Kite", "Chương 7", "Tiếng Việt · Tiếng Anh"],
    orchard: ["/manga/cobalt-orchard", "Cobalt Orchard", "Chưa có chương", "Chưa xác định"],
    compass: ["/manga/ivory-compass", "Ivory Compass", "Chương 2", "Tiếng Anh"],
    all: "3 truyện",
    primary: "2 truyện phù hợp",
    alias: "1 truyện phù hợp",
    none: "0 truyện phù hợp",
  },
};

// Record the tag separately from the native input type.
function h(tag, props) {
  return { tag, ...props };
}

// Model the one state hook, invoking the actual input callback and explicitly
// re-rendering. Link and Cover remain inert element types in the JSX tree;
// title matching and edition labels use the real application helpers.
function catalog(locale) {
  let query;
  let initialized = false;
  const { MangaCatalog } = loadTs("src/components/MangaCatalog.tsx", {
    "react/jsx-runtime": { jsx: h, jsxs: h },
    "react": {
      useState: initial => {
        if (!initialized) {
          query = initial;
          initialized = true;
        }
        return [query, value => { query = value; }];
      },
    },
    "next/link": { __esModule: true, default: "a" },
    "@/components/Cover": { Cover: "Cover" },
    "@/components/UiLanguage": {
      useUiLanguage: () => ({ locale, t: (vi, en) => (locale === "en" ? en : vi) }),
    },
    "@/lib/manga-titles": { matchesMangaTitle },
    "@/lib/ui-locale": { editionLabel },
  });
  return () => MangaCatalog({ mangas });
}

function descendants(tree) {
  if (Array.isArray(tree)) return Array.from(tree).flatMap(descendants);
  if (!tree || typeof tree !== "object") return [];
  return [tree, ...descendants(tree.children)];
}

function assertCatalog(view, locale, query, statusText, rows) {
  const strings = expected[locale];
  const nodes = descendants(view);
  const inputs = nodes.filter(node => node.tag === "input");
  const labels = nodes.filter(node => node.tag === "label");
  assert.equal(inputs.length, 1);
  assert.equal(labels.length, 1);
  const input = inputs[0];
  assert.equal(input.value, query);
  assert.equal(input.placeholder, strings.placeholder);
  // The search input is nested inside the visible localized label.
  const labelChildren = descendants(labels[0]);
  assert.ok(labelChildren.includes(input), "search input must be inside its label");
  assert.equal(labelChildren.find(node => node.tag === "span")?.children, strings.label);
  assert.equal(input.type, "search");

  const statuses = nodes.filter(node => node.role === "status");
  assert.equal(statuses.length, 1, "exactly one result status must be present");
  assert.equal(statuses[0].children, statusText, "result status text must match the expected localized count");

  const items = nodes.filter(node => node.tag === "li");
  const links = nodes.filter(node => node.tag === "a");
  const titles = nodes.filter(node => node.tag === "h2");
  assert.equal(items.length, rows.length);
  assert.equal(links.length, rows.length);
  assert.equal(titles.length, rows.length);
  assert.deepEqual(items.map(item => {
    const children = descendants(item);
    const link = children.find(node => node.tag === "a");
    assert.ok(link, "each row must have a manga link");
    const content = descendants(link);
    const title = content.find(node => node.tag === "h2")?.children;
    const details = content.filter(node => node.tag === "p").map(node => node.children);
    return [link.href, title, ...details];
  }), rows);
  const emptyMessages = nodes.filter(node => node.tag === "p" && node.children === strings.noMatch);
  assert.equal(emptyMessages.length, rows.length === 0 ? 1 : 0);
  return input;
}

for (const locale of ["en", "vi"]) {
  test(`MangaCatalog searches primary and alternate titles and reports localized counts in ${locale}`, () => {
    const render = catalog(locale);
    const strings = expected[locale];
    const all = [strings.kite, strings.orchard, strings.compass];
    const initial = assertCatalog(render(), locale, "", strings.all, all);
    initial.onChange({ target: { value: "cobalt" } });
    const primary = assertCatalog(render(), locale, "cobalt", strings.primary, [strings.kite, strings.orchard]);
    primary.onChange({ target: { value: "lantern" } });
    const alias = assertCatalog(render(), locale, "lantern", strings.alias, [strings.kite]);
    alias.onChange({ target: { value: "not-a-title" } });
    const none = assertCatalog(render(), locale, "not-a-title", strings.none, []);
    none.onChange({ target: { value: "" } });
    assertCatalog(render(), locale, "", strings.all, all);
  });
}

test("the catalog contract rejects a missing result status and an incorrect result count", () => {
  const view = catalog("en")();
  const strings = expected.en;
  const rows = [strings.kite, strings.orchard, strings.compass];
  assertCatalog(view, "en", "", strings.all, rows);
  const status = descendants(view).find(node => node.role === "status");
  delete status.role;
  assert.throws(
    () => assertCatalog(view, "en", "", strings.all, rows),
    /exactly one result status must be present/,
  );
  status.role = "status";
  status.children = "Titles: 2";
  assert.throws(
    () => assertCatalog(view, "en", "", strings.all, rows),
    /result status text must match the expected localized count/,
  );
});
