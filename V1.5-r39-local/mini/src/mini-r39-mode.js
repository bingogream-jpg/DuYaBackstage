// r39 plan version switch, guided/manual generation, reports and execution hand-off.
(()=>{
 const P=window.R39PlanMode,e=esc;
 const N=x=>Math.round(Number(x||0)*10)/10;
 let modeDraft=null,customDraft=null,manualDraft=null,manualMode='percent',targetChoice='customized',targetOrigin='menu';
 let saving=false,safetyPending=null,reportId='current',reportOrigin='planResult39';
 const user=()=>r3Me(),plan=()=>P.read(user()).current;
 const fmtDate=value=>value?new Date(value).toLocaleDateString('zh-CN'):'—';
 const addDays=days=>{const date=new Date(Date.parse(r3.state.now)+days*86400000),key=window.__DUYA_LOCAL_ENGINE.dateKey(date.getTime());return key};
 const modeTitle=value=>value==='advanced'?'进阶版':'基础版';
 const typeTitle=value=>value==='manual'?'自定义':'定制化';
 const mealTitle=key=>key==='lunch'?'午餐':'晚餐';
 const modeAssets={hero:window.__offlineAsset('assets-r39-mode/hero.png'),basic:window.__offlineAsset('assets-r39-mode/basic.png'),advanced:window.__offlineAsset('assets-r39-mode/advanced.png')};
 const art=(name,cls)=>'<img class="'+cls+'" data-r39-mode-art="'+e(name)+'" loading="eager" decoding="sync" src="'+e(modeAssets[name]||window.__offlineAsset('assets-r39-mode/'+name+'.png'))+'" alt="" aria-hidden="true">';
 const activityText=value=>({'久坐不动':'日常轻活动','轻度活动':'每周轻运动 2～3 次','中度活动':'规律运动 3～5 次','高度活动':'高频运动 5～6 次','极高活动':'高强度训练或体力工作'})[value]||value||'日常活动';
 const safeAsync=fn=>()=>Promise.resolve().then(fn).catch(error=>{if(!error?.cancelled)toast('操作未完成',error?.message||'请稍后重试','error')});

 function ensureModeDraft(){
  if(!modeDraft||modeDraft.user!==r3.user){
   const selected=P.read(user());
   modeDraft={user:r3.user,version:selected.mode};
  }
  return modeDraft;
 }
 function openMode(onboarding=false){
  const selected=P.read(user());
  modeDraft={user:r3.user,version:onboarding?'advanced':selected.mode};
  closeAllLayers();go('planMode39',{replace:true,root:onboarding,tab:'menu'});
 }
 function modeCard(version,title,subtitle,description,image){
  const selected=ensureModeDraft().version===version;
  return '<button type="button" role="radio" aria-checked="'+selected+'" class="m39-choice '+(selected?'on':'')+'" data-act="m39-version-pick" data-version="'+version+'">'+art(image,'m39-choice-art')+'<span><b>'+title+'</b><small>'+subtitle+'<br>'+description+'</small></span><i class="m39-choice-mark">'+(selected?'✓':'›')+'</i></button>';
 }
 SCREENS.planMode39={title:'选择计划版本',noTab:true,navStyle:{bg:'#fafdf8',ink:'#163c31'},render(){
  return '<div class="m39-page m39-mode-page"><header class="m39-hero"><div><h1>选择适合你的<br>计划版本</h1><i></i><p>基础版保留品牌菜单，进阶版按目标生成餐食方案。</p></div>'+art('hero','m39-hero-art')+'</header>'+
   '<section class="m39-version-box"><h2>① 选择版本</h2>'+modeCard('basic','基础版','保留原有品牌菜单','自行选择品牌和餐食','basic')+modeCard('advanced','进阶版','目标管理与餐食方案','生成午餐、晚餐和完整报告','advanced')+'</section>'+
   '<footer class="m39-footer"><button type="button" class="m39-confirm" data-act="m39-mode-confirm">确认并进入</button></footer></div>';
 },mounted(){
  document.querySelectorAll('.m39-mode-page [data-r39-mode-art]').forEach(image=>{
   const key=image.dataset.r39ModeArt;if(modeAssets[key])image.src=modeAssets[key];
   image.onerror=()=>{image.onerror=null;if(modeAssets[key]&&image.src!==modeAssets[key])image.src=modeAssets[key];};
  });
 }};

 async function activateVersion(version){
  if(saving)return;saving=true;
  try{
   await r3.cmd('PLAN_MODE_SAVE',{mode:version});
   modeDraft=null;closeAllLayers();
   go('menu',{replace:true,root:true,tab:'menu'});toast(version==='advanced'?'已切换到进阶版':'已切换为基础版');
  }finally{saving=false;}
 }
 ACTIONS['goal-chip']=()=>openMode(false);
 ACTIONS['r3-plan-create']=()=>openMode(P.read(user()).pending);
 ACTIONS['goal-edit']=()=>openTarget();
 ACTIONS['m39-target-open']=()=>openTarget();
 r3Act('m39-version-pick',node=>{ensureModeDraft().version=node.dataset.version;render();});
 r3Act('m39-mode-confirm',()=>activateVersion(ensureModeDraft().version));

 function defaultCustomDraft(){
  const current=plan(),weight=Number(user()?.profile?.weight)||60;
  if(current?.mode==='customized')return JSON.parse(JSON.stringify(current.input));
  return {mode:'customized',goal:'减脂',planKey:'stable',targetWeight:Math.max(35,Math.round((weight-2)*10)/10),targetDate:addDays(90),taboos:['无'],tabooText:''};
 }
 function openTarget(preferred){
  if(saving)return;
  const current=plan(),nutrition=window.R25Nutrition;
  customDraft=defaultCustomDraft();
  manualDraft=JSON.parse(JSON.stringify(current?.mode==='manual'?current.target:nutrition.getTarget(user())));
  manualMode='percent';
  targetChoice=preferred||current?.mode||'customized';
  targetOrigin=['track','planResult39'].includes(state.route)?state.route:'menu';
  closeAllLayers();go('planTarget39',{replace:true});
 }
 function backFromTarget(){
  if(saving)return;
  customDraft=manualDraft=null;
  go(targetOrigin,{replace:true,tab:targetOrigin==='track'?'track':'menu'});
 }
 function renderTarget(){
  const top=document.querySelector('.m39-target-scroll')?.scrollTop||0;
  render();
  const scroll=document.querySelector('.m39-target-scroll');
  if(scroll)scroll.scrollTop=top;
 }
 const targetMacros=[['carb','碳水化合物'],['protein','蛋白质'],['fat','脂肪']];
 function manualFields(){
  const percent=manualMode==='percent';
  const row=([key,label])=>{
   const field=(percent?'pct-':'gram-')+key,other=(percent?'gram-':'pct-')+key;
   return '<label class="m39-manual-row"><span>'+label+'</span><span><input type="number" inputmode="decimal" min="0" max="'+(percent?100:1500)+'" step="0.1" required data-p39-nutrition="'+field+'" value="'+e(percent?manualDraft.percentages[key]:manualDraft.grams[key])+'"><em>'+(percent?'%':'克')+'</em></span><small data-p39-output="'+other+'">'+(percent?N(manualDraft.grams[key])+' 克':N(manualDraft.percentages[key])+'%')+'</small></label>';
  };
  return '<section class="m39-target-card"><h2><i>2</i>自定义营养目标</h2><div class="r25-mode-tabs" role="group" aria-label="营养录入方式">'+[['percent','按比例'],['grams','按克重']].map(([mode,label])=>'<button class="'+(mode===manualMode?'on':'')+'" aria-pressed="'+(mode===manualMode)+'" data-act="p39-nutrition-mode" data-mode="'+mode+'">'+label+'</button>').join('')+'</div>'+
   '<div class="m39-target-fields"><label><span>每日热量</span><div><input type="number" inputmode="decimal" min="500" max="6000" step="1" required data-p39-nutrition="kcal" '+(percent?'':'readonly')+' value="'+e(manualDraft.kcal)+'"><em>kcal</em></div></label>'+
   targetMacros.map(row).join('')+'</div><button class="m39-outline m39-recommend" data-act="p39-nutrition-reset">恢复推荐值</button></section>';
 }
 function updateManual(event){
  const node=event.target,key=node.dataset.p39Nutrition;
  if(state.route!=='planTarget39'||targetChoice!=='manual'||!key||!node.validity.valid)return;
  const nutrition=window.R25Nutrition;
  if(key==='kcal')manualDraft=nutrition.targetFromPercent(node.value,manualDraft.percentages);
  else if(key.startsWith('pct-'))manualDraft=nutrition.spreadPercentage(manualDraft,key.slice(4),node.value);
  else manualDraft=nutrition.targetFromGrams({...manualDraft.grams,[key.slice(5)]:node.value});
  const values={kcal:manualDraft.kcal};
  for(const [macro] of targetMacros){
   values['pct-'+macro]=manualDraft.percentages[macro];
   values['gram-'+macro]=manualDraft.grams[macro];
  }
  for(const input of document.querySelectorAll('[data-p39-nutrition]')){
   if(input!==node&&input.validity.valid)input.value=values[input.dataset.p39Nutrition];
  }
  for(const output of document.querySelectorAll('[data-p39-output]')){
   const field=output.dataset.p39Output;
   output.textContent=N(values[field])+(field.startsWith('pct-')?'%':' 克');
  }
 }
 document.addEventListener('input',updateManual);
 r3Act('p39-nutrition-mode',node=>{manualMode=node.dataset.mode;renderTarget();});
 r3Act('p39-nutrition-reset',()=>{manualDraft=window.R25Nutrition.recommended(user());renderTarget();});
 function goalCard(goal,description,locked){
  const selected=!locked&&(goal==='自定义'?'manual':'customized')===targetChoice;
  return '<button type="button" class="m39-goal-card '+(selected?'on':'')+' '+(locked?'locked':'')+'" '+(locked?'aria-disabled="true" data-locked="yes"':'data-act="p39-goal"')+' data-goal="'+e(goal)+'"><b>'+e(goal)+'</b><small>'+e(description)+'</small><i>'+(locked?'🔒':selected?'✓':'')+'</i></button>';
 }
 function planOption(key){
  const meta=P.plans[key],selected=customDraft.planKey===key;
  return '<button type="button" class="m39-plan-card '+(selected?'on':'')+'" data-act="p39-plan" data-plan="'+key+'"><span><b>'+e(meta.label)+'</b>'+(meta.recommended?'<em>推荐</em>':'')+'<small>'+e(meta.note)+'</small></span><i>'+(selected?'✓':'○')+'</i></button>';
 }
 function tabooHTML(){
  const selected=customDraft.taboos||['无'];
  return P.taboos.map(tag=>'<button type="button" class="'+(selected.includes(tag)?'on':'')+'" data-act="p39-taboo" data-tag="'+e(tag)+'">'+e(tag)+'</button>').join('');
 }
 SCREENS.planTarget39={title:'设置进阶目标',noTab:true,navStyle:{bg:'#f6faf7',ink:'#164534'},render(){
  if(!customDraft){
   customDraft=defaultCustomDraft();
   manualDraft=JSON.parse(JSON.stringify(plan()?.mode==='manual'?plan().target:window.R25Nutrition.getTarget(user())));
   manualMode='percent';targetChoice=plan()?.mode||'customized';
  }
  const profile=user()?.profile||{},weight=Number(profile.weight)||0;
  return '<div class="m39-target-page"><header class="m39-flow-head"><small>ADVANCED GOAL</small><h1>选择方案模式</h1><p>先明确目标和节奏，再生成适合你的午餐晚餐方案。</p></header>'+
   '<div class="m39-target-scroll"><section class="m39-target-card"><h2><i>1</i>你的主要目标是什么？</h2><div class="m39-goal-grid">'+goalCard('减脂','降低体脂，管理体重',false)+goalCard('自定义','设置每日热量和三大营养素',false)+goalCard('增肌','支持肌肉增长和训练',true)+goalCard('塑形/维持','维持体重，优化体型',true)+'</div>'+
   '</section>'+(targetChoice==='manual'?manualFields():'<section class="m39-target-card"><h2><i>2</i>选择具体方案</h2><div class="m39-plan-list">'+Object.keys(P.plans).map(planOption).join('')+'</div>'+
   '</section><section class="m39-target-card"><h2><i>3</i>目标体重和达成日期</h2><div class="m39-target-fields"><label><span>目标体重</span><div><input data-p39="targetWeight" type="number" min="25" max="'+(weight?weight-.1:200)+'" step="0.1" value="'+e(customDraft.targetWeight||'')+'"><em>kg</em></div></label><label><span>目标达成日期</span><input data-p39="targetDate" type="date" min="'+addDays(1)+'" value="'+e(customDraft.targetDate||'')+'"></label></div>'+
   '</section><section class="m39-target-card"><h2><i>4</i>食物忌口</h2><p class="m39-field-note">可多选；选择具体忌口会自动取消“无”。</p><div class="m39-taboos">'+tabooHTML()+'</div><label class="m39-custom-taboo"><span>其他忌口</span><input data-p39="tabooText" maxlength="120" value="'+e(customDraft.tabooText||'')+'" placeholder="如：不吃羊肉、少油"></label>'+
   '</section>')+'</div><footer class="m39-sticky-actions"><button class="m39-outline" data-act="p39-target-back">返回</button><button class="m39-confirm" data-act="p39-generate">'+(plan()?'修改并生成方案':'确认并生成方案')+'</button></footer></div>';
 }};
 document.addEventListener('input',event=>{const key=event.target.dataset.p39;if(!key||state.route!=='planTarget39'||!customDraft)return;customDraft[key]=event.target.value;r3SaveDraft();});
 document.addEventListener('change',event=>{const key=event.target.dataset.p39;if(!key||state.route!=='planTarget39'||!customDraft)return;customDraft[key]=event.target.value;r3SaveDraft();});
 r3Act('p39-goal',node=>{if(node.dataset.locked)return;targetChoice=node.dataset.goal==='自定义'?'manual':'customized';renderTarget();});
 r3Act('p39-plan',node=>{customDraft.planKey=node.dataset.plan;renderTarget();});
 r3Act('p39-taboo',node=>{
  const tag=node.dataset.tag,selected=new Set(customDraft.taboos||['无']);
  if(tag==='无')customDraft.taboos=['无'];
  else{selected.delete('无');selected.has(tag)?selected.delete(tag):selected.add(tag);customDraft.taboos=selected.size?[...selected]:['无'];}
  renderTarget();
 });
 r3Act('p39-target-back',backFromTarget);

 function safetySheet(result,retry){
  safetyPending={result,retry};
  const c=result.calculation;
  sheet({
   title:'当前方案强度较高',
   body:'<div class="m39-safety"><div class="m39-safety-icon">!</div><p>当前方案每日热量约为 <b>'+N(result.target.kcal)+' kcal</b>，低于 1200 kcal 或低于你的基础代谢 <b>'+N(c.bmr)+' kcal</b>。长期执行可能导致营养不足、基础代谢下降和反弹，也难以稳定减脂。</p><p>建议调整目标日期或降低方案强度。如仍需自行控制，可切换基础版并每日记录热量。</p></div>',
   footer:'<button class="m39-outline" data-act="p39-safe-base">切换为基础版</button><button class="m39-confirm" data-act="p39-safe-edit">去修改</button>'
  });
 }
 async function generatePlan(input,retry){
  if(saving)return;
  let preview;
  try{preview=P.preview(r3.state,user(),input);}catch(error){toast('请检查填写内容',error.message,'error');return;}
  if(!preview.calculation.safe){safetySheet(preview,retry);return;}
  saving=true;
  try{await r3.cmd('PLAN_GENERATE39',{input},'plan39-'+Date.now());customDraft=manualDraft=null;reportId='current';closeAllLayers();go('planResult39',{replace:true,tab:'menu'});toast('餐食方案已生成');}
  catch(error){if(error.message==='SAFE_PLAN_REQUIRED')safetySheet(preview,retry);else throw error;}
  finally{saving=false;}
 }
 r3Act('p39-generate',()=>{
  if(targetChoice==='manual'){
   const invalid=document.querySelector('[data-p39-nutrition]:invalid');
   if(invalid){invalid.focus();invalid.reportValidity();return;}
  }
  return generatePlan(targetChoice==='manual'?{mode:'manual',target:manualDraft}:customDraft,renderTarget);
 });
 r3Act('p39-safe-edit',()=>{const retry=safetyPending?.retry;safetyPending=null;closeLayer();retry?.();});
 r3Act('p39-safe-base',async()=>{saving=true;try{await r3.cmd('PLAN_MODE_SAVE',{mode:'basic'});customDraft=manualDraft=null;safetyPending=null;closeLayer();go('menu',{replace:true,root:true,tab:'menu'});toast('已切换为基础版');}finally{saving=false;}});

 function foodRows(meal){
  return '<div class="m39-meal-foods">'+meal.items.map(item=>'<div>'+(item.image?'<img src="'+e(window.__offlineAsset(item.image))+'" alt="">':'<span class="m39-food-placeholder">'+e(({staple:'主',protein:'蛋',vegetable:'蔬'})[item.group]||'食')+'</span>')+'<span><b>'+e(item.name)+'</b><small>'+N(item.grams)+'g</small></span><em>'+N(item.kcal)+' kcal</em></div>').join('')+'</div>';
 }
 function mealCards(current){
  return '<div class="m39-meal-list">'+current.meals.map(meal=>{
   const illustrated=meal.items.find(item=>item.image);
   const thumbnail=illustrated?'<img src="'+e(window.__offlineAsset(illustrated.image))+'" alt="">':'<span class="m39-food-placeholder" aria-hidden="true">'+I('meal')+'</span>';
   return '<details class="m39-meal-card"><summary>'+thumbnail+'<span class="m39-meal-title"><b>'+e(meal.title||mealTitle(meal.meal))+'</b><small>'+meal.items.map(item=>e(item.name)).join(' ｜ ')+'</small></span><strong>'+N(meal.total.kcal)+' <small>kcal</small></strong><i aria-hidden="true">›</i></summary>'+foodRows(meal)+'</details>';
  }).join('')+'</div>';
 }
 function macroRows(current){
  return [['热量','kcal','kcal'],['蛋白质','protein','g'],['碳水','carb','g'],['脂肪','fat','g']].map(([label,key,unit])=>{const target=key==='kcal'?current.target.kcal:current.target.grams[key],actual=current.totals[key]||0,pct=target?Math.round(actual/target*100):0;return '<div class="m39-macro-row"><span>'+label+'</span><b>'+N(actual)+' / '+N(target)+' '+unit+'</b><strong>'+pct+'%</strong><i><em style="width:'+Math.min(100,pct)+'%"></em></i></div>';}).join('');
 }
 function planResultHTML(current){
  const input=current.input||{},targetDate=input.targetDate;
  const dayMs=86400000;
  const remaining=targetDate?Math.max(0,Math.round((Date.parse(targetDate)-Date.parse(r3Date()))/dayMs)):null;
  const metrics=[['热量','kcal','kcal'],['蛋白质','protein','g'],['碳水','carb','g'],['脂肪','fat','g']];
  const deviates=metrics.some(([,key])=>{
   const target=key==='kcal'?current.target.kcal:current.target.grams[key];
   return target>0&&Math.abs(current.totals[key]/target-1)>.1;
  });
  const stage=current.planKey&&P.plans[current.planKey]?.label||current.goal+'方案';
  return '<div class="m39-result-page"><header class="m39-result-head"><div><small>当前阶段</small><h1>'+e(stage)+'</h1><p>'+e(typeTitle(current.mode)+' · '+current.goal)+'</p></div><button data-act="p39-edit">调整方案 ›</button>'+(Number.isFinite(remaining)?'<div class="m39-result-days"><b>'+remaining+'</b><small>剩余天数</small></div>':'')+'</header>'+
   '<section class="m39-plan-section"><header><h2>今日餐食建议</h2><span>已搭配 '+current.meals.length+' 餐</span></header>'+mealCards(current)+'</section>'+
   '<section class="m39-progress-card"><header><h2>今日营养情况</h2></header><div class="m39-result-metrics">'+macroRows(current)+'</div><p class="m39-plan-note">'+(deviates?'部分餐单营养值与目标有偏差，可调整方案后重新生成。':'进度按午餐和晚餐的合计营养值计算。')+'</p></section>'+
   '<div class="m39-result-actions"><button class="m39-primary" data-act="p39-start">开始执行</button><button class="m39-outline" data-act="p39-full-report">查看完整报告</button><button class="m39-text-action" data-act="p39-history">历史方案 ›</button></div></div>';
 }
 SCREENS.planResult39={title:'今日餐食方案',noTab:true,navStyle:{bg:'#f4f8ef',ink:'#162117'},render(){
  const current=plan();if(!current)return '<div class="m39-page"><div class="m39-empty-plan"><h2>还没有进阶方案</h2><p>完成减脂目标或自定义营养值后即可生成午餐晚餐方案。</p><button class="m39-confirm" data-act="m39-target-open">开始设置</button></div></div>';
  return planResultHTML(current);
 }};
 r3Act('p39-edit',()=>openTarget());
 r3Act('p39-start',()=>startExecution());

 function startExecution(){
  if(!plan())return toast('当前没有可执行方案');
  go('menu',{root:true,tab:'menu'});
 }

 function reportForCurrent(){
  const selected=P.read(user());
  if(reportId==='current')return selected.current;
  return selected.history.find(item=>item.id===reportId)||selected.current;
 }
 function reportHTML(snapshot,readonly=false){
  if(!snapshot)return '<div class="m39-page"><div class="m39-empty-plan"><h2>方案不存在</h2><p>请返回结果页重新选择。</p></div></div>';
  const profile=snapshot.profile||{},input=snapshot.input||{},calc=snapshot.calculation||{};
  return '<article class="m39-report-sheet" data-report-id="'+e(snapshot.id)+'"><header class="m39-report-head"><div><small>DAILY NUTRITION REPORT</small><h1>今日饮食计划</h1><p>'+e(snapshot.date)+'</p></div><span>目标 · '+e(snapshot.goal)+'</span></header><p class="m39-report-profile">'+e(profile.gender)+' · '+N(profile.height)+'cm · '+N(profile.weight)+'kg · '+(profile.age||'—')+'岁'+(input.mode==='customized'?' · 目标体重 '+N(input.targetWeight)+'kg · '+e(input.targetDate):'')+'</p>'+
   '<section class="m39-report-target"><header><h2>今日目标</h2><small>进度 = 餐单合计 ÷ 目标</small></header><div class="m39-report-target-grid">'+['kcal','protein','carb','fat'].map(key=>{const target=key==='kcal'?snapshot.target.kcal:snapshot.target.grams[key],actual=snapshot.totals[key]||0,pct=target?Math.round(actual/target*100):0;return '<div><span>'+({kcal:'热量',protein:'蛋白质',carb:'碳水',fat:'脂肪'})[key]+'</span><b>'+N(target)+'</b><em>'+(key==='kcal'?'kcal':'g')+'</em><i><strong style="width:'+Math.min(100,pct)+'%"></strong></i><small>餐单 '+N(actual)+' · '+pct+'%</small></div>';}).join('')+'</div><p><b>活动安排</b> '+e(activityText(profile.activity))+'</p></section>'+
   '<section class="m39-report-meals"><header><h2>今日午餐与晚餐</h2><b>合计 '+N(snapshot.totals.kcal)+' kcal</b></header>'+snapshot.meals.map(meal=>'<article><header><h3>'+meal.title+'</h3><b>'+N(meal.total.kcal)+' kcal</b></header><div>'+meal.items.map(item=>'<div class="m39-report-food">'+(item.image?'<img src="'+e(window.__offlineAsset(item.image))+'" alt="">':'')+'<span><b>'+e(item.name)+'</b><small>'+N(item.grams)+'g</small></span><em>'+N(item.kcal)+' kcal</em></div>').join('')+'</div></article>').join('')+'</section>'+
   '<section class="m39-report-effect"><h2>预期效果</h2><div><span><b>'+Math.round(calc.actualDeficit||0)+'</b> kcal<small>每日缺口</small></span><span><b>'+N((calc.actualDeficit||0)*7/7700*2)+'</b> 斤<small>7天约减脂</small></span><span><b>'+N((calc.actualDeficit||0)*30/7700*2)+'</b> 斤<small>30天约减脂</small></span></div>'+(input.mode==='customized'?'<p>按当前节奏预计于 '+e(calc.estimatedDate)+' 接近目标体重。</p>':'')+'</section>'+
   '<footer><b>渡鸦管家 · 轻食计划</b><p>预期效果按当前方案估算，实际受训练、睡眠及执行情况影响。数据仅供一般健康饮食和体型管理参考，不替代医生、营养师或专业诊疗建议。</p></footer></article>'+(readonly?'':'');
 }
 SCREENS.planReport39={title:'完整报告',noTab:true,navStyle:{bg:'#f4f8ef',ink:'#162117'},render(){
  const snapshot=reportForCurrent();
  return '<div class="m39-report-page">'+reportHTML(snapshot)+'<div class="m39-report-actions"><button class="m39-primary" data-act="p39-report-download">保存到相册</button><button class="m39-outline" data-act="p39-report-back">返回择食页</button><button class="m39-text-action" data-act="p39-report-disclaimer">查看数据说明与免责声明</button></div></div>';
 }};
 r3Act('p39-view-plan',()=>go('planResult39'));
 r3Act('p39-full-report',()=>{reportId='current';reportOrigin=state.route==='track'?'track':'planResult39';go('planReport39',{replace:true});});
 r3Act('p39-report-back',()=>{reportId='current';go('menu',{replace:true,root:true,tab:'menu'});});
 r3Act('p39-report-disclaimer',()=>sheet({title:'数据说明与免责声明',body:'<div class="m39-disclaimer"><p>方案依据你当前填写的身高、体重、年龄、活动水平和目标，结合后台餐盘配置自动计算。</p><p>营养值按食材每100克基准及实际克重换算，可能因品牌、生熟状态和烹饪用油产生差异。</p><p>本方案仅供一般健康饮食和体重管理参考，不替代医生、营养师或专业诊疗建议。如处于孕期、哺乳期、慢性病治疗期或存在进食障碍，请先咨询专业人员。</p></div>',dismissible:true}));

 function canvasBlob(canvas){return new Promise(resolve=>canvas.toBlob(resolve,'image/png'))}
 async function downloadReport(){
  const snapshot=reportForCurrent();if(!snapshot)return;
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  canvas.width=900;canvas.height=1900;
  ctx.fillStyle='#edf7f5';ctx.fillRect(0,0,900,1900);
  ctx.fillStyle='#fff';ctx.fillRect(35,35,830,1830);
  ctx.fillStyle='#153f35';ctx.font='bold 40px Microsoft YaHei,Arial';ctx.fillText('今日饮食计划',70,105);
  ctx.font='22px Microsoft YaHei,Arial';ctx.fillStyle='#687b73';ctx.fillText(snapshot.date+'  ·  目标 '+snapshot.goal,70,145);
  const p=snapshot.profile||{},input=snapshot.input||{},calc=snapshot.calculation||{};
  ctx.fillStyle='#344c43';ctx.font='22px Microsoft YaHei,Arial';
  ctx.fillText(p.gender+' · '+N(p.height)+'cm · '+N(p.weight)+'kg · '+(p.age||'—')+'岁',70,190);
  if(input.mode==='customized')ctx.fillText('目标体重 '+N(input.targetWeight)+'kg · 达成日期 '+input.targetDate,70,225);
  ctx.fillStyle='#f6fbfa';ctx.strokeStyle='#dfece8';ctx.fillRect(65,260,770,190);ctx.strokeRect(65,260,770,190);
  ctx.fillStyle='#163f35';ctx.font='bold 26px Microsoft YaHei,Arial';ctx.fillText('今日目标',90,305);
  const metrics=[['热量',snapshot.target.kcal,'kcal'],['蛋白质',snapshot.target.grams.protein,'g'],['碳水',snapshot.target.grams.carb,'g'],['脂肪',snapshot.target.grams.fat,'g']];
  metrics.forEach((item,i)=>{const x=90+i*185;ctx.fillStyle='#73847d';ctx.font='18px Microsoft YaHei,Arial';ctx.fillText(item[0],x,350);ctx.fillStyle='#173f35';ctx.font='bold 28px Microsoft YaHei,Arial';ctx.fillText(String(N(item[1])),x,390);ctx.font='16px Microsoft YaHei,Arial';ctx.fillText(item[2],x,415);});
  let y=500;ctx.fillStyle='#163f35';ctx.font='bold 28px Microsoft YaHei,Arial';ctx.fillText('午餐与晚餐',70,y);y+=45;
  for(const meal of snapshot.meals){
   ctx.fillStyle='#f7faf8';ctx.strokeStyle='#e2ece8';ctx.fillRect(65,y-28,770,55+meal.items.length*45);ctx.strokeRect(65,y-28,770,55+meal.items.length*45);
   ctx.fillStyle='#173f35';ctx.font='bold 23px Microsoft YaHei,Arial';ctx.fillText(meal.title,90,y+8);ctx.textAlign='right';ctx.fillText(N(meal.total.kcal)+' kcal',810,y+8);ctx.textAlign='left';y+=48;
   for(const item of meal.items){ctx.fillStyle='#52645c';ctx.font='19px Microsoft YaHei,Arial';ctx.fillText(item.name+'  '+N(item.grams)+'g',95,y);ctx.textAlign='right';ctx.fillText(N(item.kcal)+' kcal',800,y);ctx.textAlign='left';y+=45;}
   y+=35;
  }
  ctx.fillStyle='#163f35';ctx.font='bold 26px Microsoft YaHei,Arial';ctx.fillText('预期效果',70,y+20);y+=60;ctx.font='20px Microsoft YaHei,Arial';ctx.fillStyle='#586d63';ctx.fillText('每日缺口 '+Math.round(calc.actualDeficit||0)+' kcal · 7天约 '+N((calc.actualDeficit||0)*7/7700*2)+' 斤 · 30天约 '+N((calc.actualDeficit||0)*30/7700*2)+' 斤',70,y);
  ctx.fillStyle='#8a9992';ctx.font='16px Microsoft YaHei,Arial';const note='预期效果按当前方案估算，实际受训练、睡眠及执行情况影响。数据仅供一般健康饮食和体型管理参考，不替代医生、营养师或专业诊疗建议。';ctx.fillText(note.slice(0,55),70,1780);ctx.fillText(note.slice(55),70,1808);
  const blob=await canvasBlob(canvas);if(!blob)throw Error('报告图片生成失败');
  const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='渡鸦管家-今日饮食计划-'+snapshot.date+'.png';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);toast('报告图片已生成');
 }
 r3Act('p39-report-download',()=>safeAsync(downloadReport)());

 SCREENS.planHistory39={title:'历史方案',noTab:true,navStyle:{bg:'#f2f8f7',ink:'#17473b'},render(){
  const history=P.read(user()).history||[];
  return '<div class="m39-history-page"><header class="m39-flow-head"><small>PLAN HISTORY</small><h1>历史方案</h1><p>每次生成的报告都会保留为只读快照。</p></header>'+(history.length?'<div class="m39-history-list">'+history.map(item=>'<button data-act="p39-history-open" data-id="'+e(item.id)+'"><span><b>'+e(item.date+' · '+item.goal)+'</b><small>'+e(typeTitle(item.mode))+' · '+N(item.target.kcal)+' kcal</small></span><em>'+e(item.generatedAt?new Date(item.generatedAt).toLocaleString('zh-CN'):'')+' ›</em></button>').join('')+'</div>':'<div class="m39-empty-plan"><h2>暂无历史方案</h2><p>生成第一份方案后会显示在这里。</p></div>')+'</div>';
 }};
 r3Act('p39-history',()=>go('planHistory39'));
 r3Act('p39-history-open',node=>{reportId=node.dataset.id;reportOrigin='planHistory39';go('planReport39',{replace:true});});

 const baseTrack=SCREENS.track.render;
 SCREENS.track.render=function(){
  const box=document.createElement('div');box.innerHTML=baseTrack.apply(this,arguments);
  const card=box.querySelector('.track-goal'),selected=P.read(user());
  if(selected.mode==='basic'){card?.remove();return box.innerHTML;}
  if(!card)return box.innerHTML;
  const heading=card.querySelector('.goal-heading');
  const current=selected.current;
  if(heading){
   heading.outerHTML=current?'<div class="goal-heading m39-track-title">'+e(current.goal)+'</div>':'<div class="goal-heading m39-track-title">待设置目标</div>';
   card.querySelector('.m39-track-title').insertAdjacentHTML('afterend',current
    ?'<div class="m39-track-plan"><p>当前进阶方案 · '+e(typeTitle(current.mode))+' · '+N(current.target.kcal)+' kcal</p><div><button data-act="p39-edit">修改方案</button><button class="primary" data-act="p39-full-report">查看报告</button></div></div>'
    :'<div class="m39-track-plan"><div><button class="primary" data-act="m39-target-open">设置目标</button></div></div>');
  }
  return box.innerHTML;
 };
 const nav=navMarkup;navMarkup=function(){const box=document.createElement('div');box.innerHTML=nav();const chip=box.querySelector('.nav-goal');if(chip&&user()){const selected=P.read(user());chip.innerHTML=e(modeTitle(selected.mode))+'⌄';chip.setAttribute('aria-label','切换基础版或进阶版');}return box.innerHTML;};

 r3Act('r3-setup-submit',async()=>{if(saving)return;saving=true;try{await r3.cmd('PROFILE_COMPLETE',r3UI.setup);r3UI.setup=null;r3SaveDraft();openMode(true);}finally{saving=false;}});
 const loginMounted=SCREENS.login.mounted;
 SCREENS.login.mounted=function(){loginMounted.call(this);$('#login-wechat').onclick=r3Safe(async()=>{if(!$('#login-tick').classList.contains('on'))return toast('请先阅读并同意协议');await r3.ready;r3Apply();if(!r3Me().onboarded)go('onboarding',{root:true,tab:'home'});else if(P.read(r3Me()).pending)openMode(true);else go('home',{root:true,tab:'home'});});};
 const previousBack=ACTIONS.back;
 ACTIONS.back=node=>{
  if(state.route==='planTarget39'){backFromTarget();return;}
  if(state.route==='planMode39'){if(modeDraft?.onboarding)return;go('menu',{replace:true,tab:'menu'});return;}
  if(state.route==='planReport39'){reportId='current';go(reportOrigin,{replace:true,tab:reportOrigin==='track'?'track':'menu'});return;}
  if(state.route==='planHistory39'){go('menu',{replace:true,root:true,tab:'menu'});return;}
  if(state.route==='planResult39'){go('menu',{replace:true,root:true,tab:'menu'});return;}
  return previousBack(node);
 };
 window.R39PlanUI={open:openMode,openManual:()=>openTarget('manual'),generate:generatePlan,current:plan,reportForCurrent,get draft(){return customDraft;},get manualFlow(){return state.route==='planTarget39'&&targetChoice==='manual';},get manualTarget(){return manualDraft;}};
})();
