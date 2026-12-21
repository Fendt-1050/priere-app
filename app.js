(() => {
const $ = s => document.querySelector(s);
const view = $('#view');
const KEY = 'priere-v1';
const DAYS = ['D','L','M','M','J','V','S'];
const DAYN = ['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
const MONTHN = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];

let S = { log:[], intentions:[] };
try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY)||'{}')); } catch(e){}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch(e){} };

// Réglages d'affichage : mode sombre et écran qui ne s'éteint pas
function applyTheme(){
  document.documentElement.dataset.theme = S.dark ? 'dark' : 'light';
  const m = document.querySelector('meta[name=theme-color]'); if(m) m.content = S.dark ? '#12161f' : '#f6f1e7';
}
let wl = null;
async function applyAwake(){
  try {
    if(S.awake !== false && 'wakeLock' in navigator && document.visibilityState === 'visible'){
      if(!wl){ wl = await navigator.wakeLock.request('screen'); wl.addEventListener('release', () => { wl = null; }); }
    } else if(wl){ const w = wl; wl = null; await w.release(); }
  } catch(e){ wl = null; }
}
applyTheme();
const prefetch = () => { if(S.offline !== false && typeof jourPrefetch === 'function') jourPrefetch(7); };
setTimeout(prefetch, 3000);
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible') setTimeout(prefetch, 1500); });
window.addEventListener('online', prefetch);
document.addEventListener('visibilitychange', applyAwake);
['pointerdown','keydown'].forEach(ev => document.addEventListener(ev, () => { if(!wl && S.awake !== false) applyAwake(); }, {passive:true}));
applyAwake();
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const iso = d => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today = () => iso(new Date());
const logDone = t => { S.log.push({d:today(), t, at:Date.now()}); save(); };
const daysSet = () => new Set(S.log.map(l=>l.d));
function streak(){
  const set = daysSet(); let d = new Date(); let n = 0;
  if(!set.has(iso(d))) d.setDate(d.getDate()-1);
  while(set.has(iso(d))){ n++; d.setDate(d.getDate()-1); }
  return n;
}
const mysteryToday = () => MYST_DAY[new Date().getDay()];

let cur = 'home', timer = null, wake = null;
function go(v, arg, nopush){
  clearInterval(timer); timer = null;
  if(wake){ try{wake.release();}catch(e){} wake = null; }
  if(v !== 'missel'){ document.body.classList.remove('missel'); document.querySelectorAll('.mbar, .mjump').forEach(n => n.remove()); }
  cur = v;
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.v === ({reader:'prayers',rosaryrun:'rosary',messedujour:'messe',ordinaire:'messe',ordo1:'messe',missel:'messe'}[v]||v)));
  view.className = 'fade'; void view.offsetWidth;
  const f = ({home, prayers, reader, rosary, rosaryrun, messe, messedujour, ordinaire, ordo1, missel, reglages, sources})[v];
  if(v==='reader' && Array.isArray(arg)) f(arg[0], arg[1]); else f(arg);
  window.scrollTo(0,0);
  if(!nopush){ try { history.pushState({v, arg}, ''); } catch(e){} }
}
// Bouton retour du téléphone : revient à l'écran précédent de l'appli au lieu de la fermer
let skipPop = false;
window.addEventListener('popstate', e => {
  if(skipPop){ skipPop = false; return; }
  const ov = document.querySelector('.mjump');
  if(ov){ ov.remove(); return; } // la liste « Aller à… » est ouverte : on la ferme seulement
  const s = e.state;
  if(s && s.v) go(s.v, s.arg, true); else go('home', undefined, true);
});
document.querySelectorAll('nav button').forEach(b => b.onclick = () => go(b.dataset.v));

function home(){
  const now = new Date(), h = now.getHours();
  const hello = h<5||h>=18 ? 'Bonsoir' : 'Bonjour';
  const byId = i => PRAYERS.find(p=>p.id===i);
  const sug = h<11 ? byId('matin') : (h>=11&&h<14 ? byId('angelus') : (h>=18 ? byId('soir') : null));
  const set = daysSet(); let wk='';
  for(let i=6;i>=0;i--){ const d=new Date(); d.setDate(d.getDate()-i); wk += `<div class="${set.has(iso(d))?'on':''}"><span>${set.has(iso(d))?'✓':''}</span>${DAYS[d.getDay()]}</div>`; }
  const m = MYST[mysteryToday()];
  view.innerHTML = `
    <button class="gear" id="gr" aria-label="Réglages">⚙</button><div class="hero">${ART.hero()}<h1>${hello}</h1><p class="sub">${DAYN[now.getDay()]} ${now.getDate()} ${MONTHN[now.getMonth()]}</p>${ART.fleuron}</div>
    ${ART.dayPic()}
    ${sug?`<div class="card gold"><span class="pill">Suggestion</span><div class="row"><div class="medal">${ART.prayer(sug.id)}</div><div class="grow"><h2 style="margin:.2em 0">${sug.title}</h2><p class="sub" style="margin:0">${sug.sub}</p></div></div><button class="btn" data-p="${sug.id}">Prier maintenant</button></div>`:''}
    ${saintCard()}
    <div class="card"><div class="row"><div class="grow"><b>📿 ${m.n}</b><div class="sub">Pour aujourd'hui · ${m.jours}</div></div><button class="btn small" id="r">Commencer</button></div></div>
    <div class="card"><div class="row"><div class="grow"><b>Série en cours</b></div><span class="pill">${streak()} jour${streak()>1?'s':''}</span></div><div class="week">${wk}</div></div>`;
  view.querySelectorAll('[data-p]').forEach(b => b.onclick = () => go('reader', b.dataset.p));
  $('#r').onclick = () => go('rosary');
  const sm=$('#sm'); if(sm) sm.onclick = () => go('messedujour');
  jourData(today()).then(dat => { const q = citation(dat), el = $('#fq'); if(q && el && cur==='home'){ el.innerHTML = '« ' + esc(q.txt) + ' »<small>' + (q.evangile?'Évangile':'Épître') + (q.ref?' · '+esc(q.ref):'') + '</small>'; el.hidden = false; } }).catch(()=>{});
  $('#gr').onclick = () => go('reglages');
}

const MOIS_D = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const CLS = {1:'1re classe',2:'2e classe'};
const ordoUrl = d => 'https://ordo.fsspx.org/fr/day/' + d + '#texts';
function dayInfo(d){
  const e = (typeof CAL!=='undefined') && CAL[d];
  return e ? {main:e[0], comm:e[1], cl:e[2]} : null;
}
function saintLine(d,i){
  return ''; // le saint du jour vient désormais du calendrier de l'Ordo et de la fiche du jour (martyrologe)
  const e=(typeof SAINTS!=='undefined')&&SAINTS[d.slice(5)]; if(!e) return '';
  const norm=s=>s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
  const core=norm(e[0]).replace(/^(saint|sainte|bienheureux|bienheureuse)\s+/,'');
  const t=i?norm(i.main+' '+i.comm):'', first=core.split(/[ ,]/)[0];
  const saint=/^(saint|sainte|bienheureux|bienheureuse) /.test(norm(e[0]));
  if(!saint || (t && new RegExp('(saint|sainte|saints|saintes) '+first+'(?![a-z-])').test(t))) return '';
  const desc=e[1].replace(/<[^>]+>/g,'');
  return `<p class="sub saint2" style="margin:.7em 0 0;color:var(--tx)"><b>🕊 Saint du jour :</b> ${esc(e[0])}${desc?' <span style="color:var(--mut)">— '+esc(desc)+'</span>':''}</p>`;
}
function saintCard(){
  const d = today(), i = dayInfo(d);
  if(!i) return `<div class="card"><b>📖 Messe du jour</b><p class="sub" style="margin:.3em 0 0">Épître et évangile selon le calendrier traditionnel</p><button class="btn ghost" id="sm">Voir</button></div>`;
  return `<div class="card gold"><span class="pill">Liturgie du jour${i.cl?' · '+CLS[i.cl]:''}</span><h2 style="margin:.4em 0 .1em">${esc(i.main)}</h2>${i.comm?`<p class="sub" style="margin:0">${esc(i.comm)}</p>`:''}${saintLine(d,i)}<p class="quote" id="fq" hidden></p><button class="btn ghost" id="sm">📖 Fiche du jour : saint, épître, évangile</button></div>`;
}
function fmtDate(s){ const [y,m,d]=s.split('-').map(Number); const dt=new Date(y,m-1,d); return DAYN[dt.getDay()]+' '+d+' '+MOIS_D[m-1]+' '+y; }
function shiftDay(s,n){ const [y,m,d]=s.split('-').map(Number); const dt=new Date(y,m-1,d+n); return iso(dt); }
function messedujour(arg){
  let d = arg || today();
  const i = dayInfo(d);
  view.innerHTML = `<div class="head"><div class="medal big">${ART.svg('calice',74)}</div><h1>Messe du jour</h1><p class="sub">Calendrier traditionnel (missel de 1962)</p>${ART.fleuron}</div>
    <div class="row" style="justify-content:space-between"><button class="btn ghost small" id="pd">←</button><b style="text-align:center">${fmtDate(d)}</b><button class="btn ghost small" id="nd">→</button></div>
    ${i ? `<div class="card gold">${i.cl?`<span class="pill">${CLS[i.cl]}</span>`:''}<h2 style="margin:.1em 0 .1em">${esc(i.main)}</h2>${i.comm?`<p class="sub" style="margin:0">+ ${esc(i.comm)}</p>`:''}${saintLine(d,i)}</div>`
      : `<div class="card"><p class="sub" style="margin:0">Cette date est hors du calendrier intégré (jusqu'au ${fmtDate(CAL_END)}). Le lien ci-dessous donne quand même la messe du jour.</p></div>`}
    <div id="fiche"><p class="sub" style="text-align:center">Chargement de la fiche du jour…</p></div>
    <a class="btn ghost" href="${ordoUrl(d)}" target="_blank" rel="noopener" style="text-align:center;text-decoration:none">Ouvrir la messe du jour (latin et français) dans l'Ordo</a>
    <p class="sub" style="text-align:center;margin-top:10px">Textes lus sur l'Ordo de la Fraternité Saint-Pie X (ordo.fsspx.org). Il faut une connexion. Détails dans Réglages › Sources.</p>
    <button class="btn ghost" id="td">Aujourd'hui</button><button class="back" id="bk">← Messe</button>`;
  $('#bk').onclick = () => go('messe');
  jourData(d).then(dat => { const f = $('#fiche'); if(f && cur==='messedujour') f.innerHTML = ficheHtml(dat); })
    .catch(() => { const f = $('#fiche'); if(f && cur==='messedujour') f.innerHTML = '<div class="card"><p class="sub" style="margin:0">La fiche du jour n\'a pas pu être chargée (pas de connexion, ou l\'Ordo ne répond pas). Le lien ci-dessous ouvre la messe du jour.</p></div>'; });
  $('#pd').onclick = () => messedujour(shiftDay(d,-1));
  $('#nd').onclick = () => messedujour(shiftDay(d,1));
  $('#td').onclick = () => messedujour();
}

function messe(){
  view.innerHTML = `<div class="head"><div class="medal big">${ART.svg('calice',74)}</div><h1>Messe</h1><p class="sub">Forme extraordinaire (missel de 1962)</p>${ART.fleuron}</div>${ART.prayerPic('messe')}
    <div class="list">
      <button class="item" id="m0"><span class="ic">${ART.svg('calice',34)}</span><span><b>Mode missel</b><small>Suivre la messe pas à pas : ordinaire et textes du jour</small></span></button>
      <button class="item" id="m1"><span class="ic">${ART.svg('croix',34)}</span><span><b>Messe du jour</b><small>Fête du jour, épître et évangile</small></span></button>
      <button class="item" id="m2"><span class="ic">${ART.svg('calice',34)}</span><span><b>Ordinaire de la messe</b><small>Latin et français, rite par rite</small></span></button>
    </div>`;
  $('#m0').onclick = () => go('missel');
  $('#m1').onclick = () => go('messedujour');
  $('#m2').onclick = () => go('ordinaire');
}

function ordinaire(){
  view.innerHTML = `<button class="back" id="b">← Messe</button><div class="head"><h1>Ordinaire de la messe</h1><p class="sub">Choisis un moment de la messe</p>${ART.fleuron}</div><div class="list">` +
    MESSE.map((m,i)=>`<button class="item" data-i="${i}"><span class="ic num">${i+1}</span><span><b>${esc(m.t)}</b>${m.sub?`<small>${esc(m.sub)}</small>`:''}</span></button>`).join('') + `</div>`;
  $('#b').onclick = () => go('messe');
  view.querySelectorAll('[data-i]').forEach(b => b.onclick = () => go('ordo1', +b.dataset.i));
}

function ordo1(i){
  const m = MESSE[i];
  const row = r => r.n ? `<p class="mnote">${esc(r.n)}</p>` : `<div class="lf"><p class="la" lang="la">${esc(r[0])}</p><p class="fr" lang="fr">${esc(r[1])}</p></div>`;
  view.innerHTML = `<button class="back" id="b">← Ordinaire</button><div class="head"><h1>${esc(m.t)}</h1>${m.sub?`<p class="sub">${esc(m.sub)}</p>`:''}${ART.fleuron}</div>
    <div class="lfh"><span>Latin</span><span>Français</span></div>` +
    m.p.map(p=>(p.h?`<h3 class="mh">${esc(p.h)}</h3>`:'')+p.r.map(row).join('')).join('') +
    `<div class="row" style="margin-top:18px"><button class="btn ghost" id="pv" style="flex:1;width:auto" ${i===0?'disabled':''}>←</button><button class="btn ghost" id="nx" style="flex:1;width:auto" ${i===MESSE.length-1?'disabled':''}>→</button></div>`;
  $('#b').onclick = () => go('ordinaire');
  $('#pv').onclick = () => go('ordo1', i-1);
  $('#nx').onclick = () => go('ordo1', i+1);
}

// ---- Mode missel : la messe dans l'ordre, ordinaire (latin | français) et propre du jour ----
const mRow = r => r.n ? `<p class="mnote">${esc(r.n)}</p>` : `<div class="lf"><p class="la" lang="la">${esc(r[0])}</p><p class="fr" lang="fr">${esc(r[1])}</p></div>`;
const mRows = (rows, i0, i1) => `<div class="lfh"><span>Latin</span><span>Français</span></div>` + rows.slice(i0, i1).map(mRow).join('');
const mAll = i => MESSE[i].p.map(p => (p.h ? `<h3 class="mh">${esc(p.h)}</h3>` : '') + p.r.map(mRow).join('')).join('');
const mHead = i => `<div class="lfh"><span>Latin</span><span>Français</span></div>`;
const MS = [
  {t:'Prières au bas de l\'autel', f:(P) => mHead() + mAll(0) + mAll(1)},
  {t:'Introït', f:(P) => P('Introït','introit')},
  {t:'Kyrie', f:() => mHead() + mAll(2)},
  {t:'Gloria', f:() => mHead() + mAll(3)},
  {t:'Collecte', f:(P) => mHead() + mRow(MESSE[4].p[0].r[0]) + P('Collecte','oratio') + MESSE[4].p[0].r.slice(1).map(mRow).join('')},
  {t:'Épître et graduel', f:(P) => P('Lecture','lectio',true) + P('Graduel','grad1',true) + P('Épître','epistre') + P('Graduel','grad',true) + mHead() + mRow(MESSE[5].p[0].r[0])},
  {t:'Évangile', f:(P) => mHead() + MESSE[5].p[0].r.slice(1,3).map(mRow).join('') + P('Évangile','evangile') + mRow(MESSE[5].p[0].r[3])},
  {t:'Credo', f:() => mHead() + mAll(6)},
  {t:'Offertoire', f:(P) => { const ps = MESSE[7].p, sec = ps.findIndex(p => p.h === 'Secrète'); const corps = ps.map((p,k) => k===sec ? '' : (p.h ? `<h3 class="mh">${esc(p.h)}</h3>` : '') + p.r.map(mRow).join('') + (k===0 ? P('Offertoire (antienne)','offert') : '')).join(''); return mHead() + corps + P('Secrète','secreta'); }},
  {t:'Préface et Sanctus', f:() => mHead() + mAll(8)},
  {t:'Canon', f:() => mHead() + mAll(9)},
  {t:'Notre Père', f:() => mHead() + mAll(10)},
  {t:'Agnus Dei', f:() => mHead() + mAll(11)},
  {t:'Communion', f:(P) => mHead() + MESSE[12].p.filter(p => !/^Chant de communion/.test(p.h || '')).map(p => (p.h ? `<h3 class="mh">${esc(p.h)}</h3>` : '') + p.r.map(mRow).join('')).join('') + P('Communion (antienne)','comm')},
  {t:'Postcommunion', f:(P) => mHead() + mRow(MESSE[13].p[0].r[0]) + P('Postcommunion','postcomm')},
  {t:'Renvoi et bénédiction', f:() => mHead() + mAll(14)},
  {t:'Dernier Évangile', f:() => mHead() + mAll(15)}
];
let mTouch = null;
function missel(arg){
  const d = today(), inf = dayInfo(d);
  let n = (S.mStep && S.mStep.d === d) ? S.mStep.i : 0;
  if(typeof arg === 'number') n = arg;
  n = Math.max(0, Math.min(MS.length-1, n));
  S.mStep = {d, i:n}; save();
  document.body.classList.add('missel');
  document.querySelectorAll('.mbar, .mjump').forEach(x => x.remove());
  const dat = jourCached(d);
  const etat = dat ? 'ok' : (navigator.onLine === false ? 'echec' : 'charge');
  const P = (label, key, facultatif) => { const raw = dat && dat[key]; if(!raw && facultatif && dat) return ''; return propreHtml(label, raw, dat ? 'ok' : etat); };
  const st = MS[n];
  view.innerHTML = `<div class="mtitle"><small>${esc(inf ? inf.main : fmtDate(d))}</small><h1>${esc(st.t)}</h1></div>` + st.f(P) +
    `<div class="mfin">${n < MS.length-1 ? 'Suivant : ' + esc(MS[n+1].t) : 'Fin de la messe. Deo gratias.'}</div>`;
  const top = document.createElement('div'); top.className = 'mbar top';
  top.innerHTML = `<button id="mx" aria-label="Quitter">✕</button><div class="mprog"><span>${n+1} / ${MS.length}</span><i style="width:${(n+1)/MS.length*100}%"></i></div><button id="mj" aria-label="Aller à…">☰</button>`;
  const bot = document.createElement('div'); bot.className = 'mbar bot';
  bot.innerHTML = `<button id="mp" ${n===0?'disabled':''}>←</button><button id="mn" class="main" ${n===MS.length-1?'disabled':''}>Suivant →</button>`;
  document.body.append(top, bot);
  $('#mx').onclick = () => go('messe');
  $('#mp').onclick = () => missel(n-1);
  $('#mn').onclick = () => missel(n+1);
  $('#mj').onclick = () => {
    const o = document.createElement('div'); o.className = 'mjump';
    o.innerHTML = `<div class="sheet"><h2>Aller à…</h2>` + MS.map((s,k) => `<button data-k="${k}" class="${k===n?'on':''}">${k+1}. ${esc(s.t)}</button>`).join('') + `<button class="close">Fermer</button></div>`;
    const ferme = () => { o.remove(); skipPop = true; history.back(); };
    o.onclick = e => { const b = e.target.closest('[data-k]'); if(b){ ferme(); missel(+b.dataset.k); } else if(e.target === o || e.target.classList.contains('close')) ferme(); };
    document.body.append(o);
    try { history.pushState({ov:1, v:'missel'}, ''); } catch(e){}
  };
  view.ontouchstart = e => { mTouch = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; };
  view.ontouchend = e => { if(!mTouch || cur !== 'missel') return; const t = e.changedTouches[0], dx = t.clientX - mTouch[0], dy = t.clientY - mTouch[1]; mTouch = null; if(Math.abs(dx) > 80 && Math.abs(dy) < 45){ if(dx < 0 && n < MS.length-1) missel(n+1); else if(dx > 0 && n > 0) missel(n-1); } };
  window.scrollTo(0,0);
  if(!dat){ // texte du jour pas encore gardé : on le charge puis on réaffiche la même étape
    jourData(d).then(() => { if(cur === 'missel') missel(n); }).catch(() => { if(cur === 'missel' && etat !== 'echec'){ view.querySelectorAll('.propre.vide .sub').forEach(p => { p.textContent = "Texte du jour indisponible : pas de connexion, et ce jour n'est pas encore gardé sur ton téléphone."; }); } });
  }
}

function reglages(){
  const wlOk = 'wakeLock' in navigator;
  view.innerHTML = `<button class="back" id="b">← Accueil</button><div class="head"><h1>Réglages</h1>${ART.fleuron}</div><div class="list">
    <label class="row"><span><b>Mode sombre</b><small>Fond sombre, plus reposant le soir</small></span><input type="checkbox" class="sw" id="dk" ${S.dark?'checked':''}></label>
    <label class="row"><span><b>Écran toujours allumé</b><small>${wlOk ? "L'écran ne s'éteint pas tant que l'appli est ouverte" : "Non pris en charge par ce navigateur"}</small></span><input type="checkbox" class="sw" id="aw" ${S.awake!==false && wlOk?'checked':''} ${wlOk?'':'disabled'}></label>
    <label class="row"><span><b>Messe de la semaine hors connexion</b><small>Garde la fiche du jour (saint, épître, évangile) des 7 prochains jours sur ton téléphone</small></span><input type="checkbox" class="sw" id="of" ${S.offline!==false?'checked':''}></label>
    <button class="item" id="so"><span class="ic">📚</span><span><b>Sources</b><small>Textes, calendrier, images et droits</small></span></button></div>`;
  $('#b').onclick = () => go('home');
  $('#so').onclick = () => go('sources');
  $('#dk').onchange = e => { S.dark = e.target.checked; save(); applyTheme(); };
  $('#of').onchange = e => { S.offline = e.target.checked; save(); if(S.offline) prefetch(); };
  $('#aw').onchange = e => { S.awake = e.target.checked; save(); applyAwake(); };
}

function sources(){
  const imgs = ART.credits().map(c=>`<li>${esc(c.t)} — ${esc(c.a)} (${esc(c.l)}). Wikimedia Commons, fichier « ${esc(c.f.replace(/_/g,' '))} ».</li>`).join('');
  view.innerHTML = `<button class="back" id="b">← Réglages</button><div class="head"><h1>Sources</h1><p class="sub">D'où viennent les textes et les images</p>${ART.fleuron}</div>` +
    SOURCES.map(g=>`<h2>${esc(g.t)}</h2><ul class="src">${g.t==='Images'?imgs:g.items.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`).join('');
  $('#b').onclick = () => go('reglages');
}

function prayers(){
  view.innerHTML = `<div class="head"><h1>Prières</h1><p class="sub">Choisis une prière</p>${ART.fleuron}</div><div class="list">` +
    PRAYERS.map(p=>`<button class="item" data-p="${p.id}"><span class="ic">${ART.svg(ART.motif(p.id),34)}</span><span><b>${p.title}</b><small>${p.sub}</small></span></button>`).join('') + `</div>`;
  view.querySelectorAll('[data-p]').forEach(b => b.onclick = () => go('reader', b.dataset.p));
}

const COLL = ['usuelles','joseph','vierge','michel','jesus','croix','autres'];
function reader(id, n){
  const p = PRAYERS.find(x=>x.id===id);
  const coll = COLL.includes(id);
  if(coll && n==null){
    view.innerHTML = `<button class="back" id="b">← Prières</button><div class="banner">${ART.prayer(p.id)}<h1>${p.title}</h1><p class="sub">${p.sub}</p>${ART.fleuron}</div>${ART.prayerPic(p.id)}<div class="list">` +
      p.steps.map((s,i)=>`<button class="item" data-n="${i}"><span class="ic num">${i+1}</span><span><b>${esc(s.t)}</b></span></button>`).join('') + `</div>`;
    $('#b').onclick = () => go('prayers');
    view.querySelectorAll('[data-n]').forEach(b => b.onclick = () => go('reader', [id, +b.dataset.n]));
    return;
  }
  if(coll){ // une seule prière
    const s = p.steps[n];
    view.innerHTML = `<button class="back" id="b">← ${esc(p.title)}</button><div class="banner"><h1 style="font-size:1.5rem">${esc(s.t)}</h1>${ART.fleuron}</div><div class="step one"><p>${esc(s.x)}</p></div>
      <div class="row" style="margin-top:18px"><button class="btn ghost" id="pv" style="flex:1;width:auto" ${n===0?'disabled':''}>←</button><button class="btn" id="d" style="flex:2;width:auto">Amen ✓</button><button class="btn ghost" id="nx" style="flex:1;width:auto" ${n===p.steps.length-1?'disabled':''}>→</button></div>`;
    $('#b').onclick = () => go('reader', [id]);
    $('#d').onclick = () => { logDone(id); go('reader', [id]); };
    $('#pv').onclick = () => go('reader', [id, n-1]);
    $('#nx').onclick = () => go('reader', [id, n+1]);
    return;
  }
  view.innerHTML = `<button class="back" id="b">← Prières</button><div class="banner">${ART.prayer(p.id)}<h1>${p.title}</h1><p class="sub">${p.sub}</p>${ART.fleuron}</div>${ART.prayerPic(p.id)}` +
    p.steps.map(s=>`<div class="step"><h3>${esc(s.t)}</h3><p>${esc(s.x)}</p></div>`).join('') +
    `<button class="btn" id="d">Amen ✓ Terminer</button>`;
  $('#b').onclick = () => go('prayers');
  $('#d').onclick = () => { logDone(p.id); go('home'); };
}

function rosary(){
  const def = mysteryToday();
  view.innerHTML = `<div class="head"><div class="medal big">${ART.svg('croix',74)}</div><h1>Chapelet</h1><p class="sub">Choisis les mystères (par défaut ceux du jour)</p>${ART.fleuron}</div>
    <div class="chips" id="ch">${Object.entries(MYST).map(([k,v])=>`<button class="chip ${k===def?'on':''}" data-k="${k}">${v.n.replace('Mystères ','')}</button>`).join('')}</div>
    <div id="mp"></div><div class="card" id="pv"></div><button class="btn" id="go">Commencer le chapelet</button>`;
  let sel = def;
  const pv = () => { $('#mp').innerHTML = ART.mystPic(sel); $('#pv').innerHTML = `<div class="row"><div class="medal">${ART.myst(sel)}</div><b style="font-size:1.1rem">${MYST[sel].n}</b></div><ol style="padding-left:1.2em;margin:.6em 0 0">${MYST[sel].l.map(x=>`<li>${x.t}</li>`).join('')}</ol>`; };
  pv();
  $('#ch').querySelectorAll('.chip').forEach(c => c.onclick = () => { sel=c.dataset.k; $('#ch').querySelectorAll('.chip').forEach(x=>x.classList.toggle('on',x===c)); pv(); });
  $('#go').onclick = () => go('rosaryrun', sel);
}

function buildRosary(k){
  const m = MYST[k], st = [];
  st.push({t:"Pour commencer",x:"Signe de croix\nJe crois en Dieu\nNotre Père\n3 Je vous salue Marie\nGloire au Père"});
  m.l.forEach((my,d)=>{
    st.push({t:`${d+1}ᵉ mystère`,big:my.t,x:`Fruit du mystère : ${my.f}\n\nNous vous offrons, Seigneur Jésus, cette ${ORD[d]} dizaine ${my.h}`,r:"Notre Père · 10 Je vous salue Marie · Gloire au Père · Ô mon Jésus"});
  });
  st.push({t:"Pour finir",x:PRETRES+"\n\nSigne de croix"});
  return st;
}

function rosaryrun(k){
  const st = buildRosary(k); let i = 0;
  const draw = () => {
    const s = st[i];
    view.innerHTML = `<div class="row"><button class="back" id="q">✕ Quitter</button><span class="grow"></span><span class="sub">${i+1} / ${st.length}</span></div>
      <div class="bar"><i style="width:${(i+1)/st.length*100}%"></i></div>
      <div style="text-align:center">${ART.myst(k).replace('width="92" height="92"','width="64" height="64"')}</div><p class="sub" style="text-align:center">${MYST[k].n}</p>
      <h2 style="text-align:center">${esc(s.t)}</h2>
      ${s.big?`<div class="big">${esc(s.big)}</div>`:''}
      <div class="step" style="border:0"><p style="text-align:center">${esc(s.x)}</p></div>
      ${s.r?`<p class="sub" style="text-align:center;margin-top:18px">${esc(s.r)}</p>`:''}
      <div class="row" style="margin-top:18px"><button class="btn ghost" id="pv" style="flex:1;width:auto" ${i===0?"disabled":""}>←</button><button class="btn" id="nx" style="flex:3;width:auto">${i===st.length-1?'Amen ✓':'Suivant'}</button></div>`;
    $('#q').onclick = () => go('rosary');
    $('#pv').onclick = () => { if(i>0){ i--; draw(); window.scrollTo(0,0); } };
    $('#nx').onclick = () => { if(i<st.length-1){ i++; draw(); window.scrollTo(0,0); } else { logDone('chapelet'); go('home'); } };
  };
  draw();
}

try { history.replaceState({v:'home'}, ''); } catch(e){}
go('home', undefined, true);
if('serviceWorker' in navigator && location.protocol.startsWith('http')){
  // recharge une fois quand une nouvelle version prend le relais
  if(navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true});
  navigator.serviceWorker.register('sw.js').catch(()=>{});
}
})();
