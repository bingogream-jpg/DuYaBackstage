// Catalogue tabs keep brand distribution and self-operated checkout separate.
(()=>{
 const C=window.__g8Core,W=window.R39WeekOrder,e=C.ae;
 window.renderSelf39OrderDetail=o=>'<section class="page">'+pageHead('订单详情','自营定制 · '+o.id,'<button class="button secondary" data-action="self39-order-back">返回列表</button>')+
  '<section class="r3-card"><h3>'+o.package+'</h3><p>'+o.user+' · '+e(o.status)+' · '+money(o.amount)+'</p><p>套餐及赠餐共 '+o.total+' 餐，已安排 '+o.scheduledCount+' 餐，未排餐 '+o.unallocatedMeals+' 餐</p>'+
  (o.status==='退款'?'':C.ab('退款','self39-order-refund','data-id="'+e(o.id)+'"'))+'</section><section class="r3-card"><h3>配送安排</h3>'+
  (o.weeklyDeliveries39||[]).map(r=>'<p>'+e(r.date)+' · '+(r.meal==='lunch'?'午餐':'晚餐')+' · '+e(r.time)+' · '+(r.menu?.items||[]).map(i=>e(i.name)+' '+i.grams+'g').join('、')+'</p>').join('')+'</section></section>';
 C.ar3Action('self39-order-back',()=>{C.state.page='orders';C.renderApp();});
 C.ar3Action('self39-order-refund',async node=>{
  try{await R3.cmd('REFUND',{orderId:node.dataset.id});C.renderApp();}
  catch(error){if(!error.cancelled)window.__g7UI?.toast?.('退款失败',error.message,'error');}
 });
 const base=typeof renderPackages==='function'?renderPackages:null;
 let tab='brand',editing=null;
 function tabs(){
  return '<div class="tabs" role="tablist">'+[['brand','品牌套餐'],['self','自营套餐']].map(([key,title])=>'<button class="tab-button '+(tab===key?'active':'')+'" role="tab" aria-selected="'+(tab===key)+'" data-action="self39-package-tab" data-type="'+key+'">'+title+'</button>').join('')+'</div>';
 }
 C.V15_PAGES.packages=()=>{
  if(tab==='brand'){
   const page=document.createElement('div');page.innerHTML=base();
   page.querySelector('.data-panel')?.insertAdjacentHTML('beforebegin',tabs());
   return page.innerHTML;
  }
  const packages=W.catalog(R3.state||{});
  return C.ar3Head('套餐管理','自营套餐用于进阶版周食谱，不关联第三方品牌。')+tabs()+
   '<section class="r3-card"><div class="rr39-actions">'+C.ab('新建套餐','self39-package-edit','','primary')+'</div><div class="rr39-scroll"><table class="data-table"><thead><tr><th>套餐名称</th><th>类型</th><th>餐数</th><th>价格</th><th>状态</th><th>操作</th></tr></thead><tbody>'+
   packages.map(p=>'<tr><td>'+e(p.name)+'</td><td>自营套餐</td><td>'+p.total+'</td><td>¥'+p.price.toFixed(2)+'</td><td>'+e(p.status)+'</td><td>'+C.ab('编辑','self39-package-edit','data-id="'+e(p.id)+'"')+'</td></tr>').join('')+'</tbody></table></div></section></section>';
 };
 C.ar3Action('self39-package-tab',node=>{tab=node.dataset.type;C.renderApp();});
 C.ar3Action('self39-package-edit',node=>{
  editing=W.catalog(R3.state).find(p=>p.id===node.dataset.id)||{};
  openModal({title:editing.id?'编辑自营套餐':'新建自营套餐',body:'<form id="self39-editor" class="r3-form-grid"><label class="r3-field">类型<input value="自营套餐" readonly></label><label class="r3-field">名称<input name="name" placeholder="请输入套餐名称" value="'+e(editing.name||'')+'" required></label><label class="r3-field">餐数<input name="total" type="number" min="1" step="1" value="'+e(editing.total||'')+'" required></label><label class="r3-field">价格（元）<input name="price" type="number" min="0.01" step="0.01" value="'+e(editing.price||'')+'" required></label><label class="r3-field">状态<select name="status"><option>启用</option><option '+(editing.status==='停用'?'selected':'')+'>停用</option></select></label></form>',footer:C.ab('取消','close-modal')+C.ab('保存','self39-package-save','','primary')});
 });
 C.ar3Action('self39-package-save',async()=>{
  const form=document.querySelector('#self39-editor');
  if(!form?.reportValidity())return;
  try{await R3.cmd('ADMIN_SELF39_PACKAGE',{id:editing.id,...Object.fromEntries(new FormData(form))});document.querySelector('#modal-root [data-action="close-modal"]')?.click();C.renderApp();}
  catch(err){if(!err.cancelled)window.__g7UI?.toast?.('保存失败',err.message,'error');}
 });
})();
