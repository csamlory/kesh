/* ---------- year story, "can I buy it?", price memory and the savings garden ---------- */
const NY_WORDS = [
  ['Your year', 'حصاد السنة', 'Votre année', 'Tu año', 'Dein Jahr', 'Il tuo anno', 'Yılınız'],
  ['Can I buy it?', 'هل أقدر أشتريها؟', 'Puis-je l’acheter ?', '¿Puedo comprarlo?', 'Kann ich es kaufen?', 'Posso comprarlo?', 'Alabilir miyim?'],
  ['Prices', 'الأسعار', 'Prix', 'Precios', 'Preise', 'Prezzi', 'Fiyatlar'],
  ['Garden', 'الحديقة', 'Jardin', 'Jardín', 'Garten', 'Giardino', 'Bahçe'],
  ['Price (DA)', 'السعر (دج)', 'Prix (DA)', 'Precio (DA)', 'Preis (DA)', 'Prezzo (DA)', 'Fiyat (DA)'],
  ['What is it? (optional)', 'ما هي؟ (اختياري)', 'C’est quoi ? (facultatif)', '¿Qué es? (opcional)', 'Was ist es? (optional)', 'Cos’è? (facoltativo)', 'Nedir? (isteğe bağlı)'],
  ['Type a price to see what it changes.', 'اكتبي السعر لتري ماذا يتغير.', 'Saisissez un prix pour voir l’effet.', 'Escribe un precio para ver qué cambia.', 'Gib einen Preis ein, um die Wirkung zu sehen.', 'Scrivi un prezzo per vedere cosa cambia.', 'Neyin değiştiğini görmek için fiyat yazın.'],
  ['Go ahead', 'نعم، تقدرين', 'Allez-y', 'Adelante', 'Nur zu', 'Vai pure', 'Alabilirsiniz'],
  ['Yes, but the month gets tight', 'نعم، لكن الشهر سيضيق', 'Oui, mais le mois sera serré', 'Sí, pero el mes quedará justo', 'Ja, aber der Monat wird knapp', 'Sì, ma il mese sarà stretto', 'Evet, ama ay sıkışır'],
  ['Only by using goal or bill money', 'فقط من مال الأهداف أو الفواتير', 'Seulement avec l’argent des objectifs ou factures', 'Solo usando dinero de metas o facturas', 'Nur mit Geld für Ziele oder Rechnungen', 'Solo usando i soldi di obiettivi o bollette', 'Yalnızca hedef ya da fatura parasıyla'],
  ['Not enough cash', 'المال لا يكفي', 'Pas assez d’argent', 'No alcanza el dinero', 'Nicht genug Geld', 'Soldi insufficienti', 'Nakit yetmiyor'],
  ['Each day for the rest of the month', 'لكل يوم حتى آخر الشهر', 'Par jour jusqu’à la fin du mois', 'Por día hasta fin de mes', 'Pro Tag bis Monatsende', 'Al giorno fino a fine mese', 'Ay sonuna kadar günlük'],
  ['Now', 'الآن', 'Maintenant', 'Ahora', 'Jetzt', 'Ora', 'Şimdi'],
  ['After', 'بعد الشراء', 'Après', 'Después', 'Danach', 'Dopo', 'Sonra'],
  ['Days your goals slip', 'أيام يتأخرها هدفك', 'Jours de retard sur vos objectifs', 'Días que se retrasan tus metas', 'Tage Verzögerung bei Zielen', 'Giorni di ritardo sugli obiettivi', 'Hedeflerin gecikeceği gün'],
  ['Buy it', 'سأشتريها', 'Je l’achète', 'Comprarlo', 'Kaufen', 'Compralo', 'Al'],
  ['Wait, add to wishlist', 'أنتظر، أضيفها للأمنيات', 'Attendre, ajouter aux envies', 'Esperar, añadir a deseos', 'Warten, zur Wunschliste', 'Aspetta, aggiungi ai desideri', 'Bekle, istek listesine ekle'],
  ['Added to wishlist', 'أضيفت للأمنيات', 'Ajouté aux envies', 'Añadido a deseos', 'Zur Wunschliste hinzugefügt', 'Aggiunto ai desideri', 'İstek listesine eklendi'],
  ['Search a purchase', 'ابحثي عن شيء اشتريته', 'Chercher un achat', 'Buscar una compra', 'Einkauf suchen', 'Cerca un acquisto', 'Alışveriş ara'],
  ['Describe your expenses and their prices show up here.', 'صفي مصاريفك وستظهر أسعارها هنا.', 'Décrivez vos dépenses et leurs prix s’affichent ici.', 'Describe tus gastos y sus precios aparecerán aquí.', 'Beschreibe Ausgaben, dann erscheinen ihre Preise hier.', 'Descrivi le spese e i prezzi appariranno qui.', 'Harcamaları tanımlayın, fiyatları burada görünür.'],
  ['Same price', 'نفس السعر', 'Même prix', 'Mismo precio', 'Gleicher Preis', 'Stesso prezzo', 'Aynı fiyat'],
  ['Times bought', 'مرات الشراء', 'Nombre d’achats', 'Veces comprado', 'Gekauft', 'Volte', 'Alım sayısı'],
  ['Flower: within budget. Gold: nothing spent.', 'زهرة: ضمن الميزانية. ذهبية: بلا أي صرف.', 'Fleur : budget tenu. Or : rien dépensé.', 'Flor: dentro del presupuesto. Oro: sin gastos.', 'Blume: im Budget. Gold: nichts ausgegeben.', 'Fiore: nel budget. Oro: nessuna spesa.', 'Çiçek: bütçe içinde. Altın: harcama yok.'],
  ['Flowers this month', 'أزهار هذا الشهر', 'Fleurs ce mois-ci', 'Flores este mes', 'Blumen diesen Monat', 'Fiori questo mese', 'Bu ayki çiçekler'],
  ['Earlier month', 'الشهر السابق', 'Mois précédent', 'Mes anterior', 'Voriger Monat', 'Mese precedente', 'Önceki ay'],
  ['Later month', 'الشهر التالي', 'Mois suivant', 'Mes siguiente', 'Nächster Monat', 'Mese successivo', 'Sonraki ay'],
  ['Your money came in', 'المال الذي دخل', 'Argent reçu', 'Dinero que entró', 'Eingenommen', 'Soldi entrati', 'Gelen para'],
  ['Your money went out', 'المال الذي خرج', 'Argent dépensé', 'Dinero que salió', 'Ausgegeben', 'Soldi usciti', 'Giden para'],
  ['Most of it went to', 'أكثر ما صرفتِ عليه', 'Surtout pour', 'Sobre todo en', 'Das meiste ging an', 'Soprattutto per', 'En çok harcanan'],
  ['Biggest single expense', 'أكبر عملية صرف', 'Plus grosse dépense', 'Mayor gasto', 'Größte Ausgabe', 'Spesa più grande', 'En büyük harcama'],
  ['Your most expensive day', 'أغلى يوم', 'Votre jour le plus cher', 'Tu día más caro', 'Dein teuerster Tag', 'Il giorno più caro', 'En pahalı gününüz'],
  ['Days without spending', 'أيام بلا صرف', 'Jours sans dépense', 'Días sin gastar', 'Tage ohne Ausgaben', 'Giorni senza spese', 'Harcamasız günler'],
  ['Saved in your goals now', 'المدّخر في أهدافك الآن', 'Épargné pour vos objectifs', 'Ahorrado en tus metas', 'Für Ziele gespart', 'Messo da parte per gli obiettivi', 'Hedeflerde biriken'],
  ['Happy new year', 'سنة سعيدة', 'Bonne année', 'Feliz año', 'Frohes neues Jahr', 'Buon anno', 'Mutlu yıllar'],
  ['Tap to continue', 'اضغطي للمتابعة', 'Touchez pour continuer', 'Toca para continuar', 'Zum Fortfahren tippen', 'Tocca per continuare', 'Devam için dokunun'],
  ['Nothing was recorded that year yet.', 'لا شيء مسجل في تلك السنة بعد.', 'Rien d’enregistré cette année-là.', 'Aún no hay nada de ese año.', 'Für dieses Jahr ist noch nichts erfasst.', 'Ancora nulla per quell’anno.', 'O yıl için henüz kayıt yok.']
];
if (WORD_AT) NY_WORDS.forEach((row) => { AR[row[0]] = row[WORD_AT]; });

const digits = (v) => Number(String(v || '').replace(/\D/g, '').slice(0, 10));
const dayStart = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const spending = (x) => x.v < 0 && real(x);
const localDay = (t, opts) => new Date(t).toLocaleDateString(LANG === 'ar' ? 'ar-DZ' : LANG, opts);

/* --- can I buy it? --- */
function weigh(price) {
  const now = new Date(), end = new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime();
  const bills = -D.recur.filter((r) => r.v < 0 && r.next < end).reduce((a, r) => a + r.v, 0);
  const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1;
  const free = total() - reserved() - bills, spent = spentDay(now.getTime());
  const per = (p) => Math.max(0, Math.floor((free + spent - p) / days));
  const before = per(0), after = per(price);
  const kind = price > total() ? 'no' : price > free ? 'dip' : after < before / 2 ? 'tight' : 'yes';
  // How long what is put aside each day takes to earn the price back (needs two weeks of history).
  const first = D.txs.length ? Math.min(...D.txs.map((x) => x.at)) : Date.now(), span = Math.min(90, (Date.now() - first) / 864e5);
  const net = D.txs.filter((x) => real(x) && x.at > Date.now() - 90 * 864e5).reduce((a, x) => a + x.v, 0);
  const slip = span >= 14 && net > 0 && D.goals.some((g) => g.have < g.need) ? Math.ceil(price / (net / span)) : 0;
  return { kind, before, after, slip };
}
const VERDICTS = { yes: 'Go ahead', tight: 'Yes, but the month gets tight', dip: 'Only by using goal or bill money', no: 'Not enough cash' };
function verdict() {
  const price = digits(V.price);
  if (!price) return '<span class="muted">Type a price to see what it changes.</span>';
  const w = weigh(price);
  return `<div class="orb-v ${w.kind}"><b>${VERDICTS[w.kind]}</b></div><span class="muted">Each day for the rest of the month</span>
    <div class="two orbs"><div class="white">Now<br><b>${money(w.before)}</b></div><div class="purple">After<br><b>${money(w.after)}</b></div></div>
    ${w.slip ? `<div class="row card"><span class="grow">Days your goals slip</span><b>${w.slip}</b></div>` : ''}
    ${w.kind === 'no' ? '' : '<button class="btn" data-a="buyNow">Buy it</button>'}<button class="ghost" data-a="buyLater">Wait, add to wishlist</button>`;
}
SCREENS.canbuy = () => ['Can I buy it?', `${field('price', 'Price (DA)', true, 'bigfield')}${field('pname', 'What is it? (optional)')}<div id="verdict">${verdict()}</div>`];
ACTIONS.buyNow = () => { const price = digits(V.price), name = (V.pname || '').trim(); go('spend'); V.amt = String(price); V.note = name; };
ACTIONS.buyLater = () => {
  push('wish', { name: (V.pname || '').trim() || num(digits(V.price)), v: digits(V.price), at: Date.now() });
  go('wish'); toast('Added to wishlist');
};

/* --- price memory: what did it cost last time? --- */
function priceList() {
  const items = new Map();
  [...D.txs].filter(spending).sort((a, b) => b.at - a.at).forEach((x) => {
    const name = String(x.note || (x.title !== x.cat ? x.title : '')).trim();
    if (!name) return;
    const key = name.toLowerCase();
    if (!items.has(key)) items.set(key, { name, buys: [] });
    items.get(key).buys.push(x);
  });
  const q = (V.priceq || '').trim().toLowerCase();
  const rows = [...items].filter(([k]) => k.includes(q)).slice(0, 40).map(([k, it]) => {
    const [last, prev] = it.buys, diff = prev ? prev.v - last.v : 0, open = V.item === k;
    const change = !prev ? '' : diff ? `<small class="${diff > 0 ? 'up' : 'down'}">${diff > 0 ? '▲' : '▼'} ${money(Math.abs(diff))}</small>` : '<small>Same price</small>';
    return `<button class="card price" data-a="priceOpen" data-v="${esc(k)}"><span class="row"><span class="grow"><b>${esc(it.name)}</b><br><small class="muted">${day(last.at)}</small></span><span class="end"><b>${money(-last.v)}</b>${change}</span></span>
      ${open ? `<span class="row"><span class="grow">Times bought</span><b>${it.buys.length}</b></span>${it.buys.slice(0, 6).map((b) => `<span class="row muted"><span class="grow">${day(b.at)}</span><span>${money(-b.v)}</span></span>`).join('')}` : ''}</button>`;
  });
  return rows.join('') || `<div class="empty">${svg('cash')}<span>Describe your expenses and their prices show up here.</span></div>`;
}
SCREENS.prices = () => ['Prices', `${field('priceq', 'Search a purchase')}<div id="pricelist">${priceList()}</div>`];
ACTIONS.priceOpen = (v) => { V.item = V.item === v ? '' : v; };
document.addEventListener('input', (e) => {
  if (V.screen === 'canbuy' && (e.target.id === 'price' || e.target.id === 'pname')) { V[e.target.id] = e.target.value; document.getElementById('verdict').innerHTML = verdict(); }
  if (V.screen === 'prices' && e.target.id === 'priceq') { V.priceq = e.target.value; document.getElementById('pricelist').innerHTML = priceList(); }
});

/* --- the savings garden: a flower for each day kept within what it allowed --- */
const bloom = (cls) => `<svg viewBox="0 0 40 40" class="bloom ${cls}" aria-hidden="true">${[0, 60, 120, 180, 240, 300].map((a) => `<circle cx="20" cy="10" r="8" transform="rotate(${a} 20 20)"/>`).join('')}<circle class="heart" cx="20" cy="20" r="6"/></svg>`;
function plot(date) {
  const from = dayStart(date), now = dayStart(new Date());
  const first = D.txs.length ? dayStart(new Date(Math.min(...D.txs.map((x) => x.at)))) : now;
  if (from > now || from < first) return 'none';
  const had = total() - D.txs.filter((x) => x.at >= from).reduce((a, x) => a + x.v, 0);
  const left = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate() - date.getDate() + 1;
  const spent = spentDay(from + 432e5);
  if (!spent) return from === now ? 'bud' : 'gold';
  return spent <= Math.max(0, Math.floor((had - reserved()) / left)) ? (from === now ? 'bud' : 'flower') : 'dry';
}
SCREENS.garden = () => {
  const now = new Date(), back = V.gm || 0, month = new Date(now.getFullYear(), now.getMonth() - back, 1);
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const states = Array.from({ length: count }, (_, i) => plot(new Date(month.getFullYear(), month.getMonth(), i + 1)));
  const firstAt = D.txs.length ? Math.min(...D.txs.map((x) => x.at)) : Date.now();
  return ['Garden', `<div class="row months"><button class="ib" data-a="gardenMonth" data-v="1" aria-label="Earlier month" ${month.getTime() <= firstAt ? 'disabled' : ''}>‹</button><b class="grow">${localDay(month, { month: 'long', year: 'numeric' })}</b><button class="ib" data-a="gardenMonth" data-v="-1" aria-label="Later month" ${back ? '' : 'disabled'}>›</button></div>
    <div class="garden">${states.map((s, i) => `<span class="plot ${s}">${s === 'gold' || s === 'flower' ? bloom(s) : '<i></i>'}<small>${i + 1}</small></span>`).join('')}</div>
    <div class="row card"><span class="grow">Flowers this month</span><b>${states.filter((s) => s === 'gold' || s === 'flower').length}</b></div>
    <span class="muted">Flower: within budget. Gold: nothing spent.</span>`];
};
ACTIONS.gardenMonth = (v) => { V.gm = Math.max(0, (V.gm || 0) + Number(v)); };

/* --- the year as a story --- */
const storyYear = () => { const now = new Date(); return now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear(); };
function story(year) {
  const all = D.txs.filter((x) => real(x) && new Date(x.at).getFullYear() === year);
  if (!all.length) return [['Nothing was recorded that year yet.', '']];
  const out = all.filter((x) => x.v < 0), sum = (list) => list.reduce((a, x) => a + Math.abs(x.v), 0);
  const group = (key) => Object.entries(out.reduce((m, x) => { const k = key(x); m[k] = (m[k] || 0) - x.v; return m; }, {})).sort((a, b) => b[1] - a[1])[0];
  const slides = [['Your money came in', money(sum(all.filter((x) => x.v > 0)))], ['Your money went out', money(sum(out))]];
  if (out.length) {
    const cat = group((x) => x.cat), worst = group((x) => isoDay(x.at)), big = out.reduce((a, x) => (x.v < a.v ? x : a));
    slides.push(['Most of it went to', esc(cat[0]), money(cat[1])], ['Biggest single expense', money(-big.v), esc(big.note || big.title)],
      ['Your most expensive day', localDay(fromIso(worst[0]), { day: 'numeric', month: 'long' }), money(worst[1])]);
  }
  const start = dayStart(new Date(Math.min(...all.map((x) => x.at)))), stop = Math.min(dayStart(new Date()), new Date(year, 11, 31).getTime());
  const days = Math.round((stop - start) / 864e5) + 1, busy = new Set(out.map((x) => isoDay(x.at))).size;
  slides.push(['Days without spending', String(Math.max(0, days - busy))]);
  if (reserved()) slides.push(['Saved in your goals now', money(reserved())]);
  slides.push(['Happy new year', String(new Date().getMonth() === 0 ? year + 1 : year)]);
  return slides;
}
SCREENS.recap = () => {
  const year = storyYear(), slides = story(year), at = Math.min(V.slide || 0, slides.length - 1), [label, big, note] = slides[at];
  return ['Your year', `<div class="bars">${slides.map((_, i) => `<i class="${i <= at ? 'on' : ''}"></i>`).join('')}</div>
    <button class="story s${at % 4}" data-a="recapNext"><small>${year}</small><span>${label}</span><b>${big}</b>${note ? `<em>${note}</em>` : ''}</button><span class="muted">Tap to continue</span>`];
};
ACTIONS.recapNext = () => { const next = (V.slide || 0) + 1; if (next >= story(storyYear()).length) go('home'); else V.slide = next; };

/* --- four round doors on the home sheet --- */
const homeBeforeNewYear = SCREENS.home;
SCREENS.home = () => {
  const [t, body] = homeBeforeNewYear(), box = document.createElement('div');
  box.innerHTML = body;
  const grab = box.querySelector('.sheet .grab'), month = new Date().getMonth();
  if (!grab) return [t, body];
  const doors = [['canbuy', 'eye', 'Can I buy it?'], ['prices', 'cash', 'Prices'], ['garden', 'heart', 'Garden']];
  if (month === 0 || month === 11) doors.unshift(['recap', 'gift', 'Your year']);
  grab.insertAdjacentHTML('afterend', `<div class="nydoors">${doors.map(([s, i, l]) => door(s, i, l)).join('')}</div>`);
  return [t, box.innerHTML];
};
localisePatterns();
render();
