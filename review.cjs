'use strict';
// Optional local inference for the synthetic canary experiment. No deployment API.
const {run} = require('./tools.js');
const samples = {
  slow:  {size:2000, failures:12, p95:310},
  ready: {size:2000, failures:12, p95:220},
  small: {size:500,  failures: 3, p95:220}
};

async function review(name, askModel = false, request = fetch) {
  if (!Object.hasOwn(samples, name)) throw new Error('Choose slow, ready or small');
  const input = samples[name];
  const {result} = run('release',input);
  const report = {input, result, mode:'rules', explanation:null};
  if (!askModel) return report;
  const facts = {
    ...input, failurePercent: Number((result.rate * 100).toFixed(3)),
    limits: {minSamples:1000, maxFailurePercent:1, maxP95ms:240},
    decision:result.status, reasons:result.reasons
  };
  try {
    const response = await request('http://127.0.0.1:18791/v1/chat/completions', {
      method:'POST', redirect:'error', signal:AbortSignal.timeout(30000),
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({
        model:'local', temperature:0, max_tokens:160, stream:false,
        messages:[
          {role:'system',content:'你是一名发布评审员。用一句自然中文解释已给定的灰度结论，包含关键指标和相应阈值。P95 的单位是毫秒。样本不够时只解释样本数量。不得变更结论、虚构原因或声称已经执行操作。不要输出标题或列表。'},
          {role:'user',content:JSON.stringify(facts)}
        ]
      })
    });
    if (!response.ok) throw new Error('local inference unavailable');
    const answer = (await response.json()).choices?.[0]?.message?.content;
    if (typeof answer !== 'string' || !answer.trim()) throw new Error('empty explanation');
    return {...report, mode:'local', explanation:answer.trim()};
  } catch (error) {
    return {...report, warning:error.name === 'TimeoutError' ? 'timeout' : 'model unavailable'};
  }
}

module.exports = {review};
if (require.main === module) {
  const args = process.argv.slice(2);
  review(args.find(x=>x !== '--model') || 'slow', args.includes('--model'))
    .then(r => console.log(JSON.stringify(r,null,2)))
    .catch(e => { console.error(e.message); process.exitCode=1; });
}
