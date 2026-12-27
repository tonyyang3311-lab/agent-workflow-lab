'use strict';
// Deterministic tools. No DOM, network transport, or model dependency.
const Lab = (() => {
  function inspect(nodes) {
    if (!Array.isArray(nodes) || nodes.length > 256 || !nodes.length)
      throw Error('请输入 1 至 256 个节点');
    const byId = new Map();
    for (const {id, needs} of nodes) {
      if (typeof id !== 'string' || !id.trim() || byId.has(id) ||
          !Array.isArray(needs) || needs.some(n => typeof n !== 'string'))
        throw Error('节点名称必须唯一，依赖必须是名称数组');
      byId.set(id, new Set(needs));
    }
    const cycles = new Set(), missing = [];
    for (const [id, deps] of byId) {
      for (const dep of deps) if (!byId.has(dep)) missing.push([id,dep]);
    }
    const done = new Set(), stages = [];
    for (;;) {
      const batch = [...byId.keys()].filter(id => !done.has(id) &&
        [...byId.get(id)].every(dep => done.has(dep)));
      if (!batch.length) break;
      stages.push(batch);
      batch.forEach(id => done.add(id));
    }
    // A back-edge path alone misses some cross-edges in a strongly connected
    // component. Verify reachability to self for every residual node.
    const pending = [...byId.keys()].filter(id => !done.has(id));
    for (const start of pending) {
      const todo = [...byId.get(start)], checked = new Set();
      while (todo.length) {
        const id = todo.pop();
        if (id === start) { cycles.add(start); break; }
        if (done.has(id) || checked.has(id) || !byId.has(id)) continue;
        checked.add(id);
        todo.push(...byId.get(id));
      }
    }
    const blocked = pending.filter(id => !cycles.has(id) && !missing.some(m => m[0] === id));
    return {stages, cycles: [...cycles], missing, blocked, ready:done.size};
  }

  function minutes(text) {
    if (typeof text !== 'string' || text.length > 8000) throw Error('最多 8000 个字符');
    return text.split(/\r?\n/).map((s,i) => ({line:i+1,quote:s.trim()}))
      .filter(row => row.quote).map(row => {
        const s = row.quote;
        const tag = /待确认|未定|暂不|不确定|尚未|考虑|建议|是否|[?？]|还没|没决定|不再|取消|未决定|不采用|能否/.test(s)
          ? '待确认' : /风险|可能导致|隐患/.test(s) ? '风险'
          : /负责|待办|跟进|请在/.test(s) ? '待办'
          : /决定|已确认|定为|敲定|一致同意/.test(s) ? '决定' : '原文';
        return {...row,tag};
      });
  }

  function release({size, failures, p95}) {
    if (!Number.isInteger(size) || size < 1 || !Number.isInteger(failures) ||
      failures < 0 || failures > size || !Number.isFinite(p95) || p95 < 0)
      throw Error('无效的样本量、失败数或延迟');
    const rate = failures / size;
    const reasons = [];
    if (rate > 0.01) reasons.push('失败率超过 1%');
    if (p95 > 240) reasons.push('P95 超过 240 ms');
    const status = size < 1000 ? '继续采样' : reasons.length ? '暂停放量' : '可进入下一批';
    return {status,rate,reasons};
  }
  const registry = Object.freeze({inspect,minutes,release});
  function run(name, input) {
    if (!Object.hasOwn(registry,name)) throw Error('未注册的工具');
    const started = performance.now();
    const result = registry[name](input);
    return {tool:name,result,elapsedMs:+(performance.now()-started).toFixed(3)};
  }
  return {inspect, minutes, release, run};
})();
if (typeof module !== 'undefined') module.exports = Lab;
