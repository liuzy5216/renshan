import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

// 每次启动使用独立页面与内存存储，重载时仅传递存档字符串。
export function launch(store = {}) {
  const noop = () => {};
  const elements = new Map();
  const canvas = new Proxy({ createRadialGradient: () => ({ addColorStop: noop }) }, {
    get: (obj, key) => obj[key] ?? noop
  });
  function element(id) {
    if (!elements.has(id)) elements.set(id, {
      id, style: {}, dataset: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
      insertAdjacentHTML: noop, setAttribute: noop,
      addEventListener(type, handler) { this[type] = handler },
      width: 320, getContext: () => canvas, appendChild: noop, remove: noop, querySelector: element,
      querySelectorAll: () => [], focus: noop, scrollIntoView: noop
    });
    return elements.get(id);
  }
  const game = createContext({
    document: { body: element('body'), getElementById: element, createElement: element },
    window: { matchMedia: () => ({ matches: false }), addEventListener: noop },
    localStorage: { getItem: key => store[key] ?? null, setItem: (key, value) => { store[key] = value } },
    input: {}, stickL: {}, stickR: {}, makePart: noop, setTimeout: noop, clearTimeout: noop
  });
  for (const name of ['config','hunts','bossMoves', 'terrain', 'items', 'world','flight','ruins','trade', 'sunlight', 'entities', 'ui', 'realms','frontier','armory','arts','vision','perception','conditions','journey','epochs','starfall','paint','bossArt','illustrations', 'bestiary', 'heroes','powers','research','discovery','construction','settlement','controls','yuzu']) {
    const file = new URL('../js/' + name + '.js', import.meta.url);
    runInContext(readFileSync(file, 'utf8'), game, {filename: file.pathname});
  }
  game.SFX = { unlock: noop, wave: noop, level: noop, soul: noop, hit: noop, kill: noop, pick: noop, hurt: noop };
  game.loadMeta();
  game.createHero = (name, trait, legacy = null) => {
    game.renderSaves('create', legacy);
    element('heroName').value = name;
    const form = { id: 'heroForm', querySelector: () => ({dataset: {trait}}) };
    element('saveList').submit({target: form, preventDefault: noop});
  };
  return game;
}

export function launchScene(store={}){
  const game=launch(store),noop=()=>{};
  Object.assign(game,{Image:class{},performance:{now:()=>0},requestAnimationFrame:noop});
  Object.assign(game.document,{addEventListener:noop,querySelectorAll:()=>[]});
  game.cv.getBoundingClientRect=()=>({width:1080,height:720});
  game.ctx.createImageData=()=>({data:new Uint8Array(4)});
  game.ctx.createLinearGradient=game.ctx.createRadialGradient;
  game.ctx.measureText=()=>({width:40});
  game.SFX=new Proxy(game.SFX,{get:(obj,k)=>obj[k]??noop});
  for(const name of ['scene','game']){
    runInContext(readFileSync(new URL('../js/'+name+'.js',import.meta.url),'utf8'),game,{filename:name});
  }
  return game;
}
