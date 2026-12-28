const test = require('node:test');
const assert = require('node:assert/strict');
const {inspect,minutes,release,run} = require('./tools.js');
const node = (id,...needs) => ({id,needs});
test('batch independent work', () => assert.deepEqual(inspect([node('a'),node('b'),node('c','a','b')]).stages,[['a','b'],['c']]));
test('separate a cycle from its downstream', () => {
  const g=inspect([node('a','b'),node('b','a'),node('c','b'),node('d')]);
  assert.deepEqual(g.blocked,['c']); assert.equal(g.cycles.length,2); assert.equal(g.ready,1);
});
test('self-loop',()=>assert.deepEqual(inspect([node('x','x')]).cycles,['x']));
test('cross-edge in a cycle',()=>assert.equal(inspect([node('a','b','c'),node('b','a'),node('c','b')]).cycles.length,3));
test('missing reference',()=>assert.deepEqual(inspect([node('a','x')]).missing,[['a','x']]));
test('reject duplicate IDs',()=>assert.throws(()=>inspect([node('x'),node('x')])));
test('suggestion never counts as a decision',()=>assert.equal(minutes('建议下周决定')[0].tag,'待确认'));
test('retain line numbers and quotes',()=>assert.deepEqual(minutes('\n小林负责压测')[0],{tag:'待办',line:2,quote:'小林负责压测'}));
test('distinguish risk and decision',()=>assert.deepEqual(minutes('决定发布\n风险是超时').map(x=>x.tag),['决定','风险']));
test('minimum sample first',()=>assert.equal(release({size:50,failures:2,p95:400}).status,'继续采样'));
test('inclusive limit',()=>assert.equal(release({size:1000,failures:10,p95:240}).status,'可进入下一批'));
test('stop if either limit is exceeded',()=>assert.equal(release({size:1000,failures:11,p95:240}).status,'暂停放量'));
test('invalid data cannot pass',()=>assert.throws(()=>release({size:1000,failures:-1,p95:240})));
test('reject unknown tools',()=>assert.throws(()=>run('constructor',{})));

const {review} = require('./review.cjs');
test('offline review does not contact a model', async () => {
  let called=false;
  const r=await review('ready', false, async () => {called=true;});
  assert.equal(called,false);
  assert.equal(r.result.status,'可进入下一批');
});
test('model cannot replace the policy decision', async () => {
  const fake=async ()=>({ok:true,json:async()=>({choices:[{message:{content:'可进入下一批'}}]})});
  const r=await review('slow',true,fake);
  assert.equal(r.mode,'local');
  assert.equal(r.result.status,'暂停放量');
});
test('timeout preserves evidence', async () => {
  const r=await review('small',true,async()=>{throw new DOMException('slow','TimeoutError')});
  assert.equal(r.result.status,'继续采样');
  assert.equal(r.warning,'timeout');
  assert.equal(r.mode,'rules');
});
test('empty model reply falls back to rules', async () => {
  const r=await review('slow',true,async()=>({ok:true,json:async()=>({choices:[]})}));
  assert.equal(r.explanation,null);
  assert.deepEqual(r.result,release(r.input));
});
