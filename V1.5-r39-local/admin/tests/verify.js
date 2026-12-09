const fs=require('fs');
const path=require('path');
const os=require('os');
const vm=require('vm');
const assert=require('assert/strict');

function loadPlaywright(){
 try{return require('playwright');}
 catch(error){
  const base=path.join(os.homedir(),'AppData','Local','OpenAI','Codex','runtimes','cua_node');
  for(const folder of fs.existsSync(base)?fs.readdirSync(base):[]){
   const candidate=path.join(base,folder,'bin','node_modules','playwright');
   if(fs.existsSync(candidate))return require(candidate);
  }
  throw error;
 }
}

const root=path.resolve(__dirname,'..');
const artifact='file:///'+path.join(root,'dist','渡鸦管家-后台.html').replaceAll('\\','/');
const checks=[];
const check=(name,value)=>{assert.ok(value,name);checks.push(name);};
const navigate=async(page,route)=>{await page.evaluate(target=>__g8Core.navigate(target),route);await page.waitForTimeout(150);};
const setNativeSelect=async(page,locator,value)=>{await locator.evaluate((node,next)=>{node.value=next;node.dispatchEvent(new Event('change',{bubbles:true}));},value);await page.waitForTimeout(150);};
const manifest=JSON.parse(fs.readFileSync(path.join(root,'build-manifest.json'),'utf8'));
const used=new Set(manifest.sourceFiles.map(item=>item.path));
const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?walk(path.join(dir,entry.name)):[path.join(dir,entry.name)]);
const files=walk(root).map(file=>path.relative(root,file).replaceAll('\\','/'));
const managed=files.filter(file=>!/^(dist\/|tests\/|README\.md$|build-manifest\.json$)/.test(file));
check('目录内文件全部被构建引用',managed.every(file=>used.has(file)));
const hashes=managed.map(file=>require('crypto').createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex'));
check('目录内无完全重复文件',new Set(hashes).size===hashes.length);

function packedInitial(){
 const context={window:{},TextEncoder,TextDecoder};
 vm.createContext(context);
 vm.runInContext(fs.readFileSync(path.join(root,'src','storage-r37.js'),'utf8'),context);
 const data=JSON.parse(fs.readFileSync(path.join(root,'data','initial-state.json'),'utf8'));
 return context.window.R37Storage.encode(data);
}

(async()=>{
 const {chromium}=loadPlaywright();
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 const errors=[],requests=[];
 try{
  const context=await browser.newContext({viewport:{width:1384,height:820}});
  await context.setOffline(true);
  await context.addInitScript(value=>localStorage.setItem('duya-local-r38-data',value),packedInitial());
  const page=await context.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  page.on('request',request=>{if(/^https?:/.test(request.url()))requests.push(request.url());});
  await page.goto(artifact);
  try{await page.waitForFunction(()=>window.R3?.state&&window.R38Admin);}
  catch(error){console.error(JSON.stringify({errors,body:(await page.locator('body').innerText()).slice(0,1200)}));throw error;}
  check('后台独立文件加载',await page.evaluate(()=>__DUYA_LOCAL__.key==='duya-local-r39-data'));
  check('迁移生成r39数据',await page.evaluate(()=>Boolean(localStorage.getItem('duya-local-r39-data'))));
  check('r38原缓存保留',await page.evaluate(()=>Boolean(localStorage.getItem('duya-local-r38-data'))));
  check('r38作为迁移来源',await page.evaluate(()=>__DUYA_LOCAL__.storageHealth().bootstrapSource==='r38'));

  await page.locator('#login-account').fill('admin');
  await page.locator('#login-password').fill('Raven@2026');
  await page.locator('#login-submit').click();
  await page.waitForSelector('.nav-label');
  await navigate(page,'foods');
  const foodSections=await page.locator('.r39-food-section-tab').evaluateAll(nodes=>nodes.map(node=>({text:node.innerText.replace(/\s+/g,' ').trim(),active:node.classList.contains('active')})));
  check('食物库最终渲染显示审核入口',foodSections.length===2&&foodSections[0].text.startsWith('食物库')&&foodSections[1].text.startsWith('自定义食物审核')&&foodSections.filter(item=>item.active).length===1);
  check('食物库表格显示来源列',await page.locator('#workspace thead th').filter({hasText:'来源'}).count()===1);
  check('既有食物来源归一为后台-admin',await page.locator('#workspace tbody tr td:nth-child(3)').evaluateAll(nodes=>nodes.length>0&&nodes.every(node=>/^后台-/.test(node.textContent.trim()))));
  await page.locator('[data-action="r39-food-section"][data-section="audit"]').click();
  await page.waitForTimeout(120);
  const auditSurface=await page.evaluate(()=>({
   active:[...document.querySelectorAll('.r39-food-section-tab.active')].map(node=>node.innerText.replace(/\s+/g,' ').trim()),
   headers:[...document.querySelectorAll('[data-r39-food-view="audit"] thead th')].map(node=>node.textContent.trim()),
   rows:document.querySelectorAll('[data-r39-food-view="audit"] tbody tr').length,
   pending:document.querySelectorAll('[data-r39-food-view="audit"] [data-action="r3-audit"][data-valid="yes"]').length,
   filters:[...document.querySelectorAll('.r39-food-audit-filter')].map(node=>({text:node.innerText.replace(/\s+/g,' ').trim(),active:node.classList.contains('active')})),
   statePending:window.R3.state.foodSubmissions.filter(item=>item.status==='待审核').length
  }));
  check('自定义食物审核进入独立审核视图',auditSurface.active.length===1&&auditSurface.active[0].startsWith('自定义食物审核')&&auditSurface.rows>0);
  check('审核表格展示提交人、每100克营养和分类',auditSurface.headers.includes('提交用户')&&auditSurface.headers.includes('每100克营养')&&auditSurface.headers.includes('分类')&&!auditSurface.headers.includes('公共分类')&&auditSurface.pending>0);
  check('审核筛选默认未审核',auditSurface.filters.length===4&&auditSurface.filters.filter(item=>item.active).length===1&&auditSurface.filters.find(item=>item.active)?.text.startsWith('未审核')&&auditSurface.rows===auditSurface.statePending);
  check('未审核记录分类列为短横线',await page.locator('[data-r39-food-view="audit"] tbody tr td:nth-child(5)').evaluateAll(cells=>cells.length>0&&cells.every(cell=>cell.textContent.trim()==='-')));
  await page.locator('[data-action="r39-food-audit-filter"][data-filter="all"]').click();
  await page.waitForTimeout(100);
  check('审核筛选全部显示所有提交',await page.locator('[data-r39-food-view="audit"] tbody tr').count()===await page.evaluate(()=>window.R3.state.foodSubmissions.length));
  await page.locator('[data-action="r39-food-audit-filter"][data-filter="approved"]').click();
  await page.waitForTimeout(100);
  check('已审核已通过筛选只显示通过记录',await page.locator('[data-r39-food-view="audit"] tbody tr').evaluateAll(rows=>rows.length>0&&rows.every(row=>row.cells[5]?.textContent.includes('已通过'))));
  await page.locator('[data-action="r39-food-audit-filter"][data-filter="rejected"]').click();
  await page.waitForTimeout(100);
  check('已审核未通过筛选只显示驳回记录',await page.locator('[data-r39-food-view="audit"] tbody tr').evaluateAll(rows=>rows.length>0&&rows.every(row=>row.cells[5]?.textContent.includes('已驳回'))));
  check('未通过记录分类列为短横线',await page.locator('[data-r39-food-view="audit"] tbody tr td:nth-child(5)').evaluateAll(cells=>cells.length>0&&cells.every(cell=>cell.textContent.trim()==='-')));
  await page.locator('[data-r39-food-view="audit"] [data-action="r3-audit-detail"]').first().click();
  await page.waitForSelector('[data-r39-audit-detail]');
  const rejectedDetail=await page.locator('[data-r39-audit-detail]').innerText();
  check('未通过详情显示审核人和审核时间',rejectedDetail.includes('审核人')&&rejectedDetail.includes('审核时间'));
  await page.locator('#modal-root button.button.primary[data-action="close-modal"]').click();
  await page.locator('[data-action="r39-food-audit-filter"][data-filter="pending"]').click();
  await page.waitForTimeout(100);
  const approvalTarget=await page.locator('[data-r39-food-view="audit"] [data-action="r3-audit"][data-valid="yes"]').first().evaluate(node=>{
   const id=node.dataset.id,submission=window.R3.state.foodSubmissions.find(item=>item.id===id),snapshot=submission.snapshot||{};
   return {id,name:submission.name,submitter:submission.submitterName,expectedKcal:window.R39FoodAudit.per100(snapshot,'kcal'),foods:window.R3.state.foods.length};
  });
  const editedName='r39审核修改后食物-'+approvalTarget.id;
  await page.locator('[data-action="r39-food-audit-edit"][data-id="'+approvalTarget.id+'"]').click();
  await page.waitForSelector('#r39-food-audit-edit-form');
  check('未审核自定义食物可打开修改表单',await page.locator('#r39-food-audit-edit-form').count()===1&&await page.locator('#r39-food-audit-edit-form [name="foodKcal"]').count()===1&&await page.locator('#r39-food-audit-edit-form [name="foodFiber"]').count()===1);
  await page.locator('#r39-food-audit-edit-form [name="foodName"]').fill(editedName);
  await page.locator('#r39-food-audit-edit-form [name="foodKcal"]').fill('88.8');
  await page.locator('#r39-food-audit-edit-form [name="foodCarb"]').fill('12.3');
  await page.locator('#r39-food-audit-edit-form [name="foodProtein"]').fill('7.6');
  await page.locator('#r39-food-audit-edit-form [name="foodFat"]').fill('2.4');
  await page.locator('#r39-food-audit-edit-form [name="foodFiber"]').fill('1.8');
  await page.locator('[data-action="r39-food-audit-edit-save"]').click();
  await page.waitForSelector('.g6-confirm');
  await page.locator('.g6-confirm [data-g6-confirm]').click();
  await page.waitForFunction(({id,name})=>window.R3.state.foodSubmissions.find(item=>item.id===id)?.name===name,{id:approvalTarget.id,name:editedName});
  const editedSubmission=await page.evaluate(id=>{const item=window.R3.state.foodSubmissions.find(submission=>submission.id===id);return {name:item.name,status:item.status,kcal:window.R39FoodAudit.per100(item.snapshot,'kcal'),carb:window.R39FoodAudit.per100(item.snapshot,'carb'),protein:window.R39FoodAudit.per100(item.snapshot,'protein'),fat:window.R39FoodAudit.per100(item.snapshot,'fat'),fiber:window.R39FoodAudit.per100(item.snapshot,'fiber')};},approvalTarget.id);
  check('审核前修改保存名称和每100克营养',editedSubmission.name===editedName&&editedSubmission.status==='待审核'&&editedSubmission.kcal===88.8&&editedSubmission.carb===12.3&&editedSubmission.protein===7.6&&editedSubmission.fat===2.4&&editedSubmission.fiber===1.8);
  approvalTarget.name=editedName;
  approvalTarget.expectedKcal=88.8;
  await page.locator('[data-r39-food-view="audit"] [data-action="r3-audit"][data-valid="yes"][data-id="'+approvalTarget.id+'"]').click();
  await page.waitForSelector('#r3-audit-form');
  check('审核通过表单使用明确的yes契约',await page.locator('#r3-audit-form').getAttribute('data-valid')==='yes');
  await page.locator('#r3-audit-form select[name="auditCategory"]').selectOption({label:'蔬菜'});
  await page.locator('[data-action="r3-audit-confirm"]').click();
  await page.waitForSelector('.g6-confirm');
  await page.locator('.g6-confirm [data-g6-confirm]').click();
  await page.waitForFunction(id=>window.R3.state.foodSubmissions.find(item=>item.id===id)?.status==='已通过',approvalTarget.id);
  const approvedFood=await page.evaluate(({id,name,submitter,expectedKcal,foods})=>{
   const submission=window.R3.state.foodSubmissions.find(item=>item.id===id),food=window.R3.state.foods.find(item=>item.id===submission?.foodId);
   return {status:submission?.status,reviewedBy:submission?.reviewedBy,categoryName:submission?.categoryName,foodCount:window.R3.state.foods.length,beforeFoods:foods,name,food,sourceExpected:'小程序-'+submitter,expectedKcal};
  },approvalTarget);
  check('审核通过后新增一条公共食物',approvedFood.status==='已通过'&&approvedFood.foodCount===approvedFood.beforeFoods+1&&approvedFood.food?.name===approvedFood.name);
  check('审核通过使用后台选择的公共分类',approvedFood.categoryName==='蔬菜'&&approvedFood.food?.cat==='蔬菜');
  check('审核通过按每100克保存并写入用户来源',approvedFood.food?.kcal===approvedFood.expectedKcal&&approvedFood.food?.source===approvedFood.sourceExpected&&approvedFood.reviewedBy==='admin');
  await page.locator('[data-action="r39-food-audit-filter"][data-filter="approved"]').click();
  await page.waitForTimeout(100);
  const approvedAuditRow=page.locator('[data-r39-food-view="audit"] tbody tr').filter({hasText:approvalTarget.name});
  check('已通过记录分类以标签显示',await approvedAuditRow.locator('.r39-food-category-tag').count()===1&&await approvedAuditRow.locator('.r39-food-category-tag').innerText()==='蔬菜');
  await approvedAuditRow.locator('[data-action="r3-audit-detail"]').click();
  await page.waitForSelector('[data-r39-audit-detail]');
  const approvedDetail=await page.locator('[data-r39-audit-detail]').innerText();
  check('已通过详情显示审核人和审核时间',approvedDetail.includes('审核人')&&approvedDetail.includes('admin')&&approvedDetail.includes('审核时间'));
  await page.locator('#modal-root button.button.primary[data-action="close-modal"]').click();
  const auditGuards=await page.evaluate(async({approvedId,categoryId,snapshot,duplicateName})=>{
   const state=window.R3.state;
   const store=new window.__DUYA_LOCAL_ENGINE.Store({initial:state});
   store.data.foodSubmissions.push(
    {id:'FS39-DUP-GUARD',name:'  '+duplicateName.toUpperCase()+'  ',userId:'NEW',status:'待审核',snapshot:{...snapshot,id:'FS39-DUP-GUARD',name:'  '+duplicateName.toUpperCase()+'  '}},
    {id:'FS39-REJECT-GUARD',name:'r39审核驳回验证食物',userId:'NEW',status:'待审核',snapshot:{...snapshot,id:'FS39-REJECT-GUARD',name:'r39审核驳回验证食物'}}
   );
   let duplicate='',repeat='';
   try{store.run('ADMIN_AUDIT_FOOD','admin',{id:'FS39-DUP-GUARD',valid:true,categoryId,note:''});}catch(error){duplicate=error.message;}
   try{store.run('ADMIN_AUDIT_FOOD','admin',{id:approvedId,valid:true,categoryId,note:''});}catch(error){repeat=error.message;}
   const rejected=store.run('ADMIN_AUDIT_FOOD','admin',{id:'FS39-REJECT-GUARD',valid:false,categoryId:'',note:'资料不完整'});
   return {duplicate,repeat,rejectedStatus:rejected.status,publicRejected:store.data.foods.some(food=>food.name==='r39审核驳回验证食物')};
  },{approvedId:approvalTarget.id,categoryId:await page.evaluate(()=>window.R3.state.foodCategories.find(item=>item.name==='蔬菜').id),snapshot:{date:'2026-11-20',meal:'午餐',grams:200,kcal:160,carb:20,protein:10,fat:4,fiber:2,name:approvalTarget.name},duplicateName:approvalTarget.name});
  check('公共食物同名审核被大小写无关拦截',auditGuards.duplicate.includes('已存在同名食物'));
  check('已处理审核记录不能重复审核',auditGuards.repeat.includes('已完成审核'));
  check('驳回不进入公共食物库',auditGuards.rejectedStatus==='已驳回'&&!auditGuards.publicRejected);
  const adminFoodSource=await page.evaluate(async categoryId=>{
   window.R3.skipConfirm=true;
   try{
    await window.R3.cmd('ADMIN_SAVE',{entity:'food',record:{name:'r39后台来源验证食物',cat:'蔬菜',categoryId,status:'启用',kcal:48,carb:6,protein:2,fat:1,units:[['克',1],['两',50],['斤',500]],defaultUnit:'克',defaultQuantity:100,source:'伪造来源'}});
    return window.R3.state.foods.find(food=>food.name==='r39后台来源验证食物')?.source||'';
   }finally{window.R3.skipConfirm=false;}
  },await page.evaluate(()=>window.R3.state.foodCategories.find(item=>item.name==='蔬菜').id));
  check('后台新增食物来源固定为后台-admin',adminFoodSource==='后台-admin');
  const approvedSourcePreserved=await page.evaluate(async id=>{
   const current=window.R3.state.foods.find(food=>food.id===id);
   window.R3.skipConfirm=true;
   try{
    await window.R3.cmd('ADMIN_SAVE',{entity:'food',record:{...current,status:'启用',defaultQuantity:100}});
    return window.R3.state.foods.find(food=>food.id===id)?.source||'';
   }finally{window.R3.skipConfirm=false;}
  },approvedFood.food.id);
  check('编辑已通过的小程序食物保留用户来源',approvedSourcePreserved===approvedFood.sourceExpected);
  for(const width of [1384,1280,900]){
   await page.setViewportSize({width,height:820});
   check(width+'px自定义食物审核页无横向溢出',await page.locator('[data-r39-food-view="audit"]').evaluate(node=>node.scrollWidth<=node.clientWidth+1));
  }
  await page.setViewportSize({width:1384,height:820});
  const issueCheck=await page.evaluate(async()=>{
   window.R3.skipConfirm=true;
   const template=window.R3.state.templates.find(item=>item.status==='启用');
   const user=window.R3.state.users.find(item=>item.id==='PAID');
   const before=user.rewards.filter(item=>item.config?.couponId===template.id).length;
   await window.R3.cmd('ADMIN_ISSUE',{templateId:template.id,users:[user.id],note:'r39独立发券检查'},'r39-issue-check-1');
   await window.R3.cmd('ADMIN_ISSUE',{templateId:template.id,users:[user.id],note:'r39独立发券检查'},'r39-issue-check-2');
   const after=window.R3.state.users.find(item=>item.id==='PAID').rewards.filter(item=>item.config?.couponId===template.id).length;
   return {before,after,limit:template.limit};
  });
  check('r39优惠券不限领取数量',issueCheck.limit===0&&issueCheck.after===issueCheck.before+2);

  await navigate(page,'coupons');
  await page.locator('[data-group="coupons"][data-tab="templates"]').click();
  await page.locator('[data-action="r3-new"][data-entity="coupon"]').first().click();
  await page.waitForTimeout(120);
  check('优惠券表单包含自营适用范围',await page.locator('#r3-editor [name="selfPackage39"] option').allTextContents().then(values=>values.join('|')==='不适用|适用'));
  check('优惠券编辑无每人限领字段',await page.locator('#r3-editor [name="limit"],#r3-editor [name="limitMode"]').count()===0);

  await navigate(page,'invites');
  await page.locator('[data-group="invites"][data-tab="merchant"]').click();
  await page.locator('[data-action="r3-new"][data-entity="merchant"]').first().click();
  await page.waitForTimeout(120);
  check('商户邀请码显示活动时间',await page.locator('#r3-editor [name="validityMode"]').count()===1);
  check('活动时间包含长期和时段',await page.locator('#r3-editor [name="validityMode"] option').allTextContents().then(values=>values.join('|')==='长期有效|时间段'));
  await page.locator('#r3-editor button').filter({hasText:'时间段'}).click();
  check('时间段显示日期字段',await page.locator('#r3-editor [name="start"]').isVisible());
  await setNativeSelect(page,page.locator('[data-binding37-editor] [data-bind37="target"]'),'new');
  check('商户邀请奖励类型仅显示一次',await page.locator('[data-binding37-editor] [data-bind37="type"]').count()===1&&await page.locator('[data-binding37-editor] .r37f-binding-tier').count()===1);
  check('商户邀请奖励类型文案明确',await page.locator('[data-binding37-editor] .r37f-binding-tier>label').first().evaluate(node=>node.childNodes[0].textContent.trim())==='被邀请人奖励类型');
  await page.locator('[data-bind37="mode"] + .x38-options [data-value="probability"]').first().click();
  await page.waitForTimeout(120);
  check('切换概率奖励不产生重复档位',await page.locator('[data-binding37-editor] .r37f-binding-tier').count()===1&&await page.locator('[data-binding37-editor] .r37f-binding-tier>label').filter({hasText:'被邀请人奖励类型'}).count()===1);
  check('概率切档不再生成NaN',await page.locator('[data-binding37-editor] [data-bind37="probability"]').inputValue().then(value=>value!=='NaN'&&Number.isFinite(Number(value))));
  check('单档概率奖励显示至少保留一档',await page.locator('[data-binding37-editor] .r37f-tier-minimum').innerText()==='至少保留一档'&&await page.locator('[data-binding37-editor] [data-action="bind37-remove"]').count()===0);
  await page.locator('[data-binding37-editor] [data-action="bind37-add"]').click();
  await page.waitForTimeout(120);
  check('新增奖励档位只增加一条',await page.locator('[data-binding37-editor] .r37f-binding-tier').count()===2);
  await page.locator('[data-binding37-editor] [data-action="bind37-remove"]').first().click();
  await page.waitForTimeout(120);
  check('删除奖励档位立即生效',await page.locator('[data-binding37-editor] .r37f-binding-tier').count()===1&&await page.locator('[data-binding37-editor] .r37f-tier-minimum').count()===1);
  await page.locator('[data-bind37="type"] + .x38-options [data-value="custom"]').first().click();
  await page.waitForTimeout(120);
  check('自定义奖励切换后图片控件正常',await page.locator('[data-binding37-editor] .r37f-binding-tier').count()===1&&await page.locator('[data-binding37-editor] [data-bind37-image]').count()===1);
  for(const width of [1384,1280,900]){
   await page.setViewportSize({width,height:820});
   check(width+'px邀请奖励表单无横向溢出',await page.locator('[data-binding37-editor]').evaluate(node=>node.scrollWidth<=node.clientWidth+1));
  }
  await page.setViewportSize({width:1384,height:820});
  const buildSource=fs.readFileSync(path.join(root,'tools','build.js'),'utf8');
  check('后台构建不引用其他版本或小程序目录',!buildSource.includes('../V1.5-')&&!buildSource.includes("'..','mini'")&&!buildSource.includes('"../mini"'));

  await page.reload();
  await page.waitForFunction(()=>window.R3?.state&&window.R38Admin);
  await page.locator('#login-account').fill('admin');
  await page.locator('#login-password').fill('Raven@2026');
  await page.locator('#login-submit').click();
  await page.waitForSelector('.nav-label');
  await navigate(page,'invite-settings');
  check('用户邀请设置显示活动时间',await page.locator('#invite-settings-editor [name="validityMode"]').count()===1);
  check('邀请活动简介位于基础设置整行',await page.locator('#invite-settings-editor .r39-invite-intro textarea[name="inviteIntro"]').count()===1);
  const originalBindingTarget=await page.locator('[data-binding37-editor] [data-bind37="target"]').inputValue();
  await setNativeSelect(page,page.locator('[data-binding37-editor] [data-bind37="target"]'),'both');
  const userBindingState=await page.locator('[data-binding37-editor] [data-bind37-side]').evaluateAll(sections=>sections.map(section=>({side:section.dataset.bind37Side,tiers:section.querySelectorAll(':scope > .r37f-binding-tier').length,types:section.querySelectorAll('[data-bind37="type"]').length,label:section.querySelector('.r37f-binding-tier>label')?.childNodes[0]?.textContent.trim()})));
  check('用户邀请双方奖励类型各显示一次',userBindingState.length===2&&userBindingState.every(item=>item.tiers===1&&item.types===1)&&userBindingState.find(item=>item.side==='inviter')?.label==='邀请人奖励类型'&&userBindingState.find(item=>item.side==='invitee')?.label==='被邀请人奖励类型');
  await setNativeSelect(page,page.locator('[data-bind37-side="invitee"] [data-bind37="mode"]'),'probability');
  await page.locator('[data-bind37-side="invitee"] [data-action="bind37-add"]').click();
  await page.waitForTimeout(120);
  check('用户邀请只增加被邀请人档位',await page.locator('[data-bind37-side="invitee"]>.r37f-binding-tier').count()===2&&await page.locator('[data-bind37-side="inviter"]>.r37f-binding-tier').count()===1);
  await page.locator('[data-bind37-side="invitee"] [data-action="bind37-remove"]').first().click();
  await page.waitForTimeout(120);
  check('用户邀请删除档位不影响邀请人奖励',await page.locator('[data-bind37-side="invitee"]>.r37f-binding-tier').count()===1&&await page.locator('[data-bind37-side="inviter"]>.r37f-binding-tier').count()===1);
  await setNativeSelect(page,page.locator('[data-binding37-editor] [data-bind37="target"]'),originalBindingTarget);
  const intro='好友完成注册并满足活动条件后，双方按活动规则获得对应奖励。';
  await page.locator('[name="inviteIntro"]').fill(intro);
  await page.evaluate(()=>{window.R3.skipConfirm=true;});
  await page.locator('[data-action="g15-save-invite-settings"]').click();
  await page.waitForTimeout(180);
  check('邀请活动简介保存到设置',await page.evaluate(value=>window.R3.state.settings.inviteIntro===value,intro));
  check('邀请奖励保存后无重复档位',await page.evaluate(()=>{const rules=window.R3.state.settings.bindingRewards;return rules.inviter.rewards.length===1&&rules.invitee.rewards.length===1;}));

  await navigate(page,'users');
  check('用户数据使用绑定邀请码文案',await page.locator('#workspace').innerText().then(text=>text.includes('绑定邀请码')&&!text.includes('绑定商户邀请码')));
  await navigate(page,'user-growth');
  await page.locator('[data-action="a37-new"]').click();
  await page.waitForTimeout(120);
  check('用户活动人群只保留全量和指定用户',await page.locator('#activity37-form [name="audienceMode"] option').evaluateAll(nodes=>nodes.map(node=>node.value).join('|')==='all|users'));
  check('完成初始设置时隐藏多次获奖开关',await page.locator('#activity37-form [name="repeatAward"]').count()===0);
  check('移除选择具体人群按钮',await page.locator('[data-action="a37-audience"]').count()===0);
  await page.locator('#activity37-form button').filter({hasText:'指定用户'}).click();
  check('指定用户直接打开人员弹窗',await page.locator('.g16-picker-panel').count()===1);
  await page.locator('.g16-picker-panel [data-g16-audience-cancel]').last().click();
  const activityCountBefore=await page.evaluate(()=>window.R3.state.activities37.length);
  const activityImageField=page.locator('#activity37-form .a37-activity-image-field');
  check('活动编辑显示整行活动图片上传',await activityImageField.count()===1&&await activityImageField.evaluate(node=>getComputedStyle(node).gridColumn==='1 / -1'));
  await page.evaluate(()=>{window.R3.skipConfirm=true;});
  await page.locator('[data-action="a37-save"]').click();
  await page.waitForTimeout(120);
  check('新建活动未上传图片时阻止保存',await page.locator('#activity37-form').count()===1&&await page.evaluate(()=>window.R3.state.activities37.length)===activityCountBefore);
  const imageInput=page.locator('[data-a37-activity-image]');
  await imageInput.setInputFiles({name:'invalid.txt',mimeType:'text/plain',buffer:Buffer.from('not an image')});
  await page.waitForTimeout(80);
  check('活动图片拒绝不支持格式',await page.locator('.a37-activity-image-preview img').count()===0);
  await imageInput.setInputFiles({name:'too-large.png',mimeType:'image/png',buffer:Buffer.alloc(1024*1024+1,1)});
  await page.waitForTimeout(80);
  check('活动图片限制1MiB',await page.locator('.a37-activity-image-preview img').count()===0);
  const tinyPng=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64');
  await imageInput.setInputFiles({name:'activity.png',mimeType:'image/png',buffer:tinyPng});
  await page.waitForSelector('.a37-activity-image-preview img');
  check('活动图片上传后可预览',await page.locator('.a37-activity-image-preview img').evaluate(node=>node.src.startsWith('data:image/png;base64,')));
  await page.locator('#activity37-form [name="name"]').fill('r39活动图片验证');
  await page.locator('[data-action="a37-save"]').click();
  await page.waitForFunction(count=>window.R3.state.activities37.length===count+1,activityCountBefore);
  check('活动图片保存到活动数据',await page.evaluate(()=>{const item=window.R3.state.activities37.find(activity=>activity.name==='r39活动图片验证');return Boolean(item?.image?.startsWith('data:image/png;base64,'));}));
  await page.locator('[name="r37GrowthName"]').fill('r39活动图片验证');
  await page.locator('[data-action="r37-growth-find"]').click();
  await page.waitForTimeout(120);
  const newActivityRow=page.locator('.a37-table tbody tr').filter({hasText:'r39活动图片验证'});
  check('用户活动表显示独立图片列',await page.locator('.a37-table thead th').filter({hasText:'活动图片'}).count()===1&&await newActivityRow.locator('.a37-activity-thumb').evaluate(async node=>{if(!node.complete)await new Promise(resolve=>node.addEventListener('load',resolve,{once:true}));return node.src.startsWith('data:image/png;base64,')&&node.naturalWidth>0;}));
  await page.locator('[data-action="r37-growth-reset"]').click();
  await page.waitForTimeout(120);
  check('无图用户活动显示图片占位',await page.locator('.a37-table .a37-activity-noimg').count()>0);
  const legacyActivity=await page.evaluate(()=>{const item=window.R3.state.activities37.find(activity=>!activity.image);return item?{id:item.id,name:item.name,count:window.R3.state.activities37.length}:null;});
  check('存在无图历史活动用于兼容验证',Boolean(legacyActivity));
  await navigate(page,'user-growth');
  await page.locator('[data-action="a37-edit"][data-id="'+legacyActivity.id+'"]').click();
  await page.waitForSelector('#activity37-form');
  await page.locator('[data-action="a37-save"]').click();
  await page.waitForFunction(count=>window.R3.state.activities37.length===count,legacyActivity.count);
  check('无图历史活动仍可编辑保存',await page.evaluate(id=>Boolean(window.R3.state.activities37.find(activity=>activity.id===id)),legacyActivity.id));

  await navigate(page,'user-growth');
  const activityHeaders=await page.locator('.a37-table thead th').evaluateAll(nodes=>nodes.map(node=>node.innerText.trim()));
  check('用户活动表使用三项获奖统计 '+JSON.stringify(activityHeaders),activityHeaders.includes('已获奖人数')&&activityHeaders.includes('已获奖次数')&&activityHeaders.includes('限制次数')&&!activityHeaders.includes('已参与人数')&&!activityHeaders.includes('已获奖/限制人数'));
  const orderActivity=await page.evaluate(()=>{const activity=window.R3.state.activities37.find(item=>item.condition?.type==='order_count'&&item.status==='启用');return activity?{id:activity.id,name:activity.name,repeatAward:Boolean(activity.repeatAward),limit:activity.limit}:null;});
  check('存在可验证重复获奖的购餐活动',Boolean(orderActivity));
  await page.locator('[data-action="a37-edit"][data-id="'+orderActivity.id+'"]').click();
  await page.waitForSelector('#activity37-form');
  check('活动奖励方式删除概率奖励',await page.locator('#activity37-form [name="rewardMode"] option').allTextContents().then(values=>values.join('|')==='固定奖励|不发放'));
  check('非初始设置活动显示多次获奖开关',await page.locator('#activity37-form [name="repeatAward"]').count()===1&&await page.locator('#activity37-form [name="repeatAward"]').isVisible());
  check('活动表单使用获奖次数上限文案',await page.locator('#activity37-form').innerText().then(text=>text.includes('获奖次数上限')&&!text.includes('获奖人数上限')));
  await page.locator('#activity37-form [name="repeatAward"]').evaluate(node=>{node.checked=true;node.dispatchEvent(new Event('change',{bubbles:true}));});
  await setNativeSelect(page,page.locator('#activity37-form [name="limitMode"]'),'limited');
  await page.locator('#activity37-form [name="limit"]').evaluate(node=>{node.value='2';node.dispatchEvent(new Event('input',{bubbles:true}));});
  check('有限制时显示最多获奖次数输入',await page.locator('#activity37-form').innerText().then(text=>text.includes('最多获奖次数')));
  await page.evaluate(()=>{window.R3.skipConfirm=true;});
  await page.locator('[data-action="a37-save"]').click();
  await page.waitForFunction(id=>window.R3.state.activities37.find(item=>item.id===id)?.repeatAward===true,orderActivity.id);
  check('多次获奖开关与限制次数保存',await page.evaluate(id=>{const item=window.R3.state.activities37.find(activity=>activity.id===id);return item.repeatAward===true&&item.limit===2;},orderActivity.id));
  await page.evaluate(()=>{window.R3.skipConfirm=false;});
  await navigate(page,'user-growth');
  await page.locator('.a37-table [data-scope="awarded-users"]').filter({hasText:/[1-9]/}).first().click();
  await page.waitForSelector('#modal-root .modal');
  check('已获奖人数可穿透到用户明细',await page.locator('#modal-root').innerText().then(text=>text.includes('已获奖人数')));
  await page.locator('#modal-root [data-action="close-modal"]').last().click();
  await page.locator('.a37-table [data-scope="awarded-events"]').filter({hasText:/[1-9]/}).first().click();
  await page.waitForSelector('#modal-root .modal');
  check('已获奖次数可穿透到奖励事件明细',await page.locator('#modal-root').innerText().then(text=>text.includes('已获奖次数')));
  await page.locator('#modal-root [data-action="close-modal"]').last().click();

  const cycleGuard=await page.evaluate(()=>{
   const build=limit=>{
    const data=window.R37Storage.decode(localStorage.getItem('duya-local-r39-data')),owner=data.users.find(user=>user.id==='PAID'),now=Date.parse(data.now),id='A39-CYCLE-TEST-'+limit;
    data.activities37.push({id,kind:'regular',tagId:'',name:'多轮获奖验证 '+limit,status:'启用',location:'online',validityMode:'always',start:'',end:'',desc:'',intro:'',audience:{mode:'users',allUsers:false,userIds:['PAID'],merchantCodes:[],userInviteCodes:[]},condition:{type:'order_count',count:1},rewardMode:'fixed',rewards:[{type:'coupon',couponId:data.templates[0].id,probability:100}],limit,repeatAward:true,publishedAt:new Date(now-86400000).toISOString(),revision:1});
    owner.orders=[1,2,3].map(index=>({id:'CYCLE-'+limit+'-'+index,status:'进行中',paidAt:new Date(now-(4-index)*3600000).toISOString(),price:20,packageId:'trial7',brandId:data.brands[0].id}));
    const store=new window.__DUYA_LOCAL_ENGINE.Store({initial:data,now:()=>now});
    store.run('ADMIN_SETTLE_CHECKINS','admin',{});
    const activity=store.data.activities37.find(item=>item.id===id),progress=store.data.users.find(user=>user.id==='PAID').activityProgress37[id],rows=window.R39ActivityCycle.completed(store).filter(row=>row.activity.id===id);
    return {cycles:progress?.cycles?.length||0,counts:window.R39ActivityCycle.counts(store,activity),rows:rows.map(row=>row.reward?.id)};
   };
   return {unlimited:build(0),limited:build(2),legacy:window.R39ActivityCycle.normalizeRecord({condition:{type:'order_count',count:1},rewardMode:'probability',rewardAward:true,rewards:[{type:'coupon',couponId:'A',probability:30},{type:'meal',count:2,probability:70}]})};
  });
  check('一人多轮获奖生成唯一奖励事件',cycleGuard.unlimited.counts.awardedUsers===1&&cycleGuard.unlimited.counts.awardedEvents===3&&cycleGuard.unlimited.cycles===3&&new Set(cycleGuard.unlimited.rows).size===3);
  check('获奖次数上限限制总奖励事件',cycleGuard.limited.counts.awardedEvents===2&&cycleGuard.limited.cycles===2);
  check('历史概率活动按固定第一档兼容',cycleGuard.legacy.rewardMode==='fixed'&&cycleGuard.legacy.rewards.length===1&&cycleGuard.legacy.rewards[0].couponId==='A');

  await navigate(page,'activity-records');
  check('参与记录删除唯一视图Tab',await page.locator('.r37-admin-tabs button').count()===0);
  check('参与记录默认有数据',await page.locator('#workspace tbody tr').count()>0);
  check('参与记录提供活动标签Tab筛选',await page.locator('.r39-record-tag-tabs button').filter({hasText:'打卡活动'}).count()===1&&await page.locator('.r39-record-tag-tabs button').filter({hasText:'邀请活动'}).count()===1);
  await page.locator('.r39-record-tag-tabs button').filter({hasText:'打卡活动'}).click();
  await page.waitForTimeout(100);
  check('参与明细活动标签筛选生效',await page.locator('#workspace tbody tr').evaluateAll(rows=>rows.length>0&&rows.every(row=>row.innerText.includes('打卡活动'))));
  check('参与记录页面不再显示用户汇总数据入口',await page.locator('#workspace').innerText().then(text=>!text.includes('用户汇总')));

  await navigate(page,'user-growth');
  await page.evaluate(()=>window.R16.openAudiencePicker('users',[],()=>{}));
  await page.waitForSelector('.g16-picker-panel');
  const audienceHeaders=await page.locator('.g16-picker-table thead th').evaluateAll(nodes=>nodes.map(node=>node.innerText.trim()));
  check('指定用户弹窗合并用户名与用户号',audienceHeaders.includes('用户')&&!audienceHeaders.includes('用户号')&&audienceHeaders.includes('绑定邀请码/绑定邀请人'));
  await page.locator('[data-g16-merchant-code]').fill('肌动健身');
  await page.locator('[data-g18-audience-find]').click();
  await page.waitForTimeout(100);
  const merchantSearch=await page.locator('.g16-picker-table tbody tr').evaluateAll(rows=>rows.map(row=>row.innerText));
  check('指定用户可按绑定商户名称搜索',merchantSearch.some(text=>text.includes('肌动健身（成都高新店）')&&text.includes('K7HQ92MD')));
  await page.locator('[data-g16-audience-cancel]').last().click();

  await navigate(page,'invite-rewards');
  const rewardHeaderRows=await page.locator('#workspace thead tr').evaluateAll(rows=>rows.map(row=>[...row.cells].map(cell=>cell.innerText.trim())));
  check('奖励记录用户汇总采用双层表头',rewardHeaderRows.length===2&&rewardHeaderRows[1].join('|')==='总数|已使用|未使用|已过期|总数|未领取|已过期');
  const allRewardTypes=await page.evaluate(()=>[...new Set(window.G17Rewards.records().map(item=>item.type))].sort().join('|'));
  check('奖励汇总数据覆盖全部奖励类型',allRewardTypes==='coupon|custom|meal');
  const rewardNumber=page.locator('.r39-reward-summary .r38-coupon-number').filter({hasText:/[1-9]/}).first();
  const rewardScope=await rewardNumber.getAttribute('data-scope');
  await rewardNumber.click();
  await page.waitForSelector('#modal-root .modal');
  check('奖励汇总数字可穿透并保留状态筛选',await page.locator('#modal-root').innerText().then(text=>text.includes('奖励明细')||text.includes('已领取')||text.includes('未领取')));
  await page.locator('#modal-root [data-action="close-modal"]').last().click();

  for(const route of ['user-growth','activity-records','invite-rewards','checkin-users']){
   await navigate(page,route);
   for(const width of [1384,1280,900]){
    await page.setViewportSize({width,height:900});
    const filterState=await page.locator('#workspace .g6-filters label,#workspace .r37-filter-grid label,#workspace .r37-record-filters label,#workspace .r37-checkin-filters label').evaluateAll(nodes=>nodes.map(node=>{
     const select=node.querySelector('select'),options=node.querySelector('.x38-options');
     return {select:Boolean(select),nativeHidden:!select||getComputedStyle(select).display==='none',optionsVisible:!select||Boolean(options&&getComputedStyle(options).display!=='none'&&options.querySelectorAll('button').length>1),compact:!select||node.getBoundingClientRect().height<=45,fits:node.getBoundingClientRect().right<=innerWidth+1};
    }));
    check(width+'px '+route+'筛选选项单行展开为Tab',filterState.length>0&&filterState.every(item=>item.fits&&item.nativeHidden&&item.optionsVisible&&item.compact));
    const grouped=await page.locator('#workspace .g6-filters.a37-filters').evaluateAll(filters=>filters.map(filter=>{const divider=filter.querySelector('.r39-filter-divider'),plain=filter.querySelector('.r39-filter-plain-row'),tabs=filter.querySelector('.r39-filter-tab-row');return {plain:plain?[...plain.querySelectorAll(':scope>label')].length:0,tabs:tabs?[...tabs.querySelectorAll(':scope>label')].length:0,mixed:[...filter.querySelectorAll('.r33-filter-text-row>label')].length,divider:Boolean(divider),dividerHidden:divider?.hidden,border:divider?getComputedStyle(divider).borderTopStyle:null,ordered:Boolean(divider&&plain&&tabs&&plain.compareDocumentPosition(divider)&Node.DOCUMENT_POSITION_FOLLOWING&&divider.compareDocumentPosition(tabs)&Node.DOCUMENT_POSITION_FOLLOWING)}}));
    check(width+'px '+route+'输入筛选与Tab筛选分区',grouped.length>0&&grouped.every(item=>item.mixed===0&&item.plain+item.tabs>0&&item.divider&&item.ordered&&(item.tabs===0?item.dividerHidden:!item.dividerHidden&&item.border==='dashed')));
   }
  }
  await page.setViewportSize({width:1384,height:820});

  await page.reload();
  await page.waitForFunction(()=>window.R3?.state&&window.R38Admin);
  await page.locator('#login-account').fill('admin');
  await page.locator('#login-password').fill('Raven@2026');
  await page.locator('#login-submit').click();
  await page.waitForSelector('.nav-label');
  await navigate(page,'recipe39');
  await page.locator('[data-action="rr39-edit"][data-id="RI39-RICE"]').click();
  const fiber=page.locator('[data-rr-field="fiber"]');
  check('历史食材的膳食纤维可留空',await fiber.inputValue()==='');
  await fiber.fill('0');
  await page.locator('[data-action="rr39-save"]').click();
  await page.getByRole('button',{name:'确认操作',exact:true}).click();
  await page.waitForFunction(()=>R39Recipes.config(R3.state).ingredients.find(item=>item.id==='RI39-RICE').fiber===0);
  check('食材列表回显显式零值',await page.locator('.rr39-table tr').filter({hasText:'糙米饭'}).locator('td').nth(4).innerText()==='0g');
  await page.reload();
  await page.waitForFunction(()=>window.R3?.state&&window.R39Recipes);
  await page.locator('#login-account').fill('admin');
  await page.locator('#login-password').fill('Raven@2026');
  await page.locator('#login-submit').click();
  await page.waitForSelector('.nav-label');
  check('刷新保留后台纤维配置',await page.evaluate(()=>R39Recipes.config(R3.state).ingredients.find(item=>item.id==='RI39-RICE').fiber===0));
  await navigate(page,'app-rules');
  check('系统设置正常打开',await page.locator('#workspace').innerText().then(text=>text.includes('小程序规则')));
  await navigate(page,'packages');
  check('品牌与自营套餐分开管理',await page.locator('[data-action="self39-package-tab"]').count()===2);
  await page.locator('[data-action="self39-package-tab"][data-type="self"]').click();
  check('初始化五个自营套餐',await page.locator('#workspace tbody tr').count()===5);
  await page.locator('[data-action="self39-package-edit"][data-id]').first().click();
  await page.locator('#self39-editor [name="name"]').fill('自营试餐验收');
  await page.locator('[data-action="self39-package-save"]').click();
  await page.getByRole('button',{name:'确认操作',exact:true}).click();
  await page.waitForFunction(()=>R39WeekOrder.catalog(R3.state)[0].name==='自营试餐验收');
  check('自营套餐独立保存',await page.evaluate(()=>R3.state.packages.every(p=>p.name!=='自营试餐验收')));
  await navigate(page,'app-rules');
  await page.locator('[data-action="r31-app-rules-tab"][data-tab="mealReward"]').click();
  check('赠餐设置列出自营套餐',await page.locator('[data-r36-package][data-brand="self39"]').count()===5);
  check('后台无HTTP请求',requests.length===0);
  check('后台无脚本异常',errors.length===0);
 }finally{
  await browser.close();
 }
 console.log(JSON.stringify({role:'admin',passed:checks.length,errors,requests}));
})().catch(error=>{console.error(error);process.exit(1);});
