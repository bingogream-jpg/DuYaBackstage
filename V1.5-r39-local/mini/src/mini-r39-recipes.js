// Advanced food selection is independent from the basic brand catalogue and diet ledger.
(()=>{
 const R=window.R39Recipes,e=esc,base=SCREENS.menu.render,colors={staple:'#f8e6d2',protein:'#e5ead2',vegetable:'#d4e0ea'};
 const categoryArt={"staple":"<rect width=\"56\" height=\"56\" rx=\"12\" fill=\"#ffebd2\"/><g transform=\"rotate(35 28 28)\"><ellipse cx=\"30\" cy=\"29\" rx=\"17\" ry=\"23\" fill=\"#ffbd5e\"/><ellipse cx=\"25\" cy=\"27\" rx=\"15\" ry=\"22\" fill=\"#fffefa\"/><ellipse cx=\"24\" cy=\"30\" rx=\"9\" ry=\"12\" fill=\"#ffbd58\"/><ellipse cx=\"26\" cy=\"27\" rx=\"2\" ry=\"3\" fill=\"#fff8e8\"/></g>","protein":"<rect width=\"56\" height=\"56\" rx=\"12\" fill=\"#e8f4dc\"/><path d=\"M24 52Q31 30 29 16\" stroke=\"#6e9a34\" stroke-width=\"2\" fill=\"none\"/><path d=\"M29 19Q22 11 30 3Q37 10 29 19ZM28 26Q14 25 12 14Q25 14 28 26ZM30 26Q34 14 46 15Q44 25 30 26ZM26 37Q12 36 8 25Q22 23 26 37ZM30 36Q34 25 47 27Q43 37 30 36ZM24 47Q11 47 7 36Q19 35 24 47ZM28 46Q34 35 47 37Q42 49 28 46Z\" fill=\"#639833\"/>","vegetable":"<rect width=\"56\" height=\"56\" rx=\"12\" fill=\"#d8ebf9\"/><path d=\"M15 44C3 39 6 21 15 16C17 7 32 4 39 14C50 14 55 30 47 40C42 49 25 51 15 44Z\" fill=\"#329a77\"/><path d=\"M10 44L20 33L19 20L24 30L27 14L30 28L39 19L32 32L43 31L31 36L19 49Z\" fill=\"#e1f6d1\"/>"};
 let meal='lunch',selection=null,sub='',saving=false;
 const state39=()=>R.query(r3.state,r3Me().id,meal),n=x=>Number(x).toFixed(1).replace(/\.0$/,'');
 const image=(food,cls='')=>food.image?'<img class="'+cls+'" src="'+e(window.__offlineAsset(food.image))+'" alt="'+e(food.name)+'">':'<span class="rp39-noimg '+cls+'">'+e(R.groups[food.group])+'</span>';
 const polar=(r,a)=>[150+r*Math.cos(a*Math.PI/180),150+r*Math.sin(a*Math.PI/180)];
 function disc(plate,context){
  return '<svg class="rp39-disc" viewBox="0 0 300 300" aria-label="'+e(plate.name)+(context?.readonly?'':'，点击区域替换食物')+'"><circle cx="150" cy="150" r="145" fill="white"/>'+['protein','vegetable','staple'].map((group,i)=>{
   const a=-90+i*120,b=a+120,start=polar(137,a),end=polar(137,b),pos=polar(76,a+60),s=plate.slots[group],stats=R.nutrients(s),limit=context?5:7,label=s.name.length>limit?s.name.slice(0,limit)+'…':s.name;
   const picture='<svg x="'+(pos[0]-25)+'" y="'+(pos[1]-42)+'" width="50" height="50" viewBox="0 0 56 56" aria-hidden="true">'+categoryArt[group]+'</svg>';
   const action=context?.readonly?'':context?' role="button" tabindex="0" data-act="rp39-paid-slot" data-date="'+e(context.date)+'" data-meal="'+e(context.meal)+'"':' role="button" tabindex="0" data-act="rp39-open"';
   return '<g'+action+' data-plate="'+e(plate.id)+'" data-group="'+group+'" aria-label="'+(context?.readonly?'':'替换')+e(plate.name)+R.groups[group]+'：'+e(s.name)+'"><title>'+e(s.name)+' '+n(s.grams)+'g</title><path d="M150 150 L'+start.join(' ')+' A137 137 0 0 1 '+end.join(' ')+' Z" fill="'+colors[group]+'" stroke="white" stroke-width="5"/>'+picture+'<text x="'+pos[0]+'" y="'+(pos[1]+(context?23:19))+'" class="rp39-svg-name">'+e(label)+'</text><text x="'+pos[0]+'" y="'+(pos[1]+(context?44:34))+'" class="rp39-svg-data">'+n(stats.kcal)+'kcal · '+n(s.grams)+'g</text></g>';
  }).join('')+'</svg>';
 }
 function nutritionStats(total,mass,fields,label,{showProgress=false}={}){
  return '<section class="rp39-nutrition '+(showProgress?'rp39-meal-nutrition':'rp39-plate-nutrition')+'" aria-label="'+label+'"><div>'+fields.map(([key,title])=>{
   const grams=total[key],percent=grams==null||!(mass>0)?null:grams/mass*100;
   const amount=grams==null?'—':n(grams)+' g';
   if(!showProgress)return '<div class="rp39-nutrition-row"><span>'+title+' '+amount+(percent==null?'':'（'+n(percent)+'%）')+'</span></div>';
   return '<div class="rp39-nutrition-row '+key+'"><span>'+title+'</span><strong>'+amount+(percent==null?'':' <small>'+n(percent)+'%</small>')+'</strong>'+
    (!showProgress||percent==null?'':'<i aria-hidden="true"><em style="width:'+Math.min(100,percent)+'%"></em></i>')+'</div>';
  }).join('')+'</div>'+(showProgress?'<small>'+label+'</small>':'')+'</section>';
 }
 const carb=['carb','碳水化合物'],protein=['protein','蛋白质'];
 function plateHTML(p,context){
  const mass=Object.values(p.slots).reduce((sum,slot)=>sum+slot.grams,0);
  return '<article class="rp39-plate"><div class="rp39-plate-body"><div class="rp39-disc-wrap">'+disc(p,context)+'<p>餐盘 '+p.code+'</p></div>'+(context?'':'<aside><div><small>参考热量</small><strong>'+n(p.referenceKcal)+' <em>kcal</em></strong></div><div><small>烹调用油上限</small><strong>≤'+n(p.oilLimit)+'g</strong></div></aside>')+'</div>'+
   nutritionStats(p.total,mass,[carb,protein,['fat','脂肪']],'占本盘食材重量')+'</article>';
 }
 function mealNutrition(view){
  return nutritionStats(view.total,view.mass,[carb,protein,['fiber','膳食纤维']],'整餐合计 · 占整餐食材重量',{showProgress:true});
 }
 SCREENS.menu.render=function(){
  const mode=window.R39PlanMode.read(r3Me());if(mode.mode!=='advanced')return base();
  if(!mode.goal)return '<div class="rp39-page"><p class="rp39-quote">好好吃饭，是照顾身体最温柔也最坚定的方式。</p><section class="rp39-empty"><div>◎</div><h2>请先设置目标</h2><p>生成方案后即可查看午晚餐盘搭配。</p><button class="m39-confirm" data-act="m39-target-open">设置目标</button></section></div>';
  const v=state39();return '<div class="rp39-page"><p class="rp39-quote">好好吃饭，是照顾身体最温柔也最坚定的方式。</p><div class="rp39-meal-toolbar"><div class="rp39-meal-tabs" role="tablist" aria-label="选择餐次">'+Object.entries(R.meals).map(([key,title])=>'<button role="tab" aria-selected="'+(key===meal)+'" class="'+(key===meal?'on':'')+'" data-act="rp39-meal" data-meal="'+key+'">'+title+'</button>').join('')+'</div><div class="rp39-toolbar-goal"><small>当前方案</small><b>'+e(mode.goal)+'</b><button data-act="p39-edit">修改方案</button></div></div>'+(v.ready?'<section class="rp39-meal"><header><h2>'+I('meal')+R.meals[meal]+'</h2><span>两盘总热量 <b>'+n(v.total.kcal)+' kcal</b></span></header>'+mealNutrition(v)+v.plates.map(plate=>plateHTML(plate)).join('')+'</section>':'<section class="rp39-empty"><h2>暂无'+R.meals[meal]+'餐盘</h2><p>餐盘配置尚未完整启用，请稍后再试。</p></section>')+'<button class="rp39-customize" data-act="rp39-week-open">开始定制</button></div>';
 };
 function candidateRow(f,grams,current=false){const s={...f,grams,nutrition:f.nutrition||Object.fromEntries(R.macros.map(k=>[k,f[k]]))},v=R.nutrients(s);return '<'+(current?'div':'button')+' class="rp39-food '+(current?'current':'')+'" '+(current?'':'data-act="rp39-replace" data-food="'+e(f.id)+'"')+'>'+image(f)+'<div><header><b>'+e(f.name)+'</b><span>'+n(grams)+'g</span><strong>'+n(v.kcal)+' kcal</strong></header><p>碳水：<b>'+n(v.carb)+'g</b> · 蛋白质：<b>'+n(v.protein)+'g</b> · 脂肪：<b>'+n(v.fat)+'g</b></p></div></'+(current?'div':'button')+'>';}
 function openSheet(){
  const v=state39(),plate=v.plates.find(p=>p.id===selection?.plate),s=plate?.slots[selection?.group];if(!s)return;
  const items=R.candidates(r3.state,meal,plate.id,selection.group),cfg=R.config(r3.state),categories=cfg.subcategories.filter(c=>c.status==='启用'&&c.group===selection.group&&items.some(f=>f.subId===c.id));
  if(sub&&!categories.some(c=>c.id===sub))sub='';const list=items.filter(f=>!sub||f.subId===sub);
  sheet({title:'替换'+R.meals[meal]+'食物',size:'rp39-sheet',body:'<div class="rp39-replacement">'+candidateRow(s,s.grams,true)+'<h3>可替换食物</h3><p class="rp39-tip">替换后保持 '+n(s.grams)+' 克，以下营养按此份量计算。</p><div class="rp39-subtabs" role="tablist">'+[{id:'',name:'全部'},...categories].map(c=>'<button role="tab" aria-selected="'+(c.id===sub)+'" class="'+(c.id===sub?'on':'')+'" data-act="rp39-sub" data-sub="'+e(c.id)+'">'+e(c.name)+'</button>').join('')+'</div><div class="rp39-candidates">'+(list.map(f=>candidateRow(f,s.grams)).join('')||'<p class="rp39-tip">暂无可替换食物</p>')+'</div></div>',dismissible:true});
 }
 r3Act('rp39-meal',node=>{meal=node.dataset.meal;selection=null;render();});
 r3Act('rp39-open',node=>{selection={plate:node.dataset.plate,group:node.dataset.group};sub='';openSheet();});
 r3Act('rp39-sub',node=>{sub=node.dataset.sub;openSheet();});
 r3Act('rp39-replace',async node=>{if(saving||!selection)return;saving=true;try{await r3.cmd('RECIPE39_REPLACE',{meal,plateId:selection.plate,group:selection.group,foodId:node.dataset.food});selection=null;closeAllLayers();render();toast('餐盘食物已替换');}finally{saving=false;}});
 const W=window.R39WeekOrder,engine=window.R39PlanMode;
 let week=null,checkout=null,orderId=null,pin='',paying=false,returnFromPlan=false,replacing=null;
 const now=()=>Date.parse(r3.state.now);
 const error=message=>toast('操作未完成',message,'error');
 const config=()=>W.deliveryConfig(r3Me(),week?.deliveryPlanId,now());
 const plans=()=>r3Me()?.delivery?.plans||[];
 const deliveryMealFields=delivery=>Object.entries(delivery.meals).map(([key,row])=>'<div><dt>'+R.meals[key]+'</dt><dd><b>'+e(row.time)+'</b><span>'+e(d31AddressLabel(row.address))+'</span></dd></div>').join('');
 function picker(){
  const cards=plans().map(plan=>{
   const delivery=W.deliveryConfig(r3Me(),plan.id,now());
   return plansCard(plan,true,{
    details:delivery?'<dl class="rp39-delivery-fields">'+deliveryMealFields(delivery)+'</dl>':'<p>配送地址或时段待完善</p>',
    edit:'rp39-week-edit-plan',confirm:'rp39-week-plan',disabled:!delivery?.days.length
   });
  });
  shopSheet('选择配送计划','<div class="shop-plan-picker">'+(cards.join('')||'<p class="shop-empty">暂无配送计划，请先新建</p>')+'</div>',shopBtn('新建配送计划','rp39-week-new-plan'),'shop-plan-sheet');
 }
 SCREENS.recipeWeek39={title:'一周食谱',noTab:true,navStyle:{bg:'#f5faef',ink:'#203822'},render(){
  if(!week||week.userId!==r3Me()?.id)return '<div class="rp39-week"><p class="rp39-week-empty">请从择食页开始定制。</p></div>';
  const delivery=config(),days=delivery?.days||[],start=days.includes(week.start)?week.start:days[0]||'';
  week.start=start;
  return '<div class="rp39-week rp39-week-layout"><div class="rp39-week-content"><section class="rp39-week-controls"><h2>'+I('calendar')+' 配送安排</h2>'+
   '<button class="rp39-week-plan-button" data-act="rp39-week-pick"><span>配送计划</span><b>'+e(delivery?.name||'选择配送计划')+' ›</b></button>'+
   (delivery?'<dl class="rp39-delivery-fields"><div><dt>配送规则</dt><dd>'+e(delivery.rule)+'</dd></div>'+deliveryMealFields(delivery)+'</dl>'+
    (days.length?'<label class="rp39-week-start"><span>开始配送日期</span><input id="rp39-week-start" type="date" min="'+days[0]+'" max="'+days.at(-1)+'" value="'+start+'"></label>':'<p>未来七天暂无可配送日期</p>'):'')+
   '</section></div><footer class="rp39-week-footer"><button class="m39-confirm" data-act="rp39-week-confirm" '+(!start?'disabled':'')+'>确认方案</button></footer></div>';
 }};
 document.addEventListener('change',ev=>{
  if(state.route!=='recipeWeek39'||week?.userId!==r3Me()?.id||ev.target.id!=='rp39-week-start')return;
  if(!config()?.days.includes(ev.target.value)){
   ev.target.value=week.start;
   error('所选日期不符合配送计划，请重新选择');
   return;
  }
  week.start=ev.target.value;
 });
 r3Act('rp39-week-pick',picker);
 r3Act('rp39-week-plan',node=>{
  const delivery=W.deliveryConfig(r3Me(),node.dataset.id,now());
  if(!delivery)return error('配送计划已变更，请重新选择');
  week.deliveryPlanId=delivery.id;week.start=delivery.days[0]||'';
  closeAllLayers();render();
 });
 r3Act('rp39-week-new-plan',()=>{
  returnFromPlan=true;
  closeAllLayers();ACTIONS['plan-new']();
 });
 r3Act('rp39-week-edit-plan',node=>{
  returnFromPlan=true;
  closeAllLayers();ACTIONS['plan-edit'](node);
 });
 const planSave=ACTIONS['plan-save'];
 r3Act('plan-save',async node=>{
  const input={dataset:node?.dataset||{}};
  if(!returnFromPlan||state.route!=='planForm')return planSave(input);
  const result=await planSave(input);
  if(state.route==='planForm'||result===false)return result;
  returnFromPlan=false;
  go('recipeWeek39',{tab:'menu',replace:true});picker();
 });
 const previousBack=back;
 back=function(){
  if(returnFromPlan&&state.route==='planForm'){
   returnFromPlan=false;
   go('recipeWeek39',{tab:'menu',replace:true});picker();return;
  }
  previousBack();
 };
 r3Act('rp39-week-open',()=>{
  const owner=r3Me(),mode=engine.read(owner);
  if(!owner||mode.mode!=='advanced'||!mode.current)return;
  if(week?.userId!==owner.id||week.planId!==mode.current.id)week={userId:owner.id,planId:mode.current.id,deliveryPlanId:null,start:''};
  go('recipeWeek39',{tab:'menu'});
 });
 const activePackages=()=>W.catalog(r3.state).filter(p=>p.status==='启用');
 const eligibleCoupons=p=>(r3Me().wallet||[]).filter(c=>!W.couponReason(c,p,now()));
 const activePackage=()=>activePackages().find(p=>p.id===checkout?.packageId);
 function packages(){
  const p=activePackage();
  if(!p)return shopSheet('确认套餐','<p class="rp39-week-empty">暂无启用的自营套餐</p>','','shop-package-sheet');
  const coupons=eligibleCoupons(p),available=W.credits(r3Me(),p,now()).reduce((sum,c)=>sum+c.remaining,0),gift=Math.min(checkout.gifts,available);
  if(!coupons.some(c=>c.id===checkout.couponId))checkout.couponId='';
  checkout.gifts=gift;
  const q=W.quote(r3Me(),p,now(),checkout.couponId,gift),count=checkout.rows.length;
  const cards=activePackages().map(x=>shopPackageCard({...x,tag:'自营定制'},{
   selected:x.id===p.id,action:'rp39-week-package',detailAction:'rp39-week-package-more',expanded:checkout.expanded===x.id,
   detail:'<p>套餐可用于自营周食谱配送。</p><div><span>✓每日营养搭配</span><span>✓配送日前可调整</span><span>✓订单进度追踪</span></div>'
  }));
  const chosen=coupons.find(c=>c.id===checkout.couponId);
  shopSheet('确认套餐','<div class="shop-packages">'+cards.join('')+'</div>'+
   '<div class="v15-checkout-coupon"><span>优惠券</span>'+shopBtn(chosen?e(chosen.name)+'（－'+priceText(q.discount)+'） ›':'不使用优惠券 ›','rp39-week-coupon')+'</div>'+
   '<div class="v36-checkout-meal"><span>赠餐</span>'+shopBtn(gift?'已选 '+gift+' 份 ›':available?'可用 '+available+' 份 ›':'本套餐不可用','rp39-week-gifts',available?'':'disabled')+'</div>'+
   '<p class="rp39-pay-count">已选 '+count+' 餐 · 套餐 '+p.total+' 餐 + 赠餐 '+gift+' 餐 · 本次实际安排 '+Math.min(count,p.total+gift)+' 餐</p><div class="v15-checkout-total">应付金额 <b>'+priceText(q.price)+'</b></div>',shopBtn('确认套餐','rp39-week-pay'),'shop-package-sheet');
 }
 r3Act('rp39-week-confirm',()=>{
  const delivery=config(),rows=W.deliveryRows(delivery,week.start);
  if(!rows.length)return error('请选择有效的配送计划和开始日期');
  if(rows.some(row=>!engine.weekMeal(r3.state,r3Me(),row.meal,row.date)))return error('所选日期或餐次暂无完整搭配');
  checkout={token:crypto.randomUUID(),userId:r3Me().id,planId:week.planId,start:week.start,deliveryPlanId:delivery.id,deliverySignature:W.signature(delivery),rows,packageId:activePackages()[0]?.id,couponId:'',gifts:0};
  packages();
 });
 function updatePackages(change){
  const scroll=document.querySelector('.shop-package-sheet .sheet-body')?.scrollTop||0;
  change();packages();
  const body=document.querySelector('.shop-package-sheet .sheet-body');
  if(body)body.scrollTop=scroll;
 }
 r3Act('rp39-week-package',node=>updatePackages(()=>{checkout.packageId=node.dataset.id;}));
 r3Act('rp39-week-package-more',node=>updatePackages(()=>{checkout.expanded=checkout.expanded===node.dataset.id?null:node.dataset.id;}));
 r3Act('rp39-week-coupon',()=>{
  const options=[['','不使用优惠券'],...eligibleCoupons(activePackage()).map(c=>[c.id,c.name])];
  shopSheet('选择优惠券','<div class="v15-coupon-picker">'+options.map(([id,label])=>shopBtn(e(label),'rp39-week-use-coupon','data-id="'+e(id)+'" aria-pressed="'+(id===checkout.couponId)+'"','outline')).join('')+'</div>','','',true);
 });
 r3Act('rp39-week-use-coupon',node=>{closeLayer();updatePackages(()=>{checkout.couponId=node.dataset.id;});});
 r3Act('rp39-week-gifts',()=>{
  const available=W.credits(r3Me(),activePackage(),now()).reduce((sum,c)=>sum+c.remaining,0);
  shopSheet('选择赠餐','<div class="rp39-week-form"><label><span>本次使用（可用 '+available+' 餐）</span><input id="rp39-pay-gifts" type="number" min="0" max="'+available+'" step="1" value="'+checkout.gifts+'"></label></div>',shopBtn('确认使用','rp39-week-use-gifts'),'',true);
 });
 r3Act('rp39-week-use-gifts',()=>{
  const input=document.querySelector('#rp39-pay-gifts'),amount=Number(input.value);
  if(!input.value||!input.reportValidity())return;
  try{W.quote(r3Me(),activePackage(),now(),checkout.couponId,amount);}
  catch(err){return error(err.message);}
  closeLayer();updatePackages(()=>{checkout.gifts=amount;});
 });
 r3Act('rp39-week-pay',()=>{
  try{
   const p=activePackage(),q=W.quote(r3Me(),p,now(),checkout.couponId,checkout.gifts);
   checkout.expectedPrice=q.price;checkout.expectedMeals=p.total+checkout.gifts;pin='';
   const box=shopSheet('请输入支付密码','<p class="shop-payment-label">支付金额</p><strong class="shop-pay-amount">'+priceText(q.price)+'</strong><div class="shop-pin">'+Array.from({length:6},(_,i)=>'<span class="'+(i===0?'focused':'')+'"></span>').join('')+'</div><div class="shop-keypad">'+['1','2','3','4','5','6','7','8','9','','0','delete'].map(k=>'<button '+(!k?'disabled':'data-act="rp39-week-digit" data-key="'+k+'"')+' aria-label="'+(k==='delete'?'删除':k)+'">'+(k==='delete'?'⌫':k)+'</button>').join('')+'</div>','','shop-payment-sheet rp39-payment');
   box.querySelector('.sheet-head')?.insertAdjacentHTML('afterbegin','<button type="button" class="rp39-payment-back" aria-label="返回套餐" data-act="rp39-week-back-packages">‹</button>');
  }catch(err){error(err.message);}
 });
 r3Act('rp39-week-back-packages',packages);
 async function digit(key){
  if(paying||checkout?.userId!==r3Me()?.id||!document.querySelector('.rp39-payment'))return;
  pin=key==='delete'?pin.slice(0,-1):(pin+key).slice(0,6);
  document.querySelectorAll('.rp39-payment .shop-pin span').forEach((el,i)=>{el.textContent=pin[i]?'●':'';el.classList.toggle('focused',i===pin.length);});
  if(pin.length!==6)return;
  paying=true;
  try{
   const order=await r3.cmd('SELF39_PAY',checkout);
   closeAllLayers();
   state.shopDay=order.startDate;
   state.shopMonth={y:Number(order.startDate.slice(0,4)),m:Number(order.startDate.slice(5,7))-1};
   week=null;checkout=null;
   showOrder(order.id);

  }catch(err){error(err.message);packages();}
  finally{pin='';paying=false;}
 }
 r3Act('rp39-week-digit',node=>digit(node.dataset.key));
 document.addEventListener('keydown',ev=>{
  const node=ev.target.closest('.rp39-disc [role="button"]');
  if(node&&['Enter',' '].includes(ev.key)){ev.preventDefault();ACTIONS[node.dataset.act]?.(node);}
  if(document.querySelector('.rp39-payment')&&(/^\d$/.test(ev.key)||ev.key==='Backspace')){ev.preventDefault();ev.stopImmediatePropagation();digit(ev.key==='Backspace'?'delete':ev.key);}
 },true);
 function showOrder(id){
  orderId=id;
  try{sessionStorage.setItem('duya-local-r39-week-menu-'+r3Me().id,id);}catch{}
  go('recipeWeekSuccess39',{tab:'menu',replace:state.route==='recipeWeek39'});
 }
 const currentOrder=()=>{
  const owner=r3Me();
  let id=orderId;
  try{id=sessionStorage.getItem('duya-local-r39-week-menu-'+owner.id)||id;}catch{}
  return owner?.orders.find(o=>o.id===id&&o.orderType===W.kind);
 };
 SCREENS.recipeWeekSuccess39={title:'菜单搭配',noTab:true,render(){
  const order=currentOrder();
  if(!order)return '<p class="rp39-week-empty">暂无订购结果</p>';
  const days=Object.groupBy(order.weeklyDeliveries39||[],row=>row.date);
  return '<div class="rp39-week rp39-week-layout rp39-paid-menu"><div class="rp39-week-content">'+
   Object.entries(days).map(([date,rows])=>'<article class="rp39-week-day"><h2>'+date+'</h2>'+
    rows.map(row=>'<section class="rp39-week-meal"><header><h3>'+R.meals[row.meal]+' <small>'+e(row.time)+'</small></h3><strong>'+n(row.menu.total.kcal)+' kcal</strong></header>'+
     '<p>'+e(d31AddressLabel(row.address||order.addressSnapshot))+'</p>'+
     '<div class="rp39-paid-plates">'+row.menu.plates.map(plate=>plateHTML(plate,{date,meal:row.meal,readonly:!W.canReplace(order,date,now())})).join('')+'</div></section>').join('')+'</article>').join('')+
   '</div><footer class="rp39-week-footer"><button class="m39-confirm" data-act="rp39-week-plates-confirm">确认餐盘</button></footer></div>';
 }};
 SCREENS.recipeWeekOrderResult39={title:'订购成功',noTab:true,render(){
  const order=currentOrder();
  if(!order)return '<p class="rp39-week-empty">暂无订购结果</p>';
  const refunded=order.status==='已退款';
  return shopOrderResult({
   title:refunded?'订单已退款':'订购成功',message:refunded?'此订单的配送安排已取消':'餐盘已确认，配送计划已绑定',
   brand:'<b>自营定制</b>',order,tag:'自营套餐',
   fields:[['配餐计划名称',order.deliveryPlan39?.name],['计划周期',order.startDate+' 至 '+order.endDate],['配送日期规则',order.deliveryPlan39?.rule],
    ['已安排餐数',order.scheduledCount+' 餐'],['配送安排',(order.weeklyDeliveries39||[]).map(row=>row.date+' '+R.meals[row.meal]+' '+row.time+' · '+d31AddressLabel(row.address||order.addressSnapshot)).join(' / ')]],
   actions:shopBtn('返回菜单搭配','rp39-week-result-back','','outline')+shopBtn('查看配送日历','rp39-week-calendar')
  });
 }};
 r3Act('rp39-week-plates-confirm',()=>{if(currentOrder())go('recipeWeekOrderResult39',{tab:'menu'});});
 r3Act('rp39-week-result-back',()=>back());
 r3Act('rp39-paid-order',node=>showOrder(node.dataset.id));
 r3Act('rp39-paid-slot',node=>{
  const order=currentOrder(),{date,meal,plate:plateId,group}=node.dataset;
  if(!W.canReplace(order,date,now()))return error('此餐已过修改截止时间或订单已退款');
  const row=order.weeklyDeliveries39.find(item=>item.date===date&&item.meal===meal);
  const slot=row?.menu.plates.find(p=>p.id===plateId)?.slots[group];
  if(!slot)return;
  replacing={orderId:order.id,date,meal,plateId,group,previousFoodId:slot.foodId};
  const options=W.replacementOptions(r3.state,order,row,plateId,group);
  sheet({title:'替换'+R.meals[meal]+'食材',body:'<div class="rp39-replacement">'+candidateRow(slot,slot.grams,true)+'<h3>可替换食材</h3>'+
   (options.map(food=>candidateRow(food,slot.grams).replace('data-act="rp39-replace"','data-act="rp39-paid-replace"')).join('')||'<p class="rp39-tip">暂无可替换食材</p>')+'</div>',dismissible:true});
 });
 r3Act('rp39-paid-replace',async node=>{
  if(saving||!replacing)return;
  saving=true;
  try{await r3.cmd('SELF39_REPLACE',{...replacing,foodId:node.dataset.food});closeAllLayers();render();toast('配送菜单已更新');}
  finally{saving=false;}
 });
 r3Act('rp39-week-calendar',()=>{
  const order=currentOrder();
  if(order?.startDate){state.shopDay=order.startDate;state.shopMonth={y:Number(order.startDate.slice(0,4)),m:Number(order.startDate.slice(5,7))-1};}
  go('deliveryCalendar',{tab:'package'});
 });
 window.R39RecipeUI={query:state39};
})();
