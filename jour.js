// Fiche du jour : saint (martyrologe) et textes de la messe, lus en direct sur l'API publique de l'Ordo FSSPX.
// Rien n'est recopié dans l'appli : le texte est demandé au moment d'afficher, puis gardé sur l'appareil pour la journée.
const ORDO_API = 'https://ordo.fsspx.org/api/v1/calendar/';
const JOUR_KEY = 'priere-jour-';
const jEsc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const jIso = dt => dt.getFullYear() + '-' + String(dt.getMonth()+1).padStart(2,'0') + '-' + String(dt.getDate()).padStart(2,'0');

function jourUrl(d){ return 'https://ordo.fsspx.org/fr/day/' + d; }

async function jourData(d){
  const k = JOUR_KEY + d;
  try { const c = JSON.parse(localStorage.getItem(k)); if(c && c.v === 1) return c; } catch(e){}
  const [y, m, dd] = d.split('-');
  const base = ORDO_API + y + '/' + m + '/' + dd;
  const get = u => fetch(u, {headers:{Accept:'application/json'}}).then(r => r.ok ? r.json() : Promise.reject(new Error('http ' + r.status)));
  const [mr, tx] = await Promise.all([get(base + '/martyrology'), get(base + '/texts')]);
  const it = (tx.texts && tx.texts.missa && tx.texts.missa.items) || {};
  const out = {v:1, mart:mr.martyrology || '', sanc:mr.sanctoral || '', lectio:it.lectio1 || '', epistre:it.epistola || '', evangile:it.evangelia || ''};
  try {
    localStorage.setItem(k, JSON.stringify(out));
    // on ne garde que les 14 derniers jours
    Object.keys(localStorage).filter(x => x.startsWith(JOUR_KEY) && x < JOUR_KEY + jIso(new Date(Date.now() - 14*864e5))).forEach(x => localStorage.removeItem(x));
  } catch(e){}
  return out;
}

// Le texte de l'API colle l'en-tête et le corps : « Lecture du prophète Isaïe Is 2, 2-5En ces jours-là, … »
function splitLecture(s){
  s = (s || '').trim();
  const m = s.match(/\d[a-z]?(?=[A-ZÀ-ÖØ-Ý«“"])/);
  if(!m) return {titre:'', ref:'', corps:s};
  const cut = m.index + m[0].length;
  const head = s.slice(0, cut), corps = s.slice(cut).trim();
  const r = head.match(/\b((?:[1-3] )?[A-ZÉ][a-zéèû]{1,3}\.? \d.*)$/);
  return {titre: r ? head.slice(0, r.index).trim() : head, ref: r ? r[1].trim() : '', corps};
}

// Citation : première phrase de l'évangile (à défaut de l'épître) de 6 à 40 mots, après la formule d'ouverture.
function citation(dat){
  const l = splitLecture(dat.evangile || dat.epistre || dat.lectio);
  if(!l.corps) return null;
  let t = l.corps.replace(/^(En ce temps-là|En ces jours-là|Frères|Mes frères|Mes bien-aimés|Mes très chers frères|Mes très chers)\s*[,:]\s*/i, '');
  const ph = t.split(/(?<=[.!?»])\s+(?=[A-ZÀ-ÖØ-Ý«“"])/);
  const n = p => p.split(/\s+/).length;
  const p = ph.find(x => n(x) >= 6 && n(x) <= 40) || ph[0];
  return {txt: p.charAt(0).toUpperCase() + p.slice(1), ref: l.ref, evangile: !!dat.evangile};
}

const paras = s => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);

function ficheHtml(dat){
  const q = citation(dat);
  const sanc = paras(dat.sanc);
  const lect = (label, raw) => {
    const l = splitLecture(raw); if(!l.corps) return '';
    return `<details class="fold"><summary>${label}${l.ref ? ' · ' + jEsc(l.ref) : ''}</summary><p>${jEsc(l.corps)}</p></details>`;
  };
  return `${q ? `<div class="card"><span class="pill">Citation du jour</span><p class="quote">« ${jEsc(q.txt)} »</p><p class="sub" style="margin:0">${q.evangile ? 'Évangile' : 'Épître'}${q.ref ? ' · ' + jEsc(q.ref) : ''}</p></div>` : ''}
    ${sanc.length ? `<div class="card"><span class="pill">Vie du saint</span><h2 style="margin:.4em 0 .2em">${jEsc(sanc[0])}</h2>${sanc.slice(1).map(x => `<p>${jEsc(x)}</p>`).join('')}</div>` : ''}
    <div class="card"><span class="pill">Textes de la messe</span>${lect('Lecture', dat.lectio)}${lect('Épître', dat.epistre)}${lect('Évangile', dat.evangile)}</div>
    ${dat.mart ? `<details class="fold card"><summary>Martyrologe romain du jour</summary>${paras(dat.mart).map(x => `<p>${jEsc(x)}</p>`).join('')}</details>` : ''}`;
}
