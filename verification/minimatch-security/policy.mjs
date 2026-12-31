import assert from 'node:assert/strict';

// Metadata floors observed 2026-12-30; not a promise about future advisories.
export const MINIMA = Object.freeze({
  modern: [11, 0, 31], legacyBrace: [1, 1, 22],
  modernBrace: [5, 1, 6], engine: [1, 1, 14],
});
const TARGETS = ['minimatch', 'brace-expansion', '@isaacs/nonrecursive-glob-match'];
const LEGACY = [
  '@eslint/config-array@0.21.2', '@eslint/eslintrc@3.3.7',
  'eslint-plugin-import@2.32.0', 'eslint-plugin-jsx-a11y@6.10.2',
  'eslint-plugin-react@7.37.5', 'eslint@9.39.5',
];
const MODERN = '@typescript-eslint/typescript-estree@8.70.1';
export function stableAtLeast(value, minimum) {
  if (typeof value !== 'string') return false;
  const m = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$(?![\s\S])/.exec(value);
  if (!m) return false;
  const [a,b,c] = m.slice(1).map(BigInt);
  const [ma,mb,mc] = minimum.map(BigInt);
  return a === ma && (b > mb || (b === mb && c >= mc));
}
function normalize(text) {
  assert.equal(typeof text, 'string', 'source text required');
  assert.ok(!/\r(?!\n)/.test(text), 'lone CR is not supported');
  return text.replace(/\r\n/g, '\n');
}
function scalar(key) {
  if (/^'[^']+'$/.test(key) || /^"[^"]+"$/.test(key)) return key.slice(1,-1);
  assert.ok(/^[^'"\s]+$/.test(key), 'unsupported generated key');
  return key;
}
function packageId(key) {
  const m = /^(@[^/]+\/[^@]+|[^@]+)@([^(\s:]+)(?:\([^]*\))?$/.exec(key);
  return m ? { name:m[1], version:m[2], id:m[1]+'@'+m[2] } : null;
}
// This is deliberately a narrow consumer of the existing pnpm 12 generated
// two-document lock shape. Do not use it as a general YAML parser.
export function readGraph(text) {
  const records = {packages:[], snapshots:[]}, edges = [];
  const seen = new Set();
  let section='', current=null, doc=0;
  for (const line of normalize(text).split('\n')) {
    if (line === '---') {doc++;section='';current=null;continue;}
    if (/^[^\s]/.test(line)) { section=line.replace(/:.*$/u,'');current=null;continue;}
    if (!Object.hasOwn(records,section)) continue;
    if (/^  \S/.test(line)) {
      const row = /^  (.+):(?: \{\})?$/.exec(line);
      assert.ok(row,'unsupported generated lock row');
      const key = scalar(row[1]);
      const id = packageId(key);
      assert.ok(id,'unsupported generated package key');
      const identity = [doc,section,key].join('|');
      assert.ok(!seen.has(identity),'duplicate generated package row');
      seen.add(identity);
      current={...id,key,doc,section};
      records[section].push(current);
    }
    if (section !== 'snapshots' || !current || !/^      \S/.test(line)) continue;
    // Detect every target-named dependency edge, and refuse unrecognized forms.
    const row = /^      (.+?): (.+)$/.exec(line);
    if (!row) continue;
    const raw = row[1];
    const target = TARGETS.find(name=>[name,"'"+name+"'",'"'+name+'"'].includes(raw));
    if (!target) {
      assert.ok(!TARGETS.some(name=>raw.includes(name)), 'unsupported target dependency key');
      continue;
    }
    const version = scalar(row[2]);
    assert.ok(!edges.some(e=>e.doc===doc && e.key===current.key && e.target===target),'duplicate target dependency edge');
    edges.push({doc,key:current.key,owner:current.id,target,version});
  }
  assert.equal(doc,2,'expected two generated pnpm documents');
  return {records,edges};
}
function overrideEntries(text, lock) {
  const values=[];let doc=0,section='';
  for(const line of normalize(text).split('\n')) {
    if(line==='---'){doc++;section='';continue;}
    if(/^[^\s]/.test(line)){section=line.replace(/:.*$/u,'');continue;}
    // The existing generated selector must belong to the actual overrides
    // mapping, not a similarly spelled key in another section or document.
    const row=/^  minimatch@10: (\S+)$/.exec(line);
    if(row) {
      assert.equal(section,'overrides','minimatch selector outside overrides');
      assert.equal(doc,lock?2:0,'minimatch selector outside intended document');
      values.push(row[1]);
    } else if(section==='overrides'&&/^  ['"]?minimatch(?:@|:)/.test(line)) {
      assert.fail('unexpected minimatch override selector');
    }
  }
  return values;
}
function only(values, reason) { assert.equal(values.length,1,reason);return values[0]; }
function targetRows(rows,name) { return rows.filter(row=>row.name===name); }
function exactBranch(graph, name, versions) {
  for (const section of ['packages','snapshots']) {
    const rows=targetRows(graph.records[section],name);
    assert.ok(rows.every(row=>row.doc===2),'target path outside application document');
    assert.deepEqual(rows.map(row=>row.version).sort(),[...versions].sort(),name+' '+section+' inventory');
  }
}
function edge(graph, owner, target, reason) {
  return only(graph.edges.filter(e=>e.doc===2&&e.owner===owner&&e.target===target),reason).version;
}
export function verifyLock(lockfile, workspace) {
  const lock=normalize(lockfile), policy=normalize(workspace);
  const desired=only(overrideEntries(policy,false),'one existing minimatch@10 override');
  assert.ok(stableAtLeast(desired,MINIMA.modern),'modern minimatch advisory floor 11.0.31');
  assert.deepEqual(overrideEntries(lock,true),[desired],'workspace and lock overrides differ');
  const graph=readGraph(lock);
  exactBranch(graph,'minimatch',['3.1.5',desired]);
  const legacy=edge(graph,'minimatch@3.1.5','brace-expansion','exact legacy brace edge');
  const brace=edge(graph,'minimatch@'+desired,'brace-expansion','exact modern brace edge');
  const engine=edge(graph,'minimatch@'+desired,'@isaacs/nonrecursive-glob-match','exact modern matching-engine edge');
  assert.ok(stableAtLeast(legacy,MINIMA.legacyBrace),'legacy brace-expansion advisory floor 1.1.22');
  assert.ok(stableAtLeast(brace,MINIMA.modernBrace),'modern brace-expansion candidate floor 5.1.6');
  assert.ok(stableAtLeast(engine,MINIMA.engine),'modern matching-engine candidate floor 1.1.14');
  exactBranch(graph,'brace-expansion',[legacy,brace]);
  exactBranch(graph,'@isaacs/nonrecursive-glob-match',[engine]);
  const mm=graph.edges.filter(e=>e.target==='minimatch');
  assert.equal(mm.length,LEGACY.length+1,'minimatch edge census');
  assert.ok(mm.every(e=>e.doc===2),'minimatch edge outside application document');
  for (const owner of LEGACY) assert.equal(edge(graph,owner,'minimatch','legacy edge: '+owner),'3.1.5','legacy minimatch remains callable 3.x');
  assert.equal(edge(graph,MODERN,'minimatch','modern typescript-estree edge'),desired,'modern consumer uses override');
  assert.equal(graph.edges.filter(e=>e.target==='brace-expansion').length,2,'brace edge census');
  assert.equal(graph.edges.filter(e=>e.target==='@isaacs/nonrecursive-glob-match').length,1,'matching-engine edge census');
  return Object.freeze({minimatch:desired,legacyMinimatch:'3.1.5',legacyBrace:legacy,modernBrace:brace,engine,legacyEdges:6,modernEdges:1});
}
