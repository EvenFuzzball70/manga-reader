# Minimatch advisory update — offline preview, 2026-12-30

**HOLD — NOT a dependency update, not a resolved lock, and not a release.**
L3 evidence for the dependency compatibility and version/edge-preservation
invariant in a bounded generated-lock model. The actual change is a development
dependency update (L2); the graph/provenance guard warrants L3 evidence.
No package downloads, installs, registry resolution or live scanner were run.
No repository branch, PR, CI, release, or deployment was changed.

## Exact source and scoped advisory facts

Base altsun/manga-reader main `a4edfb8984e37d56b32fb0dc814dac851291c1db`.
Parent `48e7874b578725099cebcfb4c2c32328e4dd0c4f`.
Exact base pnpm-lock.yaml Git blob `6e67575f3f3bba31196362cfe4b51b7be6f6d4a6`;
parent lock blob `d9f0b5759b4007379eab64cd699a7efdf418dd74`; workspace policy
blob `1c834bcb335371f8d99d7c9fd944a0ef373513ec` unchanged. The #90 merge
changed @neon/config only; the targeted dependency inventory and edges predate it.

| Official advisory | Observed affected range relevant to this lock | Patched floor |
| --- | --- | --- |
| [GHSA-j45f-28x4-x885](https://github.com/isaacs/minimatch/security/advisories/GHSA-j45f-28x4-x885) | minimatch 11.0.0–11.0.30 | 11.0.31 |
| [GHSA-p9q2-3w37-w9wr](https://github.com/advisories/GHSA-p9q2-3w37-w9wr) | minimatch >=11.0.0 <11.0.25 | 11.0.25 |
| [GHSA-x3pc-7mcg-p4r2](https://github.com/isaacs/minimatch/security/advisories/GHSA-x3pc-7mcg-p4r2) | minimatch >=11.0.8 <11.0.14 | 11.0.14 |
| [GHSA-69rp-mmxg-f33g](https://github.com/isaacs/minimatch/security/advisories/GHSA-69rp-mmxg-f33g) | minimatch 11.0.0–11.0.22 and matching-engine 1.0.1–1.1.10 | 11.0.23 and 1.1.11 |
| [GHSA-6jwq-xf8q-xcwh](https://github.com/juliangruber/brace-expansion/security/advisories/GHSA-6jwq-xf8q-xcwh) | brace-expansion <1.1.22 and >=4.0.0 <5.0.13 | 1.1.22 and 5.0.13 |

The exact old graph contains 11.0.12, matching-engine 1.1.0, brace 5.0.12
and brace 1.1.21: all are in the pertinent ranges above. Legacy minimatch
3.1.5 is outside these specific ranges and the older reviewed 3.x floors
in [GHSA-3ppc-4f35-3m26](https://github.com/advisories/GHSA-3ppc-4f35-3m26),
[GHSA-23c5-xmqv-rm74](https://github.com/advisories/GHSA-23c5-xmqv-rm74),
[GHSA-7r86-cg39-jmmj](https://github.com/advisories/GHSA-7r86-cg39-jmmj).
This is not a claim that the legacy code, entire dependency tree, or application is safe.

## Candidate contract and age gate

Keep existing exact override selector minimatch@10; prospective target is
11.0.31 (or reassess if a new advisory arrives). Preserve six legacy
minimatch 3.1.5 consumers and one modern consumer. Independently verified
[upstream 11.0.31 manifest](https://github.com/isaacs/minimatch/blob/v11.0.31/package.json)
declares Node 20 or >=22, matching-engine ^1.1.14 and brace-expansion ^5.1.6.
The proposed minimum floors for those modern transitive edges reflect this
candidate manifest, not only the advisories. Legacy brace must be at least
1.1.22 within 1.x. The referenced matching-engine and brace releases use
existing package families, not new runtime dependencies.

Official npm public version display was observed at 2026-12-30 08:03 UTC:
11.0.31 approximately three hours old, matching-engine 1.1.14 approximately
one day old, brace 5.1.6 approximately thirteen days old. Exact npm registry
UTC timestamp and integrity were unavailable through the research interface;
these are NOT verified resolution facts. The official [pnpm age policy](https://pnpm.io/settings/dependency-resolution)
defaults to 1440 minutes; it can be non-strict and may fall back. Historical
repository evidence explicitly refused the release age exception for 11.0.13.
Do not rely on a non-strict fallback or add an age exclusion, disable a
policy, lower the threshold, or change the reference time. Wait until a
conservative recheck no earlier than 2026-12-31 08:03 UTC, and independently
verify actual exact registry publish timestamps and the effective normal
policy for all changed packages. Do not invent an exact earlier eligible time.

After maturity and separate actual-resolution authorization:
1. Recheck live main and all current advisory metadata/overlapping PRs.
2. Use ordinary pinned pnpm 12.30.1 in a clean isolated checkout. Record
   exact package registry metadata, timestamps and integrity for all changed
   releases, effective age policy and complete normal resolver output. With
   no exclusions/fallback and no new package names, update only existing
   modern override to exact 11.0.31, resolve its existing transitive lane,
   and update the compatible legacy brace 1.x to 1.1.22. Prefer a targeted
   ordinary transitive lock update; if legacy pin still resolves below floor,
   consider a separate narrowly reviewed brace@1 override rather than a
   broad dependency upgrade. Reject unrelated lock changes.
3. Verify generated lock, actual frozen installation, real modern and all
   existing legacy lint chain paths, normal tests/lint/native typecheck/build.
   No untrusted patterns or credentials. Run exact versioned controls and
   capture actual CI/advisory evidence under separate approval.
4. Never mark advisory job SUCCESS alone as zero findings or a security PASS.

## Rerunnable offline evidence

- `node verification/minimatch-security/check-fixtures.mjs` exercises the
  synthetic known-answer finite version domain and literal two-document
  lock-shaped fixture. It has no resolved package or integrity values.
- `node verification/minimatch-security/check.mjs` is the future actual
  graph entrypoint. It deliberately refuses the exact old base; it will
  not substitute the synthetic fixture for required actual graph evidence.
- `node verification/minimatch-security/glob-smoke.mjs` checks installed
  paths and 21 benign match cases after a genuine frozen install. This
  is syntax-checked only in this preview, NOT RUN for actual dependencies.

The graph reader deliberately consumes the current generated pnpm 12
two-document shape, not arbitrary YAML or historical schema versions.
The accepted/rejected literal fixtures are assigned independently of the
implementation's comparator; material mutations must admit the specific
invalid witness while continuing to admit the valid witness. A redundant
duplicate-row guard mutation is only a diagnostic control (inventory still
rejects). The exact historical base is inspected read-only and must produce
a new-floor refusal, not a successful candidate result.

The previous README/proof is historical and retained unchanged. No proof of
upstream implementation, real exploitability, full dependency coverage,
actual package availability, successful install, hosted CI or production
safety follows from this finite offline evidence.
