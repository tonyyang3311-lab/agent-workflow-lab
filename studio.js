'use strict';
const $ = id => document.getElementById(id);
const profiles = {
  cycle:'取景 =\n剪辑 = 取景, 调色\n调色 = 剪辑\n导出 = 调色',
  ok:   '取景 =\n剪辑 = 取景\n调色 = 剪辑\n导出 = 调色',
  lost: '取景 =\n剪辑 = 取景, 旁白\n调色 = 剪辑\n导出 = 调色'
};
const tools = ['inspect','minutes','release'];
const heading = ['看哪些节点能执行','从发言中提取结论','判断是否继续放量'];
let current;
function reset(key) {
  if (key === 'inspect') {
    $('preset').value='cycle';
    $('graph').value=profiles.cycle;
  } else if (key === 'minutes') {
    $('text').value='建议下周切换搜索服务。\n决定先放 5% 流量。\n小林负责补齐回滚脚本。\n风险是旧客户端没有版本号。';
  } else {
    $('size').value=2000;
    $('failures').value=12;
    $('p95').value=310;
  }
}
function readInput() {
  if (current==='inspect') return $('graph').value.split(/\r?\n/).filter(s=>s.trim()).map(s=>{
    const pair=s.split(/[=＝]/);
    if (pair.length!==2) throw Error('每行需要一个等号');
    return {id:pair[0].trim(),needs:pair[1].split(/[,，]/).map(x=>x.trim()).filter(Boolean)};
  });
  if (current==='minutes') return $('text').value;
  return Object.fromEntries(['size','failures','p95'].map(id=>{
    const value=Number($(id).value);
    $(id+'Val').textContent=value+(id==='p95'?' ms':'');
    return [id,value];
  }));
}
function add(parent,tag,text,cls='') {
  const el=document.createElement(tag);
  el.className=cls;
  el.textContent=text;
  parent.append(el);
  return el;
}
function row(title,value,warn=false) {
  const el=add($('view'),'div','','row');
  add(el,'b',title,warn?'warn':'');
  add(el,'span',value);
}
function drawGraph(r,count) {
  $('summary').textContent=r.ready===count?'依赖检查通过':r.ready+' / '+count+' 个节点可执行';
  if (r.stages.length) {
    const el=add($('view'),'div','','path');
    r.stages.forEach((stage,i)=>{
      if(i) add(el,'i','→');
      add(el,'span',stage.join(' + '));
    });
  }
  row('循环成员',r.cycles.join('、')||'无',r.cycles.length);
  row('缺失引用',r.missing.map(([a,b])=>a+' 缺少 '+b).join('，')||'无',r.missing.length);
  row('下游阻塞',r.blocked.join('、')||'无',r.blocked.length);
  row('下一步',r.missing.length?'补齐缺失节点，再次检查。':r.cycles.length?'检查环中哪些依赖可以移除，再验证导出节点。':'同一批节点可并行，实际执行前仍需验证素材与模型。');
}
function render() {
  $('view').replaceChildren();
  try {
    const input=readInput();
    const event=Lab.run(current,input), r=event.result;
    $('raw').textContent=JSON.stringify(event,null,2);
    if(current==='inspect') drawGraph(r,input.length);
    else if(current==='minutes') {
      const count=tag=>r.filter(x=>x.tag===tag).length;
      $('summary').textContent=r.length?count('决定')+' 项决定 · '+count('待办')+' 项待办':'请在左侧输入发言';
      r.forEach(x=>row(x.line+' · '+x.tag,x.quote,['风险','待确认'].includes(x.tag)));
    } else {
      $('summary').textContent=r.status;
      row('样本量',input.size+' / 1000 次最低要求',input.size<1000);
      row('失败率',(r.rate*100).toFixed(2)+'%　上限 1%',r.rate>0.01);
      row('P95',input.p95+' ms　上限 240 ms',input.p95>240);
      row('判断依据',input.size<1000?'样本不足，等待下一窗口。':r.reasons.join('，')||'两个指标均在范围内，保留人工审批。');
    }
  } catch(e) {
    $('summary').textContent='请检查输入';
    row('原因',e.message,true); $('raw').textContent=e.message;
  }
}
function select(key) {
  current=tools.includes(key)?key:'inspect';
  for(const button of $('tabs').querySelectorAll('button')) {
    const active=button.dataset.key===current;
    button.setAttribute('aria-pressed',String(active));
    $(button.dataset.key).hidden=!active;
  }
  $('heading').textContent=heading[tools.indexOf(current)];
  render();
}
tools.forEach(reset);
$('tabs').addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(b) {history.replaceState(null,'','#'+b.dataset.key);select(b.dataset.key);}
});
$('preset').onchange=()=>{$('graph').value=profiles[$('preset').value];render();};
$('graph').oninput=()=>{$('preset').selectedIndex=-1;render();};
for(const id of ['size','failures','p95','text']) $(id).oninput=render;
$('reset').onclick=()=>{reset(current);render();};
window.addEventListener('hashchange',()=>{if(tools.includes(location.hash.slice(1)))select(location.hash.slice(1));});
select(location.hash.slice(1));
