const fs=require('fs');
const path=require('path');
const os=require('os');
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
const artifact='file:///'+path.join(root,'dist','渡鸦管家-小程序.html').replaceAll('\\','/');
const checks=[];
const check=(name,value)=>{assert.ok(value,name);checks.push(name);};

(async()=>{
 const {chromium}=loadPlaywright();
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 const errors=[],requests=[];
 try{
  const context=await browser.newContext({viewport:{width:375,height:850},acceptDownloads:true});
  await context.setOffline(true);
  await context.addInitScript(()=>localStorage.setItem('duya-local-r39-mini-user','INV'));
  const page=await context.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  page.on('request',request=>{if(/^https?:/.test(request.url()))requests.push(request.url());});
  await page.goto(artifact);
  await page.waitForFunction(()=>window.R3?.state?.me&&window.R39PlanUI);
  await page.locator('#login-tick').click();
  await page.locator('#login-wechat').click();
  await page.waitForSelector('.home-page');
  await page.evaluate(()=>window.__duya.go('menu'));

  await page.locator('.nav-goal').click();
  await page.waitForSelector('.m39-mode-page');
  check('左上角进入独立计划版本页',await page.evaluate(()=>window.__duya.state.route==='planMode39'));
  check('版本页只包含基础版和进阶版',await page.locator('[data-version="basic"]').count()===1&&await page.locator('[data-version="advanced"]').count()===1&&await page.locator('[data-type]').count()===0);
  check('版本页三张插画全部加载',await page.locator('.m39-mode-page img').evaluateAll(nodes=>nodes.length===3&&nodes.every(node=>node.complete&&node.naturalWidth>0)));

  await page.locator('[data-version="basic"]').click();
  await page.locator('[data-act="m39-mode-confirm"]').click();
  await page.waitForFunction(()=>document.body.innerText.includes('Leapeer 鹿跃森'));
  check('选择基础版进入原品牌择食页',await page.evaluate(()=>R3.state.me.planMode==='basic'));
  await page.evaluate(()=>window.__duya.go('track'));
  await page.waitForSelector('.record-track');
  check('基础版隐藏我的目标',await page.locator('.track-goal').count()===0);
  await page.evaluate(()=>window.__duya.go('menu'));

  await page.locator('.nav-goal').click();
  await page.waitForSelector('.m39-mode-page');
  check('已选基础版后左上角仍进入版本页',await page.evaluate(()=>window.__duya.state.route==='planMode39'));
  await page.locator('[data-version="advanced"]').click();
  await page.locator('[data-act="m39-mode-confirm"]').click();
  await page.waitForSelector('.rp39-page');
  check('首次进阶只有目标提示',await page.locator('.rp39-empty h2').innerText()==='请先设置目标'&&await page.locator('.rp39-disc,.rp39-nutrition,.rp39-meal-tabs').count()===0);
  await page.locator('[data-act="m39-target-open"]').click();
  await page.locator('[data-act="p39-target-back"]').click();
  check('取消设置仍锁定餐盘',await page.locator('.rp39-disc').count()===0&&await page.locator('.rp39-empty').isVisible());
  await page.evaluate(()=>window.__duya.go('track',{tab:'track'}));
  check('未设目标的计划页提供设置入口',await page.locator('.track-goal').innerText().then(text=>text.includes('待设置目标')));
  await page.evaluate(()=>window.__duya.go('menu',{tab:'menu'}));
  await page.locator('[data-act="m39-target-open"]').click();
  await page.waitForSelector('.m39-target-page');
  check('目标设置四区且隐藏当前体重',await page.locator('.m39-target-card').count()===4&&!(await page.locator('.m39-target-page').innerText()).includes('当前体重'));
  const footerVisible=await page.locator('.m39-sticky-actions').evaluate(node=>{const box=node.getBoundingClientRect();return box.top>=0&&box.bottom<=innerHeight+1&&box.height>40;});
  check('减脂目标底部按钮始终可见',footerVisible&&await page.locator('[data-act="p39-generate"]').isVisible());
  check('定制化默认减脂和稳定减脂',await page.locator('.m39-goal-card.on').innerText().then(text=>text.includes('减脂'))&&await page.locator('.m39-plan-card.on').innerText().then(text=>text.includes('稳定减脂')));
  check('增肌和塑形维持锁定',await page.locator('.m39-goal-card.locked').count()===2);
  check('四个目标同排',await page.locator('.m39-goal-card').evaluateAll(cards=>cards.length===4&&new Set(cards.map(card=>card.offsetTop)).size===1));
  check('强控减脂为最后一档',await page.locator('.m39-plan-card').last().innerText().then(text=>text.includes('强控减脂')&&text.includes('1–2 个月')));
  check('目标体重日期和忌口字段存在',await page.locator('[data-p39="targetWeight"]').count()===1&&await page.locator('[data-p39="targetDate"]').count()===1&&await page.locator('[data-act="p39-taboo"]').count()===12);

  await page.locator('[data-p39="targetWeight"]').fill('50');
  await page.locator('[data-p39="targetDate"]').fill('2027-02-01');
  await page.locator('[data-goal="自定义"]').click();
  await page.locator('[data-p39-nutrition="kcal"]').fill('1500');
  await page.locator('[data-act="p39-nutrition-mode"][data-mode="grams"]').click();
  await page.locator('[data-p39-nutrition="gram-carb"]').fill('165');
  check('克重联动更新热量',await page.locator('[data-p39-nutrition="kcal"]').inputValue()!=='1500');
  await page.locator('[data-goal="减脂"]').click();
  check('切回减脂保留草稿',await page.locator('[data-p39="targetWeight"]').inputValue()==='50');
  await page.locator('[data-goal="自定义"]').click();
  check('切回自定义保留输入与录入方式',await page.locator('[data-p39-nutrition="gram-carb"]').inputValue()==='165');
  await page.locator('[data-goal="减脂"]').click();
  await page.locator('[data-act="p39-taboo"][data-tag="鸡肉"]').click();
  await page.locator('[data-p39="tabooText"]').fill('羊肉');
  check('具体忌口自动取消无',await page.evaluate(()=>!R39PlanUI.draft.taboos.includes('无')&&R39PlanUI.draft.taboos.includes('鸡肉')));
  await page.locator('[data-act="p39-generate"]').click();
  await page.waitForSelector('.m39-result-page');
  const planState=await page.evaluate(()=>{const p=R3.state.me.advancedPlan39;return {mode:p.mode,meals:p.meals.map(x=>x.meal),history:R3.state.me.advancedPlanHistory39.length,target:p.target.kcal,taboos:p.input.taboos,recipeMeals:Object.keys(R3.state.me.advancedRecipePlans39||{})};});
  check('生成后直接进入今日餐食方案',await page.evaluate(()=>window.__duya.state.route==='planResult39'));
  await page.locator('.m39-meal-card summary').first().click();
  check('展开餐食卡可见食材明细',await page.locator('.m39-meal-card[open] .m39-meal-foods').isVisible());
  await page.evaluate(()=>window.__duya.go('menu'));
  check('定制化生成午餐和晚餐方案',planState.mode==='customized'&&planState.meals.join('|')==='lunch|dinner'&&planState.recipeMeals.sort().join('|')==='dinner|lunch');
  check('方案目标与历史快照已保存',planState.target>=1200&&planState.history===1);
  check('择食只保留目标和修改入口',await page.locator('.m39-food-planbar').count()===0&&await page.locator('.rp39-toolbar-goal b').innerText()==='减脂');
  check('单盘和整餐各显示百分比',await page.locator('.rp39-meal-nutrition strong small').count()===2&&await page.locator('.rp39-plate-nutrition span').count()===6);
  const stats=await page.evaluate(()=>{
   const view=R39RecipeUI.query(),p=view.plates[0],mass=Object.values(p.slots).reduce((sum,slot)=>sum+slot.grams,0);
   return [p.total.carb/mass*100,view.total.carb/view.mass*100];
  });
  for(const [i,box] of ['.rp39-plate .rp39-nutrition','.rp39-meal > .rp39-nutrition'].entries()){
   const text= i===0?(await page.locator(box+' span').first().innerText()).split('（')[1]:await page.locator(box+' .carb strong small').first().innerText();
   check('占比与对应食材总克重一致 '+i,Math.abs(parseFloat(text)-stats[i])<.051);
  }
  check('旧纤维缺值无进度',await page.locator('.rp39-nutrition-row.fiber strong').innerText()==='—'&&await page.locator('.rp39-nutrition-row.fiber i').count()===0);
  check('餐盘类别图标和区域入口存在',await page.locator('.rp39-disc [data-act="rp39-open"] > svg').count()===6);
  const originalGrams=await page.evaluate(()=>R39RecipeUI.query().plates[0].slots.staple.grams);
  await page.locator('[data-act="rp39-open"][data-group="staple"]').first().dispatchEvent('click');
  await page.locator('[data-act="rp39-replace"][data-food="RI39-WHITE"]').click();
  await page.waitForFunction(()=>R39RecipeUI.query().plates[0].slots.staple.foodId==='RI39-WHITE');
  check('点击餐盘替换且保持份量',await page.evaluate(grams=>R39RecipeUI.query().plates[0].slots.staple.grams===grams,originalGrams));
  check('单盘无进度条，整餐仍有进度条',await page.locator('.rp39-plate-nutrition i').count()===0&&await page.locator('.rp39-meal-nutrition i').count()===2);
  await page.locator('[data-act="rp39-meal"][data-meal="dinner"]').click();
  check('晚餐独立显示两盘',await page.locator('.rp39-disc').count()===2&&await page.locator('.rp39-meal h2').innerText()==='晚餐');
  const beforePreview=await page.evaluate(()=>JSON.stringify(R3.state.me));
  await page.locator('[data-act="rp39-week-open"]').click();
  await page.waitForSelector('.rp39-week');
  check('先选配送计划且无付款前菜单',await page.locator('#rp39-week-start,.rp39-week-meal').count()===0);
  await page.locator('[data-act="rp39-week-pick"]').click();
  await page.locator('[data-act="rp39-week-plan"][data-id="shop-weekend"]').click();
  check('自定义计划默认可用周末日期',await page.locator('#rp39-week-start').evaluate(el=>el.type==='date'&&[0,6].includes(new Date(el.value+'T00:00:00Z').getUTCDay())));
  await page.locator('[data-act="rp39-week-pick"]').click();
  await page.locator('[data-act="rp39-week-plan"][data-id="shop-work"]').click();
  check('读取配送计划和两餐地址',await page.locator('.rp39-week-controls').innerText().then(text=>text.includes('世纪大道')&&text.includes('南京路')));
  check('周食谱隐藏底部导航',await page.evaluate(()=>window.__duya.state.route==='recipeWeek39')&&await page.locator('.tab-bar:visible').count()===0);
  check('选计划不写业务数据',await page.evaluate(()=>JSON.stringify(R3.state.me))===beforePreview);
  await page.locator('[data-act="rp39-week-confirm"]').click();
  check('自营套餐沿用套餐卡结构',await page.locator('article.shop-package .shop-package-head').count()>0&&await page.locator('article.shop-package .shop-package-foot button').count()>0);
  await page.locator('[data-act="rp39-week-package-more"]').first().click();
  check('自营套餐可展开详情',await page.locator('article.shop-package .shop-package-detail').count()===1);
  await page.locator('[data-act="rp39-week-coupon"]').click();
  await page.locator('[data-act="rp39-week-use-coupon"]').first().click();
  check('自营套餐显示额度不足时安排两餐',await page.locator('.rp39-pay-count').innerText().then(text=>text.includes('本次实际安排 2 餐')));
  await page.locator('[data-act="rp39-week-pay"]').click();
  check('密码弹窗用左上返回',await page.locator('.rp39-payment .sheet-head [aria-label="返回套餐"]').count()===1&&await page.locator('.rp39-payment .sheet-footer').count()===0);
  await page.locator('.rp39-payment [data-act="rp39-week-back-packages"]').click();
  await page.locator('[data-act="rp39-week-pay"]').click();
  await page.keyboard.type('123456');
  await page.waitForSelector('.rp39-paid-menu');
  check('付款后两餐各有两盘',await page.locator('.rp39-paid-menu .rp39-week-meal').count()===2&&await page.locator('.rp39-paid-menu .rp39-disc').count()===4);
  const beforeSwap=await page.evaluate(()=>R3.state.me.orders.find(o=>o.orderType==='self39'));
  const input=page.locator('[data-act="rp39-paid-slot"][data-group="staple"]').first();
  await input.dispatchEvent('click');
  await page.locator('[data-act="rp39-paid-replace"]').first().click();
  await page.waitForFunction(id=>R3.state.me.orders.find(o=>o.id===id).weeklyDeliveries39[0].menu.plates[0].slots.staple.foodId!==R3.state.me.orders.find(o=>o.id===id).weekRecipe39[0].menu.plates[0].slots.staple.foodId,beforeSwap.id);
  const afterSwap=await page.evaluate(()=>R3.state.me.orders.find(o=>o.orderType==='self39'));
  check('只更新实际配送，保留付款快照及原份量',JSON.stringify(afterSwap.weekRecipe39)===JSON.stringify(beforeSwap.weekRecipe39)&&afterSwap.weeklyDeliveries39[0].menu.plates[0].slots.staple.grams===beforeSwap.weeklyDeliveries39[0].menu.plates[0].slots.staple.grams);
  check('付款后的菜单没有成功横幅和参考值',await page.locator('.rp39-paid-menu .rp39-week-controls,.rp39-paid-plates aside').count()===0);
  const afterPayment=await page.evaluate(()=>JSON.stringify([R3.state.me.orders,R3.state.me.wallet,R3.state.me.mealCredits]));
  for(let repeat=0;repeat<2;repeat++){
   await page.locator('[data-act="rp39-week-plates-confirm"]').click();
   check('确认餐盘进入订购成功 '+repeat,await page.locator('.shop-success-hero h2').innerText()==='订购成功'&&await page.locator('.shop-result-field').filter({hasText:'已安排餐数'}).innerText().then(text=>text.includes('2 餐')));
   if(!repeat)await page.locator('[data-act="rp39-week-result-back"]').click();
  }
  check('重复确认沿用订单及权益',await page.evaluate(()=>JSON.stringify([R3.state.me.orders,R3.state.me.wallet,R3.state.me.mealCredits]))===afterPayment);
  await page.locator('[data-act="rp39-week-calendar"]').click();
  check('配送日历展示相同两餐',await page.locator('[data-act="rp39-paid-order"]').count()===2);
  await page.locator('[data-act="rp39-paid-order"]').first().click();
  check('配送日历可重开更新后菜单',await page.locator('.rp39-paid-menu .rp39-disc').count()===4);
  await page.reload();
  await page.waitForFunction(()=>R3.state?.me?.orders?.some(o=>o.orderType==='self39'));
  await page.evaluate(()=>window.__duya.go('package',{root:true,tab:'package'}));
  await page.locator('[data-act="rp39-paid-order"]').first().click();
  check('刷新后从自营订单恢复换菜结果',await page.locator('.rp39-paid-menu .rp39-disc').count()===4&&await page.evaluate(id=>R3.state.me.orders.find(o=>o.orderType==='self39').weeklyDeliveries39[0].menu.plates[0].slots.staple.foodId===id,afterSwap.weeklyDeliveries39[0].menu.plates[0].slots.staple.foodId));
  await page.evaluate(()=>window.__duya.go('menu',{root:true,tab:'menu'}));
  await page.locator('[data-act="rp39-week-open"]').click();
  await page.locator('[data-act="rp39-week-pick"]').click();
  await page.locator('[data-act="rp39-week-new-plan"]').click();
  await page.locator('#plan-name').fill('自营配送测试');
  await page.locator('[data-act="plan-address"]').first().click();
  await page.locator('[data-act="plan-address-pick"][data-id="d31-home"]').click();
  await page.locator('[data-act="plan-save"]').click();
  await page.waitForSelector('.shop-plan-picker');
  check('新建计划保存后回到周食谱选择',await page.locator('.shop-plan-picker').innerText().then(text=>text.includes('自营配送测试'))&&await page.evaluate(()=>window.__duya.state.route==='recipeWeek39'));
  await page.locator('.shop-plan-picker').locator('article').filter({hasText:'自营配送测试'}).locator('[data-act="rp39-week-plan"]').click();
  check('新建计划可选择开始日期',await page.locator('#rp39-week-start').inputValue().then(Boolean));
  await page.evaluate(()=>window.__duya.go('menu',{root:true,tab:'menu'}));
  await page.locator('[data-act="rp39-meal"][data-meal="lunch"]').click();
  await page.evaluate(()=>window.__duya.go('track',{tab:'track'}));
  check('当前进阶方案位于我的目标卡',await page.locator('.track-goal .m39-track-plan').innerText().then(text=>text.includes('定制化')&&text.includes('查看报告')));
  await page.locator('.track-goal [data-act="p39-full-report"]').click();
  await page.waitForSelector('.m39-report-sheet');
  await page.locator('#nav [data-act="back"]').click();
  await page.waitForSelector('.track-goal');
  check('完整报告返回计划页',await page.evaluate(()=>window.__duya.state.route==='track'));
  await page.locator('.track-goal [data-act="p39-edit"]').click();
  await page.waitForSelector('.m39-target-page');
  check('修改方案回填目标体重与日期',await page.locator('[data-p39="targetWeight"]').inputValue().then(value=>value==='50')&&await page.locator('[data-p39="targetDate"]').inputValue().then(value=>value==='2027-02-01'));
  await page.locator('[data-act="p39-generate"]').click();
  await page.waitForSelector('.m39-result-page');
  check('重新生成保留历史快照',await page.evaluate(()=>R3.state.me.advancedPlanHistory39.length===2));

  await page.locator('[data-act="p39-full-report"]').click();
  await page.waitForSelector('.m39-report-sheet');
  check('方案页报告入口跳转完整报告',await page.evaluate(()=>window.__duya.state.route==='planReport39'));
  check('完整报告包含午餐晚餐与预期效果',await page.locator('.m39-report-sheet').innerText().then(text=>text.includes('午餐')&&text.includes('晚餐')&&text.includes('预期效果')&&!text.includes('早餐')&&!text.includes('训练后加餐')));
  const downloadPromise=page.waitForEvent('download');
  await page.locator('[data-act="p39-report-download"]').click();
  const download=await downloadPromise;
  check('完整报告可下载PNG',download.suggestedFilename().endsWith('.png'));
  await page.locator('[data-act="p39-report-back"]').click();
  await page.waitForSelector('.rp39-page');
  check('报告返回旧餐盘择食页',await page.evaluate(()=>window.__duya.state.route==='menu'));
  await page.evaluate(()=>window.__duya.go('planResult39'));
  await page.locator('[data-act="p39-history"]').click();
  await page.locator('[data-act="p39-history-open"]').last().click();
  await page.waitForSelector('.m39-report-sheet');
  check('历史报告按选中的旧快照显示',await page.locator('.m39-report-sheet').getAttribute('data-report-id')===await page.evaluate(()=>R3.state.me.advancedPlanHistory39[1].id));
  await page.locator('[data-act="p39-report-back"]').click();
  await page.evaluate(()=>window.__duya.go('planResult39'));
  const dietDraftBefore=await page.evaluate(()=>JSON.stringify(R38DietUI.batch().rows));
  await page.locator('[data-act="p39-start"]').click();
  await page.waitForSelector('.rp39-page');
  check('开始执行直达择食且保留待选',await page.evaluate(()=>window.__duya.state.route==='menu'&&JSON.stringify(R38DietUI.batch().rows))===dietDraftBefore);
  await page.evaluate(()=>window.__duya.go('menu',{root:true}));

  await page.locator('.nav-goal').click();
  await page.waitForSelector('.m39-mode-page');
  check('已选进阶版后左上角仍进入版本页',await page.evaluate(()=>window.__duya.state.route==='planMode39'));
  await page.locator('[data-version="advanced"]').click();
  await page.locator('[data-act="m39-mode-confirm"]').click();
  await page.waitForSelector('.rp39-page');
  await page.locator('.rp39-toolbar-goal [data-act="p39-edit"]').click();
  await page.locator('[data-goal="自定义"]').click();
  await page.locator('[data-p39-nutrition="kcal"]').fill('1500');
  await page.locator('[data-act="p39-generate"]').click();
  await page.waitForSelector('.m39-result-page');
  check('自定义营养数值可生成并进入方案页',await page.evaluate(()=>R3.state.me.advancedPlan39.mode==='manual'&&R3.state.me.advancedPlan39.meals.length===2&&window.__duya.state.route==='planResult39'));
  await page.locator('[data-act="p39-edit"]').click();
  await page.waitForSelector('.m39-target-page');
  await page.locator('[data-p39-nutrition="kcal"]').fill('1000');
  await page.locator('[data-act="p39-generate"]').dispatchEvent('click');
  await page.waitForSelector('.m39-safety');
  check('未通过安全校验时原方案不变',await page.evaluate(()=>R3.state.me.advancedPlan39.target.kcal===1500));
  check('低于阈值弹出安全提示',await page.locator('.m39-safety').innerText().then(text=>text.includes('1200')&&text.includes('基础代谢')));
  check('安全提示提供基础版和修改按钮',await page.locator('[data-act="p39-safe-base"]').count()===1&&await page.locator('[data-act="p39-safe-edit"]').count()===1);
  await page.locator('[data-act="p39-safe-edit"]').click();
  check('安全提示去修改保留目标值',await page.locator('[data-p39-nutrition="kcal"]').inputValue().then(value=>Number(value)===1000));
  await page.locator('[data-act="p39-generate"]').dispatchEvent('click');
  await page.waitForSelector('.m39-safety');
  await page.locator('[data-act="p39-safe-base"]').click();
  await page.waitForFunction(()=>document.body.innerText.includes('Leapeer 鹿跃森'));
  check('安全提示切换基础版成功',await page.evaluate(()=>R3.state.me.planMode==='basic'));
  await page.locator('.nav-goal').click();
  await page.locator('[data-version="advanced"]').click();
  await page.locator('[data-act="m39-mode-confirm"]').click();
  await page.waitForSelector('.rp39-disc');
  check('切回进阶恢复已有自定义餐盘',await page.locator('.rp39-toolbar-goal b').innerText()==='自定义');

  for(const width of [320,375,430,495,1096]){
   await page.setViewportSize({width,height:850});
   await page.evaluate(()=>{R3.state.me.planMode='advanced';R3.state.me.advancedPlanType='customized';R39PlanUI.open();});
   await page.waitForSelector('.m39-mode-page');
   check(width+'px版本页无横向溢出',await page.locator('.m39-mode-page').evaluate(node=>node.scrollWidth<=node.clientWidth+1));
   await page.evaluate(()=>window.__duya.go('planTarget39'));
   await page.waitForSelector('.m39-target-page');
   check(width+'px减脂目标页无横向溢出',await page.locator('.m39-target-page').evaluate(node=>node.scrollWidth<=node.clientWidth+1));
   check(width+'px四张目标卡等宽正方形',await page.locator('.m39-goal-card').evaluateAll(cards=>{
    const boxes=cards.map(c=>c.getBoundingClientRect());
    return boxes.length===4&&boxes.every(b=>Math.abs(b.width-b.height)<1&&Math.abs(b.y-boxes[0].y)<1&&Math.abs(b.width-boxes[0].width)<1);
   }));
   await page.locator('[data-goal="减脂"]').click();
   const fixed=await page.locator('.m39-target-page').evaluate(node=>{
    const footer=node.querySelector('footer'),scroll=node.querySelector('.m39-target-scroll'),stage=document.querySelector('#stage');
    const before=footer.getBoundingClientRect().bottom;
    scroll.scrollTop=scroll.scrollHeight;
    return scroll.scrollTop>0&&Math.abs(before-footer.getBoundingClientRect().bottom)<1&&Math.abs(before-stage.getBoundingClientRect().bottom)<2
     &&node.querySelector('[data-p39="tabooText"]').getBoundingClientRect().bottom<=footer.getBoundingClientRect().top;
   });
   check(width+'px操作栏固定且可滚到末字段',fixed);
   await page.evaluate(()=>window.__duya.go('menu'));
   await page.waitForSelector('.rp39-page');
   check(width+'px进阶餐盘页无横向溢出',await page.locator('.rp39-page').evaluate(node=>node.scrollWidth<=node.clientWidth+1));
   check(width+'px餐次和目标同行',await page.locator('.rp39-meal-toolbar').evaluate(node=>{
    const goal=node.querySelector('.rp39-toolbar-goal b').getBoundingClientRect(),edit=node.querySelector('.rp39-toolbar-goal button').getBoundingClientRect();
    const tabs=[...node.querySelectorAll('[role="tab"]')].map(tab=>tab.getBoundingClientRect());
    return tabs.every(tab=>tab.width>=64&&tab.right<goal.left)&&edit.left>=goal.right&&goal.top<edit.bottom&&goal.bottom>edit.top;
   }));
   await page.locator('[data-act="rp39-week-open"]').click();
   check(width+'px周食谱无横向溢出且可滚动',await page.locator('.rp39-week').evaluate(node=>{
    const stage=document.querySelector('#stage'),footer=node.querySelector('footer');return node.scrollWidth<=node.clientWidth+1&&Math.abs(stage.getBoundingClientRect().bottom-footer.getBoundingClientRect().bottom)<2;
   }));
   await page.locator('[data-act="rp39-week-pick"]').click();
   await page.locator('[data-act="rp39-week-plan"][data-id="shop-work"]').click();
   const detail=page.locator('.rp39-week-controls .rp39-delivery-fields dd span').first();
   check(width+'px长地址自动换行',await detail.evaluate(node=>{
    const original=node.textContent;
    const short=node.getBoundingClientRect().height;
    node.textContent='北京市朝阳区配送地址'.repeat(18);
    const wrapped=node.getBoundingClientRect().height>short&&node.scrollWidth<=node.clientWidth+1;
    node.textContent=original;
    return wrapped;
   }));
   await page.locator('#nav [data-act="back"]').click();
   await page.evaluate(()=>window.__duya.go('recipeWeekSuccess39'));
   check(width+'px已购双餐盘并排',await page.locator('.rp39-paid-plates').first().evaluate(node=>{
    const [a,b]=[...node.children].map(c=>c.getBoundingClientRect());
    return Math.abs(a.top-b.top)<1&&b.left>a.right&&node.scrollWidth<=node.clientWidth+1;
   }));
   await page.evaluate(()=>window.__duya.go('planResult39'));
   await page.waitForSelector('.m39-result-page');
   check(width+'px方案页仅保留营养标题',await page.locator('.m39-progress-card header').innerText()==='今日营养情况'&&await page.locator('.m39-result-actions [data-act="p39-report-disclaimer"]').count()===0);
   await page.locator('.m39-meal-card summary').first().click();
   const overflowing=await page.locator('.m39-result-page').evaluate(node=>{
    if(node.scrollWidth<=node.clientWidth+1)return [];
    return [...node.querySelectorAll('*')].filter(el=>el.getBoundingClientRect().right>node.getBoundingClientRect().right+1).map(el=>[el.tagName,el.className,el.getBoundingClientRect().width,getComputedStyle(el).boxSizing]);
   });
   check(width+'px今日餐食方案无横向溢出 '+JSON.stringify(overflowing),overflowing.length===0);
   await page.locator('[data-act="p39-full-report"]').click();
   await page.waitForSelector('.m39-report-sheet');
   check(width+'px完整报告页无横向溢出',await page.locator('.m39-report-page').evaluate(node=>node.scrollWidth<=node.clientWidth+1));
  }
  await page.evaluate(()=>window.__duya.go('brandDetail'));
  await page.locator('[data-act="v3-buy"]').first().click();
  check('基础版套餐使用共享卡片',await page.locator('article.shop-package .shop-package-head').count()>0);
  await page.locator('[data-act="v3-package-confirm"]').click();
  await page.keyboard.type('123456');
  await page.waitForSelector('.shop-plan-picker');
  check('基础版配送弹窗仍显示计划详情及操作',await page.locator('.shop-plan-picker .shop-plan-head,.shop-plan-picker .shop-plan-buttons').count()>1);
  await page.locator('[data-act="v3-plan-confirm"][data-id="shop-work"]').click();
  await page.locator('[data-act="v3-date-open"]').click();
  const basicDate=page.locator('[data-act="v3-date-pick"]:enabled').first();
  if(!await basicDate.count())await page.locator('[data-act="v3-date-month"][data-step="1"]').click();
  await basicDate.click();
  await page.locator('[data-act="v3-date-confirm"]').click();
  await page.locator('[data-act="v3-start-confirm"]').click();
  await page.waitForSelector('.shop-success-hero');
  check('基础版付款绑定后仍进入订购成功',await page.locator('.shop-success-hero h2').innerText()==='订购成功'&&await page.locator('.shop-result-actions [data-route="package"]').count()===1);
  check('进阶计划专项无脚本异常',errors.length===0);
  check('进阶计划专项无HTTP请求',requests.length===0);
 }finally{
  await browser.close();
 }
 console.log(JSON.stringify({role:'mini-plan39',passed:checks.length,errors,requests}));
})().catch(error=>{console.error(error);process.exit(1);});
