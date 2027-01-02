// 《刃山》物品定义（ITEMS）、合成配方（RECIPES）、兵器与法宝装备树

// ================= 物品 =================
var ITEMS = {
  tong:{name:'铜矿', ch:'铜', kind:'mat', desc:'赤褐色的原铜矿石，入门锻造之材。'},
  tie:{name:'铁矿', ch:'铁', kind:'mat', desc:'沉实的铁矿，可打制铁器与铁钉。'},
  yin:{name:'银矿', ch:'银', kind:'mat', desc:'枯谷与水泽采出的亮银矿石，质地细密。'},
  jin:{name:'金矿', ch:'金', kind:'mat', desc:'赤岩深处开采的灿金矿石，灵气充沛。'},
  gu:{name:'兽骨', ch:'骨', kind:'mat', desc:'山里东西的骨头，硬而韧。'},
  mo:{name:'墨核', ch:'墨', kind:'mat', desc:'妖物死后凝住的一小块墨。'},
  cao:{name:'灵草', ch:'草', kind:'mat', desc:'叶背带霜，嚼起来发苦。'},
  mu:{name:'木料', ch:'木', kind:'mat', desc:'从枯木上拆下来的干柴。'},
  shi:{name:'青石', ch:'石', kind:'mat', desc:'石堆里凿下来的方石，压手。'},
  teng:{name:'山藤', ch:'藤', kind:'mat', desc:'藤丛里抽出来的老藤，韧，能拧绳。'},
  yu:{name:'玉屑', ch:'玉', kind:'mat', desc:'玉脉上敲下的碎屑，捏着发凉。'},
  cord:{name:'绳索', ch:'绳', kind:'mat', desc:'藤拧的绳，架东西全靠它。'},
  gem:{name:'玉髓', ch:'髓', kind:'mat', desc:'玉脉心口那一小块，贴手是温的。'},
  trap:{name:'陷坑', ch:'陷', kind:'build', desc:'削尖的坑，踩上去见血又绊脚。'},
  beacon:{name:'望灯', ch:'灯', kind:'build', desc:'灯下出刀更重。'},
  salve:{name:'药膏', ch:'膏', kind:'use', heal:45, desc:'敷上，血气回 45。'},
  song:{name:'松脂', ch:'脂', kind:'mat', desc:'松林里凝住的树脂，能引火、能封伤。'},
  shui:{name:'水精', ch:'精', kind:'mat', desc:'水泽底凝起的一颗冷珠，摸着像握了口水。'},
  han:{name:'寒铁', ch:'寒', kind:'mat', desc:'石滩上冻出来的铁，敲它时手指发麻。'},
  plank:{name:'木板', ch:'板', kind:'mat', desc:'台子上刨平的板子，建材。'},
  nail:{name:'铁钉', ch:'钉', kind:'mat', desc:'台子上打的钉子，建材。'},
  brick:{name:'石砖', ch:'砖', kind:'mat', desc:'台子上切方的石砖，建材。'},
  fence:{name:'木栅栏', ch:'栏', kind:'build', desc:'一段栅栏，挡得住东西。'},
  wallstone:{name:'石垒', ch:'垒', kind:'build', desc:'厚石垒，比栅栏更扎实。'},
  campfire:{name:'篝火', ch:'火', kind:'build', desc:'火边缓回血气。'},
  spike:{name:'尖桩', ch:'桩', kind:'build', desc:'尖桩，踩上去见血。'},
  skyvine:{name:'通天藤种子',ch:'藤',kind:'build',desc:'种在刃山的空地上，按 E 攀往随机空岛。从落脚处的垂云藤可回到原地。'},
  ballista:{name:'弩台', ch:'弩', kind:'build', desc:'自动朝近处的妖射箭。'},
  bench:{name:'工作台', ch:'台', kind:'place', desc:'放下后按 E，打造重物。'},
  whet:{name:'磨刀石', ch:'磨', kind:'use', heal:35, desc:'用一次，回 35 生命。'},
  band:{name:'缠布条', ch:'布', kind:'use', heal:18, desc:'草根缠的布，回 18 生命。'},
  token_wolf:{name:'唤狼令', ch:'令', kind:'use', summon:'wolfking', desc:'【一阶】血祭唤狼王：捏碎引来荒野狼王现身。'},
  token_giant:{name:'巨灵令', ch:'令', kind:'use', summon:'giant', desc:'【一阶】震山引巨灵：唤醒远古山石巨灵。'},
  token_jiao:{name:'唤蛟令', ch:'令', kind:'use', summon:'jiao', desc:'【二阶】泽精引玄蛟：需先击败一阶 Boss 方可激活。'},
  token_mandrill:{name:'惊魈令', ch:'令', kind:'use', summon:'mandrill', desc:'【二阶】摄骨惊凶魈：需先击败一阶 Boss 方可激活。'},
  token_flame:{name:'赤炎令', ch:'令', kind:'use', summon:'flame', desc:'【三阶】击败凶煞首领后，在焚界使用。'},
  token_frost:{name:'霜魄令', ch:'令', kind:'use', summon:'frost', desc:'【三阶】击败凶煞首领后，在刃山使用。'},
  token_cthulhu:{name:'旧日之令', ch:'克', kind:'use', summon:'cthulhu', desc:'【神话】击败尘世巨蟒后，前往溟渊深渊坛献令。'},
  token_asura:{name:'修罗战令', ch:'修', kind:'use', summon:'asura_king', desc:'【神话】击败两位不同的极境首领后，前往焚界修罗坛献令。'},
  token_jormungandr:{name:'诸神黄昏令', ch:'蟒', kind:'use', summon:'jormungandr', desc:'【神话】击败六臂阿修罗后，在空岛使用，引来尘世巨蟒。'},
  sword_tong:{name:'铜剑', ch:'铜', kind:'gear', slot:'blade', stats:{dmgMul:1.12, lenAdd:6}, desc:'【一阶铜器】刃伤 +12%，刃长 +6'},
  sword_tie:{name:'铁剑', ch:'铁', kind:'gear', slot:'blade', stats:{dmgMul:1.25, lenAdd:12}, desc:'【二阶铁器】刃伤 +25%，刃长 +12'},
  sword_yin:{name:'银剑', ch:'银', kind:'gear', slot:'blade', stats:{dmgMul:1.42, lenAdd:18, swingMul:0.95}, desc:'【三阶银器】刃伤 +42%，刃长 +18，出手快 5%'},
  sword_jin:{name:'金剑', ch:'金', kind:'gear', slot:'blade', stats:{dmgMul:1.62, lenAdd:24, swingMul:0.92}, desc:'【四阶金器】刃伤 +62%，刃长 +24，出手快 8%'},
  sword_han:{name:'寒铁刀', ch:'寒', kind:'gear', slot:'blade', stats:{dmgMul:1.85, lenAdd:28, swingMul:0.94}, desc:'【五阶寒铁】刃伤 +85%，刃长 +28，出手快 6%'},
  sword_mo:{name:'玄铁重刃', ch:'玄', kind:'gear', slot:'blade', stats:{dmgMul:2.15, lenAdd:34, swingMul:1.08}, desc:'【六阶玄铁】刃伤 +115%，刃长 +34，重击破甲'},
  sword_yu:{name:'神玉刀', ch:'神', kind:'gear', slot:'blade', stats:{dmgMul:2.55, lenAdd:40, swingMul:0.88}, desc:'【七阶神玉】刃伤 +155%，刃长 +40，出手快 12%'},
  blade1:{name:'青锋', ch:'青', kind:'gear', slot:'blade', stats:{dmgMul:1.2, lenAdd:12}, desc:'刃伤 +20%，刃长 +12'},
  blade2:{name:'墨刃', ch:'墨', kind:'gear', slot:'blade', stats:{dmgMul:1.45, lenAdd:20, swingMul:1.1}, desc:'刃伤 +45%，刃长 +20，出手略沉'},
  blade3:{name:'玉锋', ch:'玉', kind:'gear', slot:'blade', stats:{dmgMul:1.72, lenAdd:30, swingMul:1.16}, desc:'刃伤 +72%，刃长 +30，最沉的一把'},
  guard1:{name:'皮护手', ch:'皮', kind:'gear', slot:'guard', stats:{hp:18}, desc:'生命上限 +18'},
  guard2:{name:'骨护手', ch:'骨', kind:'gear', slot:'guard', stats:{hp:34, spd:-0.03}, desc:'生命上限 +34，走位 −3%'},
  grip1:{name:'铁箍柄', ch:'箍', kind:'gear', slot:'grip', stats:{swingMul:0.9}, desc:'出手快 10%'},
  grip2:{name:'藤缠柄', ch:'缠', kind:'gear', slot:'grip', stats:{swingMul:0.82, spd:0.06}, desc:'出手快 18%，走位 +6%'},
  charm1:{name:'墨铭', ch:'铭', kind:'gear', slot:'charm', stats:{ult:0.22}, desc:'怒斩伤害 +22%'},
  charm2:{name:'血铭', ch:'血', kind:'gear', slot:'charm', stats:{drink:2}, desc:'每次击杀回 2 生命'},
  gate:{name:'传送阵', ch:'阵', kind:'build', desc:'立起来，山图上点它，隔多远都能回。'},
  chest:{name:'木箱', ch:'箱', kind:'build', desc:'放下就能存东西，走多远都能回来取。'},
  axe1:{name:'樵斧', ch:'斧', kind:'gear', slot:'blade', wtype:'axe', stats:{}, desc:'斧：扫得宽、劈得重，砍树开石翻倍；出手慢。'},
  axe2:{name:'开山斧', ch:'钺', kind:'gear', slot:'blade', wtype:'axe', stats:{dmgMul:1.35, lenAdd:8}, desc:'斧：开山用的重斧，伤 +35%。'},
  spear1:{name:'白蜡枪', ch:'枪', kind:'gear', slot:'blade', wtype:'spear', stats:{}, desc:'枪：够得远、出手快，只扎一条线。'},
  spear2:{name:'寒铁枪', ch:'矛', kind:'gear', slot:'blade', wtype:'spear', stats:{dmgMul:1.3, lenAdd:16}, desc:'枪：寒铁枪头，伤 +30%，更长。'},
  hammer1:{name:'石锤', ch:'锤', kind:'gear', slot:'blade', wtype:'hammer', stats:{}, desc:'锤：最沉最慢，落地起一圈震波。'},
  hammer2:{name:'玄铁锤', ch:'椎', kind:'gear', slot:'blade', wtype:'hammer', stats:{dmgMul:1.3}, desc:'锤：玄铁打的锤，伤 +30%，震波更大。'},
  anvil:{name:'锻器台', ch:'砧', kind:'place', desc:'放下后按 E，锻斧、枪、锤。'},
  // 旧档兼容：早先的甲与靴
  armor1:{name:'皮护手', ch:'皮', kind:'gear', slot:'guard', stats:{hp:18}, desc:'生命上限 +18'},
  armor2:{name:'骨护手', ch:'骨', kind:'gear', slot:'guard', stats:{hp:34, spd:-0.03}, desc:'生命上限 +34，走位 −3%'},
  boot1:{name:'铁箍柄', ch:'箍', kind:'gear', slot:'grip', stats:{swingMul:0.9}, desc:'出手快 10%'},
  boot2:{name:'藤缠柄', ch:'缠', kind:'gear', slot:'grip', stats:{swingMul:0.82, spd:0.06}, desc:'出手快 18%，走位 +6%'},
  // 防具/护甲（armor 槽）
  robe_cloth:{name:'布袍', ch:'袍', kind:'gear', slot:'armor', stats:{hp:25, dmgRed:0.06, spd:0.04}, desc:'【一阶护甲】生命 +25，减伤 6%，移速 +4%'},
  robe_vine:{name:'藤甲', ch:'藤', kind:'gear', slot:'armor', stats:{hp:45, dmgRed:0.12, spd:0.02}, desc:'【二阶护甲】生命 +45，减伤 12%，移速 +2%'},
  armor_bronze:{name:'青铜锁子甲', ch:'铜', kind:'gear', slot:'armor', stats:{hp:75, dmgRed:0.18, spd:-0.02}, desc:'【三阶护甲】生命 +75，减伤 18%，移速 −2%'},
  armor_meteor:{name:'陨铁玄铠', ch:'玄', kind:'gear', slot:'armor', stats:{hp:120, dmgRed:0.26, spd:-0.03}, desc:'【四阶护甲】生命 +120，减伤 26%，移速 −3%'},
  armor_jade:{name:'神玉战衣', ch:'玉', kind:'gear', slot:'armor', stats:{hp:170, dmgRed:0.34, spd:0.08}, desc:'【五阶神甲】生命 +170，减伤 34%，移速 +8%'},
  // 饰品/法宝（relic 槽）
  relic_wind:{name:'风行履', ch:'风', kind:'gear', slot:'relic', stats:{spd:0.20, dash:-0.25, dashDist:0.35}, desc:'【饰品·法宝】移速 +20%，闪身冷却 −25%，冲刺距离 +35%'},
  relic_fang:{name:'饕餮纹·吸血鬼之牙', ch:'牙', kind:'gear', slot:'relic', stats:{lifesteal:0.08, drink:2}, desc:'【饰品·法宝】近战攻击吸取 8% 生命，击杀额外回 2 血'},
  relic_eldritch:{name:'旧日符咒', ch:'符', kind:'gear', slot:'relic', stats:{mythRed:0.30, sanity:1}, desc:'【饰品·法宝】受神话/异界怪物伤害 −30%，免疫狂乱吸怒与石化减速'},
  relic_asura:{name:'阿修罗金刚腕', ch:'腕', kind:'gear', slot:'relic', stats:{crit:0.22, ult:0.40}, desc:'【饰品·法宝】暴击率 +22%（暴击 1.8 倍伤），怒斩伤害 +40%'},
  relic_ice:{name:'寒冰宝珠', ch:'冰', kind:'gear', slot:'relic', stats:{freeze:2, frostDmg:0.12}, desc:'【饰品·法宝】近战附带寒霜冰冻减速，刃伤 +12%'},
  // 妖物专属高阶锻造（饰品/防具/护符/神兵）
  charm_wolf_fang:{name:'啸月牙坠', ch:'月', kind:'gear', slot:'charm', stats:{crit:0.14, ult:0.28}, desc:'【妖材锻造·铭】暴击率 +14%，怒斩伤害 +28%'},
  charm_flame_core:{name:'焚炎心印', ch:'炎', kind:'gear', slot:'charm', stats:{burn:2, ult:0.35}, desc:'【妖材锻造·铭】近战附带灼烧，怒斩伤害 +35%'},
  guard_boar_tusk:{name:'獠牙重护', ch:'牙', kind:'gear', slot:'guard', stats:{hp:46, dmgRed:0.08}, desc:'【妖材锻造·护】生命上限 +46，减伤 8%'},
  grip_garuda_feather:{name:'金翎缠柄', ch:'翎', kind:'gear', slot:'grip', stats:{swingMul:0.78, spd:0.08}, desc:'【妖材锻造·柄】出手快 22%，走位 +8%'},
  relic_nine_fox:{name:'九尾魅珠', ch:'狐', kind:'gear', slot:'relic', stats:{lifesteal:0.06, crit:0.15, spd:0.10}, desc:'【妖材锻造·宝】近战吸血 6%，暴击 +15%，移速 +10%'},
  relic_storm_bone:{name:'鸣雷佩', ch:'雷', kind:'gear', slot:'relic', stats:{chain:1, thunder_dmg:1, spd:0.08}, desc:'【妖材锻造·宝】每三击引连锁雷，雷伤 +30%，移速 +8%'},
  armor_frost_core:{name:'玄霜宝甲', ch:'霜', kind:'gear', slot:'armor', stats:{hp:145, dmgRed:0.28, freeze:2}, desc:'【妖材锻造·甲】生命 +145，减伤 28%，近战附带寒霜减速'},
  // 便携营火与消耗品
  lingzhi:{name:'千年灵芝', ch:'芝', kind:'mat', desc:'山中罕见的灵药，行脚商人极爱的珍材。'},
  pill_high:{name:'九转大还丹', ch:'丹', kind:'use', heal:120, rage:40, desc:'【高级药丸】吞服后瞬间回血 120，并激荡 40 点怒气。'},
  camp_pack:{name:'便携营火', ch:'营', kind:'use', placeCamp:true, desc:'【便携营火】随时随地在脚下支起暖意篝火，无需进入建造模式。'},
  secret_scroll:{name:'秘境传送符', ch:'券', kind:'use', secretTp:true, desc:'抵达本境一处未开箱的机关遗迹南门，获得 2 秒护体。'},
  rare_blueprint:{name:'神兵古图', ch:'图', kind:'use', blueprint:true, desc:'每次研习永久提升 8% 兵器伤害，最多三次。'}
};
// 保留旧存档的 relic 和 charm 键。铭和法宝现在共用四个饰品格。
const ACCESSORY_SLOTS=['relic','charm','relic2','relic3'];
const EQUIP_SLOTS=['blade','guard','grip','armor',...ACCESSORY_SLOTS];
const SKILL_RELICS=[
  ['relic_feather','飞羽扣','羽','bag',{gu:3,teng:2,tong:2},{throwB:1,sword_qi:1},'挥斩多发一道飞刃，剑气破空提升一级。'],
  ['relic_bell','震山铃','铃','bag',{shi:5,mu:3,gu:2},{shock:1},'挥斩震出环形冲击波，已有震波时增强伤害。'],
  ['relic_snowstep','踏雪珮','雪','bench',{shui:3,han:3,teng:4},{snowstep:1},'闪身时向四周发射六枚减速冰晶。'],
  ['relic_thorn','荆棘环','棘','bench',{gu:5,tie:4,mo:2},{thorns:1},'受到伤害时释放震波，击退附近妖物。'],
  ['relic_firefan','流火扇','扇','anvil',{song:4,jin:3,mo:4},{firefan:1},'每五次挥斩，向前散射五道穿透并灼烧敌人的火羽。'],
  ['relic_rain','引霆印','霆','anvil',{yu:4,gem:1,han:5},{stormseal:1},'使出怒斩或妖物绝技后，向附近妖物追加三道天雷。']
];
var SLOTNAME = {blade:'刃',guard:'护',grip:'柄',armor:'甲',charm:'饰',relic:'饰',relic2:'饰',relic3:'饰'};
var BUILDS = {
  skyvine:{name:'通天藤',ch:'藤',size:46},
  bench:    {name:'工作台', ch:'台', size:76, bench:true},
  anvil:    {name:'锻器台', ch:'砧', size:64, anvil:true},
  fence:    {name:'木栅栏', ch:'栏', size:64, block:true},
  wallstone:{name:'石垒',   ch:'垒', size:64, block:true},
  campfire: {name:'篝火',   ch:'火', size:40, r:132, heal:1.9},
  spike:    {name:'尖桩',   ch:'桩', size:44, r:44, dmg:7, cd:0.55},
  ballista: {name:'弩台',   ch:'弩', size:46, r:350, cd:1.0, dmg:8},
  trap:     {name:'陷坑',   ch:'陷', size:48, r:46, dmg:6, cd:0.9},
  beacon:   {name:'望灯',   ch:'灯', size:44, r:130, buff:0.14},
  gate:     {name:'传送阵', ch:'阵', size:60, gate:true},
  chest:    {name:'木箱',   ch:'箱', size:46, chest:true}
};

var bagSel = 0;

var RECIPES = [
  {id:'bench', where:'bag',   grp:'随身', ch:'台', name:'搭工作台', cost:{mu:4,tie:3}, out:'bench'},
  {id:'whet',  where:'bag',   grp:'随身', ch:'磨', name:'磨刀石',   cost:{tie:2},     out:'whet'},
  {id:'band',  where:'bag',   grp:'随身', ch:'布', name:'缠布条',   cost:{cao:2},     out:'band'},

  {id:'plank', where:'bench', grp:'加工', ch:'板', name:'木板', cost:{mu:3},  out:'plank', n:2, desc:'木料刨成板，一次两块'},
  {id:'nail',  where:'bench', grp:'加工', ch:'钉', name:'铁钉', cost:{tie:2}, out:'nail',  n:3, desc:'铁屑打成钉，一次三枚'},
  {id:'brick', where:'bench', grp:'加工', ch:'砖', name:'石砖', cost:{shi:3}, out:'brick', n:2, desc:'青石切作砖，一次两块'},
  {id:'cord',  where:'bench', grp:'加工', ch:'绳', name:'绳索', cost:{teng:3}, out:'cord', n:2, desc:'山藤拧绳，一次两段'},
  {id:'gem',   where:'bench', grp:'加工', ch:'髓', name:'玉髓', cost:{yu:3},  out:'gem',  desc:'玉屑里掰出心子'},
  {id:'salve', where:'bench', grp:'加工', ch:'膏', name:'药膏', cost:{cao:2,teng:1}, out:'salve', n:2, desc:'草药敷料，一次两贴'},

  {id:'fence',    where:'bench', grp:'建造', ch:'栏', name:'木栅栏', cost:{plank:2,nail:1},       out:'fence'},
  {id:'wallstone',where:'bench', grp:'建造', ch:'垒', name:'石垒',   cost:{brick:2},              out:'wallstone'},
  {id:'campfire', where:'bench', grp:'建造', ch:'火', name:'篝火',   cost:{mu:2,nail:1,cao:2},    out:'campfire'},
  {id:'spike',    where:'bench', grp:'建造', ch:'桩', name:'尖桩',   cost:{nail:2,tie:1},         out:'spike'},
  {id:'ballista', where:'bench', grp:'建造', ch:'弩', name:'弩台',   cost:{plank:2,nail:2,tie:2}, out:'ballista'},
  {id:'trap',     where:'bench', grp:'建造', ch:'陷', name:'陷坑',   cost:{cord:2,nail:2},        out:'trap'},
  {id:'beacon',   where:'bench', grp:'建造', ch:'灯', name:'望灯',   cost:{gem:1,mu:3,cord:1},    out:'beacon'},
  {id:'gate',     where:'bench', grp:'建造', ch:'阵', name:'传送阵', cost:{gem:1,brick:2,cord:1}, out:'gate'},

  {id:'chest',  where:'bench', grp:'建造', ch:'箱', name:'木箱',   cost:{plank:2,nail:2},      out:'chest'},
  {id:'anvil',  where:'bench', grp:'建造', ch:'砧', name:'锻器台', cost:{brick:2,nail:3,tie:4}, out:'anvil', desc:'锻斧、枪、锤'},

  {id:'axe1',   where:'anvil', grp:'斧', ch:'斧', name:'樵斧',   cost:{mu:4,tie:5,nail:2},   out:'axe1'},
  {id:'axe2',   where:'anvil', grp:'斧', ch:'钺', name:'开山斧', cost:{han:5,tie:6,gu:4},    out:'axe2'},
  {id:'spear1', where:'anvil', grp:'枪', ch:'枪', name:'白蜡枪', cost:{mu:5,tie:4,cord:2},   out:'spear1'},
  {id:'spear2', where:'anvil', grp:'枪', ch:'矛', name:'寒铁枪', cost:{han:6,mu:4,cord:3},   out:'spear2'},
  {id:'hammer1',where:'anvil', grp:'锤', ch:'锤', name:'石锤',   cost:{brick:3,mu:3,nail:2}, out:'hammer1'},
  {id:'hammer2',where:'anvil', grp:'锤', ch:'椎', name:'玄铁锤', cost:{han:6,brick:3,mo:4},  out:'hammer2'},
  {id:'ablade1',where:'anvil', grp:'刀', ch:'青', name:'青锋',   cost:{han:3,tie:4,nail:2},  out:'blade1', desc:'多打一把刀，好拿去唤灵'},

  {id:'sword_tong',where:'bench', grp:'矿兵进阶', ch:'铜', name:'铜剑',     cost:{tong:5,mu:2},              out:'sword_tong', desc:'一阶铜剑 · 刃伤 +12%'},
  {id:'sword_tie', where:'bench', grp:'矿兵进阶', ch:'铁', name:'铁剑',     cost:{tie:6,nail:2},             out:'sword_tie',  desc:'二阶铁剑 · 刃伤 +25%'},
  {id:'sword_yin', where:'bench', grp:'矿兵进阶', ch:'银', name:'银剑',     cost:{yin:6,tie:3,cord:1},       out:'sword_yin',  desc:'三阶银剑 · 刃伤 +42%'},
  {id:'sword_jin', where:'bench', grp:'矿兵进阶', ch:'金', name:'金剑',     cost:{jin:6,yin:4,mo:2},         out:'sword_jin',  desc:'四阶金剑 · 刃伤 +62%'},
  {id:'sword_han', where:'bench', grp:'矿兵进阶', ch:'寒', name:'寒铁刀',   cost:{han:7,jin:4,mo:3},         out:'sword_han',  desc:'五阶寒铁刀 · 刃伤 +85%'},
  {id:'sword_mo',  where:'bench', grp:'矿兵进阶', ch:'玄', name:'玄铁重刃', cost:{mo:10,han:6,brick:2},      out:'sword_mo',   desc:'六阶玄铁重刃 · 刃伤 +115%'},
  {id:'sword_yu',  where:'bench', grp:'矿兵进阶', ch:'神', name:'神玉刀',   cost:{yu:10,gem:2,jin:6,han:6},  out:'sword_yu',   desc:'七阶神玉刀 · 刃伤 +155%'},

  {id:'blade1',where:'bench', grp:'兵刃', ch:'青', name:'青锋',  cost:{han:3,tie:4,nail:2},       out:'blade1', desc:'换一把更利的刀身'},
  {id:'blade2',where:'bench', grp:'兵刃', ch:'墨', name:'墨刃',  cost:{han:6,mo:5,cord:2},        out:'blade2', desc:'刃上带墨，砍下去更沉'},
  {id:'blade3',where:'bench', grp:'兵刃', ch:'玉', name:'玉锋',  cost:{han:10,yu:6,gem:1},        out:'blade3', desc:'玉髓淬过的刃，最利也最沉'},
  {id:'armor1',where:'bench', grp:'兵刃', ch:'皮', name:'皮护手',cost:{gu:4,cao:3},               out:'guard1'},
  {id:'armor2',where:'bench', grp:'兵刃', ch:'骨', name:'骨护手',cost:{gu:8,tie:4},               out:'guard2'},
  {id:'boot1', where:'bench', grp:'兵刃', ch:'箍', name:'铁箍柄',cost:{tie:5,cao:2},              out:'grip1'},
  {id:'boot2', where:'bench', grp:'兵刃', ch:'缠', name:'藤缠柄',cost:{tie:8,teng:6,cao:6},       out:'grip2'},
  {id:'charm1',where:'bench', grp:'兵刃', ch:'铭', name:'墨铭',  cost:{mo:5,gu:2},                out:'charm1'},
  {id:'charm2',where:'bench', grp:'兵刃', ch:'血', name:'血铭',  cost:{mo:4,gu:4,cao:6},          out:'charm2'},

  {id:'robe_cloth',   where:'bench', grp:'防具护甲', ch:'袍', name:'布袍',       cost:{cao:4,teng:3},           out:'robe_cloth'},
  {id:'robe_vine',    where:'bench', grp:'防具护甲', ch:'藤', name:'藤甲',       cost:{teng:6,mu:3,gu:2},       out:'robe_vine'},
  {id:'armor_bronze', where:'bench', grp:'防具护甲', ch:'铜', name:'青铜锁子甲', cost:{tong:8,tie:4,cord:2},    out:'armor_bronze'},
  {id:'armor_meteor', where:'bench', grp:'防具护甲', ch:'玄', name:'陨铁玄铠',   cost:{han:8,yin:6,mo:5},       out:'armor_meteor'},
  {id:'armor_jade',   where:'bench', grp:'防具护甲', ch:'玉', name:'神玉战衣',   cost:{yu:10,gem:2,jin:6},      out:'armor_jade'},

  {id:'relic_wind',     where:'anvil', grp:'饰品法宝', ch:'风', name:'风行履',         cost:{teng:6,yu:4,cao:4},   out:'relic_wind'},
  {id:'relic_fang',     where:'anvil', grp:'饰品法宝', ch:'牙', name:'饕餮纹·吸血牙', cost:{gu:8,mo:6,jin:2},     out:'relic_fang'},
  {id:'relic_eldritch', where:'anvil', grp:'饰品法宝', ch:'符', name:'旧日符咒',       cost:{shui:6,mo:8,gem:1},   out:'relic_eldritch'},
  {id:'relic_asura',    where:'anvil', grp:'饰品法宝', ch:'腕', name:'阿修罗金刚腕',   cost:{jin:6,tie:6,gu:5},    out:'relic_asura'},
  {id:'relic_ice',      where:'anvil', grp:'饰品法宝', ch:'冰', name:'寒冰宝珠',       cost:{han:6,shui:6,gem:1},  out:'relic_ice'},

  {id:'quench',where:'bench', grp:'手艺', ch:'淬', name:'淬火',  cost:{tie:4,mo:2}, lv:'quench', max:5, desc:'刀力 +9%'},
  {id:'fine',  where:'bench', grp:'手艺', ch:'长', name:'延锋',  cost:{tie:3,gu:2}, lv:'extend', max:5, desc:'刃长 +5%'},

  {id:'token_wolf',     where:'bag', grp:'召唤', ch:'令', name:'唤狼令【一阶】', cost:{gu:2,shi:3},       out:'token_wolf',     desc:'一阶入门 · 捏碎引荒野狼王现身'},
  {id:'token_giant',    where:'bench', grp:'召唤', ch:'令', name:'巨灵令【一阶】', cost:{shi:6,tong:4,mo:3},out:'token_giant',    desc:'一阶入门 · 震石唤远古山石巨灵'},
  {id:'token_jiao',     where:'bench', grp:'召唤', ch:'令', name:'唤蛟令【二阶】', cost:{shui:4,yin:4,mo:4},out:'token_jiao',     desc:'二阶进阶 · 需先击败一阶 Boss'},
  {id:'token_mandrill', where:'bench', grp:'召唤', ch:'令', name:'惊魈令【二阶】', cost:{gu:6,yin:4,mo:4},  out:'token_mandrill', desc:'二阶进阶 · 需先击败一阶 Boss'},
  {id:'token_flame',    where:'bench', grp:'召唤', ch:'令', name:'赤炎令【三阶】', cost:{jin:5,song:4,mo:5},out:'token_flame',    desc:'三阶极境 · 需先击败二阶 Boss'},
  {id:'token_frost',    where:'bench', grp:'召唤', ch:'令', name:'霜魄令【三阶】', cost:{shui:4,han:6,gem:1},out:'token_frost',   desc:'三阶极境 · 需先击败二阶 Boss'},
  {id:'token_cthulhu',    where:'bench', grp:'神话召唤', ch:'克', name:'旧日之令【神话】', cost:{shui:6,mo:8,gem:2}, out:'token_cthulhu',     desc:'神话 Boss · 召唤克苏鲁之影'},
  {id:'token_asura',      where:'bench', grp:'神话召唤', ch:'修', name:'修罗战令【神话】', cost:{jin:6,gu:8,gem:2},  out:'token_asura',       desc:'神话 Boss · 召唤六臂阿修罗'},
  {id:'token_jormungandr',where:'bench', grp:'神话召唤', ch:'蟒', name:'诸神黄昏令【神话】', cost:{han:6,yin:6,gem:2}, out:'token_jormungandr', desc:'神话 Boss · 召唤尘世巨蟒·耶梦加得'}
];

// 配方、物品提示和图鉴取同一份召唤规则。
for(const recipe of RECIPES){
  const item=ITEMS[recipe.out];
  if(!item?.summon)continue;
  const encounter=ENCOUNTERS[item.summon];
  const where={surface:'刃山',ash:'焚界',sky:'空岛',tide:'溟渊'}[encounter.realm];
  if(BOSSDEF[item.summon].tier<4)item.desc=where+'使用，召唤'+BOSSDEF[item.summon].name+'。按 J 查看前置任务。';
  recipe.desc=item.desc;
}

// ================= 兵器种类 =================
for(const [id,effect] of Object.entries({
  sword_yin:'每挥首次命中回 5 法力',sword_jin:'每挥首次命中回 3 怒气',sword_han:'命中减速',
  sword_mo:'穿透举盾和机械装甲',sword_yu:'首击命中短暂护体',axe2:'撕裂伤口',blade2:'割伤流血',
  spear1:'枪尖命中必暴击',spear2:'枪尖必暴击并施加减速',hammer1:'扇形开掘岩层',hammer2:'破岩更快'
}))ITEMS[id].desc+=' · '+effect;
// 刀为本：斧宽而重、枪长而窄、锤慢而震
var WTYPE = {
  blade: {name:'刀', dmg:1,    len:1,    cd:1,    arcAdd:0},
  axe:   {name:'斧', dmg:1.55, len:0.86, cd:1.35, arcAdd:0.45, chop:2},
  spear: {name:'枪', dmg:0.95, len:1.75, cd:0.82, arc:0.62},
  hammer:{name:'锤', dmg:1.9,  len:0.8,  cd:1.6,  arcAdd:-0.25, quake:1}
};
for(const [id,name,ch,where,cost,stats,desc] of SKILL_RELICS){
  ITEMS[id]={name,ch,desc,stats,kind:'gear',slot:'relic'};
  RECIPES.push({id,name,ch,where,cost,grp:'技能饰品',out:id});
}
var SLOTFULL = {blade:'兵器',guard:'护手',grip:'刀柄',armor:'护甲',relic:'饰一',charm:'饰二',relic2:'饰三',relic3:'饰四'};
var bagTab='inv', eqSel=null, dragJust=false, dropHoming=false, anvilOpen=false;

// 每份妖材可在行囊里加工一次，图鉴和合成界面共用同一份产物表。
const TROPHY_YIELDS={
  dog:['gu',2], fox:['band',2], wolf:['whet',1], boar:['nail',3],
  ink:['mo',2], charger:['tie',2], spitter:['song',2], splitter:['gem',1], mini:['mo',1],
  deepone:['han',2], color:['gem',1], tentacle:['cord',2], rakshasa:['whet',2],
  garuda:['jin',2], asura:['tie',4], minotaur:['tong',5], medusa:['shui',3],
  cyclops:['brick',4], anubis:['jin',3], scarab:['jin',2], berserker:['salve',2],
  valkyrie:['yin',3], xingtian:['han',3], nine_fox:['pill_high',1],
  bat:['salve',1], geode:['yu',2], crane:['cord',1], kite:['yin',2],
  wick:['camp_pack',1], salamander:['song',3], ray:['han',2], jelly:['shui',2],
  moth:['yu',2], thorn:['cao',3],
  wolfking:['pill_high',1], giant:['brick',8], stonebell:['gem',2], stormbird:['yin',6],
  jiao:['shui',6], mandrill:['jin',5], bloodbat:['pill_high',2], sunhart:['gem',3],
  flame:['jin',8], frost:['han',8], cthulhu:['gem',4], asura_king:['pill_high',3],
  jormungandr:['han',10], kiln:['jin',10], whale:['pill_high',3]
};

// 除了图鉴专属物，首领的固定材料还可用于备战下一章。图鉴直接读取这张表。
const BOSS_MATERIALS={
  wolfking:{gu:6,mo:4,yin:2,gem:1}, giant:{shi:8,tie:5,mo:4,gem:1},
  stonebell:{yu:5,han:3,mo:4,gem:1}, stormbird:{teng:5,yin:4,mo:4,gem:1},
  jiao:{shui:5,han:3,mo:4,gem:1}, mandrill:{gu:7,jin:4,song:3,gem:1},
  bloodbat:{mo:6,gu:5,yu:4,gem:1}, sunhart:{song:5,jin:4,teng:4,gem:1},
  flame:{jin:6,gu:5,song:4,gem:1}, frost:{han:6,yin:4,shui:4,gem:1},
  kiln:{tie:8,jin:5,gu:6,gem:1}, whale:{shui:7,han:5,yu:5,gem:1},
  asura_king:{jin:7,han:5,yin:5,gem:2}, jormungandr:{shui:6,mo:6,han:6,gem:2},
  cthulhu:{mo:10,yu:8,lingzhi:2,gem:3}
};
const MYTH_RELICS={
  asura_king:{name:'六道火轮',ch:'轮',stats:{firewheel:1},desc:'闪身时向六方射出灼烧敌人的轮刃。'},
  jormungandr:{name:'衔尾蛇戒',ch:'蛇',stats:{fangs:1},desc:'每四次挥斩，射出三枚能穿透敌人的毒牙。'},
  cthulhu:{name:'沉眠之瞳',ch:'瞳',stats:{dreameye:1},desc:'施放怒斩或妖物绝技时，额外放出五枚追踪邪眼。'}
};

function bossWeapon(name,ch,wtype,tint,stats,effect){
  return {kind:'gear',slot:'blade',name,ch,wtype,tint,stats,effect};
}
const BOSS_WEAPONS={
  wolfking:bossWeapon('啸月刀','啸','blade','#c6e6ff',{dmgMul:1.35,lenAdd:9,crit:0.12},'暴击率 +12%'),
  giant:bossWeapon('撼岳锤','岳','hammer','#ffbc67',{dmgMul:1.3,lenAdd:10,hp:24},'生命上限 +24'),
  stonebell:bossWeapon('暮钟锤','钟','hammer','#a4eded',{dmgMul:1.25,lenAdd:12,shock:1},'挥击震出冲击波'),
  stormbird:bossWeapon('惊雷枪','雷','spear','#bcafff',{dmgMul:1.25,lenAdd:7,chain:1},'每三击引一次连锁雷'),
  jiao:bossWeapon('逆鳞枪','鳞','spear','#76f4c4',{dmgMul:1.55,lenAdd:15,freeze:1},'命中减速 2 秒'),
  mandrill:bossWeapon('赤面钺','魈','axe','#f88760',{dmgMul:1.6,lenAdd:14,wrath:1},'击杀积怒 +45%'),
  bloodbat:bossWeapon('饮夜刀','夜','blade','#ff7192',{dmgMul:1.65,lenAdd:16,lifesteal:0.06},'吸取 6% 伤害为生命'),
  sunhart:bossWeapon('逐日枪','曦','spear','#ffde72',{dmgMul:1.55,lenAdd:13,throwB:1},'挥击射出一道飞刃'),
  flame:bossWeapon('焚天斧','焚','axe','#ff7b38',{dmgMul:1.95,lenAdd:20,burn:3},'命中引燃 3 秒'),
  frost:bossWeapon('凝霜刀','霜','blade','#75e0ff',{dmgMul:2.05,lenAdd:28,freeze:2,crit:0.1},'命中减速 3.2 秒，暴击率 +10%'),
  kiln:bossWeapon('熔心锤','熔','hammer','#ff4835',{dmgMul:1.9,lenAdd:21,shock:2,burn:1},'引燃目标并震出冲击波'),
  whale:bossWeapon('吞海锤','鲸','hammer','#48cfff',{dmgMul:2,lenAdd:25,drink:6,hp:30},'生命上限 +30，每斩一敌回复 6 点'),
  cthulhu:bossWeapon('沉眠之刃','渊','blade','#86e997',{dmgMul:2.12,lenAdd:30,throwB:2,mythRed:0.2},'挥击射出两道飞刃，神话伤害减免 20%'),
  asura_king:bossWeapon('修罗六道斧','修','axe','#ff556c',{dmgMul:2.1,lenAdd:22,echo:1},'挥击后追加一次残影斩'),
  jormungandr:bossWeapon('环世蛇矛','蟒','spear','#d7ff74',{dmgMul:2.08,lenAdd:25,venom:1,lifesteal:0.04},'近战命中施毒 3 秒，吸血 4%')
};

function registerMonsterLoot(souls){
  for(const [id,def] of Object.entries(souls)){
    const trace='trace_'+id, [out,n]=TROPHY_YIELDS[id], product=ITEMS[out];
    const result=product.name+(n>1?' ×'+n:'');
    const ch=def.loot.slice(-1);
    MATCH[trace]=ch;
    ITEMS[trace]={name:def.loot,ch,kind:'mat',source:id,
      desc:def.name+'专属稀有掉落。可在行囊炼制'+result+'，或在工作台/锻器台打造高阶神兵法宝。'};
    RECIPES.push({id:'refine_'+id,where:'bag',trace,ch:product.ch,name:def.loot+' → '+result,
      desc:product.desc,cost:{[trace]:1},out,n});
    const weapon=BOSS_WEAPONS[id];
    if(!weapon) continue;
    const key='relicWeapon_'+id;
    MATCH[key]=weapon.ch;
    ITEMS[key]={...weapon,bossId:id,
      desc:def.name+'专属 · 伤害 +'+Math.round(100*(weapon.stats.dmgMul-1))+'%，长度 +'+weapon.stats.lenAdd+'。'+weapon.effect+'。'};
  }
  for(const [id,relic] of Object.entries(MYTH_RELICS)){
    const key='relicMyth_'+id,trace='trace_'+id;
    MATCH[key]=relic.ch;
    ITEMS[key]={...relic,bossId:id,kind:'gear',slot:'relic',tint:BOSS_SHOTS[id].color};
    RECIPES.push({id:key,where:'anvil',grp:'神话饰品',ch:relic.ch,name:relic.name,
      cost:{[trace]:2,gem:1},out:key,desc:relic.desc});
  }
  RECIPES.push(
    {id:'craft_wolf_fang',    where:'bench', grp:'妖材秘炼', ch:'月', name:'啸月牙坠',   cost:{trace_wolf:2,trace_dog:2,yin:2},       out:'charm_wolf_fang',    desc:'妖材锻造 · 暴击 +14%，怒斩 +28%'},
    {id:'craft_boar_tusk',    where:'bench', grp:'妖材秘炼', ch:'牙', name:'獠牙重护',   cost:{trace_boar:2,tie:4,gu:3},              out:'guard_boar_tusk',    desc:'妖材锻造 · 生命 +46，减伤 8%'},
    {id:'craft_garuda_grip',  where:'bench', grp:'妖材秘炼', ch:'翎', name:'金翎缠柄',   cost:{trace_garuda:2,teng:4,yu:2},           out:'grip_garuda_feather',desc:'妖材锻造 · 出手快 22%，走位 +8%'},
    {id:'craft_flame_core',   where:'anvil', grp:'妖材秘炼', ch:'炎', name:'焚炎心印',   cost:{trace_flame:1,trace_salamander:2,jin:4},out:'charm_flame_core',  desc:'妖材秘炼 · 附带灼烧，怒斩 +35%'},
    {id:'craft_nine_fox',     where:'anvil', grp:'妖材秘炼', ch:'狐', name:'九尾魅珠',   cost:{trace_nine_fox:2,gem:1,yu:4},          out:'relic_nine_fox',     desc:'妖材秘炼 · 吸血 6%，暴击 +15%，移速 +10%'},
    {id:'craft_storm_bone',   where:'anvil', grp:'妖材秘炼', ch:'雷', name:'鸣雷佩',     cost:{trace_stormbird:1,trace_kite:2,yin:4}, out:'relic_storm_bone',   desc:'妖材秘炼 · 连锁雷 + 雷伤 + 移速'},
    {id:'craft_frost_armor',  where:'anvil', grp:'妖材秘炼', ch:'霜', name:'玄霜宝甲',   cost:{trace_frost:1,trace_geode:2,han:6},    out:'armor_frost_core',   desc:'妖材秘炼 · 生命 +145，减伤 28%，寒霜减速'}
  );
}

// 以 +x 为刃尖方向画兵器
function drawWeaponShape(type, L, itemId){
  ctx.lineCap='round'; ctx.lineJoin='round';
  if(drawOddWeapon(type,L,itemId))return;
  if(type==='blade'){
    bladePath(L); ctx.fillStyle='#191713'; ctx.fill();
    ctx.fillStyle='#A8332A'; ctx.fillRect(6,-8,5,16);
    ctx.fillStyle='#2C4652'; ctx.fillRect(-3,-4.6,10,9.2);
  } else if(type==='axe'){
    ctx.strokeStyle='#5A4128'; ctx.lineWidth=5;
    ctx.beginPath(); ctx.moveTo(-6,0); ctx.lineTo(L*0.98,0); ctx.stroke();
    ctx.fillStyle='#191713';
    ctx.beginPath();
    ctx.moveTo(L*0.64,-2); ctx.lineTo(L*0.60,-14);
    ctx.quadraticCurveTo(L*0.70,-30, L*0.94,-30);
    ctx.quadraticCurveTo(L*1.06,-18, L*0.98,-2);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(L*0.70,2); ctx.lineTo(L*0.78,12); ctx.lineTo(L*0.88,2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle='rgba(246,240,224,0.7)'; ctx.lineWidth=1.3;
    ctx.beginPath(); ctx.moveTo(L*0.70,-28); ctx.quadraticCurveTo(L*0.92,-31, L*1.0,-18); ctx.stroke();
    ctx.fillStyle='#2C4652'; ctx.fillRect(-6,-3.5,12,7);
  } else if(type==='spear'){
    ctx.strokeStyle='#6B5234'; ctx.lineWidth=3.6;
    ctx.beginPath(); ctx.moveTo(-10,0); ctx.lineTo(L*0.84,0); ctx.stroke();
    ctx.fillStyle='#191713';
    ctx.beginPath(); ctx.moveTo(L*0.80,0); ctx.lineTo(L*0.88,-7); ctx.lineTo(L+12,0); ctx.lineTo(L*0.88,7); ctx.closePath(); ctx.fill();
    ctx.strokeStyle='rgba(246,240,224,0.7)'; ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(L*0.86,0); ctx.lineTo(L+9,0); ctx.stroke();
    var sw=Math.sin(G.t*6)*2.5;
    ctx.strokeStyle='rgba(168,51,42,0.9)'; ctx.lineWidth=1.8;
    for(var q=-1;q<=1;q++){
      ctx.beginPath(); ctx.moveTo(L*0.80,0); ctx.quadraticCurveTo(L*0.74, q*6+sw, L*0.66, q*9+sw*1.5); ctx.stroke();
    }
  } else if(type==='hammer'){
    ctx.strokeStyle='#5A4128'; ctx.lineWidth=5;
    ctx.beginPath(); ctx.moveTo(-6,0); ctx.lineTo(L*0.8,0); ctx.stroke();
    ctx.fillStyle='#191713';
    ctx.fillRect(L*0.74,-19,22,38);
    ctx.fillStyle='rgba(246,240,224,0.25)';
    ctx.fillRect(L*0.74+3,-19,3,38);
    ctx.fillStyle='rgba(168,51,42,0.85)';
    ctx.fillRect(L*0.74-2,-4,26,8);
    ctx.fillStyle='#2C4652'; ctx.fillRect(-6,-3.5,12,7);
  }
  const weapon=ITEMS[itemId];
  if(weapon?.bossId){
    ctx.save();
    const x=type==='hammer'?L*0.74+11:L*0.82, y=type==='axe'?-15:0;
    ctx.shadowColor=ctx.strokeStyle=ctx.fillStyle=weapon.tint;
    ctx.shadowBlur=7+Math.sin(G.t*5)*2;
    ctx.lineWidth=1.8;
    ctx.beginPath();
    ctx.moveTo(12,0);
    ctx.quadraticCurveTo(L*0.60,type==='blade'?4:0,x,y);
    ctx.stroke();
    ctx.translate(x,y);
    ctx.beginPath();
    ctx.moveTo(-9,0); ctx.lineTo(0,-5); ctx.lineTo(11,0); ctx.lineTo(0,5);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle='#fff8df'; ctx.fillRect(-2,-2,4,4);
    ctx.restore();
  }
  ctx.lineCap='butt'; ctx.lineJoin='miter';
}


