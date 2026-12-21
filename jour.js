// Fiche du jour : saint (martyrologe) et textes de la messe, lus en direct sur l'API publique de l'Ordo FSSPX.
// Rien n'est recopié dans l'appli : le texte est demandé au moment d'afficher, puis gardé sur l'appareil pour la journée.
const ORDO_API = 'https://ordo.fsspx.org/api/v1/calendar/';
const JOUR_KEY = 'priere-jour-';
const jEsc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const jIso = dt => dt.getFullYear() + '-' + String(dt.getMonth()+1).padStart(2,'0') + '-' + String(dt.getDate()).padStart(2,'0');

function jourUrl(d){ return 'https://ordo.fsspx.org/fr/day/' + d; }

async function jourData(d){
  const k = JOUR_KEY + d;
  try { const c = JSON.parse(localStorage.getItem(k)); if(c && c.v === 4) return c; } catch(e){}
  const [y, m, dd] = d.split('-');
  const base = ORDO_API + y + '/' + m + '/' + dd;
  const get = u => fetch(u, {headers:{Accept:'application/json'}}).then(r => r.ok ? r.json() : Promise.reject(new Error('http ' + r.status)));
  const [mr, tx] = await Promise.all([get(base + '/martyrology'), get(base + '/texts')]);
  const it = (tx.texts && tx.texts.missa && tx.texts.missa.items) || {};
  const out = {v:4, mart:plain(mr.martyrology), sanc:plain(mr.sanctoral), lectio:it.lectio1 || '', epistre:it.epistola || '', evangile:it.evangelia || '', introit:it.introit || '', grad1:it.graduale1 || '', grad:it.graduale || '', offert:it.offertorium || '', comm:it.communio || '', oratio:it.oratio || '', secreta:it.secreta || '', postcomm:it.postcommunio || ''};
  if(!out.sanc && !out.evangile && !out.lectio && !out.epistre) return out; // réponse vide : on ne la garde pas
  try {
    localStorage.setItem(k, JSON.stringify(out));
    // on ne garde que les 14 derniers jours
    Object.keys(localStorage).filter(x => x.startsWith(JOUR_KEY) && x < JOUR_KEY + jIso(new Date(Date.now() - 14*864e5))).forEach(x => localStorage.removeItem(x));
  } catch(e){}
  return out;
}

// Hors connexion : garde la fiche des prochains jours sur l'appareil (appelé au démarrage et au retour dans l'appli)
let jPre = false;
async function jourPrefetch(n){
  if(jPre || (navigator.onLine === false)) return;
  jPre = true;
  try {
    for(let i = 0; i < n; i++){
      const d = jIso(new Date(Date.now() + i*864e5));
      try { const c = JSON.parse(localStorage.getItem(JOUR_KEY + d)); if(c && c.v === 4) continue; } catch(e){}
      try { await jourData(d); } catch(e){ break; } // pas de réseau ou Ordo en panne : on réessaiera plus tard
    }
  } finally { jPre = false; }
}

// L'API renvoie parfois du HTML (un début tronqué `" data-lang="fr">`, puis <h4><span class='ref'>…</span> réf</h4><p>…</p>).
const jClean = s => String(s || '').replace(/^[^<]*?data-lang="[^"]*">/, '');
function jDoc(s){ return new DOMParser().parseFromString('<body>' + s + '</body>', 'text/html'); }
function plain(s){
  s = jClean(s).replace(/<\/(p|h\d|div|li)>|<br\s*\/?>/gi, '\n');
  const t = jDoc(s).body.textContent || '';
  return t.replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n+/g, '\n').trim();
}
function splitLecture(s){
  s = jClean(s).trim();
  if(/<h4|<p[ >]/i.test(s)){
    const d = jDoc(s);
    d.querySelectorAll('sup, .v, .vn, .verse, .verset').forEach(n => n.remove());
    const h = d.querySelector('h4'), sp = h && h.querySelector('.ref');
    const titre = sp ? sp.textContent.trim() : '';
    const ref = h ? h.textContent.replace(titre, '').replace(/\s+/g, ' ').trim() : '';
    const ps = [...d.querySelectorAll('p')].map(p => p.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean);
    return {titre, ref, corps: ps.join('\n')};
  }
  s = plain(s).replace(/\n/g, ' ');
  // texte brut : « Lecture du prophète Isaïe Is 2, 2-5En ces jours-là, … » (en-tête et corps collés)
  const m = s.match(/\d[a-z]?(?=[A-ZÀ-ÖØ-Ý«“"])/);
  if(!m) return {titre:'', ref:'', corps:s};
  const head = s.slice(0, m.index + m[0].length), corps = s.slice(m.index + m[0].length).trim();
  const r = head.match(/\b((?:[1-3] )?[A-ZÉ][a-zéèû]{1,3}\.? \d.*)$/);
  return {titre: r ? head.slice(0, r.index).trim() : head, ref: r ? r[1].trim() : '', corps};
}

// Citation : première phrase de l'évangile (à défaut de l'épître) de 6 à 40 mots, après la formule d'ouverture.
function citation(dat){
  const l = splitLecture(dat.evangile || dat.epistre || dat.lectio);
  if(!l.corps) return null;
  let t = l.corps.replace(/\n/g, ' ').replace(/^(En ce temps-là|En ces jours-là|Frères|Mes frères|Mes bien-aimés|Mes très chers frères|Mes très chers)\s*[,:]\s*/i, '');
  const ph = t.split(/(?<=[.!?»])\s+(?=[A-ZÀ-ÖØ-Ý«“"])/);
  const n = p => p.split(/\s+/).length;
  let p = ph.find(x => n(x) >= 6 && n(x) <= 40) || ph[0];
  p = p.replace(/«\s*/g, '“').replace(/\s*»/g, '”'); // guillemets intérieurs distincts des guillemets de la citation
  return {txt: p.charAt(0).toUpperCase() + p.slice(1), ref: l.ref, evangile: !!dat.evangile};
}

// Lecture synchrone du jour déjà gardé sur l'appareil (null si absent)
function jourCached(d){ try { const c = JSON.parse(localStorage.getItem(JOUR_KEY + d)); return c && c.v === 4 ? c : null; } catch(e){ return null; } }

// Bloc « du jour » du mode missel : texte entier (français), ou un message si le texte manque
function propreHtml(label, raw, etat){
  const l = raw ? (/<h4|<p[ >]/i.test(jClean(raw)) ? splitLecture(raw) : {ref:'', corps: plain(raw)}) : null;
  const tete = `<span class="pill">Du jour</span><h3 class="ph">${jEsc(label)}${l && l.ref ? ' · ' + jEsc(l.ref) : ''}</h3>`;
  if(l && l.corps) return `<div class="propre">${tete}${l.corps.split('\n').map(x => `<p>${jEsc(x)}</p>`).join('')}</div>`;
  const msg = etat === 'charge' ? 'Chargement du texte du jour…' : etat === 'echec' ? 'Texte du jour indisponible : pas de connexion, et ce jour n\'est pas encore gardé sur ton téléphone. Ouvre l\'appli une fois avec du réseau (Réglages › Messe de la semaine hors connexion).' : 'Ce texte n\'est pas fourni pour ce jour.';
  return `<div class="propre vide">${tete}<p class="sub" style="margin:0">${msg}</p></div>`;
}

const paras = s => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);

function ficheHtml(dat){
  const q = citation(dat);
  const sanc = paras(dat.sanc);
  const lect = (label, raw) => {
    const l = /<h4|<p[ >]/i.test(jClean(raw)) ? splitLecture(raw) : {ref:'', corps: plain(raw)}; if(!l.corps) return '';
    return `<details class="fold"><summary>${label}${l.ref ? ' · ' + jEsc(l.ref) : ''}</summary>${l.corps.split('\n').map(x => `<p>${jEsc(x)}</p>`).join('')}</details>`;
  };
  return `${q ? `<div class="card"><span class="pill">Citation du jour</span><p class="quote">« ${jEsc(q.txt)} »</p><p class="sub" style="margin:0">${q.evangile ? 'Évangile' : 'Épître'}${q.ref ? ' · ' + jEsc(q.ref) : ''}</p></div>` : ''}
    ${sanc.length ? `<div class="card"><span class="pill">Vie du saint</span><h2 style="margin:.4em 0 .2em">${jEsc(sanc[0])}</h2>${sanc.slice(1).map(x => `<p>${jEsc(x)}</p>`).join('')}</div>` : ''}
    <div class="card"><span class="pill">Textes de la messe</span>${lect('Introït', dat.introit)}${lect('Lecture', dat.lectio)}${lect('Graduel', dat.grad1)}${lect('Épître', dat.epistre)}${lect('Graduel', dat.grad)}${lect('Évangile', dat.evangile)}${lect('Offertoire', dat.offert)}${lect('Communion', dat.comm)}</div>
    ${dat.mart ? `<details class="fold card"><summary>Martyrologe romain du jour</summary>${paras(dat.mart).map(x => `<p>${jEsc(x)}</p>`).join('')}</details>` : ''}`;
}
