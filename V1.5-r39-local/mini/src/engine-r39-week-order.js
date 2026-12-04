// Local checkout for self-operated weekly meals.
(()=>{
 const P=window.__DUYA_LOCAL_ENGINE.Store.prototype,prior=P.run,issue=P.issue;
 const kind='self39',label='自营定制';
 const times={lunch:['11:00前送达','11:30前送达','12:00前送达','12:30前送达'],dinner:['17:30前送达','18:00前送达','18:30前送达','19:00前送达']};
 const requireValue=(ok,message)=>{if(!ok)throw Error(message);};
 const copy=value=>JSON.parse(JSON.stringify(value));
 const cents=value=>Math.round(value*100);
 const catalog=data=>data.selfPackages39||[];
 function migrate(data){
  if(Object.hasOwn(data,'selfPackages39'))return false;
  data.selfPackages39=[['trial','试餐套餐',2,19.9],['trial7','7天体验套餐',20,299],['trial14','14天进阶套餐',40,549],['manage28','28天管理套餐',80,999],['lowSalt','低钠轻盈套餐',28,369]].map(([id,name,total,price])=>({id:kind+'-'+id,name,total,price,status:'启用',type:kind}));
  return true;
 }
 function earliest(now){
  const local=new Date(Number(now)+8*3600000),days=local.getUTCHours()*60+local.getUTCMinutes()<1050?1:2;
  return new Date(local.getTime()+days*86400000).toISOString().slice(0,10);
 }
 const names={lunch:'午餐',dinner:'晚餐'};
 const weekdays=['周日','周一','周二','周三','周四','周五','周六'];
 const addressText=a=>a?[a.region,a.street,a.door].filter(Boolean).join(''):'';
 function deliveryConfig(owner,id,now){
  const delivery=owner?.delivery,plan=delivery?.plans.find(p=>String(p.id)===String(id));
  if(!plan)return null;
  const book=delivery.addresses||[],meals={};
  for(const [key,title] of Object.entries(names)){
   if(!plan.meals?.includes(title))continue;
   const time=plan[key+'Time']||plan.time,addressId=plan[key+'AddressId'];
   const address=addressId!=null?book.find(a=>String(a.id)===String(addressId)):
    book.find(a=>addressText(a)===plan.addressText&&plan.addressText);
   // Older plans could store a complete address directly in the plan.
   const legacy=addressId==null&&plan.addressText&&plan.contact&&/^1\d{10}$/.test(plan.phone||'')?
    {name:plan.contact,phone:plan.phone,street:plan.addressText}:null;
   const resolved=address||legacy;
   if(!times[key].includes(time)||!addressText(resolved)||!resolved.name||!resolved.phone)return null;
   meals[key]={time,address:copy(resolved)};
  }
  if(!Object.keys(meals).length||!['工作日配送','每日配送','自定义配送'].includes(plan.rule))return null;
  const days=window.R39PlanMode.weekDates(now).filter(d=>d.date>=earliest(now)&&(
   plan.rule==='每日配送'||(plan.rule==='工作日配送'?d.weekday:plan.customDays?.includes(weekdays[d.dayOfWeek])))).map(day=>day.date);
  return {id:plan.id,name:plan.name,rule:plan.rule,meals,days};
 }
 const deliveryRows=(config,start)=>config?.days.includes(start)?config.days.filter(day=>day>=start).flatMap(date=>Object.entries(config.meals).map(([meal,item])=>({date,meal,...item}))):[];
 const signature=config=>JSON.stringify([config.id,config.name,config.rule,config.meals]);
 const canReplace=(order,date,now)=>order?.status==='进行中'&&date>=earliest(now);
 function replacementOptions(data,order,row,plateId,group){
  const slot=row?.menu?.plates?.find(p=>p.id===plateId)?.slots?.[group];
  if(!slot)return [];
  const {taboos=[],tabooText=''}=order.recipeRestrictions39||{};
  return window.R39Recipes.candidates(data,row.meal,plateId,group).filter(food=>food.id!==slot.foodId&&!window.R39PlanMode.forbidden(food,taboos,tabooText));
 }
 function couponReason(wallet,pkg,now){
  const day=new Date(Number(now)+8*3600000).toISOString().slice(0,10);
  if(wallet?.selfPackage39!==true||wallet.status!=='可用')return '优惠券不适用或不可用';
  if(wallet.start>day||wallet.expire<day)return '优惠券不在有效期内';
  if(Number(wallet.threshold)>pkg.price)return '未满使用门槛';
  return '';
 }
 function credits(owner,pkg,now){
  return window.R36MealRules.availableCredits(owner,kind,pkg.id,now).sort((a,b)=>String(a.expiresAt).localeCompare(String(b.expiresAt))||a.id.localeCompare(b.id));
 }
 function quote(owner,pkg,now,couponId,gifts){
  const wallet=couponId?(owner.wallet||[]).find(w=>w.id===couponId):null;
  if(couponId){const reason=couponReason(wallet,pkg,now);requireValue(!reason,reason);}
  const eligible=credits(owner,pkg,now),available=eligible.reduce((sum,c)=>sum+Number(c.remaining),0);
  requireValue(Number.isInteger(gifts)&&gifts>=0&&gifts<=available,'赠餐份数超过当前可用额度');
  const discount=wallet?Math.min(cents(wallet.amount),cents(pkg.price)-1):0;
  return {wallet,eligible,available,discount:discount/100,price:(cents(pkg.price)-discount)/100};
 }
 P.issue=function(owner,templateId,key,source){
  const existing=owner.wallet.some(w=>w.key===key);
  const wallet=issue.call(this,owner,templateId,key,source);
  if(!existing)wallet.selfPackage39=this.data.templates.find(t=>t.id===templateId)?.selfPackage39===true;
  return wallet;
 };
 P.run=function(type,uid,p={}){
  if(type==='ADMIN_SELF39_PACKAGE'){
   requireValue(uid==='admin','没有套餐管理权限');
   migrate(this.data);
   const rows=catalog(this.data),old=p.id?rows.find(row=>row.id===p.id):null,name=String(p.name||'').trim(),total=Number(p.total),price=Number(p.price);
   requireValue(!p.id||old,'套餐不存在');
   requireValue(name&&Number.isInteger(total)&&total>0&&Number.isFinite(price)&&cents(price)>0,'请填写套餐名称、正整数餐数及有效价格');
   const record={id:old?.id||kind+'-'+this.now()+'-'+Math.random().toString(36).slice(2,7),type:kind,name,total,price:cents(price)/100,status:p.status==='停用'?'停用':'启用'};
   if(old)Object.assign(old,record);else rows.push(record);
   return record;
  }
  if(type==='SELF39_PAY'){
   requireValue(uid!=='admin'&&typeof p.token==='string'&&/^[A-Za-z0-9_-]{1,99}$/.test(p.token),'结算编号无效');
   const owner=this.user(uid),existing=owner.orders.find(o=>o.orderType===kind&&o.checkoutToken===p.token);
   if(existing)return existing;
   requireValue(!this.data.users.some(u=>u.orders.some(o=>o.id==='self-order-'+p.token)),'结算编号已被使用');
   const now=this.now(),pkg=catalog(this.data).find(row=>row.id===p.packageId&&row.status==='启用');
   requireValue(pkg,'自营套餐已停用，请重新选择');
   const plan=window.R39PlanMode.read(owner);
   requireValue(plan.mode==='advanced'&&plan.current?.id===p.planId,'当前方案已变更，请重新选择');
   const config=deliveryConfig(owner,p.deliveryPlanId,now);
   requireValue(config&&config.days.includes(p.start),'配送计划已失效或已跨过配送截止时间，请重新选择');
   requireValue(signature(config)===p.deliverySignature,'配送计划已变更，请重新确认');
   const expectedRows=deliveryRows(config,p.start);
   requireValue(JSON.stringify(expectedRows.map(({date,meal})=>[date,meal]))===JSON.stringify(p.rows?.map(({date,meal})=>[date,meal])),'配送日期已变更，请重新确认');
   const data={...this.data,now};
   const rows=expectedRows.map(row=>{
    const menu=window.R39PlanMode.weekMeal(data,owner,row.meal,row.date);
    requireValue(menu,'食材配置已变更，请重新确认食谱');
    return {...row,menu};
   });
   const gifts=Number(p.gifts??0),q=quote(owner,pkg,now,p.couponId,gifts);
   requireValue(p.expectedPrice===q.price&&p.expectedMeals===pkg.total+gifts,'套餐金额或餐数已更新，请重新确认');
   const id='self-order-'+p.token,paidAt=new Date(now).toISOString(),total=pkg.total+gifts,scheduled=rows.slice(0,total),uses=[];
   let left=gifts;
   for(const credit of q.eligible){
    if(!left)break;
    const count=Math.min(left,credit.remaining);
    credit.remaining-=count;
    left-=count;
    uses.push({creditId:credit.id,count,rewardId:credit.rewardId||null});
   }
   if(q.wallet)Object.assign(q.wallet,{status:'已使用',orderId:id,usedAt:paidAt});
   window.R36MealRules.syncMealBalance(owner,now);
   const order={id,checkoutToken:p.token,orderType:kind,userId:uid,newShop:true,brandId:null,brand:label,packageId:pkg.id,pkg:pkg.name,total,remaining:total,used:0,scheduledCount:scheduled.length,unallocatedMeals:total-scheduled.length,originalPrice:pkg.price,discount:q.discount,price:q.price,couponId:q.wallet?.id||null,couponIds:q.wallet?[q.wallet.id]:[],giftMeals:gifts,mealUses:uses,mealCreditIds:uses.flatMap(x=>Array(x.count).fill(x.creditId)),r36MealApplied:true,status:'进行中',paidAt,time:paidAt,startDate:scheduled[0].date,endDate:scheduled.at(-1).date,addressSnapshot:copy(scheduled[0].address),deliveryPlan39:{id:config.id,name:config.name,rule:config.rule},recipeRestrictions39:copy({taboos:plan.current.input?.taboos||[],tabooText:plan.current.input?.tabooText||''}),weekRecipe39:copy(rows),weeklyDeliveries39:copy(scheduled)};
   owner.orders.unshift(order);
   return order;
  }
  if(type==='SELF39_REPLACE'){
   requireValue(uid!=='admin','没有修改此配送的权限');
   const owner=this.user(uid),order=owner.orders.find(o=>o.orderType===kind&&o.id===p.orderId);
   const row=order?.weeklyDeliveries39.find(r=>r.date===p.date&&r.meal===p.meal);
   requireValue(row&&canReplace(order,row.date,this.now()),'此餐已过修改截止时间或订单已退款');
   const plate=row.menu.plates.find(item=>item.id===p.plateId),slot=plate?.slots?.[p.group];
   requireValue(slot&&slot.foodId===p.previousFoodId,'餐盘已变更，请重新打开');
   const food=replacementOptions(this.data,order,row,p.plateId,p.group).find(item=>item.id===p.foodId);
   requireValue(food,'该食材已不可替换，请重新选择');
   plate.slots[p.group]=window.R39Recipes.foodSnapshot(food,slot.grams);
   Object.assign(plate,window.R39Recipes.plateStats(plate));
   Object.assign(row.menu,window.R39PlanMode.mealItems(row.menu.plates));
   return row;
  }
  const refund=type==='REFUND'?this.data.users.find(u=>u.orders.some(o=>o.id===p.orderId&&o.orderType===kind&&o.status!=='已退款')):null;
  const result=prior.call(this,type,uid,p);
  if(refund){
   const order=refund.orders.find(o=>o.id===p.orderId),today=new Date(this.now()+8*3600000).toISOString().slice(0,10);
   order.refundedAt=new Date(this.now()).toISOString();
   for(const use of order.mealUses||[]){
    const credit=refund.mealCredits.find(c=>c.id===use.creditId);
    if(credit&&(!credit.expiresAt||credit.expiresAt>=today))credit.remaining=Math.min(credit.total,credit.remaining+use.count);
   }
   window.R36MealRules.syncMealBalance(refund,this.now());
  }
  if(type==='RESET')migrate(this.data);
  return result;
 };
 window.R39WeekOrder={kind,label,times,catalog,migrate,earliest,couponReason,credits,quote,deliveryConfig,deliveryRows,signature,canReplace,replacementOptions};
})();
