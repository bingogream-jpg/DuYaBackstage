// Final r39 custom-food audit surface. This runs after every legacy food-page
// wrapper so the audit workflow remains available from the effective food page.
(()=>{
 const C=window.__g8Core;
 if(!C||window.__DUYA_LOCAL_ROLE__!=='admin')return;
 const S=()=>window.R3?.state;
 const esc=value=>C.ae(value);
 const per100=(snapshot,key)=>window.R39FoodAudit?.per100(snapshot,key)??'—';
 const statusOrder={'待审核':0,'已通过':1,'已驳回':2};
 const ui={view:'library',auditFilter:'pending'};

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

 function filterButton(id,label,count){
  return '<button type="button" role="tab" aria-selected="'+(ui.auditFilter===id?'true':'false')+'" class="r39-food-audit-filter '+(ui.auditFilter===id?'active':'')+'" data-action="r39-food-audit-filter" data-filter="'+id+'"><span>'+esc(label)+'</span><em>'+count+'</em></button>';
 }

 function categoryName(state,submission){
  if(submission.status!=='已通过')return '';
  return submission.categoryName
   ||(state.foodCategories||[]).find(category=>category.id===submission.categoryId)?.name
   ||(state.foods||[]).find(food=>food.id===submission.foodId)?.cat
   ||'';
 }

 function auditPanel(){
  const state=S();
  const allRows=auditRows();
  const pending=allRows.filter(item=>item.status==='待审核').length;
  const approved=allRows.filter(item=>item.status==='已通过').length;
  const rejected=allRows.filter(item=>item.status==='已驳回').length;
  const rows=ui.auditFilter==='pending'?allRows.filter(item=>item.status==='待审核')
   :ui.auditFilter==='approved'?allRows.filter(item=>item.status==='已通过')
   :ui.auditFilter==='rejected'?allRows.filter(item=>item.status==='已驳回')
   :allRows;
  const body=C.atable(
   ['食物名称','提交用户','提交时间','每100克营养','分类','状态','操作'],
   rows.map(item=>{
    const submitted=item.submittedAt||item.snapshot?.date||'';
    const category=categoryName(state,item);
    return [
     '<b>'+esc(item.name)+'</b><small class="r39-food-submit-id">提交编号 '+esc(item.id)+'</small>',
     esc(item.submitterName||state.users?.find(user=>user.id===item.userId)?.name||item.userId||'—'),
     esc(submitted?C.dateTime(submitted):'—'),
     '<div class="r39-food-audit-nutrition">'+nutrition(item)+'</div>',
     item.status==='已通过'&&category?'<span class="r39-food-category-tag">'+esc(category)+'</span>':'-',
     '<span class="r39-food-audit-status '+statusTone(item.status)+'">'+esc(item.status)+'</span>',
     '<div class="r39-food-audit-actions">'+
      '<button type="button" class="button secondary small" data-action="r3-audit-detail" data-id="'+esc(item.id)+'">详情</button>'+
      (item.status==='待审核'
       ?'<button type="button" class="button secondary small" data-action="r39-food-audit-edit" data-id="'+esc(item.id)+'">修改</button>'+
        '<button type="button" class="button primary small" data-action="r3-audit" data-id="'+esc(item.id)+'" data-valid="yes">通过</button>'+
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
   '<div class="r39-food-audit-filters" role="tablist" aria-label="自定义食物审核状态">'+
    filterButton('all','全部',allRows.length)+
    filterButton('pending','未审核',pending)+
    filterButton('approved','已审核-已通过',approved)+
    filterButton('rejected','已审核未通过',rejected)+
   '</div>'+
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

 C.ar3Action('r39-food-audit-filter',node=>{
  ui.auditFilter=['all','pending','approved','rejected'].includes(node.dataset.filter)?node.dataset.filter:'pending';
  C.renderApp();
 });

 C.ar3Action('r3-audit-detail',node=>{
  const state=S();
  const submission=state?.foodSubmissions?.find(item=>item.id===node.dataset.id);
  if(!submission)return;
  const snapshot=submission.snapshot||{},category=categoryName(state,submission);
  const details=[
   ['食物名称',submission.name],
   ['提交用户',submission.submitterName||state.users?.find(user=>user.id===submission.userId)?.name||submission.userId||'—'],
   ['提交时间',submission.submittedAt||snapshot.date?C.dateTime(submission.submittedAt||snapshot.date):'—'],
   ['提交份量',snapshot.grams==null?'—':snapshot.grams+' 克'],
   ['每100克热量',per100(snapshot,'kcal')+' kcal'],
   ['每100克碳水',per100(snapshot,'carb')+' g'],
   ['每100克蛋白质',per100(snapshot,'protein')+' g'],
   ['每100克脂肪',per100(snapshot,'fat')+' g'],
   ['每100克膳食纤维',(per100(snapshot,'fiber')||per100(snapshot,'fiber')===0?per100(snapshot,'fiber')+' g':'—')],
   ['审核状态',submission.status],
   ['分类',category||'-']
  ];
  if(submission.status!=='待审核'){
   details.push(
    ['审核人',submission.reviewedBy||'admin'],
    ['审核时间',submission.reviewedAt?C.dateTime(submission.reviewedAt):'—']
   );
  }
  if(submission.reviewNote)details.push(['审核意见',submission.reviewNote]);
  C.openModal({
   title:'自定义食物详情 · '+submission.name,
   wide:true,
   body:'<div class="r39-food-audit-detail" data-r39-audit-detail="'+esc(submission.id)+'">'+details.map(([label,value])=>'<div><span>'+esc(label)+'</span><b>'+esc(value)+'</b></div>').join('')+'</div>',
   footer:'<button type="button" class="button primary" data-action="close-modal">关闭</button>'
  });
 });

 C.ar3Action('r39-food-audit-edit',node=>{
  const state=S();
  const submission=state?.foodSubmissions?.find(item=>item.id===node.dataset.id);
  if(!submission||submission.status!=='待审核')throw Error('只有未审核食物可以修改');
  const snapshot=submission.snapshot||{};
  const field=(label,name,value,type='text')=>C.af(label,name,value??'',type);
  C.openModal({
   title:'修改自定义食物 · '+submission.name,
   wide:true,
   body:'<form id="r39-food-audit-edit-form" class="r3-form-grid">'+
    '<label class="r3-field r39-food-audit-edit-name"><span>食物名称</span><input name="foodName" value="'+esc(submission.name)+'" required></label>'+
    field('每100克热量（kcal）','foodKcal',per100(snapshot,'kcal'),'number')+
    field('每100克碳水（g）','foodCarb',per100(snapshot,'carb'),'number')+
    field('每100克蛋白质（g）','foodProtein',per100(snapshot,'protein'),'number')+
    field('每100克脂肪（g）','foodFat',per100(snapshot,'fat'),'number')+
    field('每100克膳食纤维（g，选填）','foodFiber',per100(snapshot,'fiber'),'number')+
   '</form><p class="r3-help">原提交份量为 '+esc(snapshot.grams||'—')+' 克。保存后会按修改后的每100克营养值更新该用户的私有自定义食物；历史饮食记录保持不变。</p>',
   footer:'<button type="button" class="button secondary" data-action="close-modal">取消</button><button type="button" class="button primary" data-action="r39-food-audit-edit-save" data-id="'+esc(submission.id)+'">保存修改</button>'
  });
 });

 C.ar3Action('r39-food-audit-edit-save',async node=>{
  const form=document.querySelector('#r39-food-audit-edit-form');
  if(!form)throw Error('修改表单不存在');
  const value=name=>form.querySelector('[name="'+name+'"]')?.value.trim()??'';
  await window.R3.cmd('ADMIN_FOOD_SUBMISSION_UPDATE',{
   id:node.dataset.id,
   name:value('foodName'),
   nutrition:{kcal:value('foodKcal'),carb:value('foodCarb'),protein:value('foodProtein'),fat:value('foodFat'),fiber:value('foodFiber')}
  });
  C.closeModal();
  C.renderApp();
  window.__g7UI?.toast?.('修改已保存','可直接继续审核该自定义食物');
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

 window.R39FoodAuditAdmin={enhance,auditRows,get filter(){return ui.auditFilter;}};
 enhance();
})();
