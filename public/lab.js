/* Zasmia Lab · entirely local, synthetic models, no network calls. */
(() => {
  "use strict";
  const initialMcp = (protocol, routing) => ({
    protocol, routing, ready:false, next:0, requests:0,
    last:null, outcome:null, sessions:{A:false,B:false}, calls:{A:0,B:0}, trace:[],
    message:"等待实验开始"
  });
  const route = m => {
    const node = m.routing === "sticky" || m.next % 2 === 0 ? "A" : "B";
    m.next += 1; m.last = node; m.requests += 1; m.calls[node] += 1; return node;
  };
  const actionMcp = (previous, operation, sse) => {
    const m = {...previous,sessions:{...previous.sessions},calls:{...previous.calls},trace:[...previous.trace]};
    if (operation === "start") {
      if (m.ready) return m;
      m.ready = true;
      if (m.protocol === "modern") {
        m.message = "现代协议无需初始化握手，已就绪；尚未发送请求。";
        m.outcome = "ok";
        m.trace.push({status:"ok",text:"READY · 无 initialize；下一次请求直接携带版本/能力元数据"});
      } else {
        const node = route(m); m.sessions[node] = true;
        m.outcome = "ok";
        m.message = "初始化落到 "+ node +"，客户端获得模拟 Session ID。下一次请求可能落到另一台机器。";
        m.trace.push({status:"ok",text:"POST initialize → "+node+" · 200 · Session demo-01（握手折叠展示）"});
        m.trace.push({status:"ok",text:"POST notifications/initialized → "+node+" · 202（随握手固定路由，不计入轮询调用）"});
      }
      return m;
    }
    if (!m.ready || !["tools/list","tools/call"].includes(operation)) return m;
    const node = route(m);
    const hasSession = m.sessions[node];
    const header = m.protocol === "modern" ? "Mcp-Method / _meta:version+capabilities" : "Mcp-Session-Id: demo-01";
    m.trace.push({status:"",text:"#"+m.requests+" POST "+operation+" → "+node+" · "+header});
    if (m.protocol === "legacy" && !hasSession) {
      m.outcome = "bad";
      m.message = "404：模拟实例 "+node+" 找不到该会话。真实旧版客户端遇到无效会话需要重新 initialize；本实验保留会话以便继续观察路由。";
      m.trace.push({status:"error",text:"← 404 · unknown session"});
      return m;
    }
    m.outcome = "ok";
    if (operation === "tools/call" && sse) {
      m.trace.push({status:"ok",text:"← text/event-stream · progress 50%（合成）"});
      m.trace.push({status:"ok",text:"← text/event-stream · final response · 200（合成）"});
      m.message = "200：实例 "+node+" 返回请求级 SSE，包含进度和最终响应。此处是折叠展示，不是真实网络传输。";
    } else {
      m.trace.push({status:"ok",text:"← 200 · application/json · result（合成）"});
      m.message = "200：实例 "+node+" 返回 JSON 结果。";
    }
    return m;
  };
  const sampleRows = [{id:"A",time:1},{id:"B",time:2},{id:"C",time:3},{id:"D",time:4}];
  const filterWindow = rows => rows.filter(r => r.time>=1 && r.time<=4).sort((a,b)=>a.time-b.time || a.id.localeCompare(b.id));
  const initialPages = mode => ({mode,step:0,live:sampleRows.map(r=>({...r})),snapshot:null,read:[],message:"先读取第一页。",outcome:null});
  const activeWindow = p => p.mode === "snapshot" && p.snapshot ? p.snapshot : filterWindow(p.live);
  const actionPage = (previous,operation) => {
    const p = {...previous,live:previous.live.map(r=>({...r})),read:[...previous.read]};
    if (operation === "first" && p.step === 0) {
      if (p.mode === "snapshot") p.snapshot = filterWindow(p.live).map(r=>({...r}));
      p.read = activeWindow(p).slice(0,2);
      p.message = "第一页读取 "+p.read.map(r=>r.id).join("、")+"。接下来模拟源表中的 A 发生更新。";
      p.step=1; p.outcome="ok";
    } else if (operation === "update" && p.step === 1) {
      p.live=p.live.map(r=>r.id==="A"?{...r,time:5}:r);
      p.message="A 的更新时间变为 5，已移出实时查询窗口；"+(p.mode==="snapshot"?"本轮固定快照保持不变。":"下一页将重新计算实时结果。");
      p.step=2; p.outcome=null;
    } else if (operation === "next" && p.step === 2) {
      p.read=[...p.read,...activeWindow(p).slice(2,4)];
      const missing=sampleRows.filter(r=>!p.read.some(x=>x.id===r.id)).map(r=>r.id);
      p.outcome=missing.length?"bad":"ok"; p.step=3;
      p.message=missing.length?"漏数："+missing.join("、")+" 未被读取。实时 Offset 在变化的结果集上跳过了行。":"本轮快照完整：A、B、C、D 全部读取。之后的变更仍需另行同步。";
    }
    return p;
  };
  // Export pure reducers for lightweight tests, without depending on a DOM.
  if (typeof module !== "undefined" && module.exports) {
    module.exports = {initialMcp,actionMcp,initialPages,actionPage,activeWindow};
    return;
  }
  const byId = id => document.getElementById(id);
  const chosen = name => document.querySelector('input[name="'+name+'"]:checked').value;
  const setText=(id,value)=>{byId(id).textContent=value;};
  const setButton=(id,enabled)=>{byId(id).disabled=!enabled;};
  const setReadout=(id,message,outcome)=>{
    const element=byId(id); element.textContent=message; element.className="readout"+(outcome?" "+outcome:"");
  };
  let m=initialMcp(chosen("protocol"),chosen("routing"));
  function renderMcp(){
    setText("client-state",m.ready?(m.protocol==="legacy"?"Session demo-01":"无 Session ID"):"等待开始");
    setText("route-state",m.routing==="sticky"?"固定到 A":"轮询 A → B");
    for (const node of ["A","B"]) {
      const suffix=node.toLowerCase();
      setText(suffix+"-state",m.protocol==="modern"?"无需协议会话":m.sessions[node]?"持有 demo-01":"无会话");
      setText(suffix+"-calls",m.calls[node]+" 次路由");
      byId("node-"+suffix).className="node server"+(m.last===node?(m.outcome==="bad"?" fail":" active"):"");
    }
    setButton("start",!m.ready); setButton("list",m.ready); setButton("call",m.ready);
    const trace=byId("trace"); trace.replaceChildren();
    for (const row of m.trace.slice(-24)) {
      const li=document.createElement("li");li.textContent=row.text;
      if(row.status)li.className="trace-"+row.status;
      trace.appendChild(li);
    }
    if(!m.trace.length){const li=document.createElement("li");li.className="muted";li.textContent="还没有模拟请求。";trace.appendChild(li);}
    trace.scrollTop=trace.scrollHeight;
    setText("request-count",m.requests+" ROUTED");
    setReadout("result",m.message,m.outcome);
  }
  function resetMcp(){m=initialMcp(chosen("protocol"),chosen("routing"));renderMcp();}
  function performMcp(op){m=actionMcp(m,op,byId("sse").checked);renderMcp();}
  for(const [id,op] of [["start","start"],["list","tools/list"],["call","tools/call"]])byId(id).addEventListener("click",()=>performMcp(op));
  byId("reset").addEventListener("click",resetMcp);
  document.querySelectorAll('input[name="protocol"],input[name="routing"]').forEach(input=>input.addEventListener("change",resetMcp));
  renderMcp();
  let p=initialPages(chosen("page-mode"));
  function renderTokens(id,rows,flagOutside=false){
    const list=byId(id);list.replaceChildren();
    if(!rows.length){const li=document.createElement("li");li.className="empty";li.textContent="尚无数据";list.appendChild(li);}
    for(const r of rows){
      const li=document.createElement("li");
      li.className="token"+(flagOutside && (r.time<1 || r.time>4)?" outside":"");
      li.textContent=r.id;
      const time=document.createElement("small");time.textContent="t="+r.time;li.appendChild(time);
      list.appendChild(li);
    }
  }
  function renderPage(){
    setText("page-step",["等待第一步","第一页已读","源表已更新","第二页已读"][p.step]);
    renderTokens("source-rows",p.live,true);
    renderTokens("window-rows",activeWindow(p));
    renderTokens("read-rows",p.read);
    setText("read-count",p.read.length+" 行");
    setReadout("page-result",p.message,p.outcome);
    setButton("page-first",p.step===0);setButton("page-update",p.step===1);setButton("page-next",p.step===2);
  }
  function resetPage(){p=initialPages(chosen("page-mode"));renderPage();}
  for(const [id,op] of [["page-first","first"],["page-update","update"],["page-next","next"]])byId(id).addEventListener("click",()=>{p=actionPage(p,op);renderPage();});
  byId("page-reset").addEventListener("click",resetPage);
  document.querySelectorAll('input[name="page-mode"]').forEach(input=>input.addEventListener("change",resetPage));
  renderPage();
})();
