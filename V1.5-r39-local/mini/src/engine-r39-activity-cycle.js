// r39 activity award cycles: repeat a fixed reward after each completed round.
(()=>{
 const E=window.__DUYA_LOCAL_ENGINE,A=window.R37Activities;
 if(!E||!A)return;
 const P=E.Store.prototype,copy=value=>JSON.parse(JSON.stringify(value)),ms=value=>Date.parse(value)||0;
 const baseRun=P.run,baseMigrate=A.migrate,baseQuery=A.query,baseSave=A.save,baseSettle=A.settle;
 const relevant=new Set(['CHECKIN','LOGIN','INVITE_BIND','PROFILE_COMPLETE','SURVEY_SUBMIT','BIND','PAY','ONBOARD','SAVE_PROFILE','REFUND','ADMIN_SETTLE_CHECKINS']);
 const rewardOf=(owner,key)=>key?(owner.rewards||[]).find(item=>item.id===key)||null:null;

 function normalizeRecord(record={}){
  const next=copy(record);
  if(next.rewardMode==='probability'){
   next.rewardMode='fixed';
   next.rewards=next.rewards?.length?[{...next.rewards[0],probability:100}]:[];
  }
  next.repeatAward=next.rewardMode==='none'||next.condition?.type==='profile_complete'?false:Boolean(next.repeatAward);
  next.limit=Number(next.limit||0);
  return next;
 }

 function cyclesOf(progress){
  if(!progress)return [];
  if(Array.isArray(progress.cycles)&&progress.cycles.length)return progress.cycles;
  if(!progress.completedAt)return [];
  return [{index:1,completedAt:progress.completedAt,value:progress.value||0,rewardEventKey:progress.rewardEventKey||null,awardedAt:progress.awardedAt||null,reason:progress.reason||'',evidence:copy(progress.evidence||null)}];
 }

 function syncTop(progress){
  const cycles=progress?.cycles||[],last=cycles.at(-1);
  if(!last)return;
  Object.assign(progress,{
   completedAt:last.completedAt,
   value:last.value,
   evidence:copy(last.evidence||null),
   rewardEventKey:last.rewardEventKey||null,
   awardedAt:last.awardedAt||null,
   reason:last.reason||''
  });
 }

 function migrate(data){
  if(!data||Number(data.r39ActivityAwardCycleMigration?.version)>=1)return false;
  for(const activity of data.activities37||[]){
   activity.repeatAward=activity.condition?.type==='profile_complete'?false:Boolean(activity.repeatAward);
  }
  for(const owner of data.users||[]){
   owner.activityProgress37=owner.activityProgress37||{};
   for(const progress of Object.values(owner.activityProgress37)){
    if(!progress||typeof progress!=='object')continue;
    progress.cycles=cyclesOf(progress);
    syncTop(progress);
   }
  }
  data.r39ActivityAwardCycleMigration={version:1,at:new Date(data.now??Date.now()).toISOString(),limitUnit:'award-event'};
  return true;
 }

 function counts(store,activity){
  const users=store.data.users||[];
  let completed=0,awardedUsers=0,awardedEvents=0,ongoing=0;
  for(const owner of users){
   const progress=owner.activityProgress37?.[activity.id],cycles=cyclesOf(progress);
   if(cycles.length)completed++;
   const awards=cycles.filter(cycle=>rewardOf(owner,cycle.rewardEventKey));
   if(awards.length){
    awardedUsers++;
    awardedEvents+=awards.length;
   }
   if(!cycles.length&&A.eligible(store,activity,owner)&&activity.location!=='offline'&&A.evaluate(store,activity,owner).value>0)ongoing++;
  }
  if(Number(activity.limit)>0&&awardedEvents>=Number(activity.limit))ongoing=0;
  return {completed,awarded:awardedUsers,awardedUsers,awardedEvents,ongoing,total:users.filter(owner=>A.eligible(store,activity,owner)).length};
 }

 function completed(store){
  const rows=[];
  for(const activity of store.data.activities37||[])for(const owner of store.data.users||[]){
   const progress=owner.activityProgress37?.[activity.id],cycles=cyclesOf(progress);
   for(const cycle of cycles){
    const reward=rewardOf(owner,cycle.rewardEventKey);
    rows.push({
     id:activity.id+'|'+owner.id+'|'+(cycle.index||1),
     cycleIndex:cycle.index||1,
     activity:{...activity,activityType:activity.kind,typeName:activity.kind==='checkin'?'打卡活动':activity.kind==='invite'?'邀请活动':'用户活动'},
     user:owner,stageId:'',stage:A.label(A.effective(activity,owner)),completedAt:cycle.completedAt,
     reward,rewardName:reward?.name||'未获奖',
     rewardStatus:reward?window.R36Rewards.label(reward,store.data,store.now()):activity.rewardMode==='none'?'不发放':'未获奖',
     reason:cycle.reason||'',evidenceSnapshot:cycle.evidence,
     evidence:cycle.evidence?.entries?.map(item=>item.label+' '+item.at).join('\n')||'历史快照保留，不补造依据',
     awarded:Boolean(reward)
    });
   }
  }
  return rows.sort((a,b)=>ms(b.completedAt)-ms(a.completedAt)||a.id.localeCompare(b.id));
 }

 function query(data,userId,now=Date.now()){
  const store=Object.assign(Object.create(P),{data,now:()=>now});
  return baseQuery(data,userId,now).map(row=>({
   ...row,
   activity:{...row.activity,repeatAward:Boolean(row.activity.repeatAward)},
   counts:counts(store,row.activity),
   progress:row.progress?{...row.progress,cycles:cyclesOf(row.progress)}:null
  }));
 }

 function settleCycles(store){
  migrate(store.data);
  for(const activity of store.data.activities37||[]){
   if(activity.location==='offline'||activity.condition?.type==='profile_complete')continue;
   const candidates=[];
   for(const owner of store.data.users||[]){
    const config=A.effective(activity,owner);
    if(config.disabled||config.rewardMode==='none'||!config.repeatAward||!config.rewards?.length||A.state(config,store.now())!=='进行中'||!A.eligible(store,activity,owner))continue;
    let progress=owner.activityProgress37?.[activity.id];
    if(!progress){progress={activityId:activity.id,cycles:[]};owner.activityProgress37=owner.activityProgress37||{};owner.activityProgress37[activity.id]=progress;}
    progress.cycles=cyclesOf(progress);
    let cursor=Math.max(0,...progress.cycles.map(cycle=>ms(cycle.completedAt)));
    for(let guard=0;guard<100;guard++){
     const result=A.evaluate(store,activity,owner,cursor);
     const completedAt=ms(result.qualifiedAt);
     if(!result.qualified||!completedAt||completedAt<=cursor||completedAt>store.now())break;
     candidates.push({owner,config,result,completedAt});
     cursor=completedAt;
    }
   }
   candidates.sort((a,b)=>a.completedAt-b.completedAt||a.owner.id.localeCompare(b.owner.id));
   let awardEvents=counts(store,activity).awardedEvents;
   for(const candidate of candidates){
    if(Number(activity.limit)>0&&awardEvents>=Number(activity.limit))break;
    const {owner,config,result}=candidate,progress=owner.activityProgress37[activity.id],index=progress.cycles.length+1;
    const cycle={index,completedAt:result.qualifiedAt,value:result.value,rewardEventKey:null,awardedAt:null,reason:'',evidence:{condition:A.label(config),capturedAt:result.qualifiedAt,entries:copy(result.entries)}};
    let key='activity37-'+activity.id+'-'+owner.id;
    if(index>1)key+='-cycle-'+index;
    try{
     const event=store.award(owner,config.rewards,'fixed',key,(activity.kind==='invite'?'邀请好友奖励':activity.kind==='checkin'?'连续打卡奖励':'用户活跃奖励')+' · '+activity.name);
     if(event){
      event.activity37Id=activity.id;
      cycle.rewardEventKey=event.id;
      cycle.awardedAt=event.time;
      awardEvents++;
     }
    }catch(error){cycle.reason=error.message;}
    progress.cycles.push(cycle);
    syncTop(progress);
   }
  }
 }

 A.migrate=(data)=>{const base=baseMigrate?baseMigrate(data):data;migrate(data);return base||data;};
 A.counts=counts;
 A.completed=completed;
 A.query=query;
 A.settle=store=>{const result=baseSettle(store);settleCycles(store);return result;};
 A.save=(store,record)=>baseSave(store,normalizeRecord(record));

 P.run=function(type,user,payload={}){
  let next=payload;
  if(type==='ADMIN_SAVE'&&payload.entity==='activity37')next={...payload,record:normalizeRecord(payload.record)};
  const result=baseRun.call(this,type,user,next);
  if(type==='ADMIN_SAVE'&&payload.entity==='activity37'||relevant.has(type))settleCycles(this);
  return result;
 };

 window.R39ActivityCycle={migrate,normalizeRecord,cyclesOf,counts,completed,query,settleCycles};
 if(typeof setTimeout==='function')setTimeout(()=>window.R3?.ready?.then(()=>migrate(window.R3.state)).catch(()=>{}),0);
})();
