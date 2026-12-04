// Final r39 custom-food audit surface. This runs after every legacy food-page
// wrapper so the audit workflow remains available from the effective food page.
(()=>{
 const C=window.__g8Core;
 if(!C||window.__DUYA_LOCAL_ROLE__!=='admin')return;
 const S=()=>window.R3?.state;
 const esc=value=>C.ae(value);
 const per100=(snapshot,key)=>window.R39FoodAudit?.per100(snapshot,key)??'—';
 const statusOrder={'待审核':0,'已通过':1,'已驳回':2};
 const ui={view:'library'};

 const statusTone=status=>status==='已通过'?'ok':status==='已驳回'?'danger':'pending';
 const nutrition=submission=>{
  const snapshot=submission.snapshot||{};
  return [
   ['热量',per100(snapshot,'kcal'),'kcal'],
   ['碳水',per100(snapshot,'carb'),'g'],
   ['蛋白质',per100(snapshot,'protein'),'g'],
   ['脂肪',per100(snapshot,'fat'),'g']
  ].map(([label,value,unit])=>'<span><small>'+label+'</small><b>'+esc(value)+'</b>'+unit+'</span>').join('');
 };

 function auditRows(){
  const state=S();
  return [...(state?.foodSubmissions||[])].sort((left,right)=>
   (statusOrder[left.status]??9)-(statusOrder[right.status]??9)
   ||String(right.submittedAt||right.snapshot?.date||'').localeCompare(String(left.submittedAt||left.snapshot?.date||''))
  );
 }

 function tabButton(id,label,count){
  return '<button type="button" role="tab" aria-selected="'+(ui.view===id?'true':'false')+'" class="r39-food-section-tab '+(ui.view===id?'active':'')+'" data-action="r39-food-section" data-section="'+id+'"><span>'+esc(label)+'</span>'+(count==null?'':'<em>'+esc(count)+'</em>')+'</button>';
 }

 function auditPanel(){
  const state=S();
  const rows=auditRows();
  const pending=rows.filter(item=>item.status==='待审核').length;
  const approved=rows.filter(item=>item.status==='已通过').length;
  const rejected=rows.filter(item=>item.status==='已驳回').length;
  const body=C.atable(
   ['食物名称','提交用户','提交时间','每100克营养','公共分类','状态','操作'],
   rows.map(item=>{
    const submitted=item.submittedAt||item.snapshot?.date||'';
    const category=item.categoryName||(state.foodCategories||[]).find(category=>category.id===item.categoryId)?.name||'审核通过时选择';
    return [
     '<b>'+esc(item.name)+'</b><small class="r39-food-submit-id">提交编号 '+esc(item.id)+'</small>',
     esc(item.submitterName||state.users?.find(user=>user.id===item.userId)?.name||item.userId||'—'),
     esc(submitted?C.dateTime(submitted):'—'),
     '<div class="r39-food-audit-nutrition">'+nutrition(item)+'</div>',
     esc(category),
     '<span class="r39-food-audit-status '+statusTone(item.status)+'">'+esc(item.status)+'</span>',
     '<div class="r39-food-audit-actions">'+
      '<button type="button" class="button secondary small" data-action="r3-audit-detail" data-id="'+esc(item.id)+'">详情</button>'+
      (item.status==='待审核'
       ?'<button type="button" class="button primary small" data-action="r3-audit" data-id="'+esc(item.id)+'" data-valid="yes">通过</button>'+
        '<button type="button" class="button secondary small" data-action="r3-audit" data-id="'+esc(item.id)+'">驳回</button>'
       :'')+
     '</div>'
    ];
   })
  );
  return '<section class="r39-food-audit-panel" data-r39-food-view="audit">'+
   '<div class="r39-food-audit-heading"><div><h3>自定义食物审核</h3><p>审核小程序用户提交的食物。通过后进入公共食物库；驳回记录仅保留给原提交用户使用。</p></div><div class="r39-food-audit-counts">'+
    '<span><small>待审核</small><b>'+pending+'</b></span>'+
    '<span><small>已通过</small><b>'+approved+'</b></span>'+
    '<span><small>已驳回</small><b>'+rejected+'</b></span>'+
   '</div></div>'+
   '<div class="r39-food-audit-rule"><b>审核规则</b><span>公共食物名称不可重复；通过时必须选择公共分类；营养值统一按每100克展示。</span></div>'+
   body+
  '</section>';
 }

 function hideLibraryActions(page){
  page.querySelectorAll('.page-head .page-actions,.r32-actions-row,[data-r37-source-actions="foods"]').forEach(node=>{
   if(!node.hidden)node.hidden=true;
  });
 }

 function installSectionTabs(page){
  const state=S();
  const tabs='<div class="r39-food-section-tabs" role="tablist" aria-label="食物库页面">'+
   tabButton('library','食物库',state?.foods?.length||0)+
   tabButton('audit','自定义食物审核',(state?.foodSubmissions||[]).filter(item=>item.status==='待审核').length)+
  '</div>';
  const existing=page.querySelector('.r39-food-section-tabs');
  if(existing){
   if(existing.outerHTML!==tabs)existing.outerHTML=tabs;
  }else{
   const head=page.querySelector('.page-head');
   if(head)head.insertAdjacentHTML('afterend',tabs);
  }
 }

 function installAuditView(page){
  hideLibraryActions(page);
  const cards=[...page.querySelectorAll('.r3-card')];
  let panel=page.querySelector('[data-r39-food-view="audit"]');
  if(panel)return;
  const host=cards[0];
  if(host){
   host.outerHTML=auditPanel();
   cards.slice(1).forEach(card=>{card.hidden=true;});
  }else{
   page.insertAdjacentHTML('beforeend',auditPanel());
  }
 }

 function enhance(){
  if(C.state?.page!=='foods')return;
  const page=document.querySelector('#workspace .r3-admin-page');
  if(!page)return;
  installSectionTabs(page);
  if(ui.view==='audit')installAuditView(page);
 }

 C.ar3Action('r39-food-section',node=>{
  ui.view=node.dataset.section==='audit'?'audit':'library';
  C.renderApp();
 });

 const render=C.renderApp;
 C.renderApp=function(){
  const result=render.apply(this,arguments);
  enhance();
  return result;
 };

 let queued=false;
 new MutationObserver(()=>{
  if(queued)return;
  queued=true;
  requestAnimationFrame(()=>{
   queued=false;
   enhance();
  });
 }).observe(document.body,{childList:true,subtree:true});

 window.R39FoodAuditAdmin={enhance,auditRows};
 enhance();
})();
