const { chromium } = require('playwright');
const ONLY = process.argv[2] || 'crawl';
(async () => { const b = await chromium.launch();
const combos = ONLY === 'crawl' ? ['en','ar','fr','es','de','it','tr'].flatMap((l,i)=>[[l, ['moon','cloud','line','glass','sunset'][i%5], 'dark'], [l, ['glass','sunset','moon','cloud','line'][i%5], 'light']]) : [['en','moon','dark'],['ar','cloud','light']];
const all = new Map(); let count = 0;
for (const [lang, style, mode] of combos) for (const data of (ONLY === 'crawl' ? ['empty','rich'] : ['evil'])) {
  const p = await (await b.newContext({ viewport:{width:340,height:700} })).newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message + ' @' + (e.stack||'').split('\n')[1]));
  await p.addInitScript(([l,s,m]) => { localStorage.setItem('kesh.lang',l); localStorage.setItem('kesh.style',s); localStorage.setItem('kesh.theme', JSON.stringify({mode:m,accent:'purple'})); localStorage.setItem('kesh.tour','1'); }, [lang,style,mode]);
  await p.route(/^https?:/, (r)=>r.abort());
  await p.goto('file://' + require('path').resolve(__dirname, '../app/src/main/assets/index.html')); await p.waitForTimeout(500);
  await p.click('[data-a=skip]'); await p.fill('#wallet','72000'); await p.fill('#house','19000'); await p.click('[data-a=start]'); await p.waitForTimeout(200);
  const result = await p.evaluate(async (data) => {
    const found = [], pause = () => new Promise((r) => setTimeout(r, 25));
    window.__pwned = [];
    if (data === 'rich') {
      book('Coffee','Food',-150,D.pockets[0].id,'Coffee'); D.goals.push({id:900,name:'Phone',need:80000,have:8000,icon:'phone'});
      D.debts.push({id:901,who:'Sam',v:500,at:Date.now(),due:today()}); D.recur.push({id:902,name:'Net',v:-2000,every:'month',next:Date.now()+864e5,pid:D.pockets[0].id}); D.quick.push({id:903,name:'Bus',v:30,cat:'Transport',pid:D.pockets[0].id}); D.budgets.Food=5000;
      for (const k of Object.keys(LISTS)) P()[k].push({id:904,...Object.fromEntries(Object.entries(LISTS[k]).map(([f,t])=>[f,t==='n'?100:(f==='cur'?'EUR':f==='date'||f==='until'?today():'Test')]))});
      save();
    }
    if (data === 'evil') {
      const x = (n) => `"'><img src=x onerror="__pwned.push('${n}')">`;
      const raw = JSON.parse(JSON.stringify(D));
      raw.pockets[0].name = x('pocket'); raw.txs = [{id:910,title:x('title'),cat:x('cat'),v:-10,pid:raw.pockets[0].id,at:Date.now(),note:x('note'),rc:x('rc'),tags:x('tags')}];
      raw.goals = [{id:911,name:x('goal'),need:100,have:1,icon:x('gicon'),deadline:x('deadline')}];
      raw.debts = [{id:912,who:x('who'),v:5,at:Date.now(),due:x('due')}];
      raw.recur = [{id:913,name:x('recur'),title:x('rtitle'),cat:x('rcat'),v:-5,every:x('every'),next:Date.now(),pid:raw.pockets[0].id}];
      raw.quick = [{id:914,name:x('quick'),v:5,cat:x('qcat'),pid:raw.pockets[0].id}];
      raw.cats = [x('custom'), {name:x('custom2'),icon:x('cicon')}]; raw.circles=[{id:915,name:x('circle'),v:5,members:[x('member')],turn:0,paid:[]}]; raw.assets=[{id:916,name:x('asset'),v:5}]; raw.fx=[{id:917,cur:x('fxcur'),v:5}];
      raw.rates = { [x('ratek')]: x('ratev') }; raw.view = x('view'); raw.username = x('user'); raw.name = x('name'); raw.photo = x('photo'); raw.budgets = { [x('budget')]: 5 }; raw.loanBook = { [x('lb')]: x('lbv') };
      raw.cards = { [x('card')]: true }; raw.rateMode = x('rm');
      raw.plus = {}; for (const k of Object.keys(LISTS)) raw.plus[k] = [{id:920,...Object.fromEntries(Object.entries(LISTS[k]).map(([f,t])=>[f,x(k+'.'+f)]))}];
      raw.plus.wallets=[{id:921,name:x('wname'),cur:x('wcur'),v:5}]; raw.plus.looks={[raw.pockets[0].id]:{icon:x('licon'),color:x('lcolor')}}; raw.plus.tags=[x('ptag')];
      try { D = clean(raw); save(); } catch (e) { found.push('clean threw ' + e.message); }
    }
    for (const name of Object.keys(SCREENS)) {
      if (name === 'welcome') continue;
      try {
        V = { screen: name, pid: D.pockets[0].id, from: D.pockets[0].id, to: D.pockets[1].id, dir: 1, moved: 1, type: 'out', cat: 'Food' }; render(); await pause();
        if (name === 'tx') { V.amt = '50'; V.step = 2; render(); await pause(); }
        if (name === 'canbuy') { V.price = '500'; render(); await pause(); }
        const m = document.querySelector('main'), text = m.innerText;
        if (/undefined|NaN|\[object|Infinity/.test(text) && data !== 'evil') found.push(name + ': bad text ' + text.match(/.{0,30}(undefined|NaN|\[object|Infinity).{0,20}/)[0]);
        if (m.scrollWidth > m.clientWidth + 2) found.push(name + ': wider than screen by ' + (m.scrollWidth - m.clientWidth));
      } catch (e) { found.push(name + ': ' + e.message); }
    }
    await new Promise((r) => setTimeout(r, 300));
    return { found, screens: Object.keys(SCREENS).length, pwned: [...new Set(window.__pwned)] };
  }, data);
  count = result.screens;
  for (const f of [...result.found, ...errs, ...result.pwned.map((x)=>'INJECTED via '+x)]) { const k = f; if (!all.has(k)) all.set(k, []); all.get(k).push(`${lang}/${style}/${mode}/${data}`); }
  await p.context().close();
}
console.log('screens', count, 'problems', all.size); for (const [k,v] of [...all].slice(0,60)) console.log(k.slice(0,170), '|', v.length, v[0]);
await b.close(); })();
