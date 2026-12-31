import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {verifyLock, stableAtLeast, MINIMA} from './policy.mjs';

// Literal synthetic fixture (no registry integrity values, not a real lock).
const policy='overrides:\n  minimatch@10: 11.0.31\n';
const lock = [
 '---',"lockfileVersion: '9.0'",'packages:','snapshots:',
 '---',"lockfileVersion: '9.0'",'overrides:','  minimatch@10: 11.0.31',
 'packages:',
 '  minimatch@3.1.5:', '  minimatch@11.0.31:',
 '  brace-expansion@1.1.22:', '  brace-expansion@5.1.6:',
 "  '@isaacs/nonrecursive-glob-match@1.1.14':",
 'snapshots:',
 '  minimatch@3.1.5:', '    dependencies:', '      brace-expansion: 1.1.22',
 '  minimatch@11.0.31:', '    dependencies:', '      brace-expansion: 5.1.6',
 "      '@isaacs/nonrecursive-glob-match': 1.1.14",
 '  brace-expansion@1.1.22: {}','  brace-expansion@5.1.6: {}',
 "  '@isaacs/nonrecursive-glob-match@1.1.14': {}",
 "  '@eslint/config-array@0.21.2':",'    dependencies:','      minimatch: 3.1.5',
 "  '@eslint/eslintrc@3.3.7':",'    dependencies:','      minimatch: 3.1.5',
 "  'eslint-plugin-import@2.32.0':",'    dependencies:','      minimatch: 3.1.5',
 "  'eslint-plugin-jsx-a11y@6.10.2':",'    dependencies:','      minimatch: 3.1.5',
 "  'eslint-plugin-react@7.37.5':",'    dependencies:','      minimatch: 3.1.5',
 "  'eslint@9.39.5':",'    dependencies:','      minimatch: 3.1.5',
 "  '@typescript-eslint/typescript-estree@8.70.1':",'    dependencies:','      minimatch: 11.0.31',
 '',
].join('\n');
const expected={minimatch:'11.0.31',legacyMinimatch:'3.1.5',legacyBrace:'1.1.22',modernBrace:'5.1.6',engine:'1.1.14',legacyEdges:6,modernEdges:1};
const cases=[
 ['modern',['3.1.5','11.0.12','11.0.14','11.0.23','11.0.25','11.0.30','11.0.31','11.0.32','11.1.0','12.0.0','11.0.31-rc.1','11.0.031','11.0.31\n'],[0,0,0,0,0,0,1,1,1,0,0,0,0]],
 ['legacyBrace',['1.1.21','1.1.22','1.1.23','2.0.0','1.1.22-beta.1'],[0,1,1,0,0]],
 ['modernBrace',['5.0.12','5.0.13','5.1.5','5.1.6','5.1.7','6.0.0'],[0,0,0,1,1,0]],
 ['engine',['1.1.0','1.1.10','1.1.11','1.1.13','1.1.14','1.1.15','2.0.0'],[0,0,0,0,1,1,0]],
];
const reason=(fn,expected)=>assert.throws(fn,e=>e instanceof assert.AssertionError&&e.message.includes(expected));
const controls=[
 ['stale .12',lock.replaceAll('11.0.31','11.0.12'),policy.replaceAll('11.0.31','11.0.12'),'modern minimatch advisory floor'],
 ['insufficient .25',lock.replaceAll('11.0.31','11.0.25'),policy.replaceAll('11.0.31','11.0.25'),'modern minimatch advisory floor'],
 ['boundary .30',lock.replaceAll('11.0.31','11.0.30'),policy.replaceAll('11.0.31','11.0.30'),'modern minimatch advisory floor'],
 ['prerelease',lock.replaceAll('11.0.31','11.0.31-rc.1'),policy.replaceAll('11.0.31','11.0.31-rc.1'),'modern minimatch advisory floor'],
 ['override mismatch',lock.replace('minimatch@10: 11.0.31','minimatch@10: 11.0.32'),policy,'workspace and lock overrides differ'],
 ['legacy brace',lock.replaceAll('1.1.22','1.1.21'),policy,'legacy brace-expansion advisory floor'],
 ['modern brace',lock.replaceAll('5.1.6','5.0.12'),policy,'modern brace-expansion candidate floor'],
 ['matching engine',lock.replaceAll('1.1.14','1.1.0'),policy,'modern matching-engine candidate floor'],
 ['wrong modern edge',lock.replace('minimatch: 11.0.31','minimatch: 3.1.5'),policy,'modern consumer uses override'],
 ['legacy rewrite',lock.replace('minimatch: 3.1.5','minimatch: 11.0.31'),policy,'legacy minimatch remains callable'],
 ['stale parallel row',lock.replace('  minimatch@11.0.31:\n','  minimatch@11.0.31:\n  minimatch@11.0.12:\n'),policy,'minimatch packages inventory'],
 ['duplicate row',lock.replace('  minimatch@11.0.31:\n','  minimatch@11.0.31:\n  minimatch@11.0.31:\n'),policy,'duplicate generated package row'],
 ['missing package',lock.replace("  '@isaacs/nonrecursive-glob-match@1.1.14':\n",''),policy,'nonrecursive-glob-match packages inventory'],
 ['missing edge',lock.replace('      minimatch: 3.1.5\n',''),policy,'minimatch edge census'],
 ['extra edge',lock.replace('      minimatch: 3.1.5\n','      minimatch: 3.1.5\n      minimatch: 3.1.5\n'),policy,'duplicate target dependency edge'],
 ['wrong snapshot binding',lock.replace('  brace-expansion@1.1.22: {}','  brace-expansion@1.1.23: {}'),policy,'brace-expansion snapshots inventory'],
 ['missing doc',lock.replace("---\nlockfileVersion: '9.0'\npackages:\nsnapshots:\n",''),policy,'minimatch selector outside intended document'],
 ['wrong workspace section',lock,policy.replace('overrides:', 'other:'),'minimatch selector outside overrides'],
 ['wrong lock section',lock.replace('overrides:', 'other:'),policy,'minimatch selector outside overrides'],
 ['unexpected selector',lock,policy+'  minimatch@3: 11.0.31\n','unexpected minimatch override selector'],
 ['missing selector',lock,'overrides:\n','one existing minimatch@10 override'],

];
function runFixtures(subject={verifyLock,stableAtLeast,MINIMA}) {
 let positives=0,negatives=0;
 for(const [name,inputs,answers] of cases) for(let i=0;i<inputs.length;i++){
   assert.equal(subject.stableAtLeast(inputs[i],subject.MINIMA[name]),Boolean(answers[i]),name+': '+JSON.stringify(inputs[i]));
   if(answers[i])positives++; else negatives++;
 }
 // Preserve and extend the historical finite release domain. Literal rows:
 // only major 11, and minor zero only patches 31..40 in this domain.
 const acceptedMinorZero=new Set([31,32,33,34,35,36,37,38,39,40]);
 let worlds=0,acceptedWorlds=0;
 for(const major of [3,9,10,11,12]) for(const minor of [0,1,10]) for(let patch=0;patch<=40;patch++){
   const want=major===11&&(minor!==0||acceptedMinorZero.has(patch));
   assert.equal(subject.stableAtLeast([major,minor,patch].join('.'),subject.MINIMA.modern),want);
   worlds++;if(want)acceptedWorlds++;
 }
 for(const invalid of ['11.0.13-beta.1','v11.0.13','11.0.013','11.0','11.0.31 ','11.0.31\n'])
   assert.equal(subject.stableAtLeast(invalid,subject.MINIMA.modern),false);
 assert.deepEqual(subject.verifyLock(lock,policy),expected);
 assert.deepEqual(subject.verifyLock(lock.replaceAll('\n','\r\n'),policy.replaceAll('\n','\r\n')),expected);
 for(const [label,changed,p,msg] of controls){
   assert.ok(changed!==lock||p!==policy,label);
   reason(()=>subject.verifyLock(changed,p),msg);
 }
 return {positiveVersions:positives,negativeVersions:negatives,finiteWorlds:worlds,finiteAccepted:acceptedWorlds,malformedVersions:6,positiveGraphs:2,negativeGraphs:controls.length};
}
const result=runFixtures();
const source=readFileSync(new URL('./policy.mjs',import.meta.url),'utf8');
const mutants=[
 ['modern floor','modern: [11, 0, 31]','modern: [11, 0, 10]',0],
 ['legacy brace floor','legacyBrace: [1, 1, 22]','legacyBrace: [1, 1, 21]',5],
 ['modern brace floor','modernBrace: [5, 1, 6]','modernBrace: [5, 0, 12]',6],
 ['matching engine floor','engine: [1, 1, 14]','engine: [1, 1, 0]',7],
 ['legacy major rewrite',"assert.equal(edge(graph,owner,'minimatch','legacy edge: '+owner),'3.1.5','legacy minimatch remains callable 3.x');","edge(graph,owner,'minimatch','legacy edge: '+owner);",9],
 ['modern edge binding',"assert.equal(edge(graph,MODERN,'minimatch','modern typescript-estree edge'),desired,'modern consumer uses override');","edge(graph,MODERN,'minimatch','modern typescript-estree edge');",8],
 ['duplicate row',"assert.ok(!seen.has(identity),'duplicate generated package row');","void identity;",11],
];
let behavioral=0,diagnostic=0;
for(const [label,from,to,witness] of mutants){
 assert.equal(source.split(from).length,2,label+' single mutation site');
 const subject=await import('data:text/javascript;base64,'+Buffer.from(source.replace(from,to)).toString('base64'));
 assert.deepEqual(subject.verifyLock(lock,policy),expected,label+' valid witness');
 assert.throws(()=>runFixtures(subject), assert.AssertionError,label+' detected');
 const [,bad,badPolicy]=controls[witness];
 if(witness===11){
   // The redundant inventory check still rejects this duplicate. Only the
   // exact diagnostic weakens, not the underlying accept/reject decision.
   reason(()=>subject.verifyLock(bad,badPolicy),'minimatch packages inventory');
   diagnostic++;
 } else {
   assert.doesNotThrow(()=>subject.verifyLock(bad,badPolicy),label+' admits intended invalid fixture');
   behavioral++;
 }
}
console.log(JSON.stringify({...result,behavioralMutantsKilled:behavioral,diagnosticMutantsDetected:diagnostic,behavioralMutantsSurvived:0,scope:'SYNTHETIC_ONLY'}));
