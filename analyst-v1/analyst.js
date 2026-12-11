/* ECOBET KI-Analyst V1 – Anzeige unter Top Reads. Ergaenzt (ersetzt nicht) die bestehende Top-Reads-Anzeige.
   Liest analyst/index.json -> analyst/<publication_id>.json (Schema ECOBET_AI_ANALYST_DAY_V1). Keine Berechnungen, nur Darstellung. */
(function(){
"use strict";
var SCHEMA="ECOBET_AI_ANALYST_DAY_V1",PATHS=["FAVOURITE","SAFE","BALANCED","AGGRESSIVE"];
var DEC={CONFIRM_FAVOURITE:"FAVOURITE-Markt bestätigt",OTHER_ECOBET_PATH:"Anderer ECOBET-Pfad",KI_TOP:"KI TOP",SKIP:"SKIP – nicht spielen"};
var AG={EXACT:"exakt",COMPATIBLE:"vereinbar",PARTIAL:"teilweise",CONTRADICTORY:"widersprüchlich",NOT_ASSESSABLE:"nicht beurteilbar"};
var STAT={NO_ANALYSABLE_FIXTURES:"Kein Spiel analysierbar – keine Analyse, keine Ersatzprognosen. Die Gründe stehen unten.",NULL_DAY:"Bestätigter Nulltag – keine Spiele, keine Analyse.",MASTER_MISSING:"Kein Master-Ergebnis vorhanden – keine Analyse, keine Ersatzprognosen.",MASTER_FAILED:"Master fehlerhaft – keine Analyse, keine Ersatzprognosen.",MASTER_PARTIAL:"Master unvollständig – keine Analyse, keine Ersatzprognosen.",ANALYST_ERROR:"Analyst-Lauf fehlgeschlagen – keine Ersatzprognosen."};
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function el(t,c,h){var e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e}
function md(s){ // minimales, sicheres Markdown: Absaetze, **fett**, - Listen
  var out=[],list=false;String(s||"").split(/\n/).forEach(function(l){var e=esc(l).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>");
    if(/^\s*[-*] /.test(l)){if(!list){out.push("<ul>");list=true}out.push("<li>"+e.replace(/^\s*[-*] /,"")+"</li>")}
    else{if(list){out.push("</ul>");list=false}if(l.trim())out.push("<p>"+e+"</p>")}});
  if(list)out.push("</ul>");return out.join("")}
function get(u){return fetch(u,{cache:"no-store"}).then(function(r){if(!r.ok)throw new Error(u+" HTTP "+r.status);return r.json()})}
function chain(c){
  var f=c.finding&&c.finding.text?c.finding.text:c.finding,h='<div class="an-chain"><b>Befund '+esc(c.finding_id)+'</b> <span class="an-tag">'+esc(c.phase==="Q"?"Phase Q":"nach Offenlegung")+'</span> '+(c.material?'<span class="an-tag an-mat">wesentlich'+(c.materiality?" · "+esc(c.materiality.area)+" "+esc(c.materiality.level):"")+'</span>':'<span class="an-tag">nicht wesentlich</span>');
  h+='<p>'+esc(f)+(c.finding&&c.finding.origin?' <i>('+esc(c.finding.origin)+')</i>':'')+'</p><p><b>Sportliche Auswirkung:</b> '+esc(c.sporting_effect)+'</p>';
  if(c.material){h+='<p><b>Betroffene Märkte:</b></p><ul>';(c.affected_markets||[]).forEach(function(m){h+='<li>'+esc(m.path)+' · '+esc(m.market_text)+': '+esc(m.effect)+' – '+esc(m.why)+'</li>'});
    h+='</ul><p><b>Gegencheck-Entscheidung:</b> '+esc(c.decision_effect)+'</p><p><b>Rangwirkung:</b> '+esc(c.rank_effect&&c.rank_effect.value)+(c.rank_effect&&c.rank_effect.why?' – '+esc(c.rank_effect.why):'')+'</p>'}
  else h+='<p><b>Warum nicht wesentlich:</b> '+esc(c.not_material_reason)+'</p>';
  return h+'</div>'}

function game(g,i){
  var id="an-detail-"+(i+1),rk=g.rank&&g.rank.reviewed!=null?g.rank.reviewed:"–",or=g.original&&g.original.rank!=null?g.original.rank:"–";
  var value=g.decision&&g.decision.value,dec=value?(DEC[value]||value):"Nicht geprüft";
  var preferred=g.decision&&g.decision.preferred_market||{};
  var preferredSource=preferred.source||"NONE",preferredText=preferred.market_text||"Kein Markt";
  var eco=g.ecobet||{},fav=eco.FAVOURITE&&eco.FAVOURITE.market||"Nicht verfügbar";
  var q=g.ki_top_qualitative||{},c=g.ki_top_computational||{};
  var fullReason=g.decision&&g.decision.reasoning||g.rank&&g.rank.reason||"Keine ausführliche Begründung vorhanden.";
  var shortReason=fullReason.length>195?fullReason.slice(0,190).replace(/\s+\S*$/,"")+"…":fullReason;
  var quoted=preferredSource==="NONE"?null:quoteOf(eco[preferredSource]);
  var quote=quoted?quoteText(quoted):null;
  var confirmed=favConfirmed(g);
  var favState=!value?"NICHT GEPRÜFT":value==="SKIP"?"✕ SKIP":confirmed?"✓ MARKT BESTÄTIGT":"✕ ANDERER MARKT";
  var favClass=confirmed?"an-fav-yes":"an-fav-no";
  if(confirmed&&value!=="CONFIRM_FAVOURITE")dec="Markt = FAVOURITE (Berichtsetikett: "+dec+")";
  var favQuoted=quoteOf(eco.FAVOURITE);
  var favQuote=favQuoted?quoteText(favQuoted):null;
  var favQuoteWarning=/Quote (ist )?(nicht plausibel|unplausibel)|Zuordnung der Quote/i.test(g.decision&&g.decision.reasoning||"");
  var status=value==="SKIP"?"SKIP":!value?"NICHT PRÜFBAR":preferredSource==="FAVOURITE"?"FAVOURITE":preferredSource==="KI_TOP"?"KI TOP":preferredSource;
  var tagClass=value==="SKIP"?"an-judgement-skip":confirmed?"an-judgement-ok":"an-judgement-alt";
  var row='<tr class="an-game-row'+(g.playable_top===false?' an-notplayable':'')+'">'+
    '<td class="an-rank"><strong>'+esc(rk)+'</strong><small>Pilot 05: '+esc(or)+'</small>'+(g.original&&g.original.best_path?'<small>Basis: '+esc(g.original.best_path)+'</small>':'')+'</td>'+
    '<td class="an-match"><b>'+esc(g.match||"Unbekannte Begegnung")+'</b><small>'+esc(g.competition||"")+" · "+esc(timeCH(g.kickoff_utc))+'</small></td>'+
    '<td>'+esc(fav)+'</td>'+
    '<td><strong class="an-fav-result '+favClass+'">'+esc(favState)+'</strong></td>'+
    '<td><b>'+esc(preferredText)+'</b><small class="an-judgement '+tagClass+'">'+esc(dec)+'</small></td>'+
    '<td>'+esc(q.market||"Nicht verfügbar")+'</td>'+
    '<td>'+(favQuote?'<b>'+esc(favQuote)+(favQuoteWarning?' †':'')+'</b>':'<span class="an-no-quote">Nicht publiziert</span>')+'</td>'+
    '<td>'+(quote?'<b>'+esc(quote)+'</b>':'<span class="an-no-quote">Nicht publiziert</span>')+'</td>'+
    '<td><button type="button" class="an-expand" data-an-expand="'+esc(id)+'" aria-controls="'+esc(id)+'" aria-expanded="false">Details öffnen</button></td></tr>';
  var why='<tr class="an-why"><td colspan="9"><b>Warum?</b> '+esc(shortReason)+'</td></tr>';
  var detail=reviewHtml(g);
  var expanded='<tr class="an-detail-row" id="'+esc(id)+'" hidden><td colspan="9">'+detail+'</td></tr>';
  return row+why+expanded;
}
// Ausfuehrliche Analyse eines Spiels (von V1 und V2 genutzt; Inhalt wie bisher).
function reviewHtml(g){
  var value=g.decision&&g.decision.value,dec=value?(DEC[value]||value):"Nicht geprüft",preferred=g.decision&&g.decision.preferred_market||{};
  var preferredText=preferred.market_text||"Kein Markt",eco=g.ecobet||{},q=g.ki_top_qualitative||{},c=g.ki_top_computational||{},v2=!!(g.gegencheck&&g.gegencheck.rank);
  var or=g.original&&g.original.rank!=null?g.original.rank:"–",confirmed=favConfirmed(g);
  var fullReason=g.decision&&g.decision.reasoning||g.rank&&g.rank.reason||"Keine ausführliche Begründung vorhanden.";
  if(confirmed&&value!=="CONFIRM_FAVOURITE")dec="Markt = FAVOURITE (Berichtsetikett: "+dec+")";
  var detail='<div class="an-review">';
  detail+='<div class="an-review-head"><h4>Analyse und Marktentscheidung</h4><p><b>Endentscheidung:</b> '+esc(dec)+' · '+esc(preferredText)+'</p><p>'+esc(fullReason)+'</p></div>';
  detail+='<div class="an-review-cards"><div><b>Ursprünglicher Pilot 05</b><p>Rang '+esc(or)+' · '+esc(g.original&&g.original.best_market||"–")+'</p><small>Agreement: '+esc(g.original&&g.original.fixture_category||"–")+'</small></div>'+
    '<div><b>KI TOP – rechnerisch</b><p>'+esc(c.market||"–")+'</p><small>Worst-Case-Schätzung: '+(c.worst_case_p==null?"nicht verfügbar":esc(Math.round(c.worst_case_p*100)+" %"))+'</small></div>'+
    '<div><b>KI TOP – qualitativ</b><p>'+esc(q.market||"–")+'</p><small>Konfidenz: '+esc(q.confidence||"nicht angegeben")+'</small></div></div>';
  if(q.reasoning)detail+='<p><b>Unabhängige KI-Spielanalyse:</b> '+esc(q.reasoning)+'</p>';
  if(q.differs_from_computational&&q.difference_explanation)detail+=q.difference_explanation_origin==="PHASE_Q"?
    '<p class="muted">Die Erklärung zur Abweichung der KI-TOP-Stände stammt aus der blinden Phase Q, die den rechnerischen Wert nicht kennt. Sie wird deshalb nicht angezeigt.</p>':
    '<p><b>Warum die KI-TOP-Stände abweichen:</b> '+esc(q.difference_explanation)+'</p>';
  detail+=machine(g);
  if(g.preferred_market_fragility_assessment&&g.preferred_market_fragility_assessment.text)detail+='<p><b>Fragilität des gewählten Marktes:</b> '+esc(g.preferred_market_fragility_assessment.text)+'</p>';
  if(!v2&&g.rank&&g.rank.original!==g.rank.reviewed&&g.rank.reason)detail+='<p><b>Begründung der Rangänderung:</b> '+esc(g.rank.reason)+'</p>';
  detail+='<div class="an-table-scroll"><table class="an-markets"><thead><tr><th>ECOBET-Pfad</th><th>Markt</th><th>Quote</th><th>Markt-Übereinstimmung</th><th>Spielannahme</th></tr></thead><tbody>';
  PATHS.forEach(function(p){var e=eco[p]||{},a=g.ecobet_agreement&&g.ecobet_agreement[p]||{},o=quoteOf(e);detail+='<tr><th>'+esc(p)+'</th><td>'+esc(e.market||"–")+'</td><td>'+esc(o?quoteText(o):"–")+'</td><td>'+esc(AG[a.market_agreement]||a.market_agreement||"–")+'</td><td>'+esc(AG[a.assumption_agreement]||a.assumption_agreement||"–")+(a.assumption_comment?'<small>'+esc(a.assumption_comment)+'</small>':'')+'</td></tr>'});
  detail+='</tbody></table></div>';
  if(g.phase_q&&g.phase_q.xi_elo_check)detail+='<p><b>Aufstellung und Adjusted Elo:</b> '+esc(g.phase_q.xi_elo_check.summary||g.phase_q.xi_elo_check.status)+'</p>';
  if(g.findings&&g.findings.length)detail+='<details class="an-nested"><summary>Fragilitäten und Befundketten ('+g.findings.length+')</summary>'+g.findings.map(chain).join("")+'</details>';
  // Der gespeicherte detail_md-Bericht wiederholt die Entscheidung, Phase Q und XI.
  // Das Original bleibt unverändert im veröffentlichten JSON; UI zeigt die Primärabschnitte nur einmal.
  if(g.phase_q&&g.phase_q.research_log&&g.phase_q.research_log.length){detail+='<details class="an-nested"><summary>Recherchequellen ('+g.phase_q.research_log.length+')</summary><ul>';
    g.phase_q.research_log.forEach(function(x){var u=x.source||"";detail+='<li>'+( /^https:\/\//i.test(u)?'<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+esc(u)+'</a>':esc(u))+(x.claim?' – '+esc(x.claim):'')+'</li>'});
    detail+='</ul></details>';
  }
  detail+='</div>';
  return detail;
}
function normMarket(s){return String(s||"").toLowerCase().replace(/\s+/g," ").trim()}
// Marktbestaetigung = Marktidentitaet. Neue Berichte liefern das Feld; fuer aeltere wird der Markttext verglichen.
function favConfirmed(g){
  var d=g.decision;if(!d||d.value==="SKIP")return false;
  if(typeof g.favourite_market_confirmed==="boolean")return g.favourite_market_confirmed;
  var p=d.preferred_market||{},f=g.ecobet&&g.ecobet.FAVOURITE&&g.ecobet.FAVOURITE.market;
  return d.value==="CONFIRM_FAVOURITE"||(!!f&&normMarket(p.market_text)===normMarket(f));
}
// Publizierte ECOBET-Quote, sonst Supplement-Quote (gekennzeichnet).
function quoteOf(m){
  if(!m)return null;
  if(m.published_odds!=null&&Number(m.published_odds)>0)return{v:Number(m.published_odds),s:false};
  var x=m.supplement_odds;return x&&Number(x.decimal_odds)>0?{v:Number(x.decimal_odds),s:true}:null;
}
function quoteText(q){return q.v.toFixed(3)+(q.s?" S":"")}
var REL={BEREITS_ALS_AUSFALL_ERFASST:"im Eingabestand bereits als Ausfall geführt",NICHT_ALS_AUSFALL_ERFASST:"neu: im Eingabestand nicht als Ausfall geführt",WIDERSPRUCH_ZUM_EINGABESTAND:"widerspricht dem Eingabestand",BEREITS_ALS_FRAGLICH_ERFASST:"im Eingabestand bereits fraglich",KEIN_UNTERSCHIED:"kein Unterschied",SPIELER_NICHT_IM_EINGABESTAND:"Spieler nicht im Eingabestand",SPIELER_MEHRDEUTIG:"Name nicht eindeutig"};
function machine(g){
  var m=g.machine_checks;if(!m||m.error)return "";
  var a=m.availability||[],c=m.pack_claim_conflicts||[];if(!a.length&&!c.length)return "";
  var h='<details class="an-nested"'+(c.length?' open':'')+'><summary>Maschinenprüfung gegen den Eingabestand'+(c.length?' · '+c.length+' Widerspruch/Widersprüche':'')+'</summary>';
  if(c.length){h+='<ul>';c.forEach(function(x){h+='<li><b>'+esc(x.player)+'</b> wird im Text als Ausfall im Eingabestand dargestellt, dort aber '+esc(x.pack_status)+'. <small>'+esc(x.excerpt)+'</small></li>'});h+='</ul>'}
  if(a.length){h+='<ul>';a.forEach(function(x){var on=m.xi_adjustment_active&&m.xi_adjustment_active[x.team];h+='<li>'+esc(x.player)+' ('+esc(x.analyst_status)+' laut Quellen): '+esc(REL[x.relation]||x.relation)+(x.relation==="BEREITS_ALS_AUSFALL_ERFASST"?(on?" · XI-Anpassung aktiv":" · XI-Anpassung inaktiv"):"")+'</li>'});h+='</ul>'}
  return h+'</details>';
}
function timeCH(iso){
  if(!iso)return "Anstosszeit unbekannt";
  var d=new Date(iso);if(isNaN(d.getTime()))return "Anstosszeit unbekannt";
  return new Intl.DateTimeFormat("de-CH",{timeZone:"Europe/Zurich",day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}).format(d)+" Uhr";
}


function render(root,doc){
  root.innerHTML="";
  if(doc.gegencheck_version==="KIGEGENCHECK_V2"&&!STAT[doc.status]){renderV2(root,doc);return}
  root.insertAdjacentHTML("beforeend",'<div class="an-intro"><div class="eyebrow">KI-Gegencheck · '+esc(doc.date||"–")+'</div><h3>Unabhängige Analyse aller Spiele</h3><p>Gegenprüfung aller Spiele – mit Quellen, XI-/Elo-Prüfung und Entscheidungsgründen. Keine garantierte Trefferwahrscheinlichkeit.</p></div>');
  if(STAT[doc.status]){root.insertAdjacentHTML("beforeend",'<p class="an-status">'+esc(STAT[doc.status])+'</p>');if(doc.abbruch)root.insertAdjacentHTML("beforeend",g2abort(doc.abbruch,true));root.insertAdjacentHTML("beforeend",g2excluded(doc));return;}
  var games=(doc.games||[]).slice().sort(function(a,b){var x=a.rank&&a.rank.reviewed,y=b.rank&&b.rank.reviewed;return (x==null?9999:x)-(y==null?9999:y)});
  var changed=games.filter(function(g){return g.decision&&g.decision.value!=="SKIP"&&!favConfirmed(g)}).length;
  var confirmed=games.filter(favConfirmed).length;
  var skipped=games.filter(function(g){return g.decision&&g.decision.value==="SKIP"}).length;
  var unpriced=games.filter(function(g){var d=g.decision,p=d&&d.preferred_market,source=p&&p.source;return d&&d.value!=="SKIP"&&!quoteOf(g.ecobet&&g.ecobet[source])}).length;
  root.insertAdjacentHTML("beforeend",'<div class="an-kpis"><span><b>'+games.length+'</b> Spiele</span><span><b>'+confirmed+'</b> FAVOURITE-Markt bestätigt</span><span><b>'+changed+'</b> anderer Markt</span><span><b>'+skipped+'</b> SKIP</span><span><b>'+unpriced+'</b> ohne publizierte Quote</span></div>');
  root.insertAdjacentHTML("beforeend",'<p class="an-notice">Hinweis: Der KI-Rang ist <b>keine</b> Rangliste der FAVOURITE-Stabilität oder Trefferchance. Er folgt der Pilot-05-Reihenfolge: je Spiel der ECOBET-Pfad, der am besten zur KI-Einschätzung passt («Basis», nicht zwingend FAVOURITE oder bevorzugter Markt), einschliesslich Quotenattraktivität. Die Gegenprüfung verschiebt Spiele nur mit begründeter Befundkette. «Markt bestätigt» heisst: der bevorzugte Markt ist der FAVOURITE; die Robustheit steht separat unter «Fragilität». FAV-Quote gehört zum ECOBET FAVOURITE; Wahl-Quote zum vom KI-Analysten bevorzugten Markt; «S» kennzeichnet eine Quote aus dem Supplement (zweiter Anbieter). „Nicht publiziert“ bedeutet fehlende ECOBET-Quotenabdeckung, nicht nachgewiesene Unverfügbarkeit bei Wettanbietern. † Quote laut Analystenbericht möglicherweise falsch zugeordnet. Sportliche Stabilität ist nicht gleich Wettwert.</p>');
  if(!games.length){root.insertAdjacentHTML("beforeend",'<p class="an-status">Für diesen Lauf liegen keine geprüften Begegnungen vor.</p>');return;}
  root.insertAdjacentHTML("beforeend",'<div class="an-scroll" role="region" aria-label="KI-Gegencheck Rangliste" tabindex="0"><table class="an-rank-table"><thead><tr><th>KI-Rang</th><th>Begegnung</th><th>ECOBET FAVOURITE</th><th>FAVOURITE-Markt bestätigt?</th><th>Bevorzugter Markt</th><th>KI TOP (qualitativ)</th><th>FAV-Quote</th><th>Wahl-Quote</th><th>Analyse</th></tr></thead><tbody>'+games.map(game).join("")+'</tbody></table></div>');
  root.insertAdjacentHTML("beforeend",'<p class="an-footer-note">Stand '+esc(doc.compiled_utc?timeCH(doc.compiled_utc):doc.date)+' · '+esc(doc.analyst&&doc.analyst.assignment_version||"")+' · '+esc(doc.analyst&&doc.analyst.execution_path==="MANUAL_CLAUDE_SESSION_ON_REQUEST_NOT_AUTOMATED"?"Manuell erstellt":"")+'</p>');
}


/* ---------------------------------------------------------------- KI-Gegencheck V2: kompakte FAVOURITE-Robustheitsansicht.
   Reine Darstellung der versiegelten Felder; keine Berechnung von Status oder Rang. */
var G2_STATUS={BESTAETIGUNG:["ok","✓","Bestätigt"],VORSICHT:["warn","!","Vorsicht"],SKIP:["skip","✕","Skip"],NICHT_GEPRUEFT:["na","–","Nicht geprüft"]};
var G2_ROB={BELASTBAR:"Belastbar",EINGESCHRAENKT:"Eingeschränkt",NICHT_BELASTBAR:"Nicht belastbar",NICHT_BEURTEILBAR:"Nicht beurteilbar"};
var G2_REL={GLEICH:"gleich",BREITER:"breiter als der FAVOURITE",ENGER:"enger als der FAVOURITE",GEGENSEITE:"Markt auf die Gegenseite",ANDERE_AUSSAGE:"andere Aussage",NICHT_BESTIMMBAR:"Verhältnis nicht bestimmbar",KEINER:"kein Markt"};
var G2_CODE={AUSGELOEST:["warn","ausgelöst"],NICHT_AUSGELOEST:["dim","nicht ausgelöst"],NICHT_PRUEFBAR:["na","nicht prüfbar"],NICHT_ANWENDBAR:["na","nicht anwendbar"]};
var G2_ANS={RISIKO_BESTAETIGT:"Risiko bestätigt",ENTKRAEFTET:"entkräftet",NICHT_BEURTEILBAR:"nicht beurteilbar"};
var G2_AREA={ELO_XI:"Elo/XI",LEISTUNG:"Leistung",PERSONAL:"Personal",TAKTIK:"Taktik",TRAINER:"Trainer",KONSTELLATION:"Konstellation",KONTEXT:"Kontext",MARKTPREIS:"Marktpreis",HISTORIE:"Historie",MASTERMODELL:"Mastermodell",DATENLAGE:"Datenlage"};
var G2_CAT={BERUECKSICHTIGT:"bereits berücksichtigt",UNTERSCHAETZT:"unterschätzt",NEU:"neu",MODELLANOMALIE:"Modellanomalie",HISTORISCHES_SIGNAL:"historisches Signal",HYPOTHESE:"Hypothese",IRRELEVANT:"irrelevant"};
var G2_EFF={GEGEN:"gegen den FAVOURITE",STUETZT:"stützt",NEUTRAL:"neutral"};
var G2_SKIP={ZWEI_UNABHAENGIGE_AKTUELLE_RISIKEN:"zwei unabhängige wesentliche aktuelle Risiken",EIN_SCHWERWIEGENDES_RISIKO_M3:"ein besonders schwerwiegendes Risiko (M3)",HISTORISCHES_MUSTER_MIT_AKTUELLEM_MODELLRISIKO:"belegtes historisches Fehlermuster zusammen mit aktuellem Modellrisiko"};
var G2_GRADE="Belegstärke = wie vollständig Quellen und Spieldaten sind. Sie sagt nichts darüber, wie wahrscheinlich der Markt trifft. A: vollständig · B: eingeschränkt (z. B. aktuelle Spiele ohne xG) · C: lückenhaft.";

function g2num(v,d){return v==null||isNaN(Number(v))?"–":Number(v).toFixed(d)}
function g2pct(v){return v==null?"–":Math.round(v*100)+" %"}
function g2date(d){return d?d.slice(8,10)+"."+d.slice(5,7)+".":"–"}
// Fallzahl-Hinweis bewusst ohne A/B/C: Diese Buchstaben stehen auf der Seite ausschliesslich fuer die Belegstaerke eines Spiels.
function g2rate(x){if(!x||!x.n)return "keine Fälle";return x.hit+"/"+x.n+" ("+g2pct(x.rate)+")"+(x.n<12?' <span class="g2-na" title="Weniger als 12 Fälle: nicht aussagekräftig">wenig Fälle</span>':"")}
var G2_COMP={ENG_PREMIER_LEAGUE:"Premier League",GER_BUNDESLIGA:"Bundesliga",ITA_SERIE_A:"Serie A",ESP_LA_LIGA:"La Liga",FRA_LIGUE_1:"Ligue 1",UEFA_CHAMPIONS_LEAGUE:"Champions League",UEFA_EUROPA_LEAGUE:"Europa League",UEFA_CONFERENCE_LEAGUE:"Conference League"};
function g2comp(c){var k=String(c||"").toUpperCase().replace(/[^A-Z0-9]+/g,"_");return G2_COMP[k]||c||""}
function g2table(head,rows,cls){return '<div class="g2-tw"><table class="g2-t'+(cls?" "+cls:"")+'"><thead><tr>'+head.map(function(h){return "<th>"+esc(h)+"</th>"}).join("")+'</tr></thead><tbody>'+rows.map(function(r){return "<tr>"+r.map(function(c){return "<td>"+c+"</td>"}).join("")+"</tr>"}).join("")+'</tbody></table></div>'}
function g2box(title,body,wide){return '<section class="g2-box'+(wide?" g2-wide":"")+'"><h5>'+esc(title)+'</h5>'+body+'</section>'}
function g2badge(st){var s=G2_STATUS[st]||G2_STATUS.NICHT_GEPRUEFT;return '<span class="g2-badge g2-'+s[0]+'"><span aria-hidden="true">'+s[1]+'</span> '+s[2]+'</span>'}
function g2stab(f){var s=f&&f.stability;if(!s||s.score==null&&!s.tier)return "–";var t={HOCH:"Hoch",MITTEL:"Mittel",NIEDRIG:"Niedrig"}[s.tier]||s.tier||"";return esc(t)+(s.score!=null?" "+esc(Math.round(s.score)):"")}
function g2market(g){
  var m=g.gegencheck.market_choice;if(!m)return "";
  if(m.label==="KEIN")return "kein KI-Markt";
  if(m.label==="GLEICH")return "KI-Markt: gleich";
  return "KI-Markt: abweichend ("+(G2_REL[m.relation_to_favourite]||"andere Aussage")+")";
}

function g2why(gc){
  var h="";
  if(gc.status==="SKIP")h+='<p><b>Skip, weil:</b> Robustheit nicht belastbar und '+esc((gc.skip_basis||[]).map(function(x){return G2_SKIP[x]||x}).join("; "))+'.</p>';
  else if(gc.status==="VORSICHT"&&(gc.blockers_confirmation||[]).length)h+='<p><b>Keine Bestätigung, weil:</b> '+esc(gc.blockers_confirmation.join("; "))+'.</p>';
  else if(gc.status==="VORSICHT")h+='<p><b>Vorsicht</b> nach Urteil der Gegenprüfung; die Regeln hätten auch eine Bestätigung zugelassen.</p>';
  else h+='<p><b>Bestätigt:</b> belastbar, kein wesentliches aktuelles Zusatzrisiko, ausgelöste Prüfcodes beantwortet.</p>';
  (gc.normalization||[]).forEach(function(n){h+='<p class="g2-warn">Regelkorrektur: Vorschlag «'+esc((G2_STATUS[n.model]||[0,0,n.model])[2])+'» war nicht zulässig, gesetzt wurde «'+esc((G2_STATUS[n.final]||[0,0,n.final])[2])+'» ('+esc(n.why)+').</p>'});
  if((gc.evidence_reasons||[]).length)h+='<p class="g2-dim">Belegstärke '+esc(gc.evidence_grade)+': '+esc(gc.evidence_reasons.join("; "))+'.</p>';
  return h;
}
function g2findings(gc){
  var list=gc.findings||[];if(!list.length)return '<p class="g2-dim">Keine zusätzlichen Befunde.</p>';
  var counted={};(gc.material_risks||[]).forEach(function(i){counted[i]=1});
  return g2table(["Befund","Bereich","Stufe","Einordnung","Wirkung","Belege","Zählt als Risiko"],list.map(function(b){
    return [esc(b.text),esc(G2_AREA[b.bereich]||b.bereich),esc(b.wesentlichkeit),esc(G2_CAT[b.kategorie]||b.kategorie),esc(G2_EFF[b.wirkung]||b.wirkung),esc((b.belege||[]).join(", ")||"–"),counted[b.id]?'<b class="g2-warn">ja</b>':"nein"]}),"g2-t-findings");
}
function g2codes(gc){
  var codes=gc.codes;if(!codes)return '<p class="g2-dim">Keine Prüfcodes: Historie nicht verfügbar.</p>';
  var ans=gc.code_answers||{};
  return g2table(["Code","Stand","Befund","Antwort der Gegenprüfung"],codes.map(function(c){var s=G2_CODE[c.status]||["na",c.status],a=ans[c.code];
    return ["<b>"+esc(c.code)+"</b> "+esc(c.name),'<span class="g2-'+s[0]+'">'+esc(s[1])+'</span>',esc(c.text),a?"<b>"+esc(G2_ANS[a.antwort]||a.antwort)+"</b>: "+esc(a.begruendung):(c.status==="AUSGELOEST"?'<span class="g2-warn">nicht beantwortet</span>':"–")]}),"g2-t-codes")+
    '<p class="g2-dim">Prüfcodes sind Prüfaufträge, keine Negativpunkte. «Nicht prüfbar» bedeutet nicht «kein Risiko».</p>';
}
function g2momentum(h){
  if(!h)return '<p class="g2-dim">Historie für diesen Lauf nicht verfügbar.</p>';
  var sport=[],eco=[],miss=[],gone=[];
  ["home","away"].forEach(function(side){var m=h.momentum[side];
    [["last_5","letzte 5"],["last_10","letzte 10"]].forEach(function(w){var x=m.sport[w[0]]||{},p=x.same_matches||{};
      sport.push([esc(m.name),w[1],'<span class="g2-seq">'+esc(x.sequence||"–")+'</span>',g2num(x.gf_avg,2)+" / "+g2num(x.ga_avg,2),p.n?g2num(p.gf_avg,2)+" / "+g2num(p.ga_avg,2):"–",p.n?g2num(p.xgf_avg,2)+" / "+g2num(p.xga_avg,2):"–",(p.n||0)+" von "+(x.n||0)])});
    var e=m.ecobet;eco.push([esc(m.name),g2rate(e.last_5),g2rate(e.last_10),g2rate(e.total),g2rate(e.by_relation.AUF_DAS_TEAM),g2rate(e.by_relation.GEGEN_DAS_TEAM),"zu wenige Tore: "+e.goal_miss_direction.ZU_WENIGE+" · zu viele: "+e.goal_miss_direction.ZU_VIELE]);
    (e.misses||[]).forEach(function(y){miss.push([esc(m.name),g2date(y.d),esc(y.match),esc(y.market),esc(y.score)])});
    (m.sport.missing_matches||[]).forEach(function(y){gone.push(esc(m.name)+" "+g2date(y.d)+" "+esc(y.gf)+":"+esc(y.ga))});
  });
  var out=g2box("Sportliches Momentum (S Sieg, U Unentschieden, N Niederlage; älteste links)",g2table(["Team","Fenster","Folge","Tore / Gegentore","Tore in xG-Spielen","xG / xGA in denselben","xG-Abdeckung"],sport)+(gone.length?'<p class="g2-warn">Im Master-Eingang fehlend, nur als Resultat ohne xG ergänzt: '+gone.join(" · ")+'</p>':""),true);
  out+=g2box("ECOBET-Momentum und historische Performance der FAVOURITES",g2table(["Team","ECOBET letzte 5","ECOBET letzte 10","ECOBET gesamt","Märkte auf das Team","Märkte gegen das Team","Fehlrichtung"],eco)+'<p class="g2-dim">Letzte 5 und letzte 10 sind die jüngsten entschiedenen ECOBET FAVOURITES mit diesem Team, «gesamt» alle. «Wenig Fälle» (unter 12): nicht aussagekräftig.</p>'+(miss.length?'<details class="an-nested"><summary>Letzte Fehlprognosen mit diesen Teams ('+miss.length+')</summary>'+g2table(["Team","Datum","Spiel","FAVOURITE","Resultat"],miss)+'</details>':""),true);
  return out;
}
function g2competition(h){
  if(!h)return "";
  var c=h.competition||{},rows=[],out="";
  if(!c.in_scope)return g2box("Wettbewerb und Markt",'<p class="g2-dim">Für diesen Wettbewerb gibt es kein Profil.</p>');
  if(c.sport){var names={goals_per_match:"Tore je Spiel",over_2_5:"Über 2,5 Tore",btts:"Beide treffen"};
    var fmt=function(k,v){return v==null?"–":(k==="goals_per_match"?g2num(v,2):g2pct(v))};
    out+=g2table(["Merkmal",c.sport.name,"alle 8 Wettbewerbe"],Object.keys(c.sport.metrics).map(function(k){return [names[k]||esc(k),fmt(k,c.sport.metrics[k].blended)+' <span class="g2-dim">(Saison '+fmt(k,c.sport.metrics[k].current)+')</span>',fmt(k,(c.all_competitions_sport||{})[k])]}))+
      '<p class="g2-dim">Datenstand '+g2date(c.sport.data_until)+(c.sport.status!=="AKTUELL"?' · <span class="g2-warn">'+esc(c.sport.status==="LUECKEN"?"einzelne Resultate fehlen":"Datenstand alt")+'</span>':"")+'</p>';}
  rows.push(["ECOBET FAVOURITE in diesem Wettbewerb",g2rate(c.ecobet_favourite)]);
  if(c.ecobet_trend)rows.push(["davon letzte 25",g2rate(c.ecobet_trend.last_25)]);
  rows.push(["Wettbewerb × "+esc(c.market_group||"Markt"),g2rate(c.market_cell)]);
  rows.push([esc(c.market_group||"Marktgruppe")+", alle Wettbewerbe",g2rate(c.market_group_all)]);
  rows.push(["ECOBET FAVOURITE gesamt",g2rate(c.all_favourites)]);
  return g2box("Wettbewerb und Markt (Kontext, kein Rangfaktor)",out+g2table(["Bezug","Treffer"],rows));
}
function g2cases(h){
  var c=h&&h.comparable_cases&&h.comparable_cases.cases;if(!h)return "";
  if(!c||!c.length)return g2box("Vergleichbare frühere Fälle",'<p class="g2-dim">Keine ausreichend ähnlichen Fälle.</p>');
  return g2box("Vergleichbare frühere Fälle",g2table(["Datum","Spiel","Markt","Quote","Ergebnis"],c.map(function(x){return [g2date(x.d),esc(x.match),esc(x.market),g2num(x.odds,2),'<span class="g2-'+(x.result==="HIT"?"ok":"skip")+'">'+esc(x.result)+'</span> '+esc(x.score)]}))+'<p class="g2-dim">Einzelbeispiele, keine Trefferquote.</p>');
}
function g2alternatives(g){
  var gc=g.gegencheck,m=gc.market_choice||{},k=gc.ki_top_relation||{},q=g.ki_top_qualitative||{},c=g.ki_top_computational||{};
  var rel=function(r){return esc(G2_REL[r]||"–")};
  return g2box("Alternativmarkt und KI TOP (zweitrangig, ohne Einfluss auf Rang und Status)",g2table(["Angabe","Markt","Verhältnis zum FAVOURITE"],[
    ["Bevorzugter KI-Markt",m.preferred?esc(m.preferred):"kein Markt",m.preferred?rel(m.relation_to_favourite):"–"],
    ["KI TOP qualitativ",esc(q.market||"–"),q.market?rel(k.qualitative):"–"],["KI TOP rechnerisch",esc(c.market||"–"),c.market?rel(k.computational):"–"]]));
}
function g2detail(g){
  var gc=g.gegencheck,h=gc.history,out='';
  if(!gc.rank)return '<div class="g2-grid">'+g2box("Nicht geprüft",'<p>'+esc(gc.reason||"Keine Gegenprüfung.")+'</p><p>ECOBET FAVOURITE: '+esc(gc.favourite&&gc.favourite.market||"–")+'</p>',true)+g2momentum(h)+g2competition(h)+g2cases(h)+'</div>';
  out+=g2box("Entscheid",'<p><b>'+esc(gc.fazit)+'</b></p>'+g2why(gc),true);
  out+=g2box("Tragende Annahme und Bruchszenario",'<p><b>Trägt:</b> '+esc(gc.assumption)+'</p><p><b>Bruch:</b> '+esc(gc.break_scenario&&gc.break_scenario.text)+' <span class="g2-dim">Beleg: '+esc(gc.break_scenario&&gc.break_scenario.beleg)+'</span></p>',true);
  out+=g2box("Befunde: bereits berücksichtigt oder zusätzliches Risiko",g2findings(gc),true);
  out+=g2box("Prüfcodes",g2codes(gc),true);
  out+=g2momentum(h)+g2competition(h)+g2cases(h)+g2alternatives(g);
  out+='<details class="an-nested g2-wide g2-full"><summary>Ausführliche KI-Analyse: Recherche, XI/Elo, Befundketten, Übereinstimmung, Quellen</summary>'+reviewHtml(g)+'</details>';
  return '<div class="g2-grid">'+out+'</div>';
}
function g2row(g,i){
  var gc=g.gegencheck,f=gc.favourite||{},id="g2-detail-"+i,st=gc.status;
  var cell=function(cls,label,body){return '<span class="g2-c '+cls+'"><span class="g2-lbl">'+label+'</span>'+body+'</span>'};
  return '<article class="g2-row" data-g2-status="'+esc(st)+'">'+
    '<button type="button" class="g2-head" aria-expanded="false" aria-controls="'+id+'" data-g2-toggle="'+id+'">'+
    '<span class="g2-c g2-rank"><span class="g2-arrow" aria-hidden="true">▸</span><b>'+(gc.rank!=null?esc(gc.rank):"–")+'</b></span>'+
    '<span class="g2-c g2-match"><b>'+esc(g.match)+'</b><small>'+esc(g2comp(g.competition))+' · '+esc(timeCH(g.kickoff_utc))+'</small></span>'+
    '<span class="g2-c g2-fav"><b>'+esc(f.market||g.ecobet&&g.ecobet.FAVOURITE&&g.ecobet.FAVOURITE.market||"–")+'</b><small>'+esc(gc.rank!=null?g2market(g):"")+'</small></span>'+
    cell("g2-odds","Quote",f.odds?g2num(f.odds,2)+(/SUPPLEMENT/.test(f.odds_source||"")?' <sup title="Quote aus dem Supplement (zweiter Anbieter)">S</sup>':""):"–")+
    cell("g2-stab","Stability",g2stab(f))+
    cell("g2-rob","KI-Robustheit",gc.rank!=null?esc(G2_ROB[gc.robustness]||gc.robustness):"–")+
    cell("g2-ev","Belege",gc.rank!=null?'<span class="g2-grade" title="'+esc(G2_GRADE)+'">'+esc(gc.evidence_grade)+'</span>':"–")+
    '<span class="g2-c g2-st">'+g2badge(st)+'</span>'+
    cell("g2-sum","Fazit",esc(gc.rank!=null?gc.fazit:/^Nicht analysiert:/.test(gc.reason||"")?"Nicht analysiert (Lauf abgebrochen)":gc.reason||"Nicht geprüft"))+
    cell("g2-risk","Risiko",esc(gc.rank!=null?gc.main_risk:"–"))+
    '</button><div class="g2-detail" id="'+id+'" hidden></div></article>';
}
// Abbruch durch den Abo-Schutz: Grund und Umfang immer sichtbar, in Statusberichten zusaetzlich die Spielliste.
function g2abort(ab,withList){
  var m=ab.nicht_analysiert||[];
  return '<div class="g2-abort" role="alert"><b>'+(ab.analysiert?"Teilbericht: Der Lauf wurde abgebrochen":"Der Lauf wurde abgebrochen: kein Spiel analysiert")+'</b><p>'+esc(ab.anzeige||ab.text||"")+'.</p><p>Analysiert: '+esc(ab.analysiert||0)+' · nicht analysiert: '+m.length+'. Für nicht analysierte Spiele gibt es keine Einschätzung und keine Ersatzprognose.</p>'+
    (withList&&m.length?'<ul>'+m.map(function(x){return '<li>'+esc(x.match)+' <span class="g2-dim">'+esc(timeCH(x.kickoff_utc))+'</span></li>'}).join("")+'</ul>':"")+'</div>';
}
var G2_EXCL={TECHNICAL_BLOCKER:"Technischer Blocker im ECOBET-Master",NOT_PREMATCH_PROCESSABLE:"Im Master vor dem Prognosekern ausgeschlossen",NOT_ELIGIBLE_LATE:"Zeitschutz: weniger als 30 Minuten bis Anpfiff oder bereits begonnen",NOT_ASSESSABLE_DATA:"Anstosszeit nicht lesbar"};
// Spiele der Master-Tagesliste ohne Analyse (technischer Blocker, Vorab-Ausschluss, Zeitschutz): jedes mit Grund; keine Einschaetzung, kein Rang, keine Ersatzprognose.
function g2excluded(doc){
  var ex=doc.excluded_fixtures||[];if(!ex.length)return "";
  return '<div class="g2-excl" role="status"><b>'+ex.length+(ex.length===1?" Spiel":" Spiele")+' ohne KI-Gegencheck</b><p>Diese Spiele gehören zum Masterlauf, wurden aber nicht analysiert. Sie haben keinen Rang, keinen Status und keine Ersatzprognose. '+((doc.games||[]).length?'Die übrigen '+esc((doc.games||[]).length)+' Spiele sind in der Liste unten.':'Es wurde kein Spiel analysiert.')+'</p><ul>'+ex.map(function(x){return '<li><b>'+esc(x.match)+'</b> <span class="g2-dim">'+esc(timeCH(x.kickoff_utc))+'</span><br>'+esc(G2_EXCL[x.category]||x.category)+(x.reason_codes&&x.reason_codes.length?' <span class="g2-dim">('+esc(x.reason_codes.join(", "))+')</span>':"")+(x.reason_text?'<br><small>'+esc(x.reason_text)+'</small>':"")+'</li>'}).join("")+'</ul></div>';
}
var CW_ST={BESTAETIGUNG:"Bestätigt",VORSICHT:"Vorsicht",SKIP:"Skip"},CW_EIN={ATTRAKTIV:"attraktiv",VERTRETBAR:"vertretbar",WENIG_ATTRAKTIV:"wenig attraktiv",KEIN_SINNVOLLER_MARKT:"kein sinnvoller Markt"};
function cwLate(g,doc){var k=g&&g.cowork||{};if(k.dokumentarisch)return "";var d=Date.parse(g.kickoff_utc)-Date.parse(doc.compiled_utc);return (d<1800000)?'<small><b>verspätet publiziert: weniger als 30 Minuten vor Anpfiff</b></small>':""}
function coworkBlock(doc){
  var c=doc.cowork;if(!c)return "";
  var byId={};(doc.games||[]).forEach(function(g){byId[g.fixture_id]=g});
  var doku=c.dokumentarisch||[];var h='<section class="cw" aria-label="Cowork-Analyse"><div class="an-intro"><div class="eyebrow">Cowork-Analyse · '+esc(doc.date||"–")+'</div><h3>Wirtschaftliches Verwertungsranking</h3><p>'+esc(c.rolle)+' '+esc(c.quoten_hinweis)+'</p><p>Veröffentlicht '+esc(c.publiziert_ch)+' CH. '+esc(c.herkunft)+'</p>'+(doku.length?'<p class="g2-alert"><b>Verspätet publizierte Spiele (weniger als 30 Minuten vor Anpfiff) sind so markiert; die Analyse selbst ist unverändert.</b></p><p class="g2-alert"><b>Bereits begonnene Spiele ('+esc(doku.join(", "))+') sind nur dokumentarisch</b> und keine Empfehlung mehr; sie sind in den Tabellen mit «begonnen» markiert.</p>':'')+'</div>';
  h+=g2table(["Rang","Spiel","Anpfiff","Empfohlener Markt","Quote","Einstufung","Begründung","Quote belegt?"],(c.ranking_verwertung||[]).map(function(x){
    var skip=x.skip_art&&x.skip_art!=="KEIN_SKIP"?'<small>'+esc(x.skip_art==="SPORTLICH"?"sportlicher Skip":"wirtschaftlich nicht attraktiv")+'</small>':"";
    var bg=byId[x.fixture_id]&&byId[x.fixture_id].cowork&&byId[x.fixture_id].cowork.dokumentarisch;
    return ['<b>'+esc(x.rang)+'</b>',esc(x.match)+(bg?'<small><b>begonnen – nur dokumentarisch</b></small>':cwLate(byId[x.fixture_id],doc)),esc(x.anpfiff_ch),'<b>'+esc(x.markt)+'</b><small>Quelle: '+esc(x.quelle)+'</small>',x.quote==null?"keine Quote":esc(x.quote),esc(CW_EIN[x.einstufung]||x.einstufung)+skip,esc(x.kurz),'<small title="'+esc(x.quote_fundstelle)+'">'+esc(x.quote_beleg)+'</small>']}),"cw-t");
  h+='<div class="an-intro"><h3>Fachliches Qualitätsranking (Cowork)</h3><p>Rangfolge der ursprünglichen ECOBET FAVOURITES nach sportlicher Belastbarkeit.</p></div>';
  h+=g2table(["Rang","Spiel","ECOBET FAVOURITE","Bewertung","Kurzbegründung"],(c.ranking_qualitaet||[]).map(function(x){var bg=byId[x.fixture_id]&&byId[x.fixture_id].cowork&&byId[x.fixture_id].cowork.dokumentarisch;return ['<b>'+esc(x.rang)+'</b>',esc(x.match)+(bg?'<small><b>begonnen – nur dokumentarisch</b></small>':cwLate(byId[x.fixture_id],doc)),esc(x.favourite||"–"),esc(x.bewertung),esc(x.kurz)]}),"cw-t");
  h+='<div class="an-intro"><h3>Cowork-Urteil und V2-Regelstatus je Spiel</h3><p><b>Cowork-Urteil</b> ist das ursprüngliche fachliche Urteil von Cowork. <b>V2-Regelstatus</b> entsteht allein aus den bisherigen V2-Regeln (u. a. Belegstärke, Prüfcodes) und ist keine zweite fachliche Meinung.</p></div>';
  h+=g2table(["Nr","Spiel","Cowork-Urteil (fachlich)","V2-Regelstatus (technisch)","Robustheit (Cowork)","Hauptrisiko"],(doc.games||[]).slice().sort(function(a,b){return String(a.cowork&&a.cowork.nr).localeCompare(String(b.cowork&&b.cowork.nr))}).map(function(g){var k=g.cowork||{},v=k.v2_regelstatus||{};
    return [esc(k.nr),esc(g.match)+(k.dokumentarisch?'<small><b>begonnen – nur dokumentarisch</b></small>':cwLate(g,doc)),'<b>'+esc(CW_ST[k.status_cowork]||k.status_cowork||"–")+'</b><small>'+esc(k.fazit||"")+'</small>',v.status?esc(CW_ST[v.status]||v.status):'<small>ausstehend: '+esc(v.grund||"")+'</small>',esc(k.robustheit_cowork||"–"),esc(k.hauptrisiko||"–")]}),"cw-t");
  h+='<details class="an-nested"><summary>Bekannte Lücken und Grenzen ('+(c.luecken||[]).length+')</summary><ul>'+(c.luecken||[]).map(function(x){return "<li>"+esc(x)+"</li>"}).join("")+'</ul>'+((c.hinweise||[]).length?'<p><b>Systematische Hinweise von Cowork:</b></p><ul>'+c.hinweise.map(function(x){return "<li>"+esc(x)+"</li>"}).join("")+'</ul>':"")+'</details></section>';
  return h;
}
var CWV_URT={BESTAETIGT:"Bestätigt",VORSICHT:"Vorsicht",FRAGIL:"Fragil",SKIP:"Skip"},CWV_EIN={ATTRAKTIV:"attraktiv",VERTRETBAR:"vertretbar",WENIG_ATTRAKTIV:"wenig attraktiv",KEIN_SINNVOLLER_MARKT:"kein sinnvoller Markt"},CWV_TF={JA:"trägt",BEDINGT:"trägt bedingt",NEIN:"trägt nicht",UNKLAR:"unklar"};
function cwvFlag(g){var z=g.zeit||{};return z.begonnen?'<small><b>begonnen – nur dokumentarisch</b></small>':(z.verspaetet?'<small><b>verspätet publiziert: weniger als 30 Minuten vor Anpfiff</b></small>':"")}
function cwvList(a){return (a&&a.length)?'<ul>'+a.map(function(x){return "<li>"+esc(x)+"</li>"}).join("")+'</ul>':""}
function cwvGame(g){
  if(g.status!=="ANALYSIERT")return '<p>Nicht analysiert: '+esc(g.grund_nicht_analysiert||"kein Grund angegeben")+'</p>';
  var h='<p><b>Cowork-Urteil: '+esc(CWV_URT[g.urteil]||g.urteil)+'</b> · ECOBET FAVOURITE: '+esc(g.favourite&&g.favourite.markt)+(g.favourite&&g.favourite.quote!=null?' ('+esc(g.favourite.quote)+')':'')+'</p>';
  h+='<p>'+esc(g.begruendung)+'</p><p><b>Hauptrisiko:</b> '+esc(g.hauptrisiko)+'</p>';
  h+='<p><b>Hauptwelt:</b> '+esc(g.hauptwelt)+'</p><p><b>Gegenwelt:</b> '+esc(g.gegenwelt)+'</p>';
  if(g.bruchmechanismus)h+='<p><b>Bruchmechanismus ('+esc(g.bruchmechanismus.heute_relevant)+'):</b> '+esc(g.bruchmechanismus.beschreibung)+(g.bruchmechanismus.begruendung?' – '+esc(g.bruchmechanismus.begruendung):'')+'</p>';
  if((g.tragende_annahmen||[]).length)h+='<p><b>Tragende Annahmen</b></p><ul>'+g.tragende_annahmen.map(function(a){return '<li>'+esc(a.annahme)+' – <b>'+esc(CWV_TF[a.tragfaehig]||a.tragfaehig)+'</b>: '+esc(a.begruendung)+'</li>'}).join("")+'</ul>';
  if(g.master_daten)h+='<p><b>Master-Daten aktuell:</b> '+esc(g.master_daten.aktuell)+(g.master_daten.befund?' – '+esc(g.master_daten.befund):'')+'</p>';
  if((g.verfuegbarkeit||[]).length)h+='<p><b>Verfügbarkeit</b></p><ul>'+g.verfuegbarkeit.map(function(v){return '<li>'+esc(v.spieler)+' ('+esc(v.team)+'): '+esc(v.status)+' – '+esc(v.wirkung)+'</li>'}).join("")+'</ul>';
  ["momentum","stability_kritik","profil_hinweise"].forEach(function(k){if(g[k])h+='<p><b>'+({momentum:"Momentum",stability_kritik:"Stability",profil_hinweise:"Liga- und Marktprofil"})[k]+':</b> '+esc(g[k])+'</p>'});
  if((g.anomalien||[]).length)h+='<p><b>Anomalien</b></p>'+cwvList(g.anomalien);
  if((g.fehlermuster||[]).length)h+='<p><b>Bezug zu Fehlermustern:</b> '+esc(g.fehlermuster.join(", "))+'</p>';
  var e=g.empfehlung||{};h+='<p><b>Empfehlung:</b> '+esc(e.markt)+' · Quote '+(e.quote!=null?esc(e.quote):'keine')+' ('+esc(e.quote_quelle)+') · '+esc(CWV_EIN[e.einstufung]||e.einstufung)+(e.skip_art&&e.skip_art!=="KEIN_SKIP"?' · '+esc(e.skip_art==="SPORTLICH"?"sportlicher Skip":"wirtschaftlich nicht attraktiv"):'')+(e.warum_nicht_favourite?'<br>Warum nicht der FAVOURITE: '+esc(e.warum_nicht_favourite):'')+'</p>';
  if((g.alternativen||[]).length)h+='<p><b>Geprüfte Märkte</b></p><ul>'+g.alternativen.map(function(a){return '<li>'+esc(a.markt)+' ('+(a.quote!=null?esc(a.quote):'keine Quote')+'): '+esc(a.urteil)+'</li>'}).join("")+'</ul>';
  if((g.quellen||[]).length)h+='<p><b>Quellen</b></p><ul>'+g.quellen.map(function(q){return '<li>'+esc(q.id)+' ['+esc(q.art)+(q.datum?', '+esc(q.datum):'')+'] '+esc(q.aussage)+' – '+esc(q.url)+'</li>'}).join("")+'</ul>';
  if((g.luecken||[]).length)h+='<p><b>Lücken (nicht prüfbar)</b></p>'+cwvList(g.luecken);
  return h;
}
function renderCowork(root,doc){
  if(window.ECOKI&&window.ECOKI.renderGegencheck){try{window.ECOKI.renderGegencheck(root,doc);return}catch(e){if(window.console)console.error("KI-Ansicht, Rückfall auf bisherige Darstellung:",e)}}
  var V=doc.veroeffentlichung||{},S=doc.spiele||[],byId={};S.forEach(function(g){byId[g.fixture_id]=g});
  var late=S.filter(function(g){return g.zeit&&g.zeit.verspaetet&&!g.zeit.begonnen}).length,begun=S.filter(function(g){return g.zeit&&g.zeit.begonnen}).length;
  var h='<div class="an-intro"><div class="eyebrow">Cowork-Gegencheck · '+esc(doc.date||"–")+'</div><h3>Fachliche Analyse aller Spiele</h3><p>Ein fachliches Urteil je Spiel und zwei Ranglisten. Cowork ist die fachliche Instanz; ECOBET bleibt unverändert die Prognosequelle. Keine Trefferwahrscheinlichkeit.</p></div>';
  h+='<p class="an-notice">Eingang der Cowork-Datei: '+esc(V.eingang_ch||"–")+' · veröffentlicht: '+esc(V.publiziert_ch||"–")+' (beide Zeiten von Python gemessen). Beginn und Ende laut Cowork-Selbstauskunft: '+esc((doc.sitzung&&doc.sitzung.start_ch)||"–")+' bis '+esc((doc.sitzung&&doc.sitzung.ende_ch)||"–")+'.</p>';
  if(begun)h+='<p class="g2-alert"><b>'+begun+(begun===1?' bereits begonnenes Spiel ist':' bereits begonnene Spiele sind')+' nur dokumentarisch</b> und keine Empfehlung mehr.</p>';
  if(late)h+='<p class="g2-alert"><b>'+late+(late===1?' Spiel wurde':' Spiele wurden')+' weniger als 30 Minuten vor Anpfiff publiziert</b> und sind als verspätet markiert; die Analyse ist unverändert.</p>';
  if((V.warnungen||[]).length)h+='<details class="an-nested" open><summary>Prüfhinweise der Veröffentlichung ('+V.warnungen.length+')</summary>'+cwvList(V.warnungen)+'</details>';
  h+='<div class="an-intro"><h3>Wirtschaftliches Verwertungsranking</h3><p>Sinnvollster Markt je Spiel bei den vorliegenden Quoten, attraktivste Verwertung zuerst. Keine erfundenen Quoten, keine Wahrscheinlichkeiten, keine Value-Berechnung. Quoten sind früh am Tag erhoben.</p></div>';
  h+=g2table(["Rang","Spiel","Anpfiff","Empfohlener Markt","Quote","Einstufung","Begründung"],(doc.ranking_verwertung||[]).map(function(x){var g=byId[x.fixture_id]||{},z=g.zeit||{};
    return ['<b>'+esc(x.rang)+'</b>',esc(z.match||x.fixture_id)+cwvFlag(g),esc(z.anpfiff_ch||"–"),'<b>'+esc(x.markt)+'</b>',x.quote!=null?esc(x.quote):"keine Quote",esc(CWV_EIN[x.einstufung]||x.einstufung),esc(x.kurz)]}),"cw-t");
  h+='<div class="an-intro"><h3>Fachliches Qualitätsranking</h3><p>Belastbarkeit des ursprünglichen ECOBET FAVOURITE, die belastbarsten zuerst.</p></div>';
  h+=g2table(["Rang","Spiel","ECOBET FAVOURITE","Cowork-Urteil","Begründung"],(doc.ranking_qualitaet||[]).map(function(x){var g=byId[x.fixture_id]||{},z=g.zeit||{};
    return ['<b>'+esc(x.rang)+'</b>',esc(z.match||x.fixture_id)+cwvFlag(g),esc(g.favourite&&g.favourite.markt||"–"),'<b>'+esc(CWV_URT[x.urteil]||x.urteil)+'</b>',esc(x.kurz)]}),"cw-t");
  h+='<div class="an-intro"><h3>Urteile und Begründungen je Spiel</h3></div>'+S.slice().sort(function(a,b){return String(a.zeit&&a.zeit.nr).localeCompare(String(b.zeit&&b.zeit.nr))}).map(function(g){var z=g.zeit||{};
    return '<details class="an-nested"><summary>'+esc(z.nr||"")+' '+esc(z.match||g.fixture_id)+' · '+esc(z.anpfiff_ch||"")+' · '+esc(g.urteil?CWV_URT[g.urteil]:"nicht analysiert")+(z.begonnen?' · begonnen':(z.verspaetet?' · verspätet':''))+'</summary>'+cwvGame(g)+'</details>'}).join("");
  if((doc.anomalien||[]).length)h+='<details class="an-nested"><summary>Systematische Anomalien ('+doc.anomalien.length+')</summary><ul>'+doc.anomalien.map(function(a){return '<li>'+esc(a.beschreibung)+' ['+esc(a.einordnung)+(a.muster_schluessel?', '+esc(a.muster_schluessel):'')+']</li>'}).join("")+'</ul></details>';
  if((doc.rueckblick||[]).length)h+='<details class="an-nested"><summary>Rückblick auf frühere Urteile ('+doc.rueckblick.length+')</summary><ul>'+doc.rueckblick.map(function(r){var a=r.analyse||{};return '<li><b>'+esc(r.datum)+' '+esc(r.fixture_id)+' – '+esc(r.ursachenklasse)+(r.muster_schluessel?' ('+esc(r.muster_schluessel)+')':'')+'</b>: '+esc([a.warum_bestaetigt,a.uebersehene_warnsignale,a.richtig_erkannt,a.ueberbewertet,a.marktwechsel,a.rang_einordnung].filter(Boolean).join(" "))+'</li>'}).join("")+'</ul></details>';
  if((doc.lernnotizen||[]).length)h+='<details class="an-nested"><summary>Lernnotizen ('+doc.lernnotizen.length+', Beobachtungen)</summary>'+cwvList(doc.lernnotizen.map(function(n){return n.text}))+'</details>';
  if((doc.grenzen||[]).length)h+='<details class="an-nested"><summary>Grenzen dieser Analyse ('+doc.grenzen.length+')</summary>'+cwvList(doc.grenzen)+'</details>';
  h+='<p class="an-footer-note">Auftrag '+esc(doc.auftrag_version||"–")+' · Prüfung: Form (Schema), Vollständigkeit, Quotenabgleich mit dem Eingabepaket.</p>';
  root.innerHTML=h;
}
function renderV2(root,doc){
  var gg=doc.gegencheck||{},counts=gg.counts||{},games=(doc.games||[]).slice().sort(function(a,b){var x=a.gegencheck&&a.gegencheck.rank,y=b.gegencheck&&b.gegencheck.rank;return (x==null?9999:x)-(y==null?9999:y)});
  var box=el("div","g2");
  var h='<div class="an-intro"><div class="eyebrow">KI-Gegencheck · '+esc(doc.date||"–")+'</div><h3>Robustheit der ECOBET FAVOURITES</h3><p>Rang und Status bewerten ausschliesslich den ursprünglichen ECOBET FAVOURITE. '+esc(gg.notice||"Keine Trefferwahrscheinlichkeit.")+'</p></div>';
  if(doc.abbruch)h+=g2abort(doc.abbruch,false);
  h+=g2excluded(doc);
  h+=coworkBlock(doc);
  var prov=gg.history_provenance||{};
  if(gg.history_status&&gg.history_status!=="OK")h+='<p class="g2-alert">Historie und Momentum sind für diesen Lauf '+(gg.history_status==="PARTIAL"?"nur teilweise":"nicht")+' verfügbar.</p>';
  if(prov.mode==="NACHLAUF")h+='<p class="g2-alert">Nachträglich erstellte Historie: Sie belegt nicht, was zum Entscheidzeitpunkt verfügbar war.</p>';
  if(prov.audit_outdated)h+='<p class="g2-alert">Der ECOBET-Auditstand ist älter als ein Tag.</p>';
  var gaps=games.filter(function(g){var x=g.gegencheck&&g.gegencheck.history;return x&&["home","away"].some(function(s){return (x.momentum[s].sport.missing_matches||[]).length})}).length;
  if(gaps)h+='<p class="g2-alert">Bei '+gaps+' von '+games.length+' Spielen fehlen im Master-Eingang aktuelle Spiele; sie sind nur als Resultat ohne xG ergänzt.</p>';
  var tabs=[["ALLE","Alle",games.length],["BESTAETIGUNG","Bestätigt",counts.BESTAETIGUNG||0],["VORSICHT","Vorsicht",counts.VORSICHT||0],["SKIP","Skip",counts.SKIP||0]];
  if(counts.NICHT_GEPRUEFT)tabs.push(["NICHT_GEPRUEFT","Nicht geprüft",counts.NICHT_GEPRUEFT]);
  h+='<div class="g2-filters" role="group" aria-label="Nach Status filtern">'+tabs.map(function(t,i){return '<button type="button" class="g2-filter g2-f-'+((G2_STATUS[t[0]]||["all"])[0])+'" data-g2-filter="'+t[0]+'" aria-pressed="'+(i===0)+'"><b>'+t[2]+'</b><span>'+t[1]+'</span></button>'}).join("")+'</div>';
  h+='<p class="g2-legend">'+esc(G2_GRADE)+' · «S» Quote aus dem Supplement.</p>';
  h+='<div class="g2-list"><div class="g2-header" aria-hidden="true"><span>Rang</span><span>Spiel</span><span>ECOBET FAVOURITE</span><span>Quote</span><span>ECOBET Stabi&shy;lity</span><span>KI-Robust&shy;heit</span><span title="'+esc(G2_GRADE)+'">Beleg&shy;stärke</span><span>Status</span><span>KI-Kurzfazit</span><span>Wesentliches Risiko</span></div>'+games.map(g2row).join("")+'<p class="g2-empty" hidden>Keine Spiele mit diesem Status.</p></div>';
  var alt=games.filter(function(g){return g.gegencheck.rank!=null});
  h+='<details class="an-nested"><summary>Alternativmärkte und KI TOP (eigene Liste, ohne Einfluss auf den Rang)</summary>'+g2table(["FAV-Rang","Spiel","ECOBET FAVOURITE","Bevorzugter KI-Markt","KI TOP qualitativ","KI TOP rechnerisch"],alt.map(function(g){var m=g.gegencheck.market_choice||{};
    return [esc(g.gegencheck.rank),esc(g.match),esc(g.gegencheck.favourite.market),m.preferred?esc(m.preferred)+(m.label==="ABWEICHEND"?'<small>'+esc(G2_REL[m.relation_to_favourite])+'</small>':''):"kein Markt",esc(g.ki_top_qualitative&&g.ki_top_qualitative.market||"–"),esc(g.ki_top_computational&&g.ki_top_computational.market||"–")]}),"g2-t-alt")+'</details>';
  h+='<details class="an-nested"><summary>So entstehen Status und Rang</summary><p>'+esc(gg.ranking_basis||"")+'</p><p>Skip nur bei nicht belastbarer Robustheit und zwei unabhängigen wesentlichen aktuellen Risiken, einem besonders schwerwiegenden Risiko oder einem belegten historischen Fehlermuster zusammen mit einem aktuellen Modellrisiko. Historie, Quote oder Datenlücken allein führen nie zu Skip. Es gibt keine Quote für Skips.</p><p class="g2-dim">Regeln '+esc(gg.rules&&gg.rules.version)+' · Codes '+esc(gg.codes_version)+'</p></details>';
  h+='<p class="an-footer-note">Stand '+esc(doc.compiled_utc?timeCH(doc.compiled_utc):doc.date)+' · '+esc(doc.analyst&&doc.analyst.assignment_version||"")+' · '+esc(gg.checked)+' von '+esc(gg.total)+' Spielen geprüft'+(doc.fixtures_excluded?' · '+esc(doc.fixtures_excluded)+' ohne Analyse (siehe oben)':'')+'</p>';
  box.innerHTML=h;root.appendChild(box);
  var nav=document.querySelector(".nav-shell");if(nav&&getComputedStyle(nav).position==="sticky")box.style.setProperty("--g2-top",nav.offsetHeight+"px");  // Kopfzeile bleibt an grossen Spieltagen sichtbar
  box.addEventListener("click",function(e){
    var f=e.target.closest&&e.target.closest("[data-g2-filter]");
    if(f){var want=f.getAttribute("data-g2-filter"),shown=0;
      box.querySelectorAll("[data-g2-filter]").forEach(function(b){b.setAttribute("aria-pressed",b===f?"true":"false")});
      box.querySelectorAll(".g2-row").forEach(function(r){var on=want==="ALLE"||r.getAttribute("data-g2-status")===want;r.hidden=!on;if(on)shown++});
      box.querySelector(".g2-empty").hidden=shown>0;return}
    var t=e.target.closest&&e.target.closest("[data-g2-toggle]");
    if(!t)return;
    var d=box.querySelector("#"+t.getAttribute("data-g2-toggle")),open=d.hidden;
    if(open&&!d.firstChild){var idx=Number(t.getAttribute("data-g2-toggle").split("-").pop());d.innerHTML=g2detail(games[idx])}  // erst beim Oeffnen aufbauen
    d.hidden=!open;t.setAttribute("aria-expanded",open?"true":"false");
  });
}
var G2COLS="46px minmax(130px,1.3fr) minmax(130px,1.4fr) 52px 70px 92px 50px 116px minmax(140px,1.6fr) minmax(110px,1.2fr)";
var CSS_V2=
 '.g2{container-type:inline-size;min-width:0}.g2 [hidden]{display:none!important}'+
 '.g2-excl{margin:10px 0;padding:11px 14px;border:1px solid #e0b45a;border-left-width:5px;border-radius:8px;background:rgba(190,140,40,.14);font-size:.85rem;line-height:1.5;overflow-wrap:anywhere}.g2-excl p{margin:4px 0}.g2-excl ul{margin:6px 0 0;padding-left:18px}.g2-excl li{margin:4px 0}'+
 '.g2-abort{margin:10px 0;padding:11px 14px;border:1px solid #ff9d92;border-left-width:5px;border-radius:8px;background:rgba(160,60,50,.16);font-size:.85rem;line-height:1.5;overflow-wrap:anywhere}.g2-abort p{margin:4px 0}.g2-abort ul{margin:6px 0 0;padding-left:18px;columns:2 260px}'+
 '.g2-filters{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.g2-filter{appearance:none;display:flex;flex-direction:column;align-items:flex-start;gap:1px;min-width:104px;padding:8px 14px;border-radius:9px;border:1px solid rgba(125,164,177,.3);background:rgba(92,145,159,.12);color:inherit;font:inherit;cursor:pointer}'+
 '.g2-filter b{font-size:1.25rem;line-height:1.15}.g2-filter span{font-size:.78rem;opacity:.85}.g2-filter[aria-pressed="true"]{background:rgba(65,184,191,.22);border-color:#80dfe2;box-shadow:inset 0 0 0 1px #80dfe2}'+
 '.g2-f-ok b{color:#7fe0b0}.g2-f-warn b{color:#f2c063}.g2-f-skip b{color:#ff9d92}.g2-f-na b{color:#b3c3d6}.g2-legend{font-size:.76rem;opacity:.75;margin:4px 0 10px;line-height:1.5}'+
 '.g2-alert{font-size:.8rem;margin:6px 0;padding:7px 10px;border-left:3px solid #c9a460;background:rgba(146,109,45,.12);border-radius:6px}'+
 '.g2-list{border:1px solid rgba(102,151,160,.28);border-radius:10px}'+
 '.g2-header,.g2 .g2-head{display:grid;grid-template-columns:'+G2COLS+';column-gap:9px;align-items:start;width:100%;box-sizing:border-box;padding:7px 10px}'+
 '.g2-header{position:sticky;top:var(--g2-top,0px);z-index:3;background:#15303c;border-radius:9px 9px 0 0;font-size:.72rem;font-weight:700;letter-spacing:.02em;line-height:1.3}.g2-header span{overflow-wrap:anywhere;min-width:0}'+
 '.g2-row{border-top:1px solid rgba(102,151,160,.22)}.g2 .g2-head{appearance:none;margin:0;border:0;border-radius:0;background:transparent;color:inherit;font:inherit;font-size:.81rem;font-weight:400;line-height:1.32;text-align:left;cursor:pointer;min-height:0;text-transform:none;letter-spacing:normal;box-shadow:none}'+
 '.g2 .g2-head:hover{background:rgba(102,151,160,.1)}.g2 .g2-head:focus-visible,.g2-filter:focus-visible{outline:2px solid #80dfe2;outline-offset:-2px}.g2 .g2-head[aria-expanded="true"]{background:rgba(65,150,165,.17)}'+
 '.g2-c{display:block;min-width:0;overflow-wrap:break-word;word-break:normal;hyphens:auto}.g2-c small{display:block;margin-top:1px;font-size:.72rem;opacity:.72}.g2-lbl{display:none}'+
 '.g2-rank{display:flex;align-items:baseline;gap:5px;white-space:nowrap}.g2-rank b{font-size:1.1rem}.g2-arrow{display:inline-block;width:12px;transition:transform .15s;opacity:.85}.g2-head[aria-expanded="true"] .g2-arrow{transform:rotate(90deg)}'+
 '.g2-badge{display:inline-flex;gap:4px;align-items:center;padding:2px 9px;border-radius:999px;border:1px solid currentColor;font-weight:700;font-size:.74rem;white-space:nowrap}'+
 '.g2-ok{color:#7fe0b0}.g2-warn{color:#f2c063}.g2-skip{color:#ff9d92}.g2-na{color:#b3c3d6}.g2-dim{opacity:.72}'+
 '.g2-grade{display:inline-block;min-width:22px;text-align:center;padding:1px 6px;border-radius:5px;border:1px solid rgba(160,190,200,.5);font-weight:700;cursor:help}'+
 '.g2-detail{padding:12px;background:rgba(10,32,43,.55)}.g2-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(360px,100%),1fr));gap:10px;font-size:.82rem;line-height:1.5}'+
 '.g2-box{min-width:0;border:1px solid rgba(102,151,160,.24);border-radius:9px;padding:11px 13px;background:rgba(88,133,150,.08)}.g2-box h5{margin:0 0 6px;font-size:.84rem}.g2-box p{margin:5px 0}.g2-wide{grid-column:1/-1}.g2-full{margin:0;min-width:0}'+
 '.g2-full a,.g2-box p{overflow-wrap:anywhere}.g2-tw{overflow-x:auto;max-width:100%}.g2 .g2-t{border-collapse:collapse;width:100%;min-width:0;font-size:.78rem}.g2 .g2-t th,.g2 .g2-t td{text-align:left;vertical-align:top;padding:5px 7px;border-bottom:1px solid rgba(102,151,160,.22);background:transparent}.g2 .g2-t th{font-size:.7rem;opacity:.75;font-weight:700}'+
 '.g2 .g2-t-findings{min-width:720px}.g2 .g2-t-codes{min-width:640px}.g2 .g2-t-alt{min-width:760px}.g2-t small{display:block;opacity:.7}.g2-seq{letter-spacing:.12em;white-space:nowrap}.g2-empty{padding:14px;opacity:.75;margin:0}'+
 '@container (min-width:940px) and (max-width:1179px){.g2-header,.g2 .g2-head{grid-template-columns:38px minmax(112px,1.3fr) minmax(112px,1.35fr) 42px 58px 78px 38px 108px minmax(120px,1.6fr) minmax(92px,1.15fr);column-gap:7px;padding-left:7px;padding-right:7px}.g2 .g2-head{font-size:.76rem}.g2-header{font-size:.67rem}.g2-badge{font-size:.7rem;padding:2px 7px}}'+
 '@container (max-width:939px){.g2-header{display:none}.g2 .g2-head{grid-template-columns:40px repeat(6,minmax(0,1fr));grid-template-areas:"rank match match match fav fav fav" "rank odds stab rob ev status status" "rank sum sum sum sum risk risk";row-gap:6px}'+
 '.g2-rank{grid-area:rank}.g2-match{grid-area:match}.g2-fav{grid-area:fav}.g2-odds{grid-area:odds}.g2-stab{grid-area:stab}.g2-rob{grid-area:rob}.g2-ev{grid-area:ev}.g2-st{grid-area:status;justify-self:start;align-self:center}.g2-sum{grid-area:sum}.g2-risk{grid-area:risk}.g2-lbl{display:block;font-size:.63rem;text-transform:uppercase;letter-spacing:.04em;opacity:.62}}'+
 '@container (max-width:520px){.g2 .g2-head{grid-template-columns:30px minmax(0,.8fr) minmax(0,1fr) minmax(0,1.25fr) minmax(0,.7fr);grid-template-areas:"rank match match match match" "rank fav fav fav fav" "rank status status status status" "rank odds stab rob ev" "rank sum sum sum sum" "rank risk risk risk risk";column-gap:6px;row-gap:4px;padding:8px 6px;font-size:.78rem;line-height:1.28}.g2-rank{flex-direction:column;align-items:center;gap:2px}.g2-st{justify-self:start}.g2-lbl{font-size:.58rem;letter-spacing:.02em}.g2-sum .g2-lbl,.g2-risk .g2-lbl{display:inline;margin-right:5px}.g2-detail{padding:8px}.g2-filters{gap:5px}.g2-filter{min-width:0;flex:1 1 56px;padding:5px 7px}.g2-filter b{font-size:1.05rem}.g2-filter span{font-size:.7rem}.g2-legend{font-size:.72rem}}';

function css(){
 if(document.getElementById("an-css"))return;
 var s=el("style");s.id="an-css";s.textContent=
 '.an-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 20px;padding:4px;border:1px solid rgba(125,164,177,.23);border-radius:12px;background:rgba(9,29,39,.6)}'+
 '.an-tab{appearance:none;border:0;border-radius:9px;background:transparent;color:inherit;font:inherit;font-weight:650;padding:11px 16px;cursor:pointer;min-height:42px}.an-tab[aria-selected="true"]{background:rgba(65,184,191,.2);box-shadow:inset 0 0 0 1px rgba(88,204,210,.4)}'+
 '.an-tab:focus-visible,.an-expand:focus-visible{outline:2px solid #80dfe2;outline-offset:2px}.an-subpage[hidden],.an-detail-row[hidden]{display:none!important}'+
 '.an-panel{margin:12px 0;padding:16px}.an-intro h3{margin:4px 0 8px}.an-intro p{opacity:.8;margin:0 0 14px;line-height:1.55}'+
 '.an-toolbar{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin:0 0 12px}.an-toolbar select{min-width:210px;max-width:100%;border:1px solid rgba(125,164,177,.45);border-radius:8px;background:#102936;color:inherit;padding:9px}'+
 '.an-kpis{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.an-kpis span{display:inline-flex;gap:5px;align-items:center;padding:7px 10px;border-radius:8px;background:rgba(92,145,159,.14);font-size:.83rem}.an-kpis b{font-size:1rem}'+
 '.an-notice{font-size:.82rem;opacity:.8;margin:8px 0 16px;line-height:1.5}.an-scroll,.an-table-scroll{overflow-x:auto;max-width:100%;-webkit-overflow-scrolling:touch;border:1px solid rgba(102,151,160,.24);border-radius:10px}.an-rank-table{border-collapse:collapse;width:100%;min-width:1030px;font-size:.85rem;table-layout:fixed}.an-rank-table th:nth-child(1){width:65px}.an-rank-table th:nth-child(2){width:170px}.an-rank-table th:nth-child(3){width:163px}.an-rank-table th:nth-child(4){width:153px}.an-rank-table th:nth-child(5){width:190px}.an-rank-table th:nth-child(6){width:110px}.an-rank-table th:nth-child(7){width:95px}.an-rank-table th:nth-child(8){width:130px}'+
 '.an-rank-table thead{background:rgba(35,81,95,.38)}.an-rank-table th,.an-rank-table td{padding:11px 10px;text-align:left;vertical-align:top;border-bottom:1px solid rgba(102,151,160,.2);overflow-wrap:anywhere}.an-rank-table thead th{font-size:.76rem;letter-spacing:.03em}.an-rank-table tbody .an-game-row:hover{background:rgba(102,151,160,.08)}'+
 '.an-rank small,.an-match small,.an-judgement{display:block;margin-top:3px;font-size:.76rem;opacity:.74}.an-rank strong{font-size:1.25rem}.an-why td{padding:7px 10px 13px;background:rgba(20,55,68,.25);font-size:.79rem;line-height:1.55;color:inherit}.an-why b{color:#98dadd}.an-no-quote{font-size:.75rem;opacity:.85}.an-notplayable{opacity:.75}'+
 '.an-tag{display:inline-block;padding:3px 7px;border-radius:6px;background:rgba(122,147,156,.2);font-size:.73rem}.an-judgement-ok{color:#9ed8c5}.an-judgement-alt{color:#9edbe7}.an-judgement-skip{color:#f6bfac}'+
 '.an-expand{cursor:pointer;background:rgba(75,151,168,.19);border:1px solid rgba(93,169,185,.39);border-radius:7px;color:inherit;padding:7px 9px;font:inherit;font-size:.78rem;white-space:nowrap}.an-expand:hover{background:rgba(75,151,168,.32)}'+
 '.an-review{padding:14px 5px 10px;line-height:1.55}.an-review-head h4{margin:0 0 5px}.an-review p{margin:8px 0}.an-review-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin:14px 0}.an-review-cards>div{padding:12px;background:rgba(88,133,150,.12);border-radius:8px}.an-review-cards p{margin:4px 0}.an-review-cards small{opacity:.78}.an-markets{border-collapse:collapse;width:100%;min-width:690px;font-size:.82rem}.an-markets td,.an-markets th{text-align:left;padding:9px;border-bottom:1px solid rgba(102,151,160,.24);vertical-align:top}.an-markets small{display:block;opacity:.7}.an-nested{margin:12px 0;padding:10px;border:1px solid rgba(102,151,160,.23);border-radius:8px}.an-nested summary{cursor:pointer;font-weight:600}.an-chain{margin:10px 0;padding:10px;border-left:3px solid #67c8fa;background:rgba(255,255,255,.03)}.an-mat{background:rgba(66,231,170,.18)}.an-detail-text p{margin:8px 0}.an-footer-note{margin:12px 0 0;opacity:.65;font-size:.76rem}.an-status{padding:12px;border:1px dashed rgba(102,151,160,.5);border-radius:10px}'+
 '.an-rank-table{min-width:1250px}.an-rank-table th:nth-child(1){width:72px}.an-rank-table th:nth-child(2){width:170px}.an-rank-table th:nth-child(3){width:168px}.an-rank-table th:nth-child(4){width:155px}.an-rank-table th:nth-child(5){width:177px}.an-rank-table th:nth-child(6){width:153px}.an-rank-table th:nth-child(7){width:83px}.an-rank-table th:nth-child(8){width:83px}.an-rank-table th:nth-child(9){width:122px}.an-fav-result{display:inline-block;padding:6px 8px;border-radius:7px;font-size:.75rem;letter-spacing:.01em}.an-fav-yes{background:rgba(40,170,113,.2);color:#a8ebc9}.an-fav-no{background:rgba(214,119,87,.2);color:#ffd0b7}.an-rank small{font-size:.72rem}.an-why td{padding-top:9px}.an-notice{border-left:3px solid rgba(98,187,194,.65);padding:8px 10px;background:rgba(60,109,127,.10)}'+
 '.an-availability{padding:13px 15px;margin:10px 0 14px;border:1px solid rgba(214,165,77,.50);border-left:4px solid #c9a460;border-radius:9px;background:rgba(146,109,45,.1);font-size:.9rem;line-height:1.55}.an-availability p{margin:7px 0}.an-availability button{margin:6px 0}.an-availability.an-current{border-color:rgba(85,179,154,.55);border-left-color:#76cbaa;background:rgba(70,145,125,.1)}'+
 '.an-master-fallback{margin-top:16px;border-top:1px solid rgba(135,175,190,.3);padding-top:12px}.an-fallback-head p{font-weight:400;margin:7px 0 12px}.an-master-table{min-width:600px}.an-master-table td:first-child{min-width:170px}.an-master-table td:last-child{white-space:nowrap}'+
 '@media(max-width:700px){.an-tab{flex:1 1 130px;text-align:center;padding:11px 10px}.an-panel{padding:10px}.an-review-cards{grid-template-columns:1fr}.an-toolbar select{width:100%}}';
 s.textContent+=CSS_V2;
 document.head.appendChild(s);
}



function boot(){
 var host=document.getElementById("page-topreads");
 if(!host||document.getElementById("ai-analyst-panel"))return;
 css();
 var intro=host.querySelector(".intro");
 if(intro){var h=intro.querySelector("h2"),p=intro.querySelector("p");
   if(h)h.textContent="Top Reads";
   if(p)p.textContent="Zwei unabhängige Auswertungen. Es werden nur Analysen des ausgewählten Spieltags angezeigt; ältere Tage sind separat abrufbar.";}
 var guide=host.querySelector(".v42-table-guide"),ranking=host.querySelector("#v4-ranking"),legacy=host.querySelector(".v4-legacy");
 var tabs=el("div","an-tabs");tabs.setAttribute("role","tablist");tabs.setAttribute("aria-label","Top Reads Auswertungen");
 var favTab=el("button","an-tab","FAVOURITE-Stabilität"),kiTab=el("button","an-tab","KI-Gegencheck");
 favTab.type=kiTab.type="button";favTab.id="an-tab-favourite";kiTab.id="an-tab-ki";
 favTab.setAttribute("role","tab");kiTab.setAttribute("role","tab");
 favTab.setAttribute("aria-controls","an-view-favourite");kiTab.setAttribute("aria-controls","an-view-ki");
 tabs.appendChild(favTab);tabs.appendChild(kiTab);
 var fav=el("div","an-subpage"),ai=el("div","an-subpage");
 fav.id="an-view-favourite";ai.id="an-view-ki";fav.setAttribute("role","tabpanel");ai.setAttribute("role","tabpanel");
 fav.setAttribute("aria-labelledby",favTab.id);ai.setAttribute("aria-labelledby",kiTab.id);
 if(intro&&intro.parentNode)intro.parentNode.insertBefore(tabs,intro.nextSibling);else host.appendChild(tabs);
 host.insertBefore(fav,tabs.nextSibling);host.insertBefore(ai,fav.nextSibling);
 fav.appendChild(el("div","an-intro",'<h3>FAVOURITE-Stabilitätsranking</h3><p>Das ursprüngliche Ranking bleibt unverändert. Die Anzeige ist an den ausgewählten ECOBET-Lauf gebunden.</p>'));
 if(guide)fav.appendChild(guide);
 var favNotice=el("div","an-availability");favNotice.id="an-favourite-availability";favNotice.setAttribute("role","status");fav.appendChild(favNotice);
 if(ranking)fav.appendChild(ranking);
 if(legacy)fav.appendChild(legacy);
 var panel=el("section","panel an-panel");panel.id="ai-analyst-panel";panel.setAttribute("aria-live","polite");
 panel.innerHTML='<p class="muted">Aktuellen KI-Gegencheck prüfen …</p>';ai.appendChild(panel);
 var analystIndex=null,stabilityIndex=null,runsIndex=null,indexErrors={};
 var loadedId=null,requestSerial=0,shownDay=null,favLoadSerial=0;
 function todayCH(){return new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Zurich",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date())}
 function validDay(s){return /^\d{4}-\d{2}-\d{2}$/.test(s||"")}
 function currentDay(){
   var picker=document.getElementById("global-run-date"),runDay=document.getElementById("run-day");
   return (picker&&validDay(picker.value)?picker.value:runDay&&validDay(runDay.value)?runDay.value:todayCH());
 }
 function localDate(s){if(!validDay(s))return s||"unbekannt";var parts=s.split("-");return parts[2]+"."+parts[1]+"."+parts[0]}
 function entries(ix){return ix&&ix.entries||{}}
 function candidates(ix,day){return Object.keys(entries(ix)).filter(function(id){return (entries(ix)[id].date||entries(ix)[id].run_date||id.slice(0,10))===day}).sort()}
 function latestDay(ix){var all=Object.keys(entries(ix)).map(function(id){return entries(ix)[id].date||entries(ix)[id].run_date||id.slice(0,10)}).filter(validDay).sort();return all.length?all[all.length-1]:null}
 function masterKnown(day){return !!(runsIndex&&runsIndex.dates&&runsIndex.dates[day]&&runsIndex.dates[day].length)}
 function setGlobalDay(day){
   var picker=document.getElementById("global-run-date");
   if(picker){picker.value=day;picker.dispatchEvent(new Event("change",{bubbles:true}))}
   else {var rp=document.getElementById("run-day");if(rp){rp.value=day;rp.dispatchEvent(new Event("change",{bubbles:true}))} refresh()}
 }
 function historyButton(day,title){var b=el("button","an-expand",title||"Letzten archivierten Tag öffnen");
   b.type="button";b.onclick=function(){setGlobalDay(day)};return b}
 function updateFavourite(day){
   var favouriteRequest=++favLoadSerial;
   favNotice.innerHTML="";favNotice.hidden=true;
   if(!stabilityIndex){favNotice.hidden=false;favNotice.textContent=indexErrors.stability?"Stabilitätsindex nicht ladbar: "+indexErrors.stability:"Prüfe FAVOURITE-Veröffentlichung …";return}
   if(candidates(stabilityIndex,day).length)return;
   favNotice.hidden=false;
   favNotice.appendChild(el("strong",null,"Für den "+localDate(day)+" ist kein FAVOURITE-Stabilitätsranking veröffentlicht."));
   favNotice.appendChild(el("p",null,masterKnown(day)?"Der ECOBET-Masterlauf ist vorhanden. Die nachgelagerte Stabilitätsberechnung bzw. Veröffentlichung fehlt für diesen Tag.":"Für dieses Datum liegt noch keine zugehörige Stabilitätsveröffentlichung vor."));
   var previous=latestDay(stabilityIndex);
   if(previous){favNotice.appendChild(el("p",null,"Die letzte archivierte Stabilität stammt vom "+localDate(previous)+". Sie wird nicht als heutige Analyse ausgegeben."));
     favNotice.appendChild(historyButton(previous,"Stabilität vom "+localDate(previous)+" öffnen"))}
   // Der Original-Master bleibt nutzbar, obwohl der unabhängige Stabilitäts-Lauf fehlt.
   // Niemals die Master-FAVOURITES als Stabilitätsranking oder validierte Top-Tipps ausgeben.
   var dayRuns=runsIndex&&runsIndex.dates&&runsIndex.dates[day]||[];
   var ids=dayRuns.map(function(v){return typeof v==="string"?v:v&&v.id}).filter(Boolean);
   var chosen=document.getElementById("run-choice")?.value;
   var id=ids.indexOf(chosen)>=0?chosen:ids[ids.length-1];
   if(!id)return;
   var preview=el("div","an-master-fallback");
   preview.innerHTML='<div class="an-fallback-head"><strong>ECOBET-Master-FAVOURITES – ohne Stabilitätsranking</strong><p>Diese Märkte stammen unverändert aus dem heutigen Master. Es gibt noch keine Stabilitätsscores und keine geprüfte Rangfolge. Die Anzeige ist ausdrücklich kein Ersatz für den fehlenden Stabilitätscheck.</p></div>';
   favNotice.appendChild(preview);
   get("runs/"+encodeURIComponent(id)+".json").then(function(doc){
     if(favouriteRequest!==favLoadSerial||currentDay()!==day||candidates(stabilityIndex,day).length)return;
     if(doc.run?.publication_id!==id||doc.run?.date!==day)throw Error("Run-ID oder Datum stimmen nicht überein");
     var games=(doc.matches||[]).filter(function(m){return m.favourite&&!String(m.favourite).startsWith("NO_PREDICTION")});
     if(!games.length){preview.appendChild(el("p",null,"Keine regulären Master-FAVOURITES vorhanden."));return}
     var html='<div class="an-table-scroll"><table class="an-markets an-master-table"><thead><tr><th>Spiel</th><th>ECOBET FAVOURITE (unverändert)</th><th>Anpfiff CH</th></tr></thead><tbody>';
     games.forEach(function(m){html+='<tr><td>'+esc(m.home||"")+" – "+esc(m.away||"")+'</td><td><b>'+esc(m.favourite)+'</b></td><td>'+esc(timeCH(m.kickoff))+'</td></tr>'});
     preview.insertAdjacentHTML("beforeend",html+"</tbody></table></div>");
   }).catch(function(err){if(favouriteRequest===favLoadSerial)preview.appendChild(el("p","an-status","Master-FAVOURITES nicht abrufbar: "+esc(err.message)))});
 }
 function showMissingAnalyst(day){
   loadedId=null;requestSerial++;
   panel.innerHTML="";
   var n=el("div","an-availability");n.setAttribute("role","status");
   n.appendChild(el("strong",null,"Keine KI-Analyse für den "+localDate(day)+" veröffentlicht."));
   n.appendChild(el("p",null,masterKnown(day)?
     "Die ECOBET-Spiele für diesen Tag sind vorhanden, aber der unabhängige Analystenlauf fehlt. Es werden ausdrücklich keine Analysen des Vortags als aktuelle Ergebnisse angezeigt.":
     "Für diesen Tag ist kein unabhängiger KI-Lauf verfügbar. Ältere Ergebnisse werden nur nach ausdrücklicher Auswahl gezeigt."));
   get("analyst/COWORK_STATUS.json").then(function(st){var e=st&&st.entries&&st.entries[day];if(e&&e.text_public&&loadedId===null&&currentDay()===day){var p=el("p","an-status");p.innerHTML="<b>Status Cowork-Gegencheck ("+esc(e.level_text||e.level)+"):</b> "+esc(e.text_public)+" <small>Stand "+esc(e.updated_ch||"")+"</small>";n.insertBefore(p,n.children[1]||null)}}).catch(function(){});
   var previous=latestDay(analystIndex);
   if(previous){n.appendChild(el("p",null,"Letzter archivierter KI-Gegencheck: "+localDate(previous)+"."));
     n.appendChild(historyButton(previous,"KI-Analyse vom "+localDate(previous)+" öffnen"))}
   panel.appendChild(n);
 }
 function renderAnalyst(day){
   if(!analystIndex){loadedId=null;panel.innerHTML='<div class="an-availability" role="status">KI-Veröffentlichungsindex nicht ladbar: '+esc(indexErrors.analyst||"wird geladen")+'</div>';return}
   var ids=candidates(analystIndex,day);
   if(!ids.length){showMissingAnalyst(day);return}
   var chosen=ids[ids.length-1],runChoice=document.getElementById("run-choice");
   if(runChoice&&ids.indexOf(runChoice.value)!==-1)chosen=runChoice.value;
   if(loadedId===chosen)return;
   loadedId=chosen;
   var token=++requestSerial,entry=entries(analystIndex)[chosen];
   panel.innerHTML='<div class="an-availability an-current">KI-Analyse vom '+esc(localDate(day))+' · Lauf '+esc(chosen)+'</div><p class="muted">Lade heutige KI-Analyse …</p>';
   get(entry.file).then(function(doc){
     if(token!==requestSerial||currentDay()!==day)return;
     var cw=doc.schema==="ECOBET_COWORK_GEGENCHECK_V1";
     if((doc.schema!==SCHEMA&&!cw)||doc.publication_id!==chosen||doc.date!==day)throw Error("Datum, Lauf-ID oder Schema stimmen nicht überein");
     panel.innerHTML="";
     if(cw){renderCowork(panel,doc);return}
     render(panel,doc);
     markUnchecked(day,doc,token);
   }).catch(function(err){
     if(token!==requestSerial)return;
     loadedId=null;panel.innerHTML='<div class="an-availability" role="status">KI-Analyse '+esc(day)+' nicht lesbar: '+esc(err.message)+'</div>';
   });
 }
 // Spiele des aktiven Master-Laufs, die dieser KI-Gegencheck nicht analysiert hat (z. B. Nachpublikation), werden ausdruecklich als nicht geprueft gekennzeichnet.
 function markUnchecked(day,doc,token){
   var runs=runsIndex&&runsIndex.dates&&runsIndex.dates[day]||[];
   var ids=runs.map(function(v){return typeof v==="string"?v:v&&v.id}).filter(Boolean),active=ids[ids.length-1];
   if(!active||active===doc.publication_id)return;
   get("runs/"+encodeURIComponent(active)+".json").then(function(run){
     if(token!==requestSerial||currentDay()!==day||run.run?.publication_id!==active||run.run?.date!==day)return;
     var seen={};(doc.games||[]).concat(doc.abbruch&&doc.abbruch.nicht_analysiert||[],doc.excluded_fixtures||[]).forEach(function(g){seen[g.fixture_id]=true});
     var missing=(run.matches||[]).filter(function(m){return !seen[m.fixture_id]});
     if(!missing.length)return;
     var title=panel.querySelector(".an-intro h3");
     if(title)title.textContent="Unabhängige Analyse – nicht alle Spiele des aktuellen Laufs geprüft";
     var n=el("div","an-availability");n.setAttribute("role","status");
     n.innerHTML='<strong>Nicht vom KI-Gegencheck geprüft: '+missing.map(function(m){return esc(m.home)+" – "+esc(m.away)+" ("+esc(timeCH(m.kickoff))+")"}).join(", ")+'</strong>'+
       '<p>Die Analyse unten gehört zum Lauf '+esc(doc.publication_id)+'. Aktiv ist der später publizierte Lauf '+esc(active)+'. Für die genannten Spiele gibt es keine KI-Analyse, keinen KI-Rang und keine Bestätigung.</p>';
     panel.insertBefore(n,panel.firstChild);
   }).catch(function(){
     if(token!==requestSerial||currentDay()!==day)return;
     var n=el("div","an-availability");n.setAttribute("role","status");
     n.textContent="Hinweis: Diese Analyse gehört zum Lauf "+doc.publication_id+". Der aktive Lauf "+active+" konnte nicht abgeglichen werden; er kann ungeprüfte Spiele enthalten.";
     panel.insertBefore(n,panel.firstChild);
   });
 }
 function refresh(){
   var day=currentDay();
   if(shownDay!==day){shownDay=day;loadedId=null}
   updateFavourite(day);renderAnalyst(day);
 }
 function chooseTab(which){
   var isKi=which==="ki";fav.hidden=isKi;ai.hidden=!isKi;
   favTab.setAttribute("aria-selected",isKi?"false":"true");kiTab.setAttribute("aria-selected",isKi?"true":"false");
   favTab.tabIndex=isKi?-1:0;kiTab.tabIndex=isKi?0:-1;
 }
 favTab.onclick=function(){chooseTab("fav")};kiTab.onclick=function(){chooseTab("ki")};chooseTab("fav");
 tabs.addEventListener("keydown",function(e){if(e.key!=="ArrowLeft"&&e.key!=="ArrowRight")return;e.preventDefault();var next=ai.hidden?"ki":"fav";chooseTab(next);(next==="ki"?kiTab:favTab).focus()});
 panel.addEventListener("click",function(e){var btn=e.target.closest&&e.target.closest("[data-an-expand]");if(!btn)return;
   var row=document.getElementById(btn.getAttribute("data-an-expand"));if(!row)return;
   row.hidden=!row.hidden;btn.setAttribute("aria-expanded",row.hidden?"false":"true");btn.textContent=row.hidden?"Details öffnen":"Details schliessen"});
 var picker=document.getElementById("global-run-date"),runDay=document.getElementById("run-day"),runChoice=document.getElementById("run-choice");
 if(picker)picker.addEventListener("change",refresh);
 if(runDay){runDay.addEventListener("change",refresh);
   new MutationObserver(function(){refresh()}).observe(runDay,{childList:true,subtree:true});
 }
 if(runChoice)runChoice.addEventListener("change",refresh);
 Promise.allSettled([get("runs/index.json"),get("stability/index.json"),get("analyst/index.json")]).then(function(results){
   if(results[0].status==="fulfilled")runsIndex=results[0].value;else indexErrors.runs=String(results[0].reason);
   if(results[1].status==="fulfilled")stabilityIndex=results[1].value;else indexErrors.stability=String(results[1].reason);
   if(results[2].status==="fulfilled")analystIndex=results[2].value;else indexErrors.analyst=String(results[2].reason);
   refresh();
 });
 refresh();
 if(location.hash==="#topreads")document.querySelector('[data-page="topreads"]')?.click();
}

if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
})();
