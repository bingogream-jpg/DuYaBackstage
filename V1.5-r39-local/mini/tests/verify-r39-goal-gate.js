const assert=require('node:assert/strict');
class Store { run(){} user(){return this.owner} now(){return 0} }
global.window={__DUYA_LOCAL_ENGINE:{Store}};
require('../src/engine-r39-mode');
const P=window.R39PlanMode, store=new Store();
store.owner={onboarded:true,planMode:'basic',goal:'健康饮食',advancedGoal:'减脂',nutritionTarget:{kcal:1400}};
store.run('PLAN_MODE_SAVE','user',{mode:'advanced'});
assert.equal(P.read(store.owner).goal,null);
assert.equal(P.read(store.owner).pending,false);
assert.equal(store.owner.goal,'健康饮食');
assert.equal(store.owner.nutritionTarget.kcal,1400);
const plan={mode:'manual',goal:'自定义',target:{kcal:1700},meals:[{meal:'lunch'},{meal:'dinner'}]};
store.owner.advancedPlan39=plan;
store.run('PLAN_MODE_SAVE','user',{mode:'basic'});
assert.equal(P.read(store.owner).goal,null);
store.run('PLAN_MODE_SAVE','user',{mode:'advanced'});
assert.equal(P.read(store.owner).goal,'自定义');
assert.equal(P.read(store.owner).current,plan);
console.log('Mode gating and existing plan restoration passed');
