import { readFileSync } from 'node:fs';
import { verifyLock } from './policy.mjs';
const read=path=>readFileSync(new URL('../../'+path,import.meta.url),'utf8');
const verified=verifyLock(read('pnpm-lock.yaml'),read('pnpm-workspace.yaml'));
await import('./check-fixtures.mjs');
console.log(JSON.stringify({scope:'ACTUAL_LOCK_GRAPH_ONLY',...verified}));
