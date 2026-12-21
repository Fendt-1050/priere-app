// Illustrations SVG originales (hors ligne, libres de droits)
const ART = (() => {
  const G='#1f4e8c', G2='#3b6ba8';
  const rays=(n,r1,r2,w=1.2,op=.5)=>Array.from({length:n},(_,i)=>{const a=i*2*Math.PI/n;return `<line x1="${(100+r1*Math.cos(a)).toFixed(1)}" y1="${(100+r1*Math.sin(a)).toFixed(1)}" x2="${(100+r2*Math.cos(a)).toFixed(1)}" y2="${(100+r2*Math.sin(a)).toFixed(1)}" stroke="${G}" stroke-width="${w}" opacity="${op}"/>`}).join('');
  const rose = () => { // rosace gothique
    let p=''; for(let i=0;i<12;i++){const a=i*30;p+=`<ellipse cx="100" cy="58" rx="9" ry="22" transform="rotate(${a} 100 100)" fill="none" stroke="${G}" stroke-width="1.2" opacity=".7"/>`}
    return `<circle cx="100" cy="100" r="88" fill="none" stroke="${G2}" stroke-width="1.5"/><circle cx="100" cy="100" r="80" fill="none" stroke="${G}" stroke-width=".8" opacity=".6"/>${p}<circle cx="100" cy="100" r="30" fill="none" stroke="${G}" stroke-width="1"/>${rays(24,32,78,.6,.35)}`;
  };
  const cross = (s=1)=>`<g transform="translate(100 100) scale(${s})"><path d="M-7 -46h14v34h34v14h-34v50h-14v-50h-34v-14h34z" fill="${G}"/><path d="M-3 -40h6v34h34v6h-34v50h-6v-50h-34v-6h34z" fill="#fff" opacity=".18"/></g>`;
  const motifs = {
    croix: ()=>rose()+cross(1),
    soleil: ()=>`<circle cx="100" cy="100" r="30" fill="${G}" opacity=".9"/><circle cx="100" cy="100" r="40" fill="none" stroke="${G}" opacity=".5"/>${rays(32,48,86,1.6,.7)}`,
    lune: ()=>`<path d="M122 52a52 52 0 1 0 0 96a42 42 0 1 1 0-96z" fill="${G}"/>`+[[48,50,2.6],[160,60,2],[170,120,3],[40,128,2],[150,28,1.8],[70,168,2.2],[176,160,1.6]].map(([x,y,r])=>`<path d="M${x} ${y-r*2.4}L${x+r*.6} ${y-r*.6}L${x+r*2.4} ${y}L${x+r*.6} ${y+r*.6}L${x} ${y+r*2.4}L${x-r*.6} ${y+r*.6}L${x-r*2.4} ${y}L${x-r*.6} ${y-r*.6}z" fill="${G}" opacity=".85"/>`).join(''),
    lys: ()=>`<g fill="${G}"><path d="M100 34c-22 22-24 52-6 78 4 6 8 10 6 20 -2-10 2-14 6-20 18-26 16-56-6-78z"/><path d="M96 98c-14-26-44-34-62-18 18 0 30 8 36 24 8 8 18 8 26 -6z" opacity=".9"/><path d="M104 98c14-26 44-34 62-18-18 0-30 8-36 24-8 8-18 8-26-6z" opacity=".9"/><rect x="82" y="128" width="36" height="9" rx="4"/><path d="M100 137c-6 12-6 24 0 36 6-12 6-24 0-36z" opacity=".8"/></g>`,
    etoile: ()=>rose().replace(/stroke="#3b6ba8"/,'stroke="#3b6ba8"')+`<path d="M100 56l10 28 30 2-23 19 8 29-25-17-25 17 8-29-23-19 30-2z" fill="${G}"/>`,
    coeur: ()=>`<path d="M100 164C46 124 38 84 58 66c14-12 34-6 42 10 8-16 28-22 42-10 20 18 12 58-42 98z" fill="none" stroke="${G}" stroke-width="3"/><path d="M100 40v28M84 52h32" stroke="${G}" stroke-width="3.5" stroke-linecap="round"/>`+`<circle cx="100" cy="106" r="5" fill="${G}"/>`,
    colombe: ()=>`<g fill="${G}"><path d="M44 112c20-4 34-18 44-38 6-12 18-20 30-18l22-12-8 20c10 6 12 18 6 30-8 16-28 24-46 22 10-2 22-8 28-16-18 12-44 16-76 12z"/><path d="M92 90c-16-30-40-44-60-40 14 4 30 16 42 40z" opacity=".75"/></g>`+rays(18,70,92,1,.35),
    epee: ()=>`<g fill="${G}"><path d="M100 26l9 18v84h-18V44z"/><rect x="66" y="128" width="68" height="10" rx="4"/><rect x="95" y="138" width="10" height="28"/><circle cx="100" cy="172" r="7"/></g>`+rays(18,64,92,1,.35),
    croixsimple: ()=>cross(1.2),
    calice: ()=>`<g fill="${G}"><path d="M70 50h60c0 36-14 52-30 56-16-4-30-20-30-56z"/><rect x="94" y="106" width="12" height="32"/><ellipse cx="100" cy="146" rx="32" ry="8"/></g>`+rays(18,60,90,1,.4),
    epines: ()=>Array.from({length:14},(_,i)=>{const a=i*2*Math.PI/14,x=100+60*Math.cos(a),y=100+60*Math.sin(a);return `<path d="M${x.toFixed(1)} ${y.toFixed(1)}l${(14*Math.cos(a+.6)).toFixed(1)} ${(14*Math.sin(a+.6)).toFixed(1)}M${x.toFixed(1)} ${y.toFixed(1)}l${(14*Math.cos(a-.6)).toFixed(1)} ${(14*Math.sin(a-.6)).toFixed(1)}" stroke="${G}" stroke-width="2.2" stroke-linecap="round"/>`}).join('')+`<circle cx="100" cy="100" r="60" fill="none" stroke="${G}" stroke-width="4" stroke-dasharray="10 5"/>`+cross(.5),
    couronne: ()=>`<path d="M44 128l-4-56 30 28 30-44 30 44 30-28-4 56z" fill="${G}"/><rect x="44" y="132" width="112" height="10" fill="${G2}"/>`+[[40,68],[100,50],[160,68]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="6" fill="${G}"/>`).join('')+rays(24,76,94,1,.35),
  };
  const byPrayer = {matin:'soleil',reveil:'soleil',soir:'lune',usuelles:'croix',angelus:'etoile',repas:'calice',joseph:'lys',vierge:'etoile',jesus:'coeur',croix:'croix',michel:'epee',autres:'colombe',messe:'calice'};
  const byMyst = {joyeux:'etoile',douloureux:'epines',glorieux:'soleil'};

  // Tableaux du domaine public (Wikimedia Commons) — chargés en ligne, repli sur l'art SVG hors connexion
  const PICS = {
    michel:{f:'GuidoReni_MichaelDefeatsSatan.jpg',t:'Saint Michel terrassant le démon',a:'Guido Reni, vers 1635',l:'domaine public'},
    joseph:{f:'Guido_Reni_-_St_Joseph_with_the_Infant_Jesus_-_WGA19304.jpg',t:'Saint Joseph et l’Enfant Jésus',a:'Guido Reni',l:'domaine public'},
    annonciation:{f:'Fra_Angelico_-_The_Annunciation_-_WGA0454.jpg',t:'L’Annonciation',a:'Fra Angelico',l:'domaine public'},
    assomption:{f:'Tizian_041.jpg',t:'L’Assomption de la Vierge',a:'Titien, 1518',l:'domaine public'},
    coeur:{f:'SacredHeartBatoni.jpg',t:'Le Sacré-Cœur de Jésus',a:'Pompeo Batoni, 1767',l:'CC0 (libre de droits)'},
    rosaire:{f:'Madonna_of_the_Rosary-Caravaggio_(1607).jpg',t:'La Madone du Rosaire',a:'Le Caravage, 1607',l:'domaine public'},
    crucifixion:{f:'Matthias_Grünewald_-_The_Crucifixion_-_WGA10711.jpg',t:'La Crucifixion',a:'Matthias Grünewald',l:'domaine public'},
    resurrection:{f:'Piero_della_Francesca_-_Resurrection_-_WGA17609.jpg',t:'La Résurrection',a:'Piero della Francesca',l:'domaine public'},
    angelus:{f:'Jean-François_Millet_Angelus.jpg',t:'L’Angélus',a:'Jean-François Millet, 1857-1859',l:'domaine public'}
  };
  const picUrl = (k,w=700) => 'https://commons.wikimedia.org/wiki/Special:FilePath/'+encodeURIComponent(PICS[k].f)+'?width='+w;
  const byPrayerPic = {matin:'resurrection',reveil:'resurrection',soir:'rosaire',usuelles:'crucifixion',angelus:'angelus',joseph:'joseph',vierge:'assomption',michel:'michel',jesus:'coeur',croix:'crucifixion',autres:'michel',messe:'crucifixion'};
  const byMystPic = {joyeux:'annonciation',douloureux:'crucifixion',glorieux:'resurrection'};
  const pic = (k,cls='') => PICS[k] ? `<figure class="pic ${cls}"><img src="${picUrl(k)}" alt="${PICS[k].t}" loading="lazy" referrerpolicy="no-referrer" onerror="this.closest('figure').remove()"><figcaption>${PICS[k].t}</figcaption></figure>` : '';
  const dayPic = d => { const ks=Object.keys(PICS); return ks[Math.floor(d/864e5)%ks.length]; };
  const svg = (m,size=120,cls='art') => `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 200 200" aria-hidden="true">${(motifs[m]||motifs.croix)()}</svg>`;
  const fleuron = `<svg class="fleuron" viewBox="0 0 240 24" aria-hidden="true"><line x1="6" y1="12" x2="96" y2="12" stroke="${G2}" stroke-width="1"/><line x1="144" y1="12" x2="234" y2="12" stroke="${G2}" stroke-width="1"/><path d="M120 3l5 9-5 9-5-9z" fill="${G}"/><circle cx="104" cy="12" r="2.4" fill="${G}"/><circle cx="136" cy="12" r="2.4" fill="${G}"/></svg>`;
  return { svg, fleuron, prayer:id=>svg(byPrayer[id]||'croix',92), motif:id=>byPrayer[id]||'croix', myst:k=>svg(byMyst[k]||'croix',92), hero:()=>svg('croix',170,'art hero'), pic, PICS, picUrl, prayerPic:(id,c='xs')=>pic(byPrayerPic[id],c), mystPic:k=>pic(byMystPic[k],'sm'), dayPic:()=>pic(dayPic(Date.now()-new Date().getTimezoneOffset()*6e4),'sm'), credits:()=>Object.entries(PICS).map(([k,x])=>({t:x.t,a:x.a,l:x.l,f:x.f})) };
})();
