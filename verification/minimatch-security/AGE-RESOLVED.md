# Minimatch maturity and resolved-lock evidence (2026-12-31)

This is a continuation of the immutable historical checker-only evidence in
AGE-PREVIEW.md. Scope: exact defensive dependency graph and installed benign
lint paths; not a full security verdict or hosted acceptance.

Base: 51e99a8965ad77e3ce313ae4d5540812c6e9f0db. Previous independently reviewed
verification patch SHA-256 2f00b7e3b3a2673a945fde6e91f916a19e579daebbc2107842df272b91afb4a3
applied cleanly. Existing public registry metadata was observed 2026-12-31
08:07 UTC. All exact selected versions exceeded the ordinary 1440-minute
default; no override/exclusion or alternate reference time was configured.

| Package | Exact version | Official npm published UTC | Minutes old |
| --- | --- | --- | ---: |
| minimatch | 11.0.31 | 2026-12-29T16:50:31.954Z | 2356 |
| minimatch | 3.1.5 | 2026-02-25T17:17:15.626Z | 444410 |
| @isaacs/nonrecursive-glob-match | 1.1.14 | 2026-12-28T22:05:14.095Z | 3482 |
| brace-expansion | 5.1.6 | 2026-12-17T09:29:18.668Z | 20078 |
| brace-expansion | 1.1.22 | 2026-11-11T12:32:33.050Z | 71735 |

Actual lock integrity values match registry metadata for each of these
versions. Resolved lock blob 6a236812c5482a8ee8f9ebb32b0e11dbaa442e75,
SHA-256 0ce2e805a3d4dc4d9caf271d9ec3b322293246bd76f1d23afadf510fce2d8c94.
Workspace blob 8ca937cfcec1668307b2ec32c07e1fa7abf48295. Only existing
minimatch@10 override and exact legacy brace edge override changed;
no new package family or unrelated lock row. Existing balanced-match and
concat-map resolutions preserved.

Toolchain: exact npm-managed cached pnpm 12.30.1; cached wrapper actual SHA512
matched npm integrity. Installed wrapper and npm-managed platform executable
have identical SHA256 9cb8d06050bf86fc7b9d714b059e833666e77bea437196183b744ea50be8da36.
Both package-lock and installed manifests specify 12.30.1; independent
platform tarball byte verification was incomplete. Official default minimum
release age 1440 minutes (https://pnpm.io/settings/dependency-resolution);
no explicit age, exclusion or reference time configured.

One ordinary metadata-only lockfile resolution completed exit 0 (500
resolved, 0 downloaded, supply-chain policies pass). The subsequent cache-only
frozen install stopped on missing js-yaml@4.3.3. The separately authorized
ordinary frozen install completed exit 0, 379 added, 372 reused, 7 downloaded;
resolution skipped and lock/workspace byte identities unchanged.

## Actual local regression evidence

Reproduce on Node 24 (existing CI names Node 24) with exact pnpm 12.30.1:

- node verification/minimatch-security/check-fixtures.mjs: 615 synthetic worlds,
  92 admitted, FP/FN 0/0 in scope; 9 positive/22 negative version literals,
  6 malformed, 2 positive/21 negative graph cases, 6 behavioral mutations
  killed and one diagnostic control detected. See the exact independent
  oracle code in the diff.
- node verification/minimatch-security/check.mjs: actual lock PASS, 6 legacy
  edges and 1 modern edge, all exact versions above.
- node verification/minimatch-security/glob-smoke.mjs: actual installed lint
  paths PASS, 6 legacy, 1 modern, 21 benign cases.
- pnpm run verify:formal: exit 0; standard transfer/launch/loader proofs.
- pnpm test: exit 0, 119 pass, 1 expected live sample skip, 0 fail.
- pnpm run test:catalog:neon-http: exit 0, 4 offline mocked tests pass.
- pnpm lint: exit 0.
- pnpm exec next typegen then pnpm run typecheck:native: both exit 0.
- node verification/dependabot/check.mjs: exit 0, 42 Node states, 56 TS legacy,
  16 native alias, 10 policy and 14 configuration negative controls.

Actual native Node 26 initially failed the existing Node major guard; corrected
by using an already installed Node 24.22.3 runtime via process-only PATH.
An initial typecheck before Next-generated route types failed; the documented
Next typegen command resolved the precondition without full build or font
acquisition. These failures are retained as genuine observed receipts.

## Existing OSV offline verification on the supported runtime

Native Windows shell guard failed. WSL default Python 3.10.12 passed
routing then failed the dated synthetic fixture; exact original lock
reproduced the same failure. A single entirely fabricated advisory witness
isolated the cause: Python 3.10 datetime.fromisoformat rejects the validated
trailing Z timestamp in the unchanged parser, while Python 3.12 accepts it.
The corresponding runtime verifier observed unexpected stderr.

Existing WSL Python 3.12.16 (matching the hosted Ubuntu 24 Python family)
passes the unchanged checker on both exact original and candidate locks:
6912 routing states, 120 positive cases, 7 rejected workflow mutations;
192 receipt states, 3 JSON receipt controls, 6 lock rejection controls,
678 archive cases, 517 package keys. Its runtime verifier also passes
6 admission worlds, 3 model mutants, 12 CLI controls (2 valid, 2 bad
input, 8 incompatible runtime). No source or policy change; no live scan.
Python 3.10 local compatibility remains unverified/failed, not waived.

## Owner-authorized standard build

One ordinary Next 16.5.3 build on Node 24.22.3/pnpm 12.30.1 completed
exit 0, compiled in 5.7s, TypeScript 4.9s and static generation 14/14
pages in 295ms. Normal post-build pnpm run typecheck:native exit 0.
12 generated WOFF2 assets, 101464 bytes total; no previous candidate font
cache. Build log SHA-256:
ca3e3ae52434eb8cb92f9a28b23d99eccd1414d2ae438855779c9eef78470485.
Post-build typecheck log SHA-256:
6cb2c311922b469c59109bb41f4d29b82b342be819fb36c35ac2bb91ffe3dd3c.
The authorized scope covered existing public Google Fonts CSS and
response-derived font assets plus the unchanged built-in Next public npm
security metadata reminder; telemetry disabled, no provider environment or
local dotenv beyond the example. Exact individual network request capture
was not performed; no advisory verdict is inferred from the build.
No install or upgrade, no source/config/lock drift, no deployment.

## Remaining acceptance limits

Hosted PostgreSQL contract NOT RUN: no separately scoped disposable test
database used. Actual hosted CI, security findings, production/deployment
acceptance remain unverified. No remote mutation.
