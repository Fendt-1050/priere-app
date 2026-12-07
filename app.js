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
function go(v, arg){
  clearInterval(timer); timer = null;
  if(wake){ try{wake.release();}catch(e){} wake = null; }
  cur = v;
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.v === (v==='reader'?'prayers':v==='rosaryrun'?'rosary':v)));
  view.className = 'fade'; void view.offsetWidth;
  ({home, prayers, reader, rosary, rosaryrun, messe})[v](arg);
  window.scrollTo(0,0);
}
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
    <div class="hero">${ART.hero()}<h1>${hello}</h1><p class="sub">${DAYN[now.getDay()]} ${now.getDate()} ${MONTHN[now.getMonth()]}</p>${ART.fleuron}</div>
    ${ART.dayPic()}
    ${sug?`<div class="card gold"><span class="pill">Suggestion</span><div class="row"><div class="medal">${ART.prayer(sug.id)}</div><div class="grow"><h2 style="margin:.2em 0">${sug.title}</h2><p class="sub" style="margin:0">${sug.sub}</p></div></div><button class="btn" data-p="${sug.id}">Prier maintenant</button></div>`:''}
    ${saintCard()}
    <div class="card"><div class="row"><div class="grow"><b>📿 ${m.n}</b><div class="sub">Pour aujourd'hui · ${m.jours}</div></div><button class="btn small" id="r">Commencer</button></div></div>
    <div class="card"><div class="row"><div class="grow"><b>Série en cours</b></div><span class="pill">${streak()} jour${streak()>1?'s':''}</span></div><div class="week">${wk}</div></div><p class="credits">Tableaux du domaine public, Wikimedia Commons : ${ART.credits()}</p>`;
  view.querySelectorAll('[data-p]').forEach(b => b.onclick = () => go('reader', b.dataset.p));
  $('#r').onclick = () => go('rosary');
  const sm=$('#sm'); if(sm) sm.onclick = () => go('messe');
}

const MOIS_D = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const CLS = {1:'1re classe',2:'2e classe'};
const ordoUrl = d => 'https://ordo.fsspx.org/fr/day/' + d + '#texts';
function dayInfo(d){
  const e = (typeof CAL!=='undefined') && CAL[d];
  return e ? {main:e[0], comm:e[1], cl:e[2]} : null;
}
function saintLine(d,i){
  const e=(typeof SAINTS!=='undefined')&&SAINTS[d.slice(5)]; if(!e) return '';
  const norm=s=>s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
  const core=norm(e[0]).replace(/^(saint|sainte|bienheureux|bienheureuse)\s+/,'');
  const t=i?norm(i.main+' '+i.comm):'', first=core.split(/[ ,]/)[0];
  const saint=/^(saint|sainte|bienheureux|bienheureuse) /.test(norm(e[0]));
  if(!saint || (t && new RegExp('(saint|sainte|saints|saintes) '+first+'(?![a-z-])').test(t))) return '';
  const desc=e[1].replace(/<[^>]+>/g,'');
  return `<p class="sub saint2" style="margin:.7em 0 0;color:var(--tx)"><b>🕊 Saint du jour :</b> ${esc(e[0])}${desc?' <span style="color:var(--mut)">— '+esc(desc)+'</span>':''} <a href="https://nominis.cef.fr/" target="_blank" rel="noopener" style="color:var(--ac);font-size:.8rem">Nominis</a></p>`;
}
function saintCard(){
  const d = today(), i = dayInfo(d);
  if(!i) return `<div class="card"><b>📖 Messe du jour</b><p class="sub" style="margin:.3em 0 0">Épître et évangile selon le calendrier traditionnel</p><button class="btn ghost" id="sm">Voir</button></div>`;
  return `<div class="card gold"><span class="pill">Liturgie du jour${i.cl?' · '+CLS[i.cl]:''}</span><h2 style="margin:.4em 0 .1em">${esc(i.main)}</h2>${i.comm?`<p class="sub" style="margin:0">${esc(i.comm)}</p>`:''}${saintLine(d,i)}<button class="btn ghost" id="sm">📖 Épître et évangile</button></div>`;
}
function fmtDate(s){ const [y,m,d]=s.split('-').map(Number); const dt=new Date(y,m-1,d); return DAYN[dt.getDay()]+' '+d+' '+MOIS_D[m-1]+' '+y; }
function shiftDay(s,n){ const [y,m,d]=s.split('-').map(Number); const dt=new Date(y,m-1,d+n); return iso(dt); }
function messe(arg){
  let d = arg || today();
  const i = dayInfo(d);
  view.innerHTML = `<div class="head"><div class="medal big">${ART.svg('calice',74)}</div><h1>Messe du jour</h1><p class="sub">Calendrier traditionnel (missel de 1962)</p>${ART.fleuron}</div>
    <div class="row" style="justify-content:space-between"><button class="btn ghost small" id="pd">←</button><b style="text-align:center">${fmtDate(d)}</b><button class="btn ghost small" id="nd">→</button></div>
    ${i ? `<div class="card gold">${i.cl?`<span class="pill">${CLS[i.cl]}</span>`:''}<h2 style="margin:.1em 0 .1em">${esc(i.main)}</h2>${i.comm?`<p class="sub" style="margin:0">+ ${esc(i.comm)}</p>`:''}${saintLine(d,i)}</div>`
      : `<div class="card"><p class="sub" style="margin:0">Cette date est hors du calendrier intégré (jusqu'au ${fmtDate(CAL_END)}). Le lien ci-dessous donne quand même la messe du jour.</p></div>`}
    <a class="btn" href="${ordoUrl(d)}" target="_blank" rel="noopener" style="text-align:center;text-decoration:none">📖 Lire l'épître et l'évangile du jour</a>
    <p class="sub" style="text-align:center;margin-top:10px">S'ouvre sur l'Ordo de la Fraternité Saint-Pie X (latin et français). Il faut une connexion.</p>
    <button class="btn ghost" id="td">Aujourd'hui</button>`;
  $('#pd').onclick = () => messe(shiftDay(d,-1));
  $('#nd').onclick = () => messe(shiftDay(d,1));
  $('#td').onclick = () => messe();
}

function prayers(){
  view.innerHTML = `<div class="head"><h1>Prières</h1><p class="sub">Choisis une prière</p>${ART.fleuron}</div><div class="list">` +
    PRAYERS.map(p=>`<button class="item" data-p="${p.id}"><span class="ic">${ART.svg({matin:'soleil',reveil:'soleil',soir:'lune',usuelles:'croix',angelus:'etoile',repas:'calice',joseph:'lys',vierge:'etoile',jesus:'coeur',autres:'colombe'}[p.id]||'croix',34)}</span><span><b>${p.title}</b><small>${p.sub}</small></span></button>`).join('') + `</div>`;
  view.querySelectorAll('[data-p]').forEach(b => b.onclick = () => go('reader', b.dataset.p));
}

function reader(id){
  const p = PRAYERS.find(x=>x.id===id);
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

go('home');
if('serviceWorker' in navigator && location.protocol.startsWith('http')){
  // recharge une fois quand une nouvelle version prend le relais
  if(navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true});
  navigator.serviceWorker.register('sw.js').catch(()=>{});
}
})();
