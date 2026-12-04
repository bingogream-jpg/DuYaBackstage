// r39 custom-food audit, provenance and idempotent source migration.
(()=>{
 const E=window.__DUYA_LOCAL_ENGINE,prior=E.Store.prototype.run;
 const nutrients=['kcal','carb','protein','fat','fiber','na','k','ca','fe','zn'];
 const copy=value=>JSON.parse(JSON.stringify(value));
 const norm=value=>String(value||'').trim().toLocaleLowerCase();
 const userOf=(data,id)=>(data.users||[]).find(user=>user.id===id);
 const userName=(data,id)=>userOf(data,id)?.name||id||'用户';
 const categoryOf=(data,id)=>(data.foodCategories||[]).find(category=>category.id===id);
 const reviewedAt=time=>new Date(time).toISOString();
 const submissionTime=(data,submission)=>submission.snapshot?.date?new Date(submission.snapshot.date+'T12:00:00+08:00').toISOString():new Date(data.now??Date.now()).toISOString();
 const per100=(snapshot,key)=>snapshot?.[key]==null||!(Number(snapshot.grams)>0)?null:Math.round(Number(snapshot[key])/Number(snapshot.grams)*1000)/10;

 function migrate(data){
  if(!data||Number(data.r39FoodAuditMigration?.version)>=1)return false;
  for(const food of data.foods||[]){
   const source=String(food.source||'').trim();
   if(/^(后台-|小程序-)/.test(source))continue;
   food.legacySource=food.legacySource||source||'未记录';
   if(source==='用户审核'){
    const submission=(data.foodSubmissions||[]).find(item=>item.status==='已通过'&&norm(item.name)===norm(food.name));
    food.source='小程序-'+(submission?.submitterName||userName(data,submission?.userId));
    if(submission){submission.foodId=submission.foodId||food.id;submission.categoryId=submission.categoryId||food.categoryId||'';submission.categoryName=submission.categoryName||food.cat||'';}
   }else food.source='后台-admin';
  }
  for(const submission of data.foodSubmissions||[]){
   submission.submitterName=submission.submitterName||userName(data,submission.userId);
   submission.submittedAt=submission.submittedAt||submissionTime(data,submission);
   const food=(data.foods||[]).find(item=>norm(item.name)===norm(submission.name));
   if(submission.status==='已通过'){
    submission.foodId=submission.foodId||food?.id||'';
    submission.categoryId=submission.categoryId||food?.categoryId||'';
    submission.categoryName=submission.categoryName||food?.cat||'';
    if(!food&&submission.foodId){const linked=(data.foods||[]).find(item=>item.id===submission.foodId);submission.categoryId=linked?.categoryId||'';submission.categoryName=linked?.cat||'';}
   }
   if(submission.status!=='待审核'&&!submission.reviewedAt)submission.reviewedAt=submission.submittedAt;
   if(submission.status!=='待审核'&&!submission.reviewedBy)submission.reviewedBy='admin';
  }
  data.r39FoodAuditMigration={version:1,at:new Date(data.now??Date.now()).toISOString(),sources:['后台-admin','小程序-用户名称']};
  return true;
 }

 function backendRecord(record,existing){
  const next={...record};
  if(existing?.source&&/^(后台-|小程序-)/.test(existing.source))next.source=existing.source;
  else next.source='后台-admin';
  return next;
 }

 function updateSubmission(data,payload,user){
  if(user!=='admin')throw Error('仅后台管理员可修改自定义食物');
  const submission=(data.foodSubmissions||[]).find(item=>item.id===payload.id);
  if(!submission)throw Error('自定义食物提交记录不存在');
  if(submission.status!=='待审核')throw Error('已审核记录不能修改');
  const snapshot=submission.snapshot||{},grams=Number(snapshot.grams),name=String(payload.name||'').trim();
  if(!name)throw Error('请填写食物名称');
  if(!(grams>0))throw Error('提交食物重量无效');
  const duplicate=(data.foods||[]).find(food=>norm(food.name)===norm(name));
  if(duplicate)throw Error('公共食物库已存在同名食物，请修改名称');
  const values={};
  for(const key of ['kcal','carb','protein','fat']){
   const value=Number(payload.nutrition?.[key]);
   if(payload.nutrition?.[key]===''||payload.nutrition?.[key]==null||!Number.isFinite(value)||value<0)throw Error('热量、碳水、蛋白质和脂肪必须为非负数字');
   values[key]=Math.round(value*grams)/100;
  }
  const fiberValue=payload.nutrition?.fiber;
  if(fiberValue===''||fiberValue==null)values.fiber=null;
  else{
   const value=Number(fiberValue);
   if(!Number.isFinite(value)||value<0)throw Error('膳食纤维必须为非负数字');
   values.fiber=Math.round(value*grams)/100;
  }
  submission.name=name;
  submission.kcal=values.kcal;
  submission.updatedAt=new Date(data.now??Date.now()).toISOString();
  submission.snapshot={...snapshot,...values,name};
  return copy(submission);
 }

 function audit(data,payload,user){
  if(user!=='admin')throw Error('仅后台管理员可审核自定义食物');
  const submission=(data.foodSubmissions||[]).find(item=>item.id===payload.id);
  if(!submission)throw Error('自定义食物提交记录不存在');
  if(submission.status!=='待审核')throw Error('该食物已完成审核，不能重复处理');
  const now=new Date(data.now??Date.now()).toISOString();
  if(!payload.valid){
   submission.status='已驳回';
   submission.reviewedAt=now;
   submission.reviewedBy='admin';
   submission.reviewNote=String(payload.note||'').trim();
   submission.foodId='';
   return copy(submission);
  }
  const category=categoryOf(data,payload.categoryId)||(data.foodCategories||[]).find(item=>item.name===payload.categoryId);
  if(!category)throw Error('请选择公共食物分类');
  const duplicate=(data.foods||[]).find(food=>norm(food.name)===norm(submission.name));
  if(duplicate)throw Error('公共食物库已存在同名食物，请修改名称或驳回');
  const snapshot=submission.snapshot||{};
  if(!(Number(snapshot.grams)>0))throw Error('提交食物重量无效');
  const owner=userOf(data,submission.userId),submitter=submission.submitterName||owner?.name||submission.userId;
  const section={id:'F'+new Date(data.now??Date.now()).getTime()+Math.random().toString(36).slice(2,5),name:submission.name,cat:category.name,categoryId:category.id,status:'启用',source:'小程序-'+submitter,sourceOwnerId:owner?.id||submission.userId||'',sourceOwnerName:submitter,barcode:'',nutritionBasis:'100g',measureType:'solid',units:[['克',1],['两',50],['斤',500]],defaultUnit:'克',defaultQuantity:100};
  for(const key of nutrients)section[key]=per100(snapshot,key);
  section.fiber=per100(snapshot,'fiber');
  data.foods.push(section);
  submission.status='已通过';
  submission.reviewedAt=now;
  submission.reviewedBy='admin';
  submission.reviewNote=String(payload.note||'').trim();
  submission.categoryId=category.id;
  submission.categoryName=category.name;
  submission.foodId=section.id;
  return {submission:copy(submission),food:copy(section)};
 }

 E.Store.prototype.run=function(type,user,payload={}){
  if(type==='FOOD_AUDIT_MIGRATE39')return {migrated:migrate(this.data)};
  if(type==='ADMIN_FOOD_SUBMISSION_UPDATE')return updateSubmission(this.data,payload,user);
  if(type==='ADMIN_AUDIT_FOOD')return audit(this.data,payload,user);
  if(type==='DIET_ADD'){
   let next={...payload};
   let existing=null;
   if(payload.submissionId){
    existing=(this.data.foodSubmissions||[]).find(item=>item.id===payload.submissionId&&item.userId===user);
    if(!existing)throw Error('自定义食物不存在');
   }
   if(payload.custom&&Number(payload.grams)>0){
    const grams=Number(payload.grams),normalized={...next};
    for(const key of ['kcal','carb','protein','fat'])if(payload[key]!=null&&payload[key]!=='')normalized[key]=Math.round(Number(payload[key])/grams*1000)/10;
    next=normalized;
    if(!existing)existing=(this.data.foodSubmissions||[]).find(item=>item.userId===user&&norm(item.name)===norm(payload.name));
   }
   if(existing){
    const snapshot=existing.snapshot||{};
    next={...next,foodId:null,name:existing.name,submissionId:existing.id};
    for(const key of ['kcal','carb','protein','fat'])next[key]=per100(snapshot,key);
   }
   const result=prior.call(this,type,user,next);
   if(result){
    if(existing){this.data.foodSubmissions=(this.data.foodSubmissions||[]).filter(item=>item.id!==result.id||item===existing);result.sourceSubmissionId=existing.id;}
    else if(next.custom){
     const created=(this.data.foodSubmissions||[]).find(item=>item.id===result.id);
     if(created){created.submitterName=userName(this.data,user);created.submittedAt=new Date(this.now()).toISOString();created.snapshot=copy(result);result.sourceSubmissionId=created.id;}
    }
   }
   return result;
  }
  let next=payload;
  if(type==='ADMIN_SAVE'&&payload.entity==='food'){
   const existing=(this.data.foods||[]).find(food=>food.id===payload.record?.id);
   next={...payload,record:backendRecord(payload.record||{},existing)};
  }
  if(type==='ADMIN_IMPORT_FOODS'){
   const ids=new Set((this.data.foods||[]).map(food=>food.id));
   const result=prior.call(this,type,user,payload);
   for(const food of this.data.foods||[])if(!ids.has(food.id)){food.legacySource=food.source||'批量导入';food.source='后台-admin';}
   return result;
  }
  const result=prior.call(this,type,user,next);
  if(type==='ADMIN_MENU'){
   const menu=(this.data.menu||[]).find(item=>item.id===payload.id);
   const food=(this.data.foods||[]).find(item=>norm(item.name)===norm(menu?.name));
   if(food){food.legacySource=food.legacySource||food.source||'品牌菜单';food.source='后台-admin';}
  }
  return result;
 };

 window.R39FoodAudit={migrate,audit,updateSubmission,per100,nutrients};
 if(typeof setTimeout==='function')setTimeout(()=>{
  if(window.R3?.ready)window.R3.ready.then(()=>window.R3.cmd('FOOD_AUDIT_MIGRATE39')).catch(()=>{});
 },0);
})();
