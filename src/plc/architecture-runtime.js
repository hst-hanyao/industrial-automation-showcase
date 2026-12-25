import architectureCore from './architecture-data.json';
import architectureNodesA from './architecture-nodes-a.json';
import architectureNodesB from './architecture-nodes-b.json';
import * as Documents from './document-editor.js';
import { createDraftStorage } from './draft-storage.js';

const architectureData = { ...architectureCore, nodes: [...architectureNodesA, ...architectureNodesB] };

let pendingDraft;

function warnPendingDraft(event) {
  event.preventDefault();
  event.returnValue = '';
}

export function mountArchitecture(root, { maintenance = false } = {}) {
  const events = new AbortController();
  const { signal } = events;
  const $ = id => root.querySelector('#' + id);
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clone = value => JSON.parse(JSON.stringify(value));
  const source = architectureData;
  // `source` is the imported, read-only snapshot and is never mutated, so it can
  // serve as the pristine v1 baseline directly instead of a third full deep clone.
  const rawInitial=source;
  const initial=clone(source);initial.version=2;
  for(const n of initial.nodes){n.document=Documents.normalize(n.document || Documents.fromLegacy(n));n.referenceDocument=Documents.normalize(n.referenceDocument || clone(n.document));}
  const fields = [['title','流程标题'],['subtitle','简短说明'],['summary','概述'],['responsibility','负责什么'],['inputs','接收什么'],['outputs','返回什么'],['sequence','处理顺序'],['conditions','前置条件与许可'],['exceptions','异常与恢复'],['example','交互示例'],['status','设计标注']];
  const groupNames={hmi:'上位机',task:'Task · 周期执行',unit:'Unit · 整机协调',interface:'Unit ↔ Module',module:'Module · 腔室',robot:'Robot · 搬运',recovery:'异常与恢复'};
  // Keep the established browser keys when the published wording changes.
  const oldStorageKey = 'wafer-plc-architecture-v1-f86e3114';
  const storageKey = 'wafer-plc-architecture-doc-v2-f86e3114';
  const drafts = createDraftStorage(() => localStorage, maintenance);
  let data=clone(initial), selected='logic-task', view='architecture', editing=false, dirty=false, migratedDraft=false, activeStep=-1, zoom=1, autoFit=true, toastTimer, documentEditor=null;
  const undoByNode = (maintenance && pendingDraft?.undo) || new Map();
  let activeExchangeId='unit-task',activeOperationId='manual-single',activeOperationBranch='normal',activeOperationStep=-1, activeFrameworkTopic='module';
  function isLegacy(candidate){const old=initial.legacy?.defaults;if(!old || !candidate || candidate.version!==1 || !Array.isArray(candidate.nodes) || candidate.nodes.length!==old.nodes.length)return false;const expected=new Set(old.nodes.map(n=>n.id));return candidate.nodes.every(n=>n && expected.delete(n.id)) && expected.size===0;}
  function checkFields(n){for(const [field] of fields){const limit=field==='title'?100:['subtitle','status'].includes(field)?240:24000;if(typeof n[field]!=='string' || n[field].length>limit)throw new Error('说明字段格式不正确或过长：'+n.id+' / '+field);}if(!n.title.trim())throw new Error('流程标题不能为空：'+n.id);}
  function migrateLegacy(candidate){
    if(!isLegacy(candidate))return candidate;
    const old=initial.legacy.defaults, next=clone(rawInitial), oldIds=new Set(old.nodes.map(n=>n.id));next.version=1;
    for(const edited of candidate.nodes){checkFields(edited);const baseline=old.nodes.find(n=>n.id===edited.id), target=next.nodes.find(n=>n.id===edited.id);
      if(target){for(const [field] of fields)if(edited[field]!==baseline[field])target[field]=edited[field];}
      else{if(initial.legacy?.topologyUpgrade?.removedNodeIds?.includes(edited.id))continue;const destination=next.nodes.find(n=>n.id===initial.legacy.remap[edited.id]);if(!destination)throw new Error('旧版节点没有迁移目标：'+edited.id);for(const [field,label] of fields){if(edited[field]===baseline[field])continue;const key=['title','subtitle','status'].includes(field)?'example':field;destination[key]+=`\n\n[原「${baseline.title}」的${label}]\n${edited[field] || '（旧版此项已留空）'}`;}}
    }
    if(candidate.walkthrough!==undefined){if(!Array.isArray(candidate.walkthrough) || candidate.walkthrough.length!==old.walkthrough.length)throw new Error('旧版扫描流程步骤数量不正确。');candidate.walkthrough.forEach((step,i)=>{if(!step || !oldIds.has(step.node) || typeof step.title!=='string' || !step.title.trim() || typeof step.text!=='string' || step.title.length>24000 || step.text.length>24000)throw new Error('旧版扫描流程格式不正确。');const baseline=old.walkthrough[i];for(const field of ['title','text'])if(step[field]!==baseline[field])next.walkthrough[i][field]=step[field];if(step.node!==baseline.node)next.walkthrough[i].node=initial.legacy.remap[step.node] || step.node;});}
    return next;
  }
  function migrateTopology(candidate){
    const upgrade=initial.legacy?.topologyUpgrade;
    if(!upgrade)return candidate;
    const known=upgrade.previousNodeIdSets.some(ids=>{
      if(candidate.nodes.length!==ids.length)return false;
      const remaining=new Set(ids);
      return candidate.nodes.every(n=>n && remaining.delete(n.id)) && remaining.size===0;
    });
    if(!known)return candidate;
    const next=clone(candidate);
    next.nodes=next.nodes.filter(n=>!upgrade.removedNodeIds.includes(n.id));
    for(const id of upgrade.addedNodeIds){
      if(next.nodes.some(n=>n.id===id))continue;
      const source=(candidate.version===1?rawInitial:initial).nodes.find(n=>n.id===id);
      if(!source)throw new Error('新增节点初稿缺失：'+id);
      const index=next.nodes.findIndex(n=>n.id==='controls');
      next.nodes.splice(index<0?next.nodes.length:index+1,0,clone(source));
    }
    if(Array.isArray(next.walkthrough))next.walkthrough=next.walkthrough.map(step=>
      step && typeof step.node==='string'?{...step,node:upgrade.removedNodeTargets[step.node]||step.node}:step);
    return next;
  }
  function validateOperationFlows(flows){
    const expected=new Set(initial.operationFlows.map(f=>f.id)),seen=new Set();
    if(!Array.isArray(flows)||flows.length!==expected.size)throw new Error('操作流程数量不正确。');
    for(const f of flows){
      if(!f||!expected.has(f.id)||seen.has(f.id))throw new Error('操作流程身份不正确。');seen.add(f.id);
      for(const name of ['title','subtitle','intro'])if(typeof f[name]!=='string'||f[name].length>24000)throw new Error('操作流程文字不正确。');
      for(const branch of ['normal','alarm']){
        if(!Array.isArray(f[branch])||!f[branch].length||f[branch].length>30)throw new Error('操作流程步骤数量不正确。');
        for(const step of f[branch])if(!step||!initial.nodes.some(n=>n.id===step.node)||typeof step.title!=='string'||!step.title.trim()||step.title.length>240||typeof step.text!=='string'||step.text.length>24000)throw new Error('操作流程步骤格式不正确。');
      }
    }
    return clone(flows);
  }
  function upgradeWalkthrough(steps){
    const versions=initial.legacy?.sourceUpdate?.walkthroughUpgrade?.previousDefaults||[];
    const remap=id=>initial.legacy?.remap?.[id]||id;
    return steps.map((step,i)=>{
      const next=clone(step),fresh=initial.walkthrough[i];
      for(const field of ['node','title','text'])if(versions.some(old=>old[i] && (field==='node'?remap(old[i][field])===remap(step[field]):old[i][field]===step[field])))next[field]=fresh[field];
      return next;
    });
  }
  function validate(candidate) {
    if (!candidate || ![1,2].includes(candidate.version) || !Array.isArray(candidate.nodes)) throw new Error('请选择本页面导出的说明 JSON。');
    const needsTeachingUpgrade=candidate.walkthroughFocus!=='core-ideas';
    candidate=migrateTopology(migrateLegacy(candidate));
    const expected=new Set(initial.nodes.map(n=>n.id));
    if(candidate.nodes.length!==expected.size) throw new Error('节点数量与本版架构不一致。');
    const seen=new Set();
    for(const n of candidate.nodes) {
      if(!n || !expected.has(n.id) || seen.has(n.id)) throw new Error('节点编号缺失、重复或不属于本版架构。'); seen.add(n.id);
      if(candidate.version===1)checkFields(n);else{for(const [field,limit] of [['title',100],['subtitle',240],['status',240]])if(typeof n[field]!=='string' || n[field].length>limit)throw new Error('节点资料格式不正确：'+n.id);if(!n.title.trim())throw new Error('节点名称不能为空。');if(!n.document || typeof n.document!=='object')throw new Error('节点文档缺失：'+n.id);Documents.normalize(n.document);if(n.referenceDocument!==undefined)Documents.normalize(n.referenceDocument);}
    }
    const merged=clone(initial);
    const previousEdition = candidate.version === 2 && candidate.revision === '讨论稿 02';
    for (const n of merged.nodes) {
      const changed = candidate.nodes.find(item => item.id === n.id);
      for (const field of ['title', 'subtitle', 'status']) n[field] = changed[field];
      n.document = Documents.normalize(candidate.version === 1 ? Documents.fromLegacy(changed) : changed.document);
      if (!changed.referenceDocument || candidate.version !== 2) continue;

      const previousReference = Documents.normalize(changed.referenceDocument);
      if (previousEdition) {
        n.document.sections = n.document.sections.map(section => {
          const previous = previousReference.sections.find(item => item.id === section.id);
          const published = n.referenceDocument.sections.find(item => item.id === section.id);
          return published && previous?.title === section.title && previous.html === section.html
            ? clone(published)
            : section;
        });
      } else {
        n.referenceDocument = previousReference;
      }
    }
    if(candidate.walkthrough!==undefined) {
      if(!Array.isArray(candidate.walkthrough) || candidate.walkthrough.length!==initial.walkthrough.length) throw new Error('扫描流程步骤数量与本版不一致。');
      candidate.walkthrough.forEach((s,i)=>{if(!s || !expected.has(s.node) || typeof s.title!=='string' || !s.title.trim() || typeof s.text!=='string' || s.title.length>24000 || s.text.length>24000) throw new Error('扫描流程格式不正确。'); merged.walkthrough[i]={node:s.node,title:s.title,text:s.text};});
    }
    if(candidate.operationFlows!==undefined)merged.operationFlows=validateOperationFlows(candidate.operationFlows);
    if(needsTeachingUpgrade)merged.walkthrough=upgradeWalkthrough(merged.walkthrough);
    return merged;
  }
  function replaceSourceSections(currentDocument, sourceDocument, sectionIds){
    const next=clone(currentDocument);
    for(const id of sectionIds){
      const replacement=sourceDocument.sections.find(section=>section.id===id);if(!replacement)continue;
      let index=next.sections.findIndex(section=>section.id===id);
      if(index<0 && id.endsWith('code-example'))index=next.sections.findIndex(section=>section.id==='legacy-example');
      if(index<0)next.sections.push(clone(replacement));
      else next.sections[index]={...next.sections[index],html:replacement.html};
    }
    return Documents.normalize(next);
  }
  if (maintenance) try{
    const draft=drafts.read(storageKey);
    if(draft){data=validate(JSON.parse(draft));}
    else{
      const update=initial.legacy?.sourceUpdate;
      const keys=[
        {key:update?.previousDocumentStorageKey,updatedNodeIds:update?.updatedNodeIds,updatedSectionIdsByNode:update?.updatedSectionIdsByNode},
        {key:update?.previousLegacyStorageKey,updatedNodeIds:update?.updatedNodeIds,updatedSectionIdsByNode:update?.updatedSectionIdsByNode},
        ...(update?.previousDraftSources || []),
        {key:oldStorageKey,updatedNodeIds:update?.fallbackUpdatedNodeIds || update?.updatedNodeIds,updatedSectionIdsByNode:update?.fallbackUpdatedSectionIdsByNode || update?.updatedSectionIdsByNode},
        {key:initial.legacy?.storageKey,updatedNodeIds:update?.fallbackUpdatedNodeIds || update?.updatedNodeIds,updatedSectionIdsByNode:update?.fallbackUpdatedSectionIdsByNode || update?.updatedSectionIdsByNode}
      ].filter(source=>source.key);
      for(const {key,updatedNodeIds,updatedSectionIdsByNode} of keys){
        const saved=drafts.read(key);if(!saved)continue;
        data=validate(JSON.parse(saved));
        // 迁入已有草稿时仅更新本次确认的节点，保留其他节点和扫描流程的改文。
        for(const id of updatedNodeIds || []){
          const index=data.nodes.findIndex(n=>n.id===id),replacement=initial.nodes.find(n=>n.id===id);
          if(index>=0 && replacement)data.nodes[index]=clone(replacement);
        }
        for(const [id,sectionIds] of Object.entries(updatedSectionIdsByNode || {})){
          if((updatedNodeIds || []).includes(id))continue;
          const target=data.nodes.find(node=>node.id===id),replacement=initial.nodes.find(node=>node.id===id);
          if(!target || !replacement)continue;
          target.document=replaceSourceSections(target.document,replacement.document,sectionIds);
          target.referenceDocument=replaceSourceSections(target.referenceDocument,replacement.referenceDocument,sectionIds);
        }
        dirty=true;migratedDraft=true;break;
      }
    }
  }catch(error){console.info('浏览器草稿未载入：'+error.message);}
  $('inspector').setAttribute('aria-label', maintenance ? '流程说明与编辑' : '流程说明');
  $('editToggle').hidden = !maintenance;
  $('restoreNode').hidden = !maintenance;
  const node=id=>data.nodes.find(n=>n.id===id);
  function button(id,index='',extra='') {const n=node(id); if(!n)return '';return `<button class="node ${extra}" data-node="${escape(id)}" aria-pressed="${id===selected}" aria-label="查看说明：${escape(n.title)}">${index?`<span class="node-index">${index}</span>`:''}<span class="node-title">${escape(n.title)}</span><span class="node-subtitle">${escape(n.subtitle)}</span></button>`;}
  const interfaces = ['unit-task', 'unit-recipe', 'unit-permits', 'unit-io', 'unit-result', 'unit-handoff'];
  function buildLayout(){
    $('board').innerHTML=`<div class="graph-title">点击节点查看说明 · 当前实现单腔控制，整机调度尚未实现</div><div class="hmi-row">${button('hmi')}<span class="hmi-note">配方下发 / 参数设置 / 按钮操作<br>经接口变量与 PLC 交互</span><span class="flow-line"></span></div>
      <section class="layer task-layer"><div class="layer-head"><span class="layer-label">Task <span>周期执行安排</span></span><span class="layer-hint">Logic 直接调用 CH1，Motion 和 Com 分别处理运动与通信</span></div><div class="node-row three">${button('motion-task')}${button('logic-task')}${button('com-task')}</div><span class="flow-line"></span></section>
      <section class="layer unit-layer"><div class="layer-head"><button class="layer-label" data-node="unit-overview" aria-pressed="false"><span class="node-title">${escape(node('unit-overview').title)}</span><span>2 ms 扫描顺序 ↗</span></button><button class="btn small" data-node="machine-dispatch">Scheduler · 预留</button></div><div class="node-row" id="unitCore">${button('input-mapping','01')}${button('hmi-comm','02')}${button('module-invocation','03')}${button('output-mapping','04')}${button('state-publish','05')}<svg id="unitWires" class="wires" aria-hidden="true"></svg></div><p class="unit-coordination-note">POU2ms_Logic 直接调用 fbCH1。三轴和泵各自使用一把快照锁，未取到锁时沿用对应的上一帧。</p><span class="flow-line"></span></section>
      <section class="layer module-layer"><div class="layer-head"><button class="layer-label" data-node="module-overview" aria-pressed="false"><span class="node-title">${escape(node('module-overview').title)}</span><span>单腔室逻辑 ↗</span></button><span class="layer-hint">当前调用 CH1 · 辅助工位预留</span></div><div class="module-graph" id="moduleGraph">${button('command')}${button('alarm')}${button('interlock')}${button('manual')}${button('auto')}${button('controls')}<svg id="moduleWires" class="wires" aria-hidden="true"></svg></div><p class="state-publish-note">手动与自动块依次调用，按模式处理各自请求。腔室返回后，再映射物理输出并发布状态。</p></section>
      <div class="execution-targets"><span>任务执行落点</span><span>三轴命令 → <button data-node="motion-task" aria-pressed="false"><span class="node-title">MotionTask</span></button></span><span>当前泵通信 → <button data-node="com-task" aria-pressed="false"><span class="node-title">ComTask</span></button></span></div><div class="diagram-footer"><div class="legend"><span><i></i>调用 / 交接</span><span><i class="permission"></i>模式选择</span></div><span>任务周期见上方，整机交接部分为设计说明。</span></div>`;
    renderWalkthrough();renderExchanges();renderOperations();syncSelected();requestAnimationFrame(resizeGraph);
  }
  function wire(svg,container,links){
    const area=container.getBoundingClientRect(); const scale=area.width/container.offsetWidth || 1;
    svg.setAttribute('viewBox',`0 0 ${container.offsetWidth} ${container.offsetHeight}`);
    const marker=svg.id+'-arrow';let paths='';
    for(const [from,to,kind='call',side=false] of links){const a=container.querySelector(`[data-node="${from}"]`),b=container.querySelector(`[data-node="${to}"]`);if(!a||!b)continue;const ra=a.getBoundingClientRect(),rb=b.getBoundingClientRect();const ax=(ra.left+ra.width/2-area.left)/scale,ay=(ra.bottom-area.top)/scale,bx=(rb.left+rb.width/2-area.left)/scale,by=(rb.top-area.top)/scale;let d;
      if(side){const x=4; const sy=(ra.top+ra.height/2-area.top)/scale,ty=(rb.top+rb.height/2-area.top)/scale;d=`M ${(ra.left-area.left)/scale} ${sy} H ${x} V ${ty} H ${(rb.left-area.left)/scale}`;}
      else if(Math.abs((rb.top-ra.top)/scale)<5){d=`M ${(ra.right-area.left)/scale} ${(ra.top+ra.height/2-area.top)/scale} H ${(rb.left-area.left)/scale-3}`;}
      else if(Math.abs(bx-ax)<1)d=`M ${ax} ${ay} V ${by-3}`;else{const mid=ay+(by-ay)/2;d=`M ${ax} ${ay} V ${mid} H ${bx} V ${by-3}`;}
      paths+=`<path class="${kind==='permit'?'permission':''}" d="${d}" marker-end="url(#${marker})"/>`;
    }
    svg.innerHTML=`<defs><marker id="${marker}" markerWidth="6" markerHeight="6" refX="4" refY="3" orient="auto"><path d="M 0 0 L 5 3 L 0 6" style="fill:#8294af;stroke:none"/></marker></defs>${paths}`;
  }
  function drawWires(){
    if(signal.aborted || root.hidden || view!=='architecture')return;
    for(const [svgId, containerId] of [['unitWires','unitCore'],['moduleWires','moduleGraph']]){
      const container = $(containerId);
      const links = initial.edges.filter(edge => container.querySelector('[data-node="'+edge.from+'"]'))
        .map(({from,to})=>[from,to,from==='interlock'?'permit':'call']);
      wire($(svgId),container,links);
    }
  }
  function setZoom(value,fit=false){autoFit=fit;zoom=Math.max(.28,Math.min(1.5,value));$('board').style.transform=`scale(${zoom})`;$('boardHolder').style.width=980*zoom+'px';$('boardHolder').style.height=$('board').offsetHeight*zoom+'px';$('zoomValue').textContent=Math.round(zoom*100)+'%';requestAnimationFrame(drawWires);}
  function resizeGraph(){if(!signal.aborted && !root.hidden && view==='architecture'){if(autoFit)setZoom(innerWidth<=820?.95:Math.min(1,($('canvasScroll').clientWidth-24)/980),true);else setZoom(zoom);}}
  function syncSelected(){root.querySelectorAll('[data-node]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.node===selected)));root.querySelectorAll('[data-step]').forEach(el=>el.setAttribute('aria-pressed',String(Number(el.dataset.step)===activeStep)));const index=data.nodes.findIndex(n=>n.id===selected);$('selectionCount').textContent=`${String(index+1).padStart(2,'0')} / ${data.nodes.length}`;$('detailId').textContent=selected;}
  function pushUndo(){const stack=undoByNode.get(selected)||[];stack.push(clone(node(selected)));if(stack.length>30)stack.shift();undoByNode.set(selected,stack);}
  function syncUndo(){const b=$('undoDocument');if(b)b.disabled=!(undoByNode.get(selected)||[]).length;}
  function fieldHTML(n,f,label){return `<div class="edit-field"><label for="field-${f}">${label}</label><input id="field-${f}" data-field="${f}" value="${escape(n[f])}" maxlength="${f==='title'?100:240}" autocomplete="off"></div>`;}
  function renderInspector(){
    if(documentEditor){documentEditor.destroy();documentEditor=null;}
    const n=node(selected);if(!n)return;let html=`<div class="detail-kicker">${escape(groupNames[n.group]||n.group)}</div><h2 class="detail-title">${escape(n.title)}</h2>`;
    if(!editing && n.subtitle)html+=`<div class="detail-subtitle">${escape(n.subtitle)}</div>`;
    html+='<div class="document-actions"><button class="btn small" id="referenceButton" data-document-command="reference">查看默认说明</button>'+(editing?'<button class="btn small" id="blankDocument" data-document-command="blank">从空白开始</button><button class="btn small" id="undoDocument" data-document-command="undo">撤销操作</button>':'')+'</div>';
    if (!editing) {
      const [file, action] = n.source.split('.');
      const query = new URLSearchParams({section:'plc-source-browser', file});
      if (action) query.set('part', 'action-'+action.toLowerCase());
      if (view !== 'architecture') query.set('view', view);
      if (maintenance) query.set('edit','1');
      html += `<a class="node-source-link" href="#/plc?${escape(query.toString())}">查看源码 · ${escape(action || file)} ↗</a>`;
    }
    if(editing){html+='<p class="edit-hint">章节名称、正文和顺序都由你决定。按 Ctrl+S 将修改保存到当前浏览器。</p><details class="node-meta-fields"><summary>节点名称、图中简述与标注</summary>'+[['title','节点名称'],['subtitle','图中简述'],['status','设计标注（可留空）']].map(([f,label])=>fieldHTML(n,f,label)).join('')+'</details>';if(activeStep>=0){const step=data.walkthrough[activeStep];html+=`<div class="section-rule">当前流程步骤</div><div class="edit-field"><label for="step-title">步骤标题</label><input id="step-title" data-step-field="title" value="${escape(step.title)}"></div><div class="edit-field"><label for="step-text">步骤说明</label><textarea id="step-text" data-step-field="text">${escape(step.text)}</textarea></div>`;}if(view==='operations'&&currentOperationStep()){const step=currentOperationStep();html+=`<div class="section-rule">当前操作流程环节</div><div class="edit-field"><label for="operation-step-title">环节标题</label><input id="operation-step-title" data-operation-field="title" value="${escape(step.title)}"></div><div class="edit-field"><label for="operation-step-text">环节说明</label><textarea id="operation-step-text" data-operation-field="text">${escape(step.text)}</textarea></div>`;}html+='<div id="documentEditor"></div>';}
    else{if(activeStep>=0){const step=data.walkthrough[activeStep];html+=`<div class="step-note"><b>第 ${activeStep+1} 步 · ${escape(step.title)}</b>${escape(step.text)}</div>`;}if(view==='operations'&&currentOperationStep()){const step=currentOperationStep();html+=`<div class="step-note"><b>${escape(step.title)}</b>${escape(step.text)}</div>`;}html+=Documents.render(n.document);}
    $('inspectorContent').innerHTML=html;$('editToggle').textContent=editing?'预览说明':'编辑本项说明';$('editToggle').setAttribute('aria-pressed',String(editing));root.classList.toggle('edit-mode',editing);syncSelected();syncUndo();
    if(editing){const id=selected;documentEditor=Documents.mount($('documentEditor'),{modalRoot:root,document:clone(n.document),onChange:next=>{if(selected!==id)return;pushUndo();node(id).document=Documents.normalize(next);markDirty();syncUndo();refreshSearch();if(view==='exchanges')renderExchanges();}});}
  }
  function commitEditor(){if(!documentEditor || documentEditor.flush())return true;toast('请按编辑区提示调整后再保存。',true);return false;}
  function selectNode(id,step=-1,scroll=true){if(!node(id) || !commitEditor())return;selected=id;activeStep=step;renderInspector();$('inspectorContent').scrollTop=0;if(scroll&&matchMedia('(max-width:820px)').matches)$('inspector').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'});}
  function renderWalkthrough(){
    $('walkthroughContent').innerHTML=`<div class="view-intro"><div class="kicker">LogicTask · 2 ms</div><h2>一次扫描，命令如何变成反馈</h2><p>从输入映射到状态发布，按 POU2ms_Logic 和 fbCH1 的实际调用顺序阅读。MotionTask 与 ComTask 独立运行，设备执行结果可能在后续扫描才可见。</p></div>
      <ol class="walk-steps">${data.walkthrough.map((s,i)=>`<li><button class="walk-button" data-step="${i}" aria-pressed="${i===activeStep}"><span class="step-number">${String(i+1).padStart(2,'0')}</span><span class="walk-copy"><b>${escape(s.title)}</b><p>${escape(s.text)}</p></span></button></li>`).join('')}</ol>`;
  }

  function renderExchanges(){
    if(!interfaces.includes(activeExchangeId))activeExchangeId='unit-task';const n=node(activeExchangeId);
    const intro=n.document.sections.find(s=>s.id===n.id+'-introduction')||n.document.sections.find(s=>s.title==='介绍'||s.id==='legacy-summary');
    const details=n.document.sections.filter(s=>s!==intro);
    $('exchangeContent').innerHTML=`<div class="view-intro"><div class="kicker">单元与模块接口</div><h2>调度请求如何交给腔室</h2><p>腔室已实现模式仲裁和配方确认。整机调度尚未接入，进出片信号目前只有接口定义。</p></div><div class="contract-nav" role="group" aria-label="接口分组">${interfaces.map(id=>`<button class="btn ${id===activeExchangeId?'is-active':''}" data-node="${id}" aria-pressed="${id===activeExchangeId}">${escape(node(id).title)}</button>`).join('')}</div><article class="contract-reading rich-content"><h2>${escape(n.title)}</h2>${intro?Documents.render({sections:[intro]}):'<p>本项核心说明请查看右侧文档。</p>'}</article><details class="core-contract-details"><summary>查看信号与实现范围</summary><div class="contract-direction">Unit → Module：Unit写、Module读 ｜ Module → Unit：Module写、Unit读</div><div class="contract-reading rich-content">${Documents.render({sections:details})}</div></details><p class="scenario-muted">对照 Chamber_SchedulerInput、Chamber_SchedulerOutput 与 FB_Chamber 的实际赋值查看。</p>`;
  }

  function currentOperation(){return data.operationFlows.find(f=>f.id===activeOperationId)||data.operationFlows[0];}
  function currentOperationStep(){const f=currentOperation();return activeOperationStep>=0?f[activeOperationBranch][activeOperationStep]||null:null;}
  function renderOperations(){
    const f=currentOperation(),steps=f[activeOperationBranch];if(activeOperationStep>=steps.length)activeOperationStep=-1;
    $('operationContent').innerHTML=`<div class="view-intro"><div class="kicker">从上位机到设备</div><h2>从上位机请求到设备反馈</h2><p>选择旋转轴、工艺泵或配方接收，对照正常路径和报警分支。这里仅演示代码流程。</p></div><div class="operation-cases" role="group" aria-label="操作类型">${data.operationFlows.map(item=>`<button class="operation-case ${item.id===f.id?'is-active':''}" data-operation="${escape(item.id)}" aria-pressed="${item.id===f.id}"><b>${escape(item.title)}</b><span>${escape(item.subtitle)}</span></button>`).join('')}</div><div class="operation-intro"><h3>${escape(f.title)}</h3><p>${escape(f.intro)}</p></div><div class="operation-switch" role="group" aria-label="流程分支"><button class="btn ${activeOperationBranch==='normal'?'is-active':''}" data-operation-branch="normal" aria-pressed="${activeOperationBranch==='normal'}">正常执行</button><button class="btn ${activeOperationBranch==='alarm'?'is-active':''}" data-operation-branch="alarm" aria-pressed="${activeOperationBranch==='alarm'}">报警处理</button><button class="btn" data-operation-move="-1" ${activeOperationStep<=0?'disabled':''}>上一环节</button><button class="btn" data-operation-move="1" ${activeOperationStep>=steps.length-1?'disabled':''}>下一环节</button></div><ol class="operation-steps">${steps.map((s,i)=>`<li><button class="operation-step ${activeOperationBranch==='alarm'?'alarm-path':''}" data-operation-step="${i}" aria-pressed="${i===activeOperationStep}"><span class="operation-number">${String(i+1).padStart(2,'0')}</span><span><small>${escape(node(s.node).title)}</small><b>${escape(s.title)}</b><p>${escape(s.text)}</p></span></button></li>`).join('')}</ol><p class="scenario-muted">点击环节在右侧查看对应程序说明。请求位清零只表示已采样，执行结果要看设备反馈。</p>`;
  }
  function chooseOperationStep(index){
    const steps=currentOperation()[activeOperationBranch];if(!Number.isInteger(index)||index<0||index>=steps.length)return;
    if(!commitEditor())return;activeOperationStep=index;selectNode(steps[index].node,-1,false);renderOperations();
  }

  const frameworkTopics=[
    {id:'module',title:'Module 总入口',node:'module-overview'},
    {id:'scan',title:'Unit 扫描时序',node:'module-invocation'},
    {id:'owners',title:'数据归属',node:'unit-overview'},
    {id:'lifecycle',title:'配方握手',node:'unit-task'},
    {id:'tasks',title:'跨任务交接',node:'logic-task'}
  ];
  const frameworkTopicsData = {
    module: ['腔室如何分配控制权', '先采样命令并更新参数和位置，再计算本扫报警。模式仲裁后依次调用手动和自动块，最后整理输出。', ['command','alarm','interlock','manual','auto','controls']],
    scan: ['逻辑任务的一次扫描', '只有 fbCH1 进入主循环。Scheduler 与 ModuleInvocation 仍为空程序，辅助工位尚未接入。', ['input-mapping','hmi-comm','module-invocation','output-mapping','state-publish']],
    owners: ['数据从哪里来', '上位机写命令和参数，逻辑任务组织本扫，运动与通信任务各自发布设备反馈。', ['hmi','logic-task','motion-task','com-task','state-publish']],
    lifecycle: ['从申请模式到确认配方', 'SemiAuto 使用上位机配方，Online 从调度接口读取。当前只实现第 0 步配方接收。', ['unit-task','unit-recipe','unit-result','unit-handoff']],
    tasks: ['执行请求与设备反馈', '执行区的请求由对应任务取走。反馈使用分组快照锁，取锁失败的一组沿用之前的值。', ['logic-task','motion-task','com-task','hmi-comm']],
  };
  function frameworkPanel(id) {
    const [title, intro, ids] = frameworkTopicsData[id];
    return `<div class="framework-heading"><h3>${title}</h3></div><p>${intro}</p>
      <div class="framework-table-wrap"><table class="framework-table"><thead><tr><th>相关程序</th><th>数据流向与职责</th></tr></thead>
      <tbody>${ids.map(key => {
        const item = node(key);
        return `<tr><td><button class="btn small" data-node="${key}">${escape(item.title)} ↗</button></td><td>${escape(item.summary)}</td></tr>`;
      }).join('')}</tbody></table></div>`;
  }
  function renderFramework(){const topic=frameworkTopics.find(item=>item.id===activeFrameworkTopic)||frameworkTopics[0];$('frameworkContent').innerHTML=`<div class="framework-hero"><div><div class="kicker">框架实现说明</div><h2>从职责划分到程序入口</h2><p>以一个腔室为例，查看调用顺序、数据归属和交接时序。点击关联程序，在右侧查看节点说明。</p></div></div><div class="framework-nav" role="group" aria-label="框架细化主题">${frameworkTopics.map((item,i)=>`<button data-framework-topic="${item.id}" aria-pressed="${item.id===topic.id}"><small>${String(i+1).padStart(2,'0')}</small>${item.title}</button>`).join('')}</div><article class="framework-panel">${frameworkPanel(topic.id)}<p class="framework-edit-hint">点击关联程序，在右侧查看具体节点说明。</p></article>`;syncSelected();}

  function setView(next) {
    view = next;
    const captions = {
      architecture: ['01', '程序架构与职责'],
      walkthrough: ['02', '单次逻辑扫描'],
      exchanges: ['03', 'Unit 与 Module 的接口语义'],
      operations: ['04', '上位机到设备的操作与报警流程'],
      framework: ['05', '框架入口、时序与交接'],
    };
    for (const id of Object.keys(captions)) $('view-' + id).hidden = id !== view;
    $('viewNumber').textContent = captions[view][0];
    $('viewCaption').textContent = captions[view][1];
    $('zoomTools').hidden = view !== 'architecture';
    if (view === 'architecture') {
      if (activeStep >= 0 || !$('board').querySelector('[data-node="' + selected + '"]')) {
        selectNode('logic-task', -1, false);
      } else {
        renderInspector();
      }
      requestAnimationFrame(resizeGraph);
    }
    if (view === 'walkthrough' && activeStep < 0) selectNode(data.walkthrough[0].node, 0, false);
    if (view === 'framework') {
      const topic = frameworkTopics.find(item => item.id === activeFrameworkTopic);
      if (topic) selectNode(topic.node, -1, false);
      renderFramework();
    }
    if (view === 'exchanges') {
      selectNode(activeExchangeId, -1, false);
      renderExchanges();
    }
    if (view === 'operations') {
      if (activeOperationStep < 0) activeOperationStep = 0;
      const step = currentOperationStep();
      if (step) selectNode(step.node, -1, false);
      renderOperations();
    }
  }
  function updateNodeLabels(){root.querySelectorAll('[data-node]').forEach(el=>{const n=node(el.dataset.node);if(!n)return;const title=el.querySelector('.node-title,.interface-title,.capability-title');if(title)title.textContent=n.title;const subtitle=el.querySelector('.node-subtitle');if(subtitle)subtitle.textContent=n.subtitle;if(el.classList.contains('node'))el.setAttribute('aria-label','查看说明：'+n.title);});renderExchanges();renderOperations();requestAnimationFrame(resizeGraph);}
  function markDirty(){dirty=true;}
  function toast(message,error=false){clearTimeout(toastTimer);$('toast').textContent=message;$('toast').classList.toggle('error',error);$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,4800);}
  $('board').addEventListener('click',event=>{const b=event.target.closest('[data-node]');if(b)selectNode(b.dataset.node);});
  $('exchangeContent').addEventListener('click',event=>{const b=event.target.closest('[data-node]');if(b){const id=b.dataset.node;selectNode(id);if(selected===id){activeExchangeId=id;renderExchanges();}}});
  $('frameworkContent').addEventListener('click',event=>{const topic=event.target.closest('[data-framework-topic]');if(topic){if(!commitEditor())return;activeFrameworkTopic=topic.dataset.frameworkTopic;const item=frameworkTopics.find(t=>t.id===activeFrameworkTopic);if(item)selectNode(item.node,-1,false);renderFramework();return;}const b=event.target.closest('[data-node]');if(b)selectNode(b.dataset.node);});
  $('walkthroughContent').addEventListener('click',event=>{const b=event.target.closest('[data-step]');if(b){const i=Number(b.dataset.step);selectNode(data.walkthrough[i].node,i);}});
  $('operationContent').addEventListener('click',event=>{
    const b=event.target.closest('[data-operation],[data-operation-branch],[data-operation-step],[data-operation-move]');if(!b||!commitEditor())return;
    if(b.dataset.operation){activeOperationId=b.dataset.operation;activeOperationStep=0;chooseOperationStep(0);}
    else if(b.dataset.operationBranch){activeOperationBranch=b.dataset.operationBranch;activeOperationStep=0;chooseOperationStep(0);}
    else if(b.dataset.operationStep!==undefined)chooseOperationStep(Number(b.dataset.operationStep));
    else if(b.dataset.operationMove!==undefined)chooseOperationStep(Math.max(0,activeOperationStep+Number(b.dataset.operationMove)));
  });
  $('inspectorContent').addEventListener('input',event=>{const f=event.target.dataset.field,s=event.target.dataset.stepField,op=event.target.dataset.operationField;if(f){node(selected)[f]=event.target.value;updateNodeLabels();markDirty();refreshSearch();}else if(s&&activeStep>=0){data.walkthrough[activeStep][s]=event.target.value;renderWalkthrough();markDirty();}else if(op&&currentOperationStep()){currentOperationStep()[op]=event.target.value;renderOperations();markDirty();}});
  $('editToggle').addEventListener('click',()=>{if(!commitEditor())return;editing=!editing;renderInspector();});
  $('inspectorContent').addEventListener('click',event=>{const command=event.target.closest('[data-document-command]')?.dataset.documentCommand;if(!command)return;
    if(command==='reference'){$('referenceTitle').textContent='默认说明 · '+node(selected).title;$('referenceContent').innerHTML=Documents.render(node(selected).referenceDocument);$('referenceDialog').showModal();}
    if(command==='blank'){if(!confirm('清空当前节点的说明正文，从空白开始？默认说明和其他节点不受影响，此操作可以撤销。'))return;pushUndo();node(selected).document={sections:[]};editing=true;renderInspector();markDirty();refreshSearch();toast('本节点已从空白开始，默认说明仍保留。');}
    if(command==='undo'){const stack=undoByNode.get(selected)||[];if(!stack.length)return;const index=data.nodes.findIndex(n=>n.id===selected);data.nodes[index]=stack.pop();updateNodeLabels();renderInspector();markDirty();refreshSearch();}
  });
  $('restoreNode').addEventListener('click',()=>{if(!confirm('用默认说明替换当前节点的说明正文？节点名称和其他节点不受影响，此操作可以撤销。'))return;pushUndo();node(selected).document=clone(node(selected).referenceDocument);renderInspector();markDirty();refreshSearch();toast('已恢复本节点的默认说明。可以撤销，也可继续修改。');});
  function saveDraft(){if(!commitEditor())return;try{const safe=validate(data);drafts.write(storageKey,JSON.stringify(safe));data=safe;dirty=false;toast('说明已保存到当前浏览器。');}catch(error){toast('保存说明失败：'+error.message,true);}}
  function refreshSearch(){const q=$('searchInput').value.trim().toLocaleLowerCase();const results=$('searchResults');results.hidden=!q;if(!q){results.replaceChildren();return;}const matches=data.nodes.filter(n=>[n.title,n.subtitle,n.source,n.status,Documents.text(n.document)].some(text=>(text||'').toLocaleLowerCase().includes(q)));results.innerHTML=matches.length?matches.map(n=>`<button class="search-result" data-node="${escape(n.id)}">${escape(n.title)}</button>`).join(''):'<span class="muted">没有找到相关流程，请尝试“配方”“停稳”或“快照”。</span>';}
  $('searchInput').addEventListener('input',refreshSearch);$('closeReference').addEventListener('click',()=>$('referenceDialog').close());
  $('searchResults').addEventListener('click',event=>{const b=event.target.closest('[data-node]');if(b)selectNode(b.dataset.node);});
  $('zoomIn').addEventListener('click',()=>setZoom(zoom+.1));$('zoomOut').addEventListener('click',()=>setZoom(zoom-.1));$('fitWidth').addEventListener('click',()=>setZoom(Math.min(1,($('canvasScroll').clientWidth-24)/980),innerWidth>820));
  window.addEventListener('resize', resizeGraph, { signal });
  window.addEventListener('beforeunload', event => {
    if (documentEditor && !documentEditor.flush()) dirty = true;
    if (dirty) { event.preventDefault(); event.returnValue = ''; }
  }, { signal });
  window.addEventListener('keydown', event => {
    if (maintenance && !root.hidden && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
      event.preventDefault();
      saveDraft();
    }
  }, { signal });
  const observer = new ResizeObserver(resizeGraph);
  observer.observe($('canvasScroll'));
  if (maintenance && pendingDraft) {
    ({ data, selected, editing, dirty } = pendingDraft);
    pendingDraft = undefined;
    window.removeEventListener('beforeunload', warnPendingDraft);
  }
  buildLayout();
  renderInspector();
  if (migratedDraft) toast('已读取旧版说明。按 Ctrl+S 可保存为当前格式。');

  return {
    setView,
    destroy() {
      if (documentEditor) {
        documentEditor.flush();
        documentEditor.destroy();
      }
      if (dirty) {
        pendingDraft = { data, selected, editing, dirty, undo: undoByNode };
        window.addEventListener('beforeunload', warnPendingDraft);
      }
      events.abort();
      observer.disconnect();
      clearTimeout(toastTimer);
    },
  };
}
