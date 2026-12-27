import assert from "node:assert/strict";
import { test } from "node:test";
import { loadTs } from "./load-ts.mjs";
import { LANGUAGES } from "../src/lib/languages.ts";
import { editionLabel } from "../src/lib/ui-locale.ts";

// README.md documents Vietnamese, English, and an unspecified edition.
// These literal bilingual expectations deliberately do not derive from LANGUAGES
// or editionLabel, which are the real helpers supplied to the component below.
const expected = {
  en: {
    label: "Chapter language",
    known: [["vi", "Vietnamese"], ["en", "English"]],
    all: [["vi", "Vietnamese"], ["en", "English"], ["und", "Unspecified"]],
  },
  vi: {
    label: "Ngôn ngữ",
    known: [["vi", "Tiếng Việt"], ["en", "Tiếng Anh"]],
    all: [["vi", "Tiếng Việt"], ["en", "Tiếng Anh"], ["und", "Chưa xác định"]],
  },
};

function h(type, props) {
  return { type, ...props };
}

// Render the real synchronous client component with the existing fixture
// loader. Only JSX element creation and the locale hook are stubbed.
function render(locale, props) {
  const changes = [];
  const { LanguageSelect } = loadTs("src/components/LanguageSelect.tsx", {
    "react/jsx-runtime": { jsx: h, jsxs: h },
    "@/components/UiLanguage": {
      useUiLanguage: () => ({ locale, t: (vi, en) => (locale === "en" ? en : vi) }),
    },
    "@/lib/languages": { LANGUAGES },
    "@/lib/ui-locale": { editionLabel },
  });
  const view = LanguageSelect({ ...props, onChange: value => changes.push(value) });
  return { view, select: view.children[1], changes };
}

function assertOptions(select, options) {
  assert.equal(select.type, "select");
  assert.deepEqual(
    Array.from(select.children, option => [option.type, option.value, option.children]),
    options.map(([value, label]) => ["option", value, label]),
  );
}

for (const locale of ["en", "vi"]) {
  test(`LanguageSelect localizes both labels and option text in ${locale} without changing the edition`, () => {
    const value = locale === "en" ? "vi" : "en";
    const { view, select, changes } = render(locale, { value, includeUnknown: false, disabled: false });
    assert.equal(view.type, "label");
    assert.equal(view.children[0], expected[locale].label);
    assertOptions(select, expected[locale].known);
    assert.equal(select.value, value);
    assert.equal(select.disabled, false);
    select.onChange({ target: { value: locale } });
    assert.deepEqual(changes, [locale]);
  });

  test(`LanguageSelect shows the unspecified edition only when requested in ${locale}`, () => {
    const defaultSelect = render(locale, { value: "vi" }).select;
    assertOptions(defaultSelect, expected[locale].known);
    assert.equal(defaultSelect.disabled, undefined);

    const { select, changes } = render(locale, { value: "und", includeUnknown: true, disabled: true });
    assertOptions(select, expected[locale].all);
    assert.equal(select.value, "und");
    assert.equal(select.disabled, true);
    assert.deepEqual(changes, []);
  });
}

test("the option contract rejects both a dropped edition and an unexpectedly exposed unspecified edition", () => {
  const valid = render("en", { value: "vi", includeUnknown: false }).select;
  assertOptions(valid, expected.en.known);

  const missingEdition = { ...valid, children: valid.children.slice(1) };
  assert.throws(() => assertOptions(missingEdition, expected.en.known), { code: "ERR_ASSERTION" });

  const all = render("en", { value: "vi", includeUnknown: true }).select;
  assertOptions(all, expected.en.all);
  const extraEdition = { ...valid, children: [...valid.children, all.children[2]] };
  assert.throws(() => assertOptions(extraEdition, expected.en.known), { code: "ERR_ASSERTION" });
});
