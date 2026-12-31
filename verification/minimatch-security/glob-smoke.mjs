import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { verifyLock } from './policy.mjs';

const read = path => readFileSync(new URL('../../'+path,import.meta.url),'utf8');
const expected = verifyLock(read('pnpm-lock.yaml'),read('pnpm-workspace.yaml'));
const require = createRequire(import.meta.url);
const requireFrom = (resolver, name) => createRequire(resolver.resolve(name));
function installed(resolver,name) {
  const entry=resolver.resolve(name);
  for (let dir=dirname(entry); dir!==dirname(dir); dir=dirname(dir)) {
    let manifest;
    try { manifest=JSON.parse(readFileSync(join(dir,'package.json'),'utf8')); }
    catch(e) { if(e.code==='ENOENT')continue;throw e; }
    if(manifest.name===name) return {version:manifest.version,require:createRequire(entry)};
  }
  throw new Error('Cannot identify installed package: '+name);
}
const fromNextConfig = requireFrom(require,'eslint-config-next');
const fromTypeScriptEslint = requireFrom(fromNextConfig,'typescript-eslint');
const fromParser = requireFrom(fromTypeScriptEslint,'@typescript-eslint/parser');
const fromEstree = requireFrom(fromParser,'@typescript-eslint/typescript-estree');
const modern = installed(fromEstree,'minimatch');
assert.equal(modern.version,expected.minimatch);
assert.equal(installed(modern.require,'brace-expansion').version,expected.modernBrace);
assert.equal(installed(modern.require,'@isaacs/nonrecursive-glob-match').version,expected.engine);
const {minimatch}=fromEstree('minimatch');
assert.equal(typeof minimatch,'function','modern named CommonJS interop');
const samples=[['src/app/page.tsx',true],['src/app/style.css',false],['scripts/check.ts',false]];
for(const [filename,answer] of samples) assert.equal(minimatch(filename,'src/**/*.{ts,tsx}'),answer);

const fromEslint=requireFrom(require,'eslint');
const consumers=[
  fromEslint,
  requireFrom(fromEslint,'@eslint/config-array'),
  requireFrom(fromEslint,'@eslint/eslintrc'),
  requireFrom(fromNextConfig,'eslint-plugin-import'),
  requireFrom(fromNextConfig,'eslint-plugin-jsx-a11y'),
  requireFrom(fromNextConfig,'eslint-plugin-react'),
];
for(const consumer of consumers) {
  const legacy=installed(consumer,'minimatch');
  assert.equal(legacy.version,expected.legacyMinimatch);
  assert.equal(installed(legacy.require,'brace-expansion').version,expected.legacyBrace);
  const match=consumer('minimatch');
  assert.equal(typeof match,'function','legacy callable CommonJS API');
  for(const [filename,answer] of samples) assert.equal(match(filename,'src/**/*.{ts,tsx}'),answer);
}
console.log(JSON.stringify({scope:'ACTUAL_INSTALLED_LINT_DEPENDENCY_PATHS',modernEdges:1,legacyEdges:6,benignCases:21,...expected}));
