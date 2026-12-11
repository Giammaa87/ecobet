/* ECOBET KI-Ansichten: (1) KI-Gegencheck A-E, (2) Betting Board "ECOBET KI", (3) Performance "KI-Tickets".
   Reine Darstellung veroeffentlichter Daten; keine Berechnung von Quoten, Wahrscheinlichkeiten oder Prognosen. */
(()=>{"use strict";
const arr=x=>Array.isArray(x)?x:[];
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const get=u=>fetch(u+(u.indexOf("?")<0?"?":"&")+"t="+Date.now(),{cache:"no-store"}).then(r=>{if(!r.ok)throw new Error(u+" HTTP "+r.status);return r.json()});
const ent=(n,k)=>window.EV3&&window.EV3.entity?window.EV3.entity(n,k||"team","sm"):esc(n);
const num=(v,d)=>v==null||isNaN(Number(v))?"–":Number(v).toLocaleString("de-CH",{minimumFractionDigits:d,maximumFractionDigits:d});
const chf=v=>v==null?"–":(v<0?"−":"")+"CHF "+Math.abs(v).toLocaleString("de-CH",{minimumFractionDigits:2,maximumFractionDigits:2});
const chfs=v=>v==null?"–":(v>0?"+":v<0?"−":"")+"CHF "+Math.abs(v).toLocaleString("de-CH",{minimumFractionDigits:2,maximumFractionDigits:2});
const pct=v=>v==null||!isFinite(v)?"–":(v*100).toLocaleString("de-CH",{minimumFractionDigits:1,maximumFractionDigits:1})+" %";
const tCH=iso=>{const d=new Date(iso);return isNaN(+d)?"–":new Intl.DateTimeFormat("de-CH",{timeZone:"Europe/Zurich",day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}).format(d)};
const hhmm=iso=>{const d=new Date(iso);return isNaN(+d)?"":new Intl.DateTimeFormat("de-CH",{timeZone:"Europe/Zurich",hour:"2-digit",minute:"2-digit"}).format(d)};
const dCH=ymd=>ymd?ymd.slice(8,10)+"."+ymd.slice(5,7)+"."+ymd.slice(0,4):"–";
const dCH2=ymd=>ymd?ymd.slice(8,10)+"."+ymd.slice(5,7)+".":"";
const todayZ=()=>new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Zurich"}).format(new Date());
const badge=(t,c)=>'<span class="ki-badge ki-b-'+c+'">'+esc(t)+'</span>';
const mkPart=x=>String(x==null?"":x).replace(/^Both Teams To Score: Yes$/i,"Beide Teams treffen: Ja").replace(/^Both Teams To Score: No$/i,"Beide Teams treffen: Nein")
 .replace(/^Match Total (Over|Under) ([\d.]+)$/i,(_,d,n)=>(d==="Over"?"Über ":"Unter ")+n+" Tore insgesamt").replace(/^(.+) Team Goals (Over|Under) ([\d.]+)$/i,(_,n,d,v)=>n+(d==="Over"?" über ":" unter ")+v+" Teamtore")
 .replace(/^(.+) Team Goals (\d+)[–-](\d+)$/i,(_,n,lo,hi)=>n+" "+lo+" bis "+hi+" Tore").replace(/^(.+) Draw No Bet$/i,"$1 ohne Remis").replace(/^(.+) to win$/i,"Sieg $1").replace(/^Draw$/i,"Unentschieden")
 .replace(/^Both Teams To Score: (Yes|No)$/i,"Beide Teams treffen: $1");
const mk=x=>String(x==null?"":x).split(" + ").map(mkPart).join(" + ");
const URT={BESTAETIGT:["Bestätigt","g"],BESTAETIGUNG:["Bestätigt","g"],VORSICHT:["Vorsicht","a"],FRAGIL:["Fragil","r"],SKIP:["Skip","n"]};
const EIN={ATTRAKTIV:["attraktiv","g"],VERTRETBAR:["vertretbar","a"],WENIG_ATTRAKTIV:["wenig attraktiv","r"],KEIN_SINNVOLLER_MARKT:["kein sinnvoller Markt","n"]};
const TIER={HOCH:["Hoch","g"],MITTEL:["Mittel","a"],NIEDRIG:["Niedrig","r"]};
const TF={JA:"trägt",BEDINGT:"trägt bedingt",NEIN:"trägt nicht",UNKLAR:"unklar"};
const TYP={EINZELWETTE:"Einzelwette",SPIELINTERNE_KOMBINATION:"Spielinterne Kombination",KOMBI_SPIELUEBERGREIFEND:"Kombi über mehrere Spiele",KOMBI_MIT_SPIELINTERNEM_MARKT:"Kombi mit spielinterner Kombination"};
const ST={OFFEN:["Offen","b"],GEWONNEN:["Gewonnen","g"],VERLOREN:["Verloren","r"],STORNIERT:["Storniert (Einsatz zurück)","n"],NICHT_ABRECHENBAR:["Nicht abrechenbar","a"],PUSH:["Push","n"],VOID:["Void","n"],NICHT_ABGERECHNET:["Nicht abrechenbar","a"]};
const stB=s=>{const x=ST[s]||[s||"–","n"];return badge(x[0],x[1])};
const splitMatch=s=>{const p=String(s||"").split(/\s+[–—-]\s+/);return p.length===2?p:[String(s||""),""]};
const parseSel=k=>{const m=/^\s*AUSWAHL:\s*(JA|NEIN)\b\s*\|?\s*([\s\S]*)$/i.exec(k||"");return m?{a:m[1].toUpperCase(),t:m[2]}:{a:null,t:k||""}};
const field=(l,t)=>t?'<div class="ki-f"><b>'+esc(l)+'</b><span>'+esc(t)+'</span></div>':"";
const listf=(l,a)=>arr(a).length?'<div class="ki-f"><b>'+esc(l)+'</b><ul>'+a.map(x=>"<li>"+esc(x)+"</li>").join("")+"</ul></div>":"";
const more=(title,body,open)=>'<details class="ki-more"'+(open?" open":"")+'><summary>'+esc(title)+'</summary><div>'+body+'</div></details>';
const ul=a=>arr(a).length?"<ul>"+a.map(x=>"<li>"+esc(x)+"</li>").join("")+"</ul>":"";
const clubs=(h,a)=>'<div class="ki-clubs">'+ent(h)+(a?' <span>–</span> '+ent(a):"")+"</div>";

/* ===================================================================== 1. KI-Gegencheck A-E */
let gcSerial=0;
function masterInfo(doc,stab){
  const MI={},mk0=doc.master_kontext&&doc.master_kontext.spiele||{};
  Object.keys(mk0).forEach(id=>{const x=mk0[id];MI[id]={home:x.home,away:x.away,comp:x.wettbewerb,kick:x.anpfiff_utc,fav:x.favourite,rank:x.stab_rang,tier:x.stab_stufe,score:x.stab_score}});
  if(stab){arr(stab.ranked).forEach(r=>{const s=r.stability||{};MI[r.fixture_id]=Object.assign(MI[r.fixture_id]||{},{home:r.home,away:r.away,comp:r.competition,kick:r.kickoff_utc,fav:r.favourite,rank:r.rank,tier:s.tier,score:s.score})});
    arr(stab.not_evaluable).concat(arr(stab.excluded)).forEach(r=>{if(r&&r.fixture_id&&!MI[r.fixture_id])MI[r.fixture_id]={home:r.home,away:r.away,comp:r.competition,kick:r.kickoff_utc,fav:r.favourite}})}
  return MI;
}
function collect(doc,MI){
  const rv={},rq={};arr(doc.ranking_verwertung).forEach(x=>rv[x.fixture_id]=x);arr(doc.ranking_qualitaet).forEach(x=>rq[x.fixture_id]=x);
  return arr(doc.spiele).map(g=>{const z=g.zeit||{},mi=MI[g.fixture_id]||{},pm=splitMatch(z.match),ok=g.status==="ANALYSIERT",sel=parseSel(rv[g.fixture_id]&&rv[g.fixture_id].kurz);
    return {id:g.fixture_id,g,z,mi,home:mi.home||pm[0],away:mi.away||pm[1],comp:mi.comp||"",time:z.anpfiff_ch||hhmm(z.anpfiff_utc)||"",urteil:ok?g.urteil:null,ok,rv:rv[g.fixture_id],rq:rq[g.fixture_id],sel}});
}
const gAttr=r=>' data-ki-g="'+esc(r.id)+'" data-comp="'+esc(r.comp)+'" data-time="'+esc(r.time)+'" data-urteil="'+esc(r.urteil||"NA")+'" data-sel="'+esc(r.sel.a||"NA")+'"';
const gameCell=r=>clubs(r.home,r.away)+'<small>'+(r.comp?ent(r.comp,"competition")+" · ":"")+esc(r.time)+(r.z.begonnen?' · <b>begonnen – nur dokumentarisch</b>':r.z.verspaetet?' · <b>verspätet publiziert</b>':"")+'</small>';
const stabCell=r=>{const t=TIER[r.mi.tier];return t?badge(t[0],t[1])+'<small>Score '+esc(r.mi.score==null?"–":r.mi.score)+(r.mi.rank!=null?' · Master-Rang #'+esc(r.mi.rank):"")+"</small>":'<span class="ki-dim">nicht verfügbar</span>'};
const urtB=u=>{const x=URT[u];return x?badge(x[0],x[1]):badge("nicht analysiert","n")};
const quoteTxt=q=>q==null?"keine Quote":'<span class="ki-quote">'+esc(num(q,2))+"</span>";

function tableQ(rows){
  const body=rows.map(r=>{const x=r.rq;return '<tr class="ki-main"'+gAttr(r)+'><td class="ki-rkc ki-rk" data-label="Rang">#'+esc(x.rang)+'</td><td data-label="Spiel">'+gameCell(r)+'</td>'+
   '<td data-label="ECOBET FAVOURITE"><b>'+esc(mk(r.g.favourite&&r.g.favourite.markt||r.mi.fav||"–"))+'</b>'+(r.g.favourite&&r.g.favourite.quote!=null?'<small>Quote '+esc(num(r.g.favourite.quote,2))+"</small>":"")+'</td>'+
   '<td data-label="Master-Stability">'+stabCell(r)+'</td><td data-label="KI-Urteil">'+urtB(x.urteil)+'</td>'+
   '<td data-label="Begründung">'+esc(x.kurz)+'<button type="button" class="ki-disclose" data-ki-exp="q'+esc(r.id)+'" aria-expanded="false">Erklärung</button></td></tr>'+
   '<tr class="ki-reasonrow"'+gAttr(r)+' data-ki-r="q'+esc(r.id)+'" hidden><td colspan="6"><p><b>Hauptrisiko:</b> '+esc(r.g.hauptrisiko||"–")+'</p><p><b>Begründung:</b> '+esc(r.g.begruendung||"–")+'</p></td></tr>'}).join("");
  return '<div class="ki-wrap"><table class="ki-table ki-gt"><thead><tr><th>Rang</th><th>Spiel</th><th>ECOBET FAVOURITE</th><th>Master-Stability</th><th>KI-Urteil</th><th>Begründung</th></tr></thead><tbody>'+body+"</tbody></table></div>";
}
function tableV(rows){
  const body=rows.map(r=>{const x=r.rv,e=r.g.empfehlung||{},fav=(r.g.favourite&&r.g.favourite.markt)||r.mi.fav||"",wechsel=fav&&x.markt&&fav.toLowerCase().trim()!==String(x.markt).toLowerCase().trim(),ei=EIN[x.einstufung]||[x.einstufung,"n"];
    const sel=r.sel.a?badge("Schlussauswahl "+r.sel.a,r.sel.a==="JA"?"g":"n"):'<span class="ki-dim">nicht ausgewiesen</span>';
    return '<tr class="ki-main"'+gAttr(r)+'><td class="ki-rkc ki-rk" data-label="Rang">#'+esc(x.rang)+'</td><td data-label="Spiel">'+gameCell(r)+'</td>'+
    '<td data-label="Empfohlener Markt"><b>'+esc(mk(x.markt))+'</b><small>Quote '+quoteTxt(x.quote)+(e.quote_quelle?" · "+esc(e.quote_quelle):"")+"</small></td>"+
    '<td data-label="Einstufung">'+badge(ei[0],ei[1])+'</td>'+
    '<td data-label="Marktwechsel">'+(wechsel?badge("Wechsel","b")+'<small>FAVOURITE: '+esc(mk(fav))+"</small>":'<span class="ki-dim">'+(fav?"gleicher Markt wie FAVOURITE":"–")+"</span>")+(e.warum_nicht_favourite?'<small>'+esc(e.warum_nicht_favourite)+"</small>":"")+'</td>'+
    '<td data-label="Schlussauswahl">'+sel+'</td><td data-label="Begründung">'+esc(r.sel.t)+"</td></tr>"}).join("");
  return '<div class="ki-wrap"><table class="ki-table ki-gt"><thead><tr><th>Rang</th><th>Spiel</th><th>Empfohlener Markt</th><th>Einstufung</th><th>Marktwechsel</th><th>Schlussauswahl</th><th>Begründung</th></tr></thead><tbody>'+body+"</tbody></table></div>";
}
function gameBody(r){
  const g=r.g;if(!r.ok)return '<p class="ki-note ki-warn">Nicht analysiert: '+esc(g.grund_nicht_analysiert||"kein Grund angegeben")+"</p>";
  const e=g.empfehlung||{},b=g.bruchmechanismus,md=g.master_daten;
  let h='<div class="ki-cols">'+field("Begründung des Urteils",g.begruendung)+field("Hauptrisiko",g.hauptrisiko)+field("Hauptwelt",g.hauptwelt)+field("Gegenwelt",g.gegenwelt)+"</div>";
  if(b)h+=field("Bruchmechanismus (heute relevant: "+b.heute_relevant+")",b.beschreibung+(b.begruendung?" – "+b.begruendung:""));
  if(arr(g.tragende_annahmen).length)h+='<div class="ki-f"><b>Tragende Annahmen</b><ul>'+g.tragende_annahmen.map(a=>"<li>"+esc(a.annahme)+" – <b>"+esc(TF[a.tragfaehig]||a.tragfaehig)+"</b>: "+esc(a.begruendung)+"</li>").join("")+"</ul></div>";
  if(md)h+=field("Master-Daten aktuell",md.aktuell+(md.befund?" – "+md.befund:""));
  if(arr(g.verfuegbarkeit).length)h+='<div class="ki-f"><b>Verfügbarkeit</b><ul>'+g.verfuegbarkeit.map(v=>"<li>"+esc(v.spieler)+" ("+esc(v.team)+"): "+esc(v.status)+" – "+esc(v.wirkung)+"</li>").join("")+"</ul></div>";
  h+='<div class="ki-cols">'+field("Momentum",g.momentum)+field("Stability-Kritik",g.stability_kritik)+field("Liga- und Marktprofil",g.profil_hinweise)+"</div>"+listf("Anomalien",g.anomalien)+field("Bezug zu Fehlermustern",arr(g.fehlermuster).join(", "));
  const sel=r.sel.a?" · Schlussauswahl "+r.sel.a:"";
  h+=field("Empfehlung",(e.markt?mk(e.markt):"–")+" · Quote "+(e.quote!=null?num(e.quote,2):"keine")+(e.quote_quelle?" ("+e.quote_quelle+")":"")+" · "+((EIN[e.einstufung]||[e.einstufung])[0]||"")+(e.skip_art&&e.skip_art!=="KEIN_SKIP"?" · "+(e.skip_art==="SPORTLICH"?"sportlicher Skip":"wirtschaftlich nicht attraktiv"):"")+sel)+field("Warum nicht der FAVOURITE",e.warum_nicht_favourite);
  if(arr(g.alternativen).length)h+='<div class="ki-f"><b>Geprüfte Märkte</b><ul>'+g.alternativen.map(a=>"<li>"+esc(mk(a.markt))+" ("+(a.quote!=null?esc(num(a.quote,2)):"keine Quote")+"): "+esc(a.urteil)+"</li>").join("")+"</ul></div>";
  if(g.blind)h+=field("Blinde Einschätzung (vor Sicht der ECOBET-Daten)",(g.blind.ki_top_markt?mk(g.blind.ki_top_markt)+" – ":"")+(g.blind.begruendung||""));
  if(arr(g.quellen).length)h+='<div class="ki-f"><b>Quellen</b><ul>'+g.quellen.map(q=>"<li>"+esc(q.id)+" ["+esc(q.art)+(q.datum?", "+esc(q.datum):"")+"] "+esc(q.aussage)+" – "+esc(q.url)+"</li>").join("")+"</ul></div>";
  return h+listf("Lücken (nicht prüfbar)",g.luecken);
}
function gameDetail(r){
  const sel=r.sel.a?badge("Auswahl "+r.sel.a,r.sel.a==="JA"?"g":"n"):"";
  return '<details class="ki-game"'+gAttr(r)+'><summary><span class="ki-s-main">'+gameCell(r)+'</span><span class="ki-s-meta">'+urtB(r.urteil)+sel+(TIER[r.mi.tier]?badge("Stability "+TIER[r.mi.tier][0],TIER[r.mi.tier][1]):"")+"</span></summary><div class=\"ki-body\">"+gameBody(r)+"</div></details>";
}
function sectionE(doc,rows,V,excl){
  const S=doc.sitzung||{},fr=rows.filter(r=>r.urteil==="FRAGIL"||r.urteil==="SKIP"),idMatch={};rows.forEach(r=>idMatch[r.id]=r.home+(r.away?" – "+r.away:""));
  const nm=id=>idMatch[id]||id;
  const e1=more("Fragile FAVOURITES und Anomalien ("+fr.length+" Spiele, "+arr(doc.anomalien).length+" Anomalien)",
    (fr.length?"<ul>"+fr.map(r=>"<li><b>"+esc(nm(r.id))+"</b> · "+esc((URT[r.urteil]||[r.urteil])[0])+": "+esc(r.g.hauptrisiko||r.g.begruendung||"")+"</li>").join("")+"</ul>":'<p class="ki-dim">Kein Spiel mit Urteil Fragil oder Skip.</p>')+
    (arr(doc.anomalien).length?'<p><b>Systematische Anomalien</b></p><ul>'+doc.anomalien.map(a=>"<li>"+esc(a.beschreibung)+" <span class=\"ki-dim\">["+esc(a.einordnung)+(a.muster_schluessel?", "+esc(a.muster_schluessel):"")+"; "+arr(a.fixtures).length+" Spiele]</span></li>").join("")+"</ul>":""));
  const e2=more("Historischer Rückblick auf frühere Urteile ("+arr(doc.rueckblick).length+")",arr(doc.rueckblick).length?"<ul>"+doc.rueckblick.map(r=>{const a=r.analyse||{};return "<li><b>"+esc(dCH(r.datum))+" · "+esc(r.fixture_id)+" · "+esc(r.ursachenklasse)+(r.muster_schluessel?" ("+esc(r.muster_schluessel)+")":"")+"</b><br>"+esc([a.warum_bestaetigt,a.uebersehene_warnsignale,a.richtig_erkannt,a.ueberbewertet,a.marktwechsel,a.rang_einordnung].filter(Boolean).join(" "))+"</li>"}).join("")+"</ul>":'<p class="ki-dim">Für diesen Tag wurde kein Rückblick geliefert.</p>');
  const e3=more("Fehlergedächtnis und Lernnotizen ("+arr(doc.lernnotizen).length+")",(arr(doc.lernnotizen).length?"<ul>"+doc.lernnotizen.map(n=>"<li>"+esc(n.text)+' <span class="ki-dim">['+esc(n.status)+(n.muster_schluessel?", "+esc(n.muster_schluessel):"")+"]</span></li>").join("")+"</ul>":'<p class="ki-dim">Keine Lernnotizen erfasst.</p>')+'<p class="ki-dim">Lernnotizen sind Beobachtungen, keine Regeln; aus kleinen Stichproben wird nichts abgeleitet.</p>');
  const nonAn=rows.filter(r=>!r.ok);
  const e4=more("Datenqualität und Grenzen",(arr(doc.grenzen).length?"<p><b>Grenzen dieser Analyse</b></p>"+ul(doc.grenzen):"")+(arr(S.hinweise).length?"<p><b>Hinweise zur Sitzung</b></p>"+ul(S.hinweise):"")+
    (arr(V.warnungen).length?"<p><b>Prüfhinweise der Veröffentlichung</b></p>"+ul(V.warnungen):"")+
    (nonAn.length||excl.length?"<p><b>Spiele ohne KI-Analyse</b></p><ul>"+nonAn.map(r=>"<li>"+esc(nm(r.id))+": "+esc(r.g.grund_nicht_analysiert||"nicht analysiert")+"</li>").join("")+excl.map(x=>"<li>"+esc(x.match||x.fixture_id)+": "+esc(x.grund)+" (im Master ausgeschlossen)</li>").join("")+"</ul>":"")+
    '<p class="ki-dim">Sitzung: '+esc(S.start_ch||"–")+" bis "+esc(S.ende_ch||"–")+" (Selbstauskunft von Cowork)"+(S.reihenfolge_blind_dann_ecobet===false?"; die Reihenfolge blind → ECOBET wurde nicht durchgehend eingehalten":"")+".</p>");
  return '<section class="ki-sec"><h4><span class="ki-letter">E</span>Weitere Auswertungen</h4><p class="ki-expl">Zusätzliche Hinweise zu fragilen FAVOURITES, früheren Urteilen, Lernnotizen sowie zu Datenqualität und Grenzen.</p>'+e1+e2+e3+e4+"</section>";
}
function buildGegencheck(root,doc,stab,token){
  const V=doc.veroeffentlichung||{},MI=masterInfo(doc,stab),rows=collect(doc,MI),an=rows.filter(r=>r.ok);
  const mkx=doc.master_kontext||{},excl=arr(mkx.ausgeschlossen);
  let stabN=0;if(stab)stabN=arr(stab.ranked).length+arr(stab.not_evaluable).length+arr(stab.excluded).length;
  const masterN=mkx.master_spiele||stabN||rows.length+excl.length;
  const cnt={BESTAETIGT:0,VORSICHT:0,FRAGIL:0,SKIP:0};an.forEach(r=>{const k=r.urteil==="BESTAETIGUNG"?"BESTAETIGT":r.urteil;if(cnt[k]!=null)cnt[k]++});
  const nonAn=rows.length-an.length+excl.length,hasSel=rows.some(r=>r.sel.a),ja=rows.filter(r=>r.sel.a==="JA").length,begun=rows.filter(r=>r.z.begonnen).length,late=rows.filter(r=>r.z.verspaetet&&!r.z.begonnen).length;
  const tile=(l,v,d,c)=>'<div class="ki-tile'+(c?" ki-"+c:"")+'"><small>'+esc(l)+"</small><strong>"+esc(v)+"</strong>"+(d?"<span>"+esc(d)+"</span>":"")+"</div>";
  const qRows=arr(doc.ranking_qualitaet).map(x=>rows.find(r=>r.id===x.fixture_id)).filter(Boolean),vRows=arr(doc.ranking_verwertung).map(x=>rows.find(r=>r.id===x.fixture_id)).filter(Boolean);
  const comps=[...new Set(rows.map(r=>r.comp).filter(Boolean))].sort(),times=[...new Set(rows.map(r=>r.time).filter(Boolean))].sort();
  let h='<div class="ki-head"><div><div class="eyebrow">Cowork-Gegencheck · '+esc(dCH(doc.date||doc.datum))+"</div><h3>KI-Gegencheck</h3><p>Ein fachliches Urteil je Spiel und zwei Ranglisten. Cowork ist die fachliche Instanz; ECOBET bleibt unverändert die Prognosequelle. Keine Trefferwahrscheinlichkeit.</p></div>"+
   '<div class="ki-chips"><span class="ki-chip">'+esc(doc.auftrag_version||"Auftragsversion unbekannt")+'</span><span class="ki-chip">Veröffentlicht '+esc(V.publiziert_ch||"–")+" CH</span></div></div>";
  h+='<section class="ki-sec"><h4><span class="ki-letter">A</span>Tagesübersicht</h4><div class="ki-tiles">'+tile("Master-Spiele",masterN,"laut ECOBET-Masterlauf")+tile("Analysiert",an.length,"vom KI-Gegencheck geprüft")+tile("Bestätigt",cnt.BESTAETIGT,"",cnt.BESTAETIGT?"g":"")+tile("Vorsicht",cnt.VORSICHT,"",cnt.VORSICHT?"a":"")+tile("Fragil",cnt.FRAGIL,"",cnt.FRAGIL?"r":"")+tile("Skip",cnt.SKIP,"","n")+
   tile("Nicht analysiert",nonAn,"ausgeschlossen oder ohne Analyse",nonAn?"a":"")+(hasSel?tile("Schlussauswahl JA",ja,"von "+rows.filter(r=>r.sel.a).length+" bewerteten Märkten","g"):"")+tile("Eingang der Datei",V.eingang_ch||"–","Zeit gemessen von Python")+"</div>";
  if(begun)h+='<p class="ki-note ki-warn"><b>'+begun+(begun===1?" bereits begonnenes Spiel ist":" bereits begonnene Spiele sind")+" nur dokumentarisch</b> und keine Empfehlung mehr.</p>";
  if(late)h+='<p class="ki-note ki-warn"><b>'+late+(late===1?" Spiel wurde":" Spiele wurden")+" weniger als 30 Minuten vor Anpfiff publiziert</b>; die Analyse ist unverändert.</p>";
  if(excl.length||rows.length-an.length)h+=more("Nicht analysierte und ausgeschlossene Spiele ("+nonAn+")","<ul>"+rows.filter(r=>!r.ok).map(r=>"<li><b>"+esc(r.home+(r.away?" – "+r.away:""))+"</b>: "+esc(r.g.grund_nicht_analysiert||"nicht analysiert")+"</li>").join("")+excl.map(x=>"<li><b>"+esc(x.match||x.fixture_id)+"</b>: "+esc(x.grund)+"</li>").join("")+"</ul>");
  h+="</section>";
  h+='<div class="ki-filters" role="group" aria-label="Filter für die Abschnitte B bis D"><label>Wettbewerb<select data-ki-f="comp"><option value="">Alle</option>'+comps.map(c=>"<option>"+esc(c)+"</option>").join("")+'</select></label><label>Anpfiff (CH)<select data-ki-f="time"><option value="">Alle</option>'+times.map(c=>"<option>"+esc(c)+"</option>").join("")+
   '</select></label><label>KI-Urteil<select data-ki-f="urteil"><option value="">Alle</option><option value="BESTAETIGT">Bestätigt</option><option value="VORSICHT">Vorsicht</option><option value="FRAGIL">Fragil</option><option value="SKIP">Skip</option><option value="NA">Nicht analysiert</option></select></label><label>Schlussauswahl<select data-ki-f="sel"><option value="">Alle</option><option value="JA">JA</option><option value="NEIN">NEIN</option></select></label></div><p class="ki-count" data-ki-count></p>';
  h+='<section class="ki-sec"><h4><span class="ki-letter">B</span>Fachliches Qualitätsranking</h4><p class="ki-expl">Rangfolge der ursprünglichen ECOBET FAVOURITES nach sportlicher Belastbarkeit laut Cowork, die belastbarsten zuerst. Die Master-Stability bleibt daneben unverändert sichtbar; sie ist ein Index, keine Wahrscheinlichkeit.</p>'+(qRows.length?tableQ(qRows.filter(r=>r.rq)):'<p class="ki-dim">Kein Qualitätsranking geliefert.</p>')+"</section>";
  h+='<section class="ki-sec"><h4><span class="ki-letter">C</span>Wirtschaftliches Marktranking</h4><p class="ki-expl">Sinnvollster Markt je Spiel bei den dokumentierten Pre-Match-Quoten, attraktivste Verwertung zuerst. <b>Kein nachgewiesenes Value-Ranking:</b> es gibt keine eigenen Wahrscheinlichkeiten und keine Value-Berechnung. Die Schlussauswahl JA/NEIN zeigt, ob der Markt nach allen Prüfungen positiv ausgewählt wurde.</p>'+(vRows.length?tableV(vRows.filter(r=>r.rv)):'<p class="ki-dim">Kein Marktranking geliefert.</p>')+"</section>";
  h+='<section class="ki-sec"><h4><span class="ki-letter">D</span>Detailanalysen je Spiel</h4><p class="ki-expl">Jedes Spiel einzeln aufklappbar, mit allen Feldern der Analyse.</p><div class="ki-chips"><button type="button" class="btn secondary small" data-ki-all="1">Alle öffnen</button><button type="button" class="btn secondary small" data-ki-all="0">Alle schliessen</button></div><div class="ki-games">'+rows.slice().sort((a,b)=>String(a.z.nr).localeCompare(String(b.z.nr))).map(gameDetail).join("")+"</div></section>";
  h+=sectionE(doc,rows,V,excl);
  h+='<p class="an-footer-note">Auftrag '+esc(doc.auftrag_version||"–")+" · Prüfung: Form (Schema), Vollständigkeit, Quotenabgleich mit dem Eingabepaket."+(V.auftrag_sha256?" · Auftrags-Prüfsumme "+esc(String(V.auftrag_sha256).slice(0,8)):"")+"</p>";
  const box=el("div","ki-root");box.innerHTML=h;root.innerHTML="";root.appendChild(box);
  const applyF=()=>{const f={};box.querySelectorAll("[data-ki-f]").forEach(s=>f[s.dataset.kiF]=s.value);let shown=0;
    box.querySelectorAll("[data-ki-g]").forEach(n=>{const on=(!f.comp||n.dataset.comp===f.comp)&&(!f.time||n.dataset.time===f.time)&&(!f.urteil||n.dataset.urteil===f.urteil)&&(!f.sel||n.dataset.sel===f.sel);n.classList.toggle("ki-off",!on);if(on&&n.matches("details.ki-game"))shown++});
    const c=box.querySelector("[data-ki-count]");if(c)c.textContent=shown+" von "+rows.length+" Spielen angezeigt (Filter gelten für B, C und D)."};
  box.addEventListener("change",e=>{if(e.target.matches("[data-ki-f]"))applyF()});
  box.addEventListener("click",e=>{
    const x=e.target.closest&&e.target.closest("[data-ki-exp]");
    if(x){const id=x.dataset.kiExp,tr=box.querySelector('[data-ki-r="'+CSS.escape(id)+'"]'),open=tr.hidden;tr.hidden=!open;x.setAttribute("aria-expanded",String(open));x.textContent=open?"Schliessen":"Erklärung";return}
    const a=e.target.closest&&e.target.closest("[data-ki-all]");
    if(a)box.querySelectorAll("details.ki-game").forEach(d=>{if(!d.classList.contains("ki-off"))d.open=a.dataset.kiAll==="1"})});
  applyF();
}
function renderGegencheck(root,doc){
  const token=++gcSerial;
  buildGegencheck(root,doc,null,token);
  if(doc.master_kontext&&Object.keys(doc.master_kontext.spiele||{}).length)return;       // neue Dokumente tragen den Master-Kontext selbst
  const day=doc.date||doc.datum;
  get("stability/index.json").then(ix=>{const es=Object.keys(ix.entries||{}).filter(k=>ix.entries[k].run_date===day).sort();if(!es.length)return null;return get(ix.entries[es[es.length-1]].file)})
   .then(st=>{if(st&&token===gcSerial&&root.isConnected)buildGegencheck(root,doc,st,token)}).catch(()=>{});     // Anreicherung für ältere Tage; ohne Daten bleibt die Anzeige ohne Stability
}

/* ===================================================================== 2. Ticket-Karten (Board und Performance) */
const KPL={tragende_begruendung:"Tragende Begründung",zusatzbedingung:"Zusätzliche Bedingung",neue_verlustresultate:"Neu verlierende Resultate",wechselwirkung:"Wechselwirkung der Märkte",abhaengigkeit:"Abhängigkeit der Bedingungen",ertrag_gegen_risiko:"Zusätzlicher Ertrag gegen zusätzliches Risiko",vorzug_gegenueber_weiterem_spiel:"Vorzug gegenüber einem weiteren Spiel",einzelmarkt_vergleich:"Vergleich mit dem Einzelmarkt",gegenprobe:"Marktspezifische Gegenprobe"};
function ticketCard(t,settle,opts){
  opts=opts||{};const s=settle&&settle.abrechnung,legRes={};if(s)arr(s.beine).forEach(b=>legRes[b.fixture_id]=b);
  const late=arr(t.beine).some(b=>b.verspaetet);
  let h='<article class="ki-ticket"><div class="ki-ticket-h"><div><h4>Ticket '+esc(t.ticket_nr)+" · "+esc(TYP[t.typ]||t.typ)+'</h4><div class="ki-ticket-sum"><span class="ki-chip">'+esc(t.anzahl_spiele)+(t.anzahl_spiele===1?" Spiel":" Spiele")+'</span><span class="ki-chip">hypothetisch '+chf(t.einsatz_chf).replace("CHF ","CHF ")+" → "+chf(t.moegliche_auszahlung_chf)+" möglich</span>"+(s?stB(s.status):"")+(s&&s.netto_chf!=null&&s.status!=="OFFEN"?'<span class="ki-chip">Netto '+esc(chfs(s.netto_chf))+"</span>":"")+(late?'<span class="ki-chip ki-warn">teilweise kurz vor Anpfiff</span>':"")+'</div></div><div class="ki-tq" title="Gesamtquote">'+esc(num(t.gesamtquote,2))+"</div></div>";
  arr(t.beine).forEach(b=>{const r=legRes[b.fixture_id],m=b.master||{},ki=b.ki||{},tier=TIER[m.stab_stufe];
    h+='<div class="ki-leg"><div>'+clubs(b.home,b.away)+"<small>"+(b.wettbewerb?ent(b.wettbewerb,"competition")+" · ":"")+esc(b.anpfiff_ch||hhmm(b.anpfiff_utc))+" CH"+(b.verspaetet?" · weniger als 30 Minuten Vorlauf":"")+"</small></div>"+
     "<div><b>"+esc(mk(b.markt))+"</b>"+(b.typ==="SPIELINTERN"?' <span class="ki-badge ki-b-b">spielinterne Kombination</span>':"")+"<small>"+(tier?"Master-Stability "+esc(tier[0])+(m.stab_rang!=null?" (Rang "+esc(m.stab_rang)+")":"")+" · ":"")+"KI-Urteil "+esc((URT[ki.urteil]||[ki.urteil||"–"])[0])+(ki.rang_qualitaet!=null?" · Qualitätsrang "+esc(ki.rang_qualitaet):"")+(ki.rang_verwertung!=null?" · Marktrang "+esc(ki.rang_verwertung):"")+"</small>"+
     "<small>Quelle der Quote: "+esc(b.quote_quelle)+(b.quote_hinweis?" – "+esc(b.quote_hinweis):"")+(b.quote_stand?" · Stand "+esc(tCH(b.quote_stand))+" CH":"")+"</small></div>"+
     '<div class="ki-lq"><span class="ki-quote" style="font-size:1.1rem">'+esc(num(b.quote,2))+"</span>"+(r?"<small>"+stB(r.ergebnis)+(r.resultat?" ("+esc(r.resultat)+")":"")+"</small>":"")+"</div></div>"});
  let d='<div class="ki-f"><b>Auswahlbegründung</b><span>'+esc(t.auswahlbegruendung)+"</span></div>"+field("Vergleich mit Alternativen",t.vergleich)+listf("Restrisiken",t.restrisiken);
  arr(t.beine).forEach(b=>{d+='<div class="ki-f"><b>'+esc(b.spiel)+" · "+esc(mk(b.markt))+"</b><span>"+esc(b.begruendung)+"</span><span><i>Verlustszenarien:</i> "+esc(b.verlustszenarien)+"</span>"+
    (b.kombi_pruefung?"<ul>"+Object.keys(KPL).filter(k=>b.kombi_pruefung[k]).map(k=>"<li><b>"+esc(KPL[k])+":</b> "+esc(b.kombi_pruefung[k])+"</li>").join("")+"</ul>":"")+"</div>"});
  h+=more("Begründung, Risiken und Prüfung",d,opts.open)+"</article>";
  return h;
}

/* ===================================================================== 3. Betting Board: ECOBET Master | ECOBET KI */
let boardSerial=0,idxCache=null;
const getIdx=()=>idxCache?Promise.resolve(idxCache):get("ki_tickets/index.json").then(x=>idxCache=x);
function boardDay(){const p=document.getElementById("global-run-date");return p&&p.value?p.value:todayZ()}
function setDay(day){const p=document.getElementById("global-run-date");if(p){p.value=day;p.dispatchEvent(new Event("change",{bubbles:true}))}}
function loadBoardKi(host){
  const day=boardDay(),tok=++boardSerial;host.innerHTML='<p class="ki-dim">KI-Tickets für den '+esc(dCH(day))+" werden geladen …</p>";
  const fail=msg=>{if(tok===boardSerial)host.innerHTML='<div class="ki-root"><div class="ki-note">'+msg+"</div></div>"};
  idxCache=null;
  getIdx().then(ix=>{
    const e=ix.days&&ix.days[day],days=Object.keys(ix.days||{}).sort();
    if(!e){const prev=days.filter(d=>d<day).pop();if(tok!==boardSerial)return;host.innerHTML='<div class="ki-root"><div class="ki-note"><b>Für den '+esc(dCH(day))+" sind keine KI-Tickets veröffentlicht.</b> Es werden keine Tickets anderer Tage als heutige Tickets angezeigt.</div>"+(prev?'<button type="button" class="btn secondary small" data-ki-goto="'+esc(prev)+'">Letzten Ticket-Tag öffnen ('+esc(dCH(prev))+")</button>":"")+"</div>";return}
    return Promise.all([get(e.file),get("ki_tickets/history.json").catch(()=>null)]).then(([d,hist])=>{
      if(tok!==boardSerial)return;const hm={};arr(hist&&hist.tickets).forEach(t=>hm[t.ticket_id]=t);
      let h='<div class="ki-root"><div class="ki-head"><div><div class="eyebrow">ECOBET KI · '+esc(dCH(d.datum))+"</div><h3>KI-Tages-Tickets</h3><p>Hypothetische Tickets der KI-Auswahl mit festem Einsatz von CHF 5 je Ticket. Keine Wettempfehlung; Quoten sind dokumentierte Pre-Match-Quoten. Historie und Auswertung stehen unter Performance → KI-Tickets.</p></div><div class=\"ki-chips\"><span class=\"ki-chip\">"+esc(d.auftrag_version||"")+"</span></div></div>";
      if(d.status==="OK"&&arr(d.tickets).length){h+=d.tickets.map(t=>ticketCard(t,hm[t.ticket_id])).join("");if(arr(d.abgelehnt).length)h+='<p class="ki-note">'+d.abgelehnt.length+(d.abgelehnt.length===1?" vorgeschlagenes Ticket erfüllte":" vorgeschlagene Tickets erfüllten")+" die formalen Anforderungen nicht und wird nicht angezeigt.</p>";if(d.gesamtbeurteilung)h+=more("Gesamtbeurteilung der KI",'<p>'+esc(d.gesamtbeurteilung)+"</p>")}
      else{const why={KEIN_TICKET:"Die KI hat für diesen Tag kein Ticket erstellt.",NICHT_GELIEFERT:"Die KI hat für diesen Tag keine Ticket-Datei geliefert.",NICHT_PRUEFBAR:"Die gelieferte Ticket-Datei war formal nicht prüfbar; es werden keine Tickets angezeigt."}[d.status]||"Keine Tickets.";
        h+='<div class="ki-note"><b>'+esc(why)+"</b>"+(d.kein_ticket_grund?"<br>"+esc(d.kein_ticket_grund):"")+"</div>"}
      host.innerHTML=h+"</div>"})}).catch(err=>{fail('<b>Noch keine KI-Tickets veröffentlicht.</b> Die erste Ticketliste erscheint, sobald der KI-Gegencheck mit Tickets veröffentlicht wurde. <span class="ki-dim">('+esc(err.message)+")</span>")});
}
function mountBoard(){
  const page=document.getElementById("page-board");if(!page||page.querySelector(".ki-switch"))return;
  const intro=page.querySelector(".intro");if(!intro)return;
  const sw=el("div","ki-switch");sw.setAttribute("role","tablist");sw.setAttribute("aria-label","Betting Board Ansicht");
  sw.innerHTML='<button type="button" role="tab" data-ki-b="master" aria-selected="true">ECOBET Master</button><button type="button" role="tab" data-ki-b="ki" aria-selected="false">ECOBET KI</button>';
  intro.insertAdjacentElement("afterend",sw);
  const host=el("div");host.id="ki-board";host.style.display="none";sw.insertAdjacentElement("afterend",host);
  const choose=w=>{const ki=w==="ki";page.classList.toggle("ki-mode",ki);host.style.display=ki?"":"none";sw.querySelectorAll("button").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.kiB===w)));if(ki)loadBoardKi(host)};
  sw.addEventListener("click",e=>{const b=e.target.closest("[data-ki-b]");if(b)choose(b.dataset.kiB)});
  sw.addEventListener("keydown",e=>{if(e.key!=="ArrowLeft"&&e.key!=="ArrowRight")return;e.preventDefault();const w=page.classList.contains("ki-mode")?"master":"ki";choose(w);sw.querySelector('[data-ki-b="'+w+'"]').focus()});
  host.addEventListener("click",e=>{const g=e.target.closest("[data-ki-goto]");if(g)setDay(g.dataset.kiGoto)});
  const picker=document.getElementById("global-run-date");if(picker)picker.addEventListener("change",()=>{if(page.classList.contains("ki-mode"))loadBoardKi(host)});
  document.querySelectorAll('[data-page="board"]').forEach(b=>b.addEventListener("click",()=>{if(page.classList.contains("ki-mode"))loadBoardKi(host)}));
}

/* ===================================================================== 4. Performance: Tab "KI-Tickets" */
let hist=null,histErr=null,pf={win:"all",nr:"",typ:"",st:"",lim:30,open:new Set()};
const WINS=[["5","Letzte 5 Tage"],["7","Letzte 7 Tage"],["30","Letzte 30 Tage"],["90","Letzte 90 Tage"],["all","Gesamte Historie"]];
const SETTLED=t=>t.abrechnung&&(t.abrechnung.status==="GEWONNEN"||t.abrechnung.status==="VERLOREN");
function inWin(tk,w){if(w==="all")return tk;const d=new Date(todayZ()+"T12:00:00Z");d.setUTCDate(d.getUTCDate()-(Number(w)-1));const cut=d.toISOString().slice(0,10);return tk.filter(t=>t.datum>=cut)}
function agg(tk){
  const a={n:tk.length,won:0,lost:0,open:0,storno:0,unab:0,stake:0,pay:0,odds:0,openStake:0,openPot:0};
  tk.forEach(t=>{const s=t.abrechnung.status;if(s==="GEWONNEN")a.won++;else if(s==="VERLOREN")a.lost++;else if(s==="OFFEN"){a.open++;a.openStake+=t.einsatz_chf;a.openPot+=t.moegliche_auszahlung_chf}else if(s==="STORNIERT")a.storno++;else a.unab++;
    if(SETTLED(t)){a.stake+=t.einsatz_chf;a.pay+=t.abrechnung.auszahlung_chf||0;a.odds+=t.gesamtquote}});
  a.set=a.won+a.lost;a.net=a.pay-a.stake;a.hit=a.set?a.won/a.set:null;a.roi=a.stake?a.net/a.stake:null;a.avg=a.set?a.odds/a.set:null;return a;
}
function legAgg(tk){const a={won:0,lost:0,push:0,open:0,other:0,odds:0};tk.forEach(t=>t.beine.forEach(b=>{if(b.ergebnis==="GEWONNEN"){a.won++;a.odds+=b.quote}else if(b.ergebnis==="VERLOREN"){a.lost++;a.odds+=b.quote}else if(b.ergebnis==="OFFEN")a.open++;else if(b.ergebnis==="PUSH"||b.ergebnis==="VOID")a.push++;else a.other++}));a.set=a.won+a.lost;a.hit=a.set?a.won/a.set:null;a.avg=a.set?a.odds/a.set:null;return a}
function dayAgg(tk){const m={};tk.forEach(t=>{(m[t.datum]=m[t.datum]||[]).push(t)});return Object.keys(m).sort().map(d=>{const l=m[d],open=l.some(t=>t.abrechnung.status==="OFFEN"),s=l.filter(SETTLED),net=s.reduce((x,t)=>x+t.abrechnung.netto_chf,0);return {d,n:l.length,open,net,set:s.length}})}
function smallN(n,lim){return n<(lim||30)?' <span class="ki-small-n" title="Zu wenige Fälle für belastbare Schlüsse">n='+n+" · kleine Stichprobe</span>":" <span class=\"ki-dim\">n="+n+"</span>"}
function lineSvg(series,labels,w,h){
  const L=36,R=8,T=8,B=22,pw=w-L-R,ph=h-T-B,all=series.flatMap(s=>s.v);if(!all.length)return "";let lo=Math.min(0,...all),hi=Math.max(0,...all);if(hi===lo){hi=lo+1}
  const X=i=>L+(labels.length<2?pw/2:pw*i/(labels.length-1)),Y=v=>T+ph*(1-(v-lo)/(hi-lo));
  let s='<svg viewBox="0 0 '+w+" "+h+'" role="img" aria-label="Liniendiagramm"><line class="ax" x1="'+L+'" x2="'+(w-R)+'" y1="'+Y(0)+'" y2="'+Y(0)+'"/>';
  [lo,hi].forEach(v=>{s+='<text class="tx" x="'+(L-4)+'" y="'+(Y(v)+3)+'" text-anchor="end">'+Math.round(v)+"</text>"});
  const step=Math.max(1,Math.ceil(labels.length/6));labels.forEach((d,i)=>{if(i%step===0||i===labels.length-1)s+='<text class="tx" x="'+X(i)+'" y="'+(h-6)+'" text-anchor="middle">'+esc(dCH2(d))+"</text>"});
  series.forEach(se=>{const pts=se.v.map((v,i)=>v==null?null:X(i)+","+Y(v)).filter(Boolean);if(pts.length>1)s+='<polyline fill="none" stroke="'+se.c+'" stroke-width="2" points="'+pts.join(" ")+'"/>';se.v.forEach((v,i)=>{if(v!=null)s+='<circle cx="'+X(i)+'" cy="'+Y(v)+'" r="3" fill="'+se.c+'"><title>'+esc(dCH2(labels[i])+" "+se.n+": "+chfs(v))+"</title></circle>"})});
  return s+"</svg>";
}
function barSvg(vals,labels,w,h){
  const L=36,R=8,T=8,B=22,pw=w-L-R,ph=h-T-B,lo=Math.min(0,...vals),hi=Math.max(0,...vals)||1,span=hi-lo||1,Y=v=>T+ph*(1-(v-lo)/span),bw=Math.min(28,pw/vals.length*.7);
  let s='<svg viewBox="0 0 '+w+" "+h+'" role="img" aria-label="Säulendiagramm"><line class="ax" x1="'+L+'" x2="'+(w-R)+'" y1="'+Y(0)+'" y2="'+Y(0)+'"/>';
  [lo,hi].forEach(v=>{s+='<text class="tx" x="'+(L-4)+'" y="'+(Y(v)+3)+'" text-anchor="end">'+Math.round(v)+"</text>"});
  const step=Math.max(1,Math.ceil(vals.length/6));
  vals.forEach((v,i)=>{const x=L+pw*(i+.5)/vals.length,y0=Y(0),y1=Y(v);s+='<rect x="'+(x-bw/2)+'" y="'+Math.min(y0,y1)+'" width="'+bw+'" height="'+Math.max(1,Math.abs(y1-y0))+'" rx="2" fill="'+(v>=0?"#5debc0":"#ec929e")+'"><title>'+esc(dCH2(labels[i])+": "+chfs(v))+"</title></rect>";if(i%step===0||i===vals.length-1)s+='<text class="tx" x="'+x+'" y="'+(h-6)+'" text-anchor="middle">'+esc(dCH2(labels[i]))+"</text>"});
  return s+"</svg>";
}
function groupBars(groups){
  const rows=groups.filter(g=>g.a.set>0);if(!rows.length)return '<p class="ki-dim">Noch keine abgerechneten Tickets in dieser Gruppierung.</p>';
  const w=520,rh=26,L=170,R=70,h=rows.length*rh+12,mx=Math.max(1,...rows.map(g=>Math.abs(g.a.net))),pw=w-L-R,mid=L+pw/2;
  let s='<svg viewBox="0 0 '+w+" "+h+'" role="img" aria-label="Netto je Gruppe"><line class="ax" x1="'+mid+'" x2="'+mid+'" y1="0" y2="'+h+'"/>';
  rows.forEach((g,i)=>{const y=6+i*rh,len=pw/2*Math.abs(g.a.net)/mx,x=g.a.net>=0?mid:mid-len;s+='<text class="tx" x="'+(L-6)+'" y="'+(y+14)+'" text-anchor="end">'+esc(g.l)+" (n="+g.a.set+")</text><rect x=\""+x+'" y="'+y+'" width="'+Math.max(1,len)+'" height="16" rx="3" fill="'+(g.a.net>=0?"#5debc0":"#ec929e")+'"/><text class="tx" x="'+(w-R+6)+'" y="'+(y+13)+'">'+esc(chfs(g.a.net).replace("CHF ",""))+"</text>"});
  return s+"</svg>";
}
function groupTable(groups,lbl){
  return '<table class="ki-simple"><thead><tr><th>'+esc(lbl)+'</th><th class="n">Tickets</th><th class="n">Abgerechnet</th><th class="n">Gewonnen</th><th class="n">Trefferquote</th><th class="n">Ø Quote</th><th class="n">Netto</th><th class="n">ROI</th></tr></thead><tbody>'+groups.map(g=>"<tr><td>"+esc(g.l)+(g.a.set<30&&g.a.n?' <span class="ki-small-n">kleine Stichprobe</span>':"")+'</td><td class="n">'+g.a.n+'</td><td class="n">'+g.a.set+'</td><td class="n">'+g.a.won+'</td><td class="n">'+pct(g.a.hit)+'</td><td class="n">'+num(g.a.avg,2)+'</td><td class="n '+(g.a.net>0?"ki-pos":g.a.net<0?"ki-neg":"")+'">'+(g.a.set?chfs(g.a.net):"–")+'</td><td class="n">'+pct(g.a.roi)+"</td></tr>").join("")+"</tbody></table>";
}
function perfHtml(h){
  const all=arr(h.tickets),tk=inWin(all,pf.win),a=agg(tk),la=legAgg(tk),days=dayAgg(tk),setDays=days.filter(d=>!d.open&&d.set>0);
  const noTicketDays=Object.keys(h.tage||{}).filter(d=>!h.tage[d].tickets).length,ticketDays=Object.keys(h.tage||{}).filter(d=>h.tage[d].tickets).length;
  const tile=(l,v,d,c)=>'<div class="ki-tile'+(c?" ki-"+c:"")+'"><small>'+esc(l)+"</small><strong>"+esc(v)+"</strong>"+(d?"<span>"+esc(d)+"</span>":"")+"</div>";
  let o='<div class="ki-head"><div><div class="eyebrow">KI-Tickets · hypothetisch</div><h3>KI-Tickets: Historie und Performance</h3><p>Auswertung der täglichen KI-Tickets mit einem festen hypothetischen Einsatz von CHF 5 je Ticket. Abgerechnet wird automatisch nach den veröffentlichten Resultat-Audits (90 Minuten). Diese Auswertung ist von der Master-Performance getrennt, keine Wettempfehlung und ohne Rückdatierung.</p></div><div class="ki-chips"><span class="ki-chip">Stand Abrechnung: '+esc(tCH(h.erzeugt_utc))+" CH</span></div></div>";
  o+='<div class="ki-win" role="group" aria-label="Zeitraum">'+WINS.map(w=>'<button type="button" data-ki-w="'+w[0]+'" aria-pressed="'+(pf.win===w[0])+'">'+w[1]+"</button>").join("")+"</div>";
  if(!all.length){return o+'<p class="ki-note"><b>Noch keine KI-Tickets in der Historie.</b> '+(noTicketDays?noTicketDays+" Tage ohne Ticket sind erfasst. ":"")+"Die Auswertung beginnt mit dem ersten veröffentlichten Ticket; es gibt keine rückdatierten oder nachträglich erzeugten Tickets.</p>"}
  if(!tk.length)return o+'<p class="ki-note">Im gewählten Zeitraum gibt es keine KI-Tickets.</p>';
  o+='<h5 class="ki-h5">Ebene 2: Tickets</h5><div class="ki-tiles">'+tile("Tickets",a.n,"im Zeitraum")+tile("Abgerechnet",a.set,"gewonnen oder verloren")+tile("Gewonnen",a.won,"",a.won?"g":"")+tile("Verloren",a.lost,"",a.lost?"r":"")+tile("Trefferquote",pct(a.hit),"n="+a.set,"")+tile("Einsatz abgerechnet",chf(a.stake),"CHF 5 je Ticket")+tile("Auszahlung",chf(a.pay),"hypothetisch")+tile("Netto",chfs(a.net),"",a.net>0?"g":a.net<0?"r":"")+tile("ROI",pct(a.roi),"Netto / abgerechneter Einsatz")+tile("Ø Gesamtquote",num(a.avg,2),"abgerechnete Tickets")+"</div>";
  o+='<p class="ki-count">Offen (separat, nicht in Quote, Netto und ROI): <b>'+a.open+"</b> Tickets · Einsatz "+chf(a.openStake)+" · möglich "+chf(a.openPot)+(a.storno?" · storniert: "+a.storno:"")+(a.unab?" · nicht abrechenbar: "+a.unab:"")+" · Tage mit Ticket: "+ticketDays+" · Tage ohne Ticket: "+noTicketDays+"</p>";
  if(a.set<30)o+='<p class="ki-note ki-warn">Kleine Stichprobe (n='+a.set+" abgerechnete Tickets): Die Werte zeigen noch keine belastbare Qualität oder Schwäche der KI-Auswahl.</p>";
  o+='<h5 class="ki-h5">Ebene 1: Einzelmärkte (Beine der Tickets)</h5><div class="ki-tiles">'+tile("Beine abgerechnet",la.set,"gewonnen oder verloren")+tile("Beine gewonnen",la.won,"",la.won?"g":"")+tile("Beine verloren",la.lost,"",la.lost?"r":"")+tile("Trefferquote Beine",pct(la.hit),"n="+la.set)+tile("Ø Quote je Bein",num(la.avg,2),"")+tile("Offen",la.open,"Beine ohne Resultat")+"</div>";
  o+='<p class="ki-expl" style="font-size:.74rem;color:#9fc3cc">Ein Bein ist ein Markt (oder eine spielinterne Kombination) eines Spiels. Spielinterne Kombinationen zählen als ein Bein.</p>';
  const dp=setDays.filter(d=>d.net>0).length,dn=setDays.filter(d=>d.net<0).length,de=setDays.filter(d=>d.net===0).length,openD=days.filter(d=>d.open).length;
  o+='<h5 class="ki-h5">Ebene 3: Tagespaket (alle Tickets eines Tages)</h5><div class="ki-tiles">'+tile("Abgeschlossene Tage",setDays.length,"alle Tickets abgerechnet")+tile("Positive Tage",dp,"",dp?"g":"")+tile("Negative Tage",dn,"",dn?"r":"")+tile("Ausgeglichene Tage",de,"")+tile("Offene Tage",openD,"mind. ein Ticket offen")+tile("Ø Netto je Tag",setDays.length?chfs(setDays.reduce((x,d)=>x+d.net,0)/setDays.length):"–","n="+setDays.length)+"</div>";
  // Diagramme
  const lab=days.map(d=>d.d);let cum=0;const cumv=days.map(d=>{cum+=d.net;return cum});
  const byNr={1:0,2:0,3:0},cs={1:[],2:[],3:[]};days.forEach(d=>{[1,2,3].forEach(n=>{byNr[n]+=tk.filter(t=>t.datum===d.d&&t.ticket_nr===n&&SETTLED(t)).reduce((x,t)=>x+t.abrechnung.netto_chf,0);cs[n].push(byNr[n])})});
  o+='<h5 class="ki-h5">Diagramme</h5><div class="ki-charts"><div class="ki-chart"><h6>Kumuliertes Netto (CHF)</h6>'+lineSvg([{n:"Netto",c:"#5debc0",v:cumv}],lab,520,200)+'<div class="ki-cap">'+days.length+" Ticket-Tage, "+a.set+" abgerechnete Tickets. Offene Tickets sind nicht enthalten.</div></div>"+
   '<div class="ki-chart"><h6>Netto je Tag (CHF)</h6>'+barSvg(days.map(d=>d.net),lab,520,200)+'<div class="ki-cap">'+days.length+" Tage; Tage mit offenen Tickets zeigen nur den bereits abgerechneten Teil.</div></div>"+
   '<div class="ki-chart"><h6>Kumuliertes Netto je Ticketnummer (CHF)</h6>'+lineSvg([{n:"Ticket 1",c:"#5debc0",v:cs[1]},{n:"Ticket 2",c:"#74c7e6",v:cs[2]},{n:"Ticket 3",c:"#eecb7a",v:cs[3]}],lab,520,200)+'<div class="ki-legend"><span><i style="background:#5debc0"></i>Ticket 1</span><span><i style="background:#74c7e6"></i>Ticket 2</span><span><i style="background:#eecb7a"></i>Ticket 3</span></div><div class="ki-cap">Fälle: T1 '+agg(tk.filter(t=>t.ticket_nr===1)).set+", T2 "+agg(tk.filter(t=>t.ticket_nr===2)).set+", T3 "+agg(tk.filter(t=>t.ticket_nr===3)).set+" abgerechnet.</div></div></div>";
  const G=(l,f)=>({l,a:agg(tk.filter(f))});
  const gNr=[1,2,3].map(n=>G("Ticket "+n,t=>t.ticket_nr===n)),gMulti=[G("Einzelwette / ein Spiel",t=>t.anzahl_spiele===1),G("Mehrere Spiele",t=>t.anzahl_spiele>1)],gSame=[G("Mit spielinterner Kombination",t=>t.enthaelt_spielintern),G("Ohne spielinterne Kombination",t=>!t.enthaelt_spielintern)];
  const gN=[1,2,3,4,5,6].map(n=>G(n+(n===1?" Spiel":" Spiele"),t=>t.anzahl_spiele===n)).filter(g=>g.a.n),gOdds=[["unter 2.00",0,2],["2.00 bis 2.99",2,3],["3.00 bis 4.99",3,5],["5.00 und mehr",5,1e9]].map(r=>G("Quote "+r[0],t=>t.gesamtquote>=r[1]&&t.gesamtquote<r[2]));
  const blk=(title,g,lbl)=>'<div class="ki-chart" style="margin:10px 0"><h6>'+esc(title)+"</h6>"+groupBars(g)+'<div class="ki-wrap" style="margin-top:8px;border:0">'+groupTable(g,lbl)+"</div></div>";
  o+=blk("Ticket 1 / 2 / 3",gNr,"Ticket")+blk("Einzelwette bzw. ein Spiel gegenüber mehreren Spielen",gMulti,"Typ")+blk("Mit und ohne spielinterne Kombination",gSame,"Gruppe")+blk("Nach Anzahl Spiele",gN,"Spiele")+blk("Nach Gesamtquote",gOdds,"Quotenbereich");
  o+='<p class="ki-note">Vergleiche zwischen Gruppen sind erst bei deutlich mehr abgerechneten Tickets aussagekräftig; bei kleinen Fallzahlen sind Unterschiede Zufall und werden nicht gewertet.</p>';
  // Historie
  let hs=tk.filter(t=>(!pf.nr||String(t.ticket_nr)===pf.nr)&&(!pf.typ||(pf.typ==="INTERN"?t.enthaelt_spielintern:pf.typ==="MULTI"?t.anzahl_spiele>1:t.anzahl_spiele===1))&&(!pf.st||t.abrechnung.status===pf.st)).sort((x,y)=>y.datum.localeCompare(x.datum)||x.ticket_nr-y.ticket_nr);
  const opt=(v,l,cur)=>'<option value="'+v+'"'+(cur===v?" selected":"")+">"+l+"</option>";
  o+='<h5 class="ki-h5">Vollständige Historie</h5><div class="ki-filters"><label>Ticket<select data-ki-hf="nr">'+opt("","Alle",pf.nr)+opt("1","Ticket 1",pf.nr)+opt("2","Ticket 2",pf.nr)+opt("3","Ticket 3",pf.nr)+'</select></label><label>Typ<select data-ki-hf="typ">'+opt("","Alle",pf.typ)+opt("SINGLE","Ein Spiel",pf.typ)+opt("MULTI","Mehrere Spiele",pf.typ)+opt("INTERN","Mit spielinterner Kombination",pf.typ)+'</select></label><label>Ergebnis<select data-ki-hf="st">'+opt("","Alle",pf.st)+opt("GEWONNEN","Gewonnen",pf.st)+opt("VERLOREN","Verloren",pf.st)+opt("OFFEN","Offen",pf.st)+opt("STORNIERT","Storniert",pf.st)+opt("NICHT_ABRECHENBAR","Nicht abrechenbar",pf.st)+'</select></label><label>Zeitraum<select data-ki-hf="win">'+WINS.map(w=>opt(w[0],w[1],pf.win)).join("")+"</select></label></div>";
  o+='<p class="ki-count">'+hs.length+" Tickets"+(hs.length>pf.lim?" (die neuesten "+pf.lim+" angezeigt)":"")+"</p>";
  o+='<div class="ki-wrap"><table class="ki-table" style="min-width:720px"><thead><tr><th>Datum</th><th>Ticket</th><th>Typ</th><th>Spiele</th><th>Quote</th><th>Ergebnis</th><th>Netto</th><th></th></tr></thead><tbody>'+hs.slice(0,pf.lim).map(t=>{const s=t.abrechnung,op=pf.open.has(t.ticket_id);
    return '<tr class="ki-main"><td data-label="Datum">'+esc(dCH(t.datum))+'</td><td data-label="Ticket">'+esc(t.ticket_nr)+'</td><td data-label="Typ">'+esc(TYP[t.typ]||t.typ)+'</td><td data-label="Spiele">'+esc(t.anzahl_spiele)+'</td><td data-label="Quote"><span class="ki-quote">'+esc(num(t.gesamtquote,2))+'</span></td><td data-label="Ergebnis">'+stB(s.status)+'</td><td data-label="Netto" class="'+(s.netto_chf>0?"ki-pos":s.netto_chf<0?"ki-neg":"")+'">'+(s.netto_chf==null?"–":esc(chfs(s.netto_chf)))+'</td><td><button type="button" class="ki-disclose" data-ki-t="'+esc(t.ticket_id)+'" aria-expanded="'+op+'">'+(op?"Schliessen":"Details")+"</button></td></tr>"+
     (op?'<tr class="ki-reasonrow"><td colspan="8" data-ki-d="'+esc(t.ticket_id)+'"><span class="ki-dim">Lade Details …</span></td></tr>':"")}).join("")+"</tbody></table></div>";
  if(hs.length>pf.lim)o+='<p><button type="button" class="btn secondary small" data-ki-more="1">Weitere anzeigen</button></p>';
  return o;
}
function loadDetail(root,id){
  const t=arr(hist.tickets).find(x=>x.ticket_id===id),cell=root.querySelector('[data-ki-d="'+CSS.escape(id)+'"]');if(!t||!cell)return;
  get("ki_tickets/"+t.datum+".json").then(d=>{const f=arr(d.tickets).find(x=>x.ticket_id===id);cell.innerHTML=f?ticketCard(f,t,{open:true}):'<span class="ki-dim">Tagesdatei ohne dieses Ticket.</span>'}).catch(e=>{cell.innerHTML='<span class="ki-dim">Details nicht ladbar: '+esc(e.message)+"</span>"});
}
function renderPerf(root){
  if(histErr){root.innerHTML='<div class="ki-root"><p class="ki-note"><b>Noch keine KI-Ticket-Historie veröffentlicht.</b> Die Historie erscheint nach dem ersten Ticket-Tag. <span class="ki-dim">('+esc(histErr)+")</span></p></div>";return}
  if(!hist){root.innerHTML='<p class="ki-dim">KI-Ticket-Historie wird geladen …</p>';return}
  const sc=window.scrollY;root.innerHTML='<div class="ki-root">'+perfHtml(hist)+"</div>";pf.open.forEach(id=>loadDetail(root,id));window.scrollTo(0,sc);
}
function mountPerf(){
  const nav=document.getElementById("performance-nav"),body=document.getElementById("performance-body");if(!nav||!body||document.getElementById("ki-perf"))return;
  const btn=el("button",null,"KI-Tickets");btn.type="button";btn.dataset.perf="kitickets";nav.appendChild(btn);
  const host=el("div");host.id="ki-perf";host.style.display="none";body.insertAdjacentElement("afterend",host);
  const show=on=>{host.style.display=on?"":"none";body.style.display=on?"none":""};
  const load=()=>{renderPerf(host);get("ki_tickets/history.json").then(h=>{hist=h;histErr=null;renderPerf(host)}).catch(e=>{hist=null;histErr=e.message;renderPerf(host)})};
  nav.addEventListener("click",e=>{const b=e.target.closest("[data-perf]");if(!b)return;if(b===btn){nav.querySelectorAll("[data-perf]").forEach(x=>x.classList.toggle("active",x===btn));show(true);load()}else show(false)});
  host.addEventListener("click",e=>{
    const w=e.target.closest("[data-ki-w]");if(w){pf.win=w.dataset.kiW;pf.lim=30;renderPerf(host);return}
    const t=e.target.closest("[data-ki-t]");if(t){const id=t.dataset.kiT;pf.open.has(id)?pf.open.delete(id):pf.open.add(id);renderPerf(host);return}
    if(e.target.closest("[data-ki-more]")){pf.lim+=30;renderPerf(host)}});
  host.addEventListener("change",e=>{const f=e.target.closest("[data-ki-hf]");if(!f)return;pf[f.dataset.kiHf]=f.value;pf.lim=30;renderPerf(host)});
}
function boot(){mountBoard();mountPerf()}
window.ECOKI={renderGegencheck,ticketCard};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
})();
