import test from 'node:test';
import assert from 'node:assert/strict';
import { launch } from './launch.js';

function mountain(store={}){
  const game=launch(store);
  game.createHero('青舟','storm');
  game.enterMountain(0,'石门山');
  game.META.bag=[];
  game.rollChestLoot=()=>[{id:'mu',n:3},{id:'gem',n:1},{id:'mu',n:4}];
  return game;
}

function visitChest(g){
  g.loadRealmTerrain({...g.snapshot(),seed:7261});
  for(let x=-5;x<=5;x++) for(let y=-5;y<=5;y++){
    const c=g.genChunk(x,y).chest;
    if(!c || c.lair || c.seal) continue;
    g.P.x=c.x; g.P.y=c.y;
    g.syncWorld(true);
    assert.equal(g.interactTarget().kind,'ruin');
    return c;
  }
  assert.fail('测试种子应有无守卫的遗迹');
}

function click(g,action,index){
  const button={dataset:{action,index},setAttribute(){}};
  g.chestClick({target:{closest:()=>button}});
}

test('守卫未除不能查看，开箱先选物品，分组取放都不落地',()=>{
  const g=mountain(), chest=visitChest(g);
  chest.lair={state:'sleep'};
  g.openRuinChest(chest);
  assert.equal(g.G.state,'playing');
  assert.equal(g.openedKeys[chest.ruinKey],undefined);
  chest.lair.state='done';
  g.doInteract(g.interactTarget());
  assert.equal(g.G.state,'chest');
  assert.equal(g.META.bag.length,0);
  assert.equal(g.drops.length,0);
  assert.equal(chest.items.length,2);
  assert.equal(chest.items[0].n,7);
  assert.match(g.$('chestStore').innerHTML,/玉髓/);
  assert.equal(g.stockCount('mu'),0);
  click(g,'take',1);
  click(g,'move');
  assert.equal(g.bagCount('gem'),1);
  click(g,'take',0);
  click(g,'more');
  click(g,'move');
  assert.equal(g.bagCount('mu'),2);
  click(g,'store',g.bagIndex('mu'));
  click(g,'move');
  assert.equal(g.bagCount('mu'),1);
  assert.equal(chest.items[0].n,6);
  g.closeChest();
  g.openRuinChest(chest);
  assert.equal(chest.items[0].n,6);
  click(g,'stack');
  assert.equal(g.bagCount('mu'),7);
  assert.equal(chest.items.length,0);
  g.closeChest();
  assert.equal(g.nearRuinChest(),chest);
  assert.equal(g.drops.length,0);
});

test('箱内物品随山图和维度保存，重载不刷新奖励，旧档空箱仍可存取',()=>{
  const store={}, g=mountain(store), chest=visitChest(g), key=chest.ruinKey;
  g.openRuinChest(chest);
  const initial=g.snapshot();
  g.$('chestQty').value='4';
  click(g,'move');
  assert.equal(initial.opened[0][1][0].n,7);
  const r=launch(store);
  r.heroPrimaryAction();
  assert.equal(r.bagCount('mu'),4);
  assert.equal(r.openedKeys[key][0].n,3);
  const cave=r.selectRealmSave(r.snapshot(),'cave');
  assert.equal(cave.opened,undefined);
  const back=r.selectRealmSave(cave,'surface');
  r.loadRealmTerrain(back);
  r.rollChestLoot=()=>assert.fail('不能重复生成奖励');
  r.openRuinChest(r.nearRuinChest());
  assert.equal(r.chestBuild.items[0].n,3);
  click(r,'all');
  r.closeChest();
  const empty=r.snapshot();
  assert.equal(empty.opened[0],key);
  r.loadRealmTerrain(empty);
  r.openRuinChest(r.nearRuinChest());
  assert.equal(r.chestBuild.items.length,0);
  click(r,'store',r.bagIndex('gem'));
  click(r,'stack');
  assert.equal(r.openedKeys[key][0].id,'gem');
  r.closeChest();
  r.toTitle();
  r.enterMountain(1,'别山');
  assert.equal(r.openedKeys[key],undefined);
  r.toTitle();
  r.enterMountain(0);
  assert.equal(r.openedKeys[key][0].id,'gem');
});

test('行囊满格时全部取出仍会合并同类，装不下的物品留在箱中',()=>{
  const g=mountain(), chest=visitChest(g);
  for(const id of Object.keys(g.ITEMS).filter(id=>id!=='mu' && id!=='gem').slice(0,g.bagCap()-1)) g.bagAdd(id,1);
  g.bagAdd('gem',2);
  g.openRuinChest(chest);
  click(g,'all');
  assert.equal(g.bagCount('gem'),3);
  assert.equal(chest.items.length,1);
  assert.equal(chest.items[0].n,7);
  click(g,'stack');
  assert.equal(g.bagCount('mu'),0);
  assert.equal(chest.items[0].n,7);
  assert.equal(g.drops.length,0);
});

test('自建木箱保留容量和工作台联动，拒绝非法数量，支持双向存取',()=>{
  const g=mountain();
  const chest={type:'chest',x:280,y:240,items:null};
  g.builds.push(chest);
  g.bagAdd('mu',8);
  g.openChest(chest);
  assert.equal(g.chestSlots(),8);
  click(g,'store',0);
  for(const n of ['0','-1','2.5','9','']){
    g.$('chestQty').value=n;
    click(g,'move');
    assert.equal(g.bagCount('mu'),8);
  }
  click(g,'stack');
  assert.equal(g.chestCount('mu'),8);
  g.closeChest();
  g.loadRealmTerrain(g.snapshot());
  g.openChest(g.builds[0]);
  click(g,'move');
  assert.equal(g.chestCount('mu'),7);
  assert.equal(g.bagCount('mu'),1);
  assert.equal(g.stockCount('mu'),8);
});
