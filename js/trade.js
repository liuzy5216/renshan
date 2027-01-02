// 山钱只记在人物的钱袋里。商人只收行囊现货，绝不动已穿戴的装备或建筑里的库存。
const MARKET_GEAR=[
  ['spear_reed','穿苇枪','苇','blade',{dmgMul:1.24,lenAdd:10,spd:.06},'枪伤 +24%，长度 +10，移速 +6%',56,'spear'],
  ['axe_crag','凿云钺','钺','blade',{dmgMul:1.48,lenAdd:12,crit:.08},'斧伤 +48%，长度 +12，暴击 +8%',118,'axe'],
  ['hammer_bell','暮钟重锤','钟','blade',{dmgMul:1.56,lenAdd:10,swingMul:1.08},'锤伤 +56%，长度 +10，挥击间隔 +8%',154,'hammer'],
  ['blade_tide','回潮刃','潮','blade',{dmgMul:1.68,lenAdd:18,lifesteal:.04},'刃伤 +68%，长度 +18，近战吸血 4%',185,'blade'],
  ['armor_cloud','云渡轻衣','渡','armor',{hp:52,dmgRed:.1,spd:.12,soar:1},'生命 +52，减伤 10%，移速 +12%，御风消耗降低三分之一',94],
  ['armor_gate','守门重铠','垣','armor',{hp:138,dmgRed:.29,spd:-.08},'生命 +138，减伤 29%，移速 −8%',172],
  ['guard_amber','琥珀护手','珀','guard',{hp:26,crit:.06},'生命 +26，暴击 +6%',48],
  ['guard_frost','凝霜护手','凝','guard',{hp:40,freeze:1},'生命 +40，攻击附带减速',114],
  ['grip_silk','游丝缠柄','丝','grip',{swingMul:.89,dash:-.12},'挥击间隔 −11%，闪身冷却 −12%',66],
  ['grip_thunder','引雷刀柄','引','grip',{swingMul:.9,ult:.24},'挥击间隔 −10%，怒斩 +24%',98],
  ['relic_wing','乘云佩','翼','relic',{soar:1,dashDist:.18},'御风消耗降低三分之一，闪身距离 +18%，御风效果不叠加',82],
  ['relic_hunter','猎月环','猎','relic',{drink:2,crit:.1},'每次击杀回复 2 生命，暴击 +10%',104]
];
function vaultGear(){
  // 初入山时的宝库以轻装为主，逐步加入高阶兵器与重甲。
  const stage=huntStage(),limit=stage===0?96:stage===1?125:Infinity;
  const pool=MARKET_GEAR.filter(row=>row[6]<=limit);
  return pool[Math.floor(Math.random()*pool.length)][0];
}
const merchant=NPCS.find(n=>n.id==='merchant');
for(const [id,name,ch,slot,stats,desc,price,wtype] of MARKET_GEAR){
  ITEMS[id]={name,ch,kind:'gear',slot,stats,desc,wtype};
  MATCH[id]=ch;
  merchant.trades.push({id:'buy_'+id,out:id,name,ch,desc,price});
}
MATCH.skyvine='藤';
const SELL_MATS={mu:1,cao:1,shi:1,teng:1,gu:2,mo:2,tong:2,tie:2,yin:3,shui:3,yu:3,jin:4,han:4,song:3,lingzhi:6,gem:9};
function salePrice(id){
  const item=ITEMS[id];
  if(!item||item.summon||id==='skyvine')return 0;
  const offer=merchant.trades.find(t=>t.out===id);
  if(offer)return Math.floor(offer.price*.32);
  if(item.kind==='gear')return item.bossId?20:8;
  if(item.source)return 4;
  return SELL_MATS[id]||1;
}
function enemyCoins(e){
  if(e.type==='boss')return 12*BOSSDEF[e.bk].tier;
  if(e.lair)return 12;
  return e.type==='mini'?1:2+(ETYPES[e.type]?.tier||0);
}
function earnCoins(n,x,y){
  META.coins=(META.coins||0)+n;
  metaDirty=true;
  if(x!==undefined)pushText(x,y-53,0,'山钱 +'+n,13,false);
}
let marketMode='buy';
function marketRow(item,desc,action,label,disabled=false){
  return '<button type="button" class="frow market-row" '+action+(disabled?' disabled':'')+'>'+
    '<span class="fch">'+item.ch+'</span><span class="fmeta"><span class="fname">'+item.name+
    '</span><span class="fdesc">'+desc+'</span></span><span class="fcost">'+label+'</span></button>';
}
function renderMarket(){
  const money=META.coins||0, buying=marketMode==='buy';
  $('marketNav').innerHTML='<button type="button" data-market="buy" aria-pressed="'+buying+'">买入</button>'+
    '<button type="button" data-market="sell" aria-pressed="'+!buying+'">卖出</button>'+
    '<b>山钱　'+money+'</b>';
  let rows='';
  if(buying){
    for(const t of [...residentOffers(merchant),...merchant.trades]){
      const max=t.out==='rare_blueprint'&&(META.craft.blueprint||0)+bagCount(t.out)>=3;
      rows+=marketRow(t,t.desc,'data-npctrade="'+t.id+'"',max?'已达上限':t.price+' 钱',max||money<t.price);
    }
  }else{
    for(const s of META.bag){
      const price=salePrice(s.id);
      if(price)rows+=marketRow(ITEMS[s.id],'持有 '+s.n+' 件 · 每次卖出 1 件','data-sell="'+s.id+'"','+'+price+' 钱');
    }
    if(!rows)rows='<p>行囊里暂无可售物品。</p>';
  }
  $('npcList').innerHTML=rows;
}
function tradeAtMarket(id,sell=false){
  if(curNpc!==merchant||!npcOpen||G.state!=='npc')return false;
  let msg;
  if(sell){
    const price=salePrice(id);
    if(!price||!bagTake(id,1))return false;
    earnCoins(price);
    msg='卖出 '+ITEMS[id].name+' · 山钱 +'+price;
  }else{
    const t=merchant.trades.find(o=>o.id===id);
    if(!t||(META.coins||0)<t.price)return false;
    if(t.out==='rare_blueprint'&&(META.craft.blueprint||0)+bagCount(t.out)>=3)return false;
    if(!bagAdd(t.out,1)){setText($('npcBubble'),'行囊已满，先卖出一件物品吧。');return false}
    META.coins-=t.price;
    msg='买入 '+t.name+' · 山钱 −'+t.price;
  }
  SFX.pick();saveMeta();renderMarket();renderBag();syncHUD();
  setText($('npcBubble'),msg);
  return true;
}
