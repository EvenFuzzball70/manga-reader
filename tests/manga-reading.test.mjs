import assert from "node:assert/strict";
import { test } from "node:test";
import { loadTs } from "./load-ts.mjs";
import { availableLanguages, languageChapters, selectedLanguage } from "../src/lib/languages.ts";
import { editionLabel, uiChapterLabel, uiText } from "../src/lib/ui-locale.ts";

// Fictional chapters in deliberately unsorted order. The two editions share
// chapter numbers but never slugs. No real manga, accounts or persisted data.
const chapters = [
  { slug: "kite-second-en", language: "en", number: 2, title: "", createdAt: "2025-01-04T00:00:00Z" },
  { slug: "kite-second-vi", language: "vi", number: 2, title: "", createdAt: "2025-01-03T00:00:00Z" },
  { slug: "kite-first-en", language: "en", number: 1, title: "", createdAt: "2025-01-02T00:00:00Z" },
  { slug: "kite-first-vi", language: "vi", number: 1, title: "", createdAt: "2025-01-01T00:00:00Z" },
];
const savedVi = { chapter: "kite-second-vi", number: 2, at: 2 };
const savedEn = { chapter: "kite-second-en", number: 2, at: 1 };

function h(tag, props) {
  return { tag, ...props };
}

// Execute the actual client snapshot callback and JSX component, not a
// reimplementation of its edition selection. The progress store is a fixture;
// effects and subscriptions are deliberately not run. This is not hydration or
// persistence coverage and cannot initiate provider calls.
function render({ locale, requestedLanguage, preference = "vi", progress = {} }) {
  const { MangaReading } = loadTs("src/components/MangaReading.tsx", {
    "react/jsx-runtime": { jsx: h, jsxs: h },
    react: {
      useEffect: () => {},
      useSyncExternalStore: (_subscribe, getSnapshot) => getSnapshot(),
    },
    "next/link": { __esModule: true, default: "a" },
    "@/components/UiLanguage": {
      useUiLanguage: () => ({ locale, t: (vi, en) => uiText(locale, vi, en) }),
    },
    "@/lib/client/progress": {
      subscribeProgress: () => { throw new Error("Unexpected subscription"); },
      refreshProgress: () => { throw new Error("Unexpected progress refresh"); },
      latestReadLanguage: () => preference,
      getProgress: (manga, language) => {
        assert.equal(manga, "fictional-kite");
        return progress[language];
      },
    },
    "@/lib/languages": { availableLanguages, languageChapters, selectedLanguage },
    "@/lib/ui-locale": { editionLabel, uiChapterLabel },
  });
  return MangaReading({
    manga: "fictional-kite",
    allChapters: chapters,
    requestedLanguage,
    cover: null,
    children: null,
  });
}

function descendants(tree) {
  if (Array.isArray(tree)) return Array.from(tree).flatMap(descendants);
  if (!tree || typeof tree !== "object") return [];
  return [tree, ...descendants(tree.children)];
}

// The first panel is the start/resume area; edition selectors and chapter
// list links are separate. The oracle uses literal known-answer hrefs and
// labels, not production language, routing or localization computations.
function assertStart(view, expected) {
  const links = descendants(view.children[0]).filter(node => node.tag === "a");
  assert.deepEqual(links.map(link => [link.href, link.children]), expected);
}

const labels = {
  en: { resume: "Resume at chapter 2", start: "Read from the beginning", empty: "No chapters in this language." },
  vi: { resume: "Đọc tiếp chương 2", start: "Đọc từ đầu", empty: "Chưa có chương cho ngôn ngữ này." },
};

for (const locale of ["en", "vi"]) {
  test(`MangaReading resumes saved VI chapter 2 in ${locale}`, () => {
    const view = render({ locale, progress: { vi: savedVi, en: savedEn } });
    assertStart(view, [["/manga/fictional-kite/kite-second-vi", labels[locale].resume]]);
  });

  test(`MangaReading falls back to VI chapter 1 for stale cross-edition progress in ${locale}`, () => {
    // A stale cached VI record names a chapter which still exists, but in EN.
    // Comparing only chapter number or searching all editions would be wrong.
    const view = render({ locale, progress: { vi: savedEn } });
    assertStart(view, [["/manga/fictional-kite/kite-first-vi", labels[locale].start]]);
  });

  test(`MangaReading uses saved EN preference when no edition is requested in ${locale}`, () => {
    const view = render({ locale, preference: "en", progress: { vi: savedVi, en: savedEn } });
    assertStart(view, [["/manga/fictional-kite/kite-second-en", labels[locale].resume]]);
  });

  test(`MangaReading honors explicit EN over saved VI preference in ${locale}`, () => {
    const view = render({ locale, requestedLanguage: "en", progress: { vi: savedVi, en: savedEn } });
    assertStart(view, [["/manga/fictional-kite/kite-second-en", labels[locale].resume]]);
  });

  test(`MangaReading omits the start link for an explicitly requested empty edition in ${locale}`, () => {
    const view = render({ locale, requestedLanguage: "und", progress: { vi: savedVi, und: savedVi } });
    assertStart(view, []);
    assert.ok(descendants(view).some(node => node.tag === "li" && node.children === labels[locale].empty));
  });
}
