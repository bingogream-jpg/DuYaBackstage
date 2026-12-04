// r39 private custom foods stay visible to their creator regardless of audit status.
(()=>{
 const per100=(snapshot,key)=>snapshot?.[key]==null||!(Number(snapshot.grams)>0)?null:Math.round(Number(snapshot[key])/Number(snapshot.grams)*1000)/10;
 function sync(){
  const me=r3Me();if(!me||typeof V15_FOODS==='undefined')return;
  for(let index=V15_FOODS.length-1;index>=0;index--)if(String(V15_FOODS[index].id||'').startsWith('PRIVATE39:'))V15_FOODS.splice(index,1);
  const publicNames=new Set(r3.state.foods.filter(food=>food.status==='启用').map(food=>String(food.name||'').trim().toLocaleLowerCase()));
  const seen=new Set();
  const rows=(r3.state.foodSubmissions||[]).filter(item=>item.userId===me.id&&item.snapshot).sort((a,b)=>String(b.submittedAt||b.snapshot?.date||'').localeCompare(String(a.submittedAt||a.snapshot?.date||'')));
  for(const submission of rows){
   const name=String(submission.name||submission.snapshot?.name||'').trim(),key=name.toLocaleLowerCase();
   if(!name||seen.has(key)||publicNames.has(key))continue;
   seen.add(key);
   const snapshot=submission.snapshot||{},food={id:'PRIVATE39:'+submission.id,name,cat:'主食',status:'启用',source:'小程序-'+me.name,private39:true,submissionId:submission.id,units:[['克',1],['两',50],['斤',500]],defaultUnit:'克',defaultQuantity:100,nutritionBasis:'100g',measureType:'solid',barcode:''};
   for(const nutrient of ['kcal','carb','protein','fat','fiber','na','k','ca','fe','zn'])food[nutrient]=per100(snapshot,nutrient);
   V15_FOODS.push(food);
  }
 }
 window.R3?.on(sync);
 window.R3?.ready?.then(sync).catch(()=>{});
 const privateFoods=()=>V15_FOODS.filter(food=>String(food.id||'').startsWith('PRIVATE39:'));
 window.R39FoodAuditMini={sync,per100,privateFoods};
})();
