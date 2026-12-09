/*
 * ROTAVDRAGSAPPEN – gränssnittet
 * Läser regler och belopp från js/regler.js och räknar med js/berakning.js.
 * Inga uppgifter skickas någonstans; svaren sparas bara i webbläsarens
 * localStorage så att de finns kvar om sidan laddas om.
 */
(function () {
  'use strict';

  var NYCKEL = 'rotavdragsappen.v1';
  var idag = new Date();
  var iAr = idag.getFullYear();
  var allaAr = Object.keys(ROT.ar).map(Number).sort();
  var valbaraAr = allaAr.filter(function (y) { return y >= iAr; });
  if (!valbaraAr.length) { valbaraAr = [allaAr[allaAr.length - 1]]; }
  var MARGINAL = Berakning.MARGINAL;

  /* ---------- hjälpfunktioner ---------- */
  var talFormat = new Intl.NumberFormat('sv-SE', { maximumFractionDigits: 0 });
  function kr(n) { return talFormat.format(Math.round(n || 0)) + ' kr'; }
  function pct(x) { return (Math.round(x * 10) / 10).toString().replace('.', ',') + ' %'; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function tolka(v) {
    if (typeof v === 'number') { return isFinite(v) && v > 0 ? v : 0; }
    var s = String(v || '').replace(/[\s ]/g, '').replace(/kr$/i, '').replace(',', '.');
    var n = Number(s);
    return isFinite(n) && n > 0 ? n : 0;
  }
  function $(sel, rot) { return (rot || document).querySelector(sel); }
  function $$(sel, rot) { return Array.prototype.slice.call((rot || document).querySelectorAll(sel)); }
  function hitta(lista, id) { for (var i = 0; i < lista.length; i++) { if (lista[i].id === id) { return lista[i]; } } return null; }
  function procentText(r) { return Math.round(r.procent * 100) + ' procent'; }

  /* ---------- tillstånd ---------- */
  function nyttTillstand() {
    return {
      steg: 1, bostad: '', agande: '', husalder: '', utforare: '',
      arbete: '', arbetskostnad: '', material: '',
      ar: valbaraAr[0], betalning: '',
      personer: [{ namn: '', anvantRot: '' }], andelar: [100],
      delaAr: false, kostnadAr1: ''
    };
  }
  function las() {
    try {
      var d = JSON.parse(localStorage.getItem(NYCKEL));
      if (d && d.personer && d.personer.length) {
        var s = nyttTillstand();
        Object.keys(s).forEach(function (k) { if (d[k] !== undefined) { s[k] = d[k]; } });
        if (valbaraAr.indexOf(Number(s.ar)) < 0) { s.ar = valbaraAr[0]; }
        s.ar = Number(s.ar);
        return s;
      }
    } catch (e) { /* trasig eller blockerad lagring – börja om */ }
    return null;
  }
  var S = las() || nyttTillstand();
  function spara() { try { localStorage.setItem(NYCKEL, JSON.stringify(S)); } catch (e) { /* privat läge */ } }

  function regler1() { return ROT.ar[S.ar]; }
  function regler2() { return ROT.ar[S.ar + 1] || null; }
  function namn(i) { var n = (S.personer[i].namn || '').trim(); return n || 'Person ' + (i + 1); }
  function valtArbete() { return hitta(ROT.arbeten, S.arbete); }
  function arbetsStatus(a) {
    if (!a) { return null; }
    if (S.bostad === 'hyresratt') { return 'nej'; }
    return S.bostad === 'bostadsratt' ? a.br : a.status;
  }
  function arbetsText(a) {
    if (S.bostad !== 'bostadsratt') { return a.text; }
    if (a.br === 'nej' && a.status !== 'nej') {
      return a.brText || 'I en bostadsrätt ger bara arbete inne i lägenheten avdrag – det du själv ansvarar för enligt föreningens stadgar.';
    }
    return a.brText ? a.text + ' ' + a.brText : a.text;
  }

  /* Andelar i procent; den sista personen får alltid resten. */
  function andelarProcent() {
    var n = S.personer.length;
    var a = [];
    var summa = 0;
    for (var i = 0; i < n - 1; i++) {
      var v = Math.min(Math.max(Number(S.andelar[i]) || 0, 0), 100 - summa);
      a.push(v);
      summa += v;
    }
    a.push(Math.max(0, 100 - summa));
    return a;
  }
  function personerForBerakning() {
    return S.personer.map(function (p, i) { return { namn: namn(i), anvantRot: tolka(p.anvantRot) }; });
  }
  function kostnad() { return tolka(S.arbetskostnad); }
  function berakna(over) {
    over = over || {};
    var andelar = (over.andelar || andelarProcent().map(function (x) { return x / 100; }));
    var dela = over.delaAr !== undefined ? over.delaAr : S.delaAr;
    var r2 = dela ? regler2() : null;
    var k1 = over.kostnadAr1 !== undefined ? over.kostnadAr1 : tolka(S.kostnadAr1);
    return Berakning.scenario({
      regler1: regler1(), regler2: r2, kostnad: kostnad(),
      kostnadAr1: r2 ? k1 : undefined,
      personer: personerForBerakning(), andelar: andelar
    });
  }

  /* ---------- regeltexter ---------- */
  function regelDetaljer(id, rubrik) {
    var r = hitta(ROT.regler, id);
    if (!r) { return ''; }
    var k = ROT.kallor[r.kalla];
    return '<details class="regel"><summary>' + (rubrik || 'Vilken regel gäller?') + '</summary><div>' +
      '<p><b>' + esc(r.rubrik) + '.</b> ' + esc(r.text) + '</p>' +
      '<p class="lagrum"><b>Lagrum:</b> ' + esc(r.lagrum) + '</p>' +
      '<p class="kalla"><b>Källa:</b> <a href="' + esc(k.url) + '" target="_blank" rel="noopener">' + esc(k.namn) + '</a></p>' +
      '</div></details>';
  }
  var STATUS_TEXT = { ja: 'Ger rotavdrag', nej: 'Ger inte rotavdrag', grans: 'Gränsfall – kontrollera' };
  function statusBadge(s) { return '<span class="badge badge-' + s + '">' + STATUS_TEXT[s] + '</span>'; }

  /* ---------- villkor och varningar ---------- */
  function varningar(res) {
    var v = [];
    function lagg(niva, steg, rubrik, text, regel) { v.push({ niva: niva, steg: steg, rubrik: rubrik, text: text, regel: regel }); }
    var a = valtArbete();
    var status = arbetsStatus(a);
    var r1 = regler1();

    if (S.bostad === 'hyresratt') { lagg('stopp', 1, 'Hyrd bostad ger inget rotavdrag', 'Det är bara den som äger bostaden som kan få rotavdrag.', 'agande'); }
    if (S.agande === 'nej') { lagg('stopp', 1, 'Ni måste äga bostaden', 'För att få rotavdrag måste ni äga bostaden när arbetet görs.', 'agande'); }
    if (S.agande === 'dold') { lagg('stopp', 1, 'Dold ägare får inte rotavdrag', 'Gör ägandet synligt genom avtal och inskrivning innan arbetet börjar.', 'agande'); }
    if (S.agande === 'nykopt') { lagg('varning', 1, 'Nyköpt bostad', 'Det går bra om ingen annan bor där, ni flyttar in direkt efter renoveringen och söker lagfart inom tre månader.', 'nykopt'); }
    if (S.utforare === 'slakt') { lagg('stopp', 1, 'Släkt ger inget rotavdrag', 'Arbete som görs av en släkting eller någon i familjen ger inget avdrag, även om personen har eget företag.', 'narstaende'); }
    if (S.utforare === 'sjalv') { lagg('stopp', 1, 'Eget arbete ger inget avdrag', 'Det är bara arbete som ni köper av ett företag som ger rotavdrag.', 'narstaende'); }
    if (S.bostad === 'bostadsratt') { lagg('info', 1, 'Bostadsrätt', 'Bara arbete inne i lägenheten, som du själv ansvarar för enligt stadgarna, ger avdrag.', 'bostadsratt'); }
    if (S.bostad === 'agarlagenhet') { lagg('info', 1, 'Ägarlägenhet', 'Bara den del du äger och har underhållsansvar för ger avdrag.', 'agarlagenhet'); }

    if (a && status === 'nej' && S.bostad !== 'hyresratt') {
      lagg('stopp', 2, a.namn + ' ger inte rotavdrag', arbetsText(a), S.bostad === 'bostadsratt' ? 'bostadsratt' : 'rotarbete');
    }
    if (a && status === 'grans') {
      lagg('varning', 2, 'Gränsfall – kontrollera hos Skatteverket', arbetsText(a), (a.id === 'solceller' || a.id === 'laddbox') ? 'gron-teknik' : 'rotarbete');
    }
    if (a && a.om && status !== 'nej' && S.bostad !== 'bostadsratt') {
      if (S.husalder === 'under5') { lagg('stopp', 2, 'Huset är för nytt för om- och tillbyggnad', 'Ombyggnad och tillbyggnad ger inte rotavdrag de första fem åren efter det år huset byggdes färdigt.', 'femar'); }
      if (S.husalder === 'vetej' || S.husalder === '') { lagg('varning', 2, 'Kontrollera husets ålder', 'Om- och tillbyggnad ger inget avdrag om huset byggdes färdigt under de senaste fem åren. Kolla värdeåret i fastighetstaxeringen.', 'femar'); }
    }
    if (!a && S.arbete === 'annat' && kostnad() > 0) { lagg('info', 2, 'Kontrollera arbetet', 'Ni har inte valt ett särskilt arbete. Sök i regelguiden för att se att arbetet ger rotavdrag.', 'rotarbete'); }

    if (S.betalning === 'kontant') { lagg('stopp', 3, 'Kontant betalning ger inget avdrag', 'Betala med kort, Swish, bankgiro eller överföring.', 'betalning'); }
    if (r1.status !== 'fastställt') { lagg('varning', 3, 'Preliminära belopp för ' + S.ar, r1.kommentar, 'tak'); }
    if (S.delaAr && regler2()) {
      if (regler2().status !== 'fastställt') { lagg('varning', 3, 'Preliminära belopp för ' + (S.ar + 1), regler2().kommentar, 'tak'); }
      lagg('varning', 3, 'Uppdelad betalning', 'Det kräver att hantverkaren fakturerar i två delar och att varje del är utförd innan ni betalar den. Betalar ni i förskott ska arbetet vara klart senast 31 januari året efter.', 'betalningsar');
    }

    if (res && res.kostnad > 0) {
      [res.ar1, res.ar2].forEach(function (ar) {
        if (!ar) { return; }
        var arTal = ar === res.ar1 ? S.ar : S.ar + 1;
        ar.rader.forEach(function (rad) {
          if (rad.takSlarI) {
            lagg('varning', 4, 'Taket slår i för ' + esc(rad.namn) + ' (' + arTal + ')',
              esc(rad.namn) + ' skulle få ' + kr(rad.steg1) + ' men har bara ' + kr(rad.kvarForst) + ' kvar. ' + kr(rad.forlorat) + ' går förlorat. Pröva en annan fördelning eller att dela upp betalningen över årsskiftet.', 'tak');
          } else if (rad.avdrag > 0 && rad.kvarEfter === 0) {
            lagg('info', 4, esc(rad.namn) + ' når taket', 'Med det här använder ' + esc(rad.namn) + ' hela sitt rotavdrag för ' + arTal + '.', 'tak');
          } else if (rad.avdrag > 0 && rad.kvarEfter < ar.regler.takRot * 0.1) {
            lagg('info', 4, esc(rad.namn) + ' närmar sig taket', 'Efter det här har ' + esc(rad.namn) + ' bara ' + kr(rad.kvarEfter) + ' kvar av rotavdraget ' + arTal + '.', 'tak');
          }
        });
      });
      res.ar1.rader.forEach(function (rad) {
        if (S.personer.length > 1 && rad.andel === 0) { lagg('info', 4, esc(rad.namn) + ' betalar ingenting', 'Den som inte betalar någon del av fakturan får inget avdrag.', 'flera-agare'); }
      });
      var rutGrans = r1.takRotOchRut - r1.takRot;
      var nara = res.ar1.rader.some(function (rad) { return rad.anvant + rad.avdrag > rutGrans; });
      if (nara) { lagg('info', 4, 'Har någon också rutavdrag i år?', 'Rot och rut delar på ' + kr(r1.takRotOchRut) + ' per person och år. Har någon redan fått mer än ' + kr(rutGrans) + ' i rutavdrag blir rotutrymmet mindre.', 'tak'); }
      lagg('info', 5, 'Avdraget kan inte bli större än skatten', 'Kontrollera att varje person betalar minst lika mycket skatt under året som sitt avdrag. Har någon låg inkomst kan avdraget bli mindre och då får man betala tillbaka mellanskillnaden.', 'skattebegransning');
    }
    return v;
  }
  var NIVA_ETIKETT = { stopp: 'Går inte', varning: 'Varning', info: 'Bra att veta' };
  var NIVA_ORDNING = { stopp: 0, varning: 1, info: 2 };
  function varningHtml(w) {
    return '<div class="ruta ruta-' + w.niva + '"><p class="ruta-rubrik"><span class="ruta-etikett">' + NIVA_ETIKETT[w.niva] + '</span> ' + w.rubrik + '</p>' +
      '<p>' + w.text + '</p>' + (w.regel ? regelDetaljer(w.regel) : '') + '</div>';
  }
  function sorterade(v) { return v.slice().sort(function (a, b) { return NIVA_ORDNING[a.niva] - NIVA_ORDNING[b.niva]; }); }

  /* ---------- guidens steg ---------- */
  function visaSteg(n, rulla) {
    S.steg = n;
    $$('.steg').forEach(function (el) { el.hidden = Number(el.getAttribute('data-steg')) !== n; });
    $$('#stegrad button').forEach(function (b) {
      var s = Number(b.getAttribute('data-steg'));
      if (s === n) { b.setAttribute('aria-current', 'step'); } else { b.removeAttribute('aria-current'); }
    });
    var rad = $('#stegrad');
    var aktiv = $('#stegrad [aria-current]');
    if (aktiv) { rad.scrollLeft += aktiv.getBoundingClientRect().left - rad.getBoundingClientRect().left - 8; }
    $('#tillbaka').hidden = n === 1;
    $('#nasta').hidden = n === 5;
    $('#nasta').textContent = n === 4 ? 'Visa resultat' : 'Nästa';
    if (n === 5) { renderSimKontroller(); }
    spara();
    uppdatera();
    if (rulla) { $('#stegrad').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  }

  function fyllArbeten() {
    var grupper = { ja: [], grans: [], nej: [] };
    ROT.arbeten.forEach(function (a) { grupper[arbetsStatus(a) || a.status].push(a); });
    var html = '<option value="">Välj arbete …</option>';
    [['ja', 'Ger rotavdrag'], ['grans', 'Gränsfall – kontrollera'], ['nej', 'Ger inte rotavdrag']].forEach(function (g) {
      if (!grupper[g[0]].length) { return; }
      html += '<optgroup label="' + g[1] + '">' + grupper[g[0]].map(function (a) {
        return '<option value="' + a.id + '">' + esc(a.namn) + '</option>';
      }).join('') + '</optgroup>';
    });
    html += '<option value="annat">Annat, eller flera olika arbeten</option>';
    var sel = $('#arbete');
    sel.innerHTML = html;
    sel.value = S.arbete;
    visaArbetsInfo();
  }
  function visaArbetsInfo() {
    var a = valtArbete();
    var el = $('#arbete-info');
    if (!a) {
      el.innerHTML = S.arbete === 'annat' ? '<p class="hjalp">Sök i <button type="button" class="lanklik" data-vy-lank="guide">regelguiden</button> om du är osäker på vad som ger avdrag.</p>' : '';
      return;
    }
    var s = arbetsStatus(a);
    el.innerHTML = '<div class="arbete-kort">' + statusBadge(s) + '<p>' + esc(arbetsText(a)) + '</p></div>';
  }

  function fyllAr() {
    var html = valbaraAr.map(function (y) {
      var r = ROT.ar[y];
      return '<label><input type="radio" name="ar" value="' + y + '"' + (y === S.ar ? ' checked' : '') + '><span><b>' + y + '</b><small>' + procentText(r) + ', högst ' + kr(r.takRot) + ' per person' + (r.status !== 'fastställt' ? ' (preliminärt)' : '') + '</small></span></label>';
    }).join('');
    $('#ar-val').innerHTML = html;
  }

  function arsskifteNotis() {
    var r2 = regler2();
    var nasta = S.ar + 1;
    return '<p><span class="arsmarke">Beskattningsår ' + S.ar + '</span></p>' +
      '<p>Betalar ni efter 31 december ' + S.ar + ' räknas avdraget på ' + nasta + ' i stället. ' +
      (r2 ? 'Kontrollera då belopp och regler för ' + nasta + (r2.status !== 'fastställt' ? ' – i appen är de ännu preliminära (' + procentText(r2) + ', högst ' + kr(r2.takRot) + ').' : '.') :
        'Appen har inga regler för ' + nasta + ' ännu – kontrollera hos Skatteverket.') +
      ' Hantverkaren ska begära utbetalning från Skatteverket senast 31 januari ' + nasta + '.</p>';
  }

  function renderPersoner() {
    var n = S.personer.length;
    $('#antal').textContent = n;
    $('#antal-minus').disabled = n <= 1;
    $('#antal-plus').disabled = n >= 6;
    var andelar = andelarProcent();
    $('#personer').innerHTML = S.personer.map(function (p, i) {
      var sista = i === n - 1;
      return '<div class="person">' +
        '<p class="person-rubrik">' + (n > 1 ? 'Ägare ' + (i + 1) : 'Ägaren') + '</p>' +
        '<label>Namn <span class="valfri">(valfritt)</span><input type="text" data-person-namn="' + i + '" value="' + esc(p.namn) + '" placeholder="Person ' + (i + 1) + '" maxlength="40"></label>' +
        '<label>Rotavdrag som redan använts ' + S.ar + '<span class="belopp-falt"><input type="text" inputmode="numeric" data-person-anvant="' + i + '" value="' + esc(p.anvantRot) + '" placeholder="0"><span>kr</span></span></label>' +
        '<p class="hjalp liten">Har personen redan fått rotavdrag i år, till exempel för ett annat jobb? Det syns på Mina sidor hos Skatteverket.</p>' +
        (n > 1 ? '<label>Andel av arbetskostnaden' +
          (sista ? '<span class="andel-rest"><output data-andel-rest>' + pct(andelar[i]) + '</output> (resten)</span>'
            : '<span class="belopp-falt kort-falt"><input type="number" min="0" max="100" step="any" data-person-andel="' + i + '" value="' + (Math.round(andelar[i] * 10) / 10) + '"><span>%</span></span>') +
          '</label>' : '') +
        '</div>';
    }).join('');
    $('#fordela-knappar').hidden = n <= 1;
  }

  function andraAntal(diff) {
    var n = Math.min(6, Math.max(1, S.personer.length + diff));
    while (S.personer.length < n) { S.personer.push({ namn: '', anvantRot: '' }); }
    S.personer = S.personer.slice(0, n);
    S.andelar = Berakning.jamnaAndelar(n).map(function (x) { return x * 100; });
    renderPersoner();
    spara();
    uppdatera();
  }

  function fordela(hur) {
    var n = S.personer.length;
    var andelar;
    if (hur === 'basta') {
      var k = S.delaAr && regler2() ? Math.min(kostnad(), tolka(S.kostnadAr1)) : kostnad();
      andelar = Berakning.bastaAndelar(regler1(), k, personerForBerakning());
    } else {
      andelar = Berakning.jamnaAndelar(n);
    }
    S.andelar = andelar.map(function (x) { return x * 100; });
    spara();
    renderPersoner();
    if (S.steg === 5) { renderSimKontroller(); }
    uppdatera();
  }

  /* ---------- resultat ---------- */
  function utrakningHtml(ar, arTal, visaRegler) {
    var r = ar.regler;
    var flera = ar.rader.length > 1;
    var R = function (id) { return visaRegler ? regelDetaljer(id) : ''; };
    var h = '<ol class="utrakning">';
    h += '<li><p><b>Arbetskostnad som betalas ' + arTal + ':</b> ' + kr(ar.kostnad) + '</p>' + R('underlag') + '</li>';
    h += '<li><p><b>Steg 1 – ' + procentText(r) + ' av arbetskostnaden:</b> ' + kr(ar.kostnad) + ' × ' + Math.round(r.procent * 100) + ' % = ' + kr(ar.steg1Totalt) + '</p>' + R('procent') + '</li>';
    if (flera) {
      h += '<li><p><b>Fördelning mellan ägarna:</b></p><ul>' + ar.rader.map(function (rad) {
        return '<li>' + esc(rad.namn) + ' betalar ' + pct(rad.andel * 100) + ' = ' + kr(rad.kostnad) + ' → ' + Math.round(r.procent * 100) + ' % = ' + kr(rad.steg1) + '</li>';
      }).join('') + '</ul>' + R('flera-agare') + '</li>';
    }
    h += '<li><p><b>Steg 2 – jämför med taket på ' + kr(r.takRot) + ' per person:</b></p><ul>' + ar.rader.map(function (rad) {
      return '<li>' + esc(rad.namn) + ': ' + kr(r.takRot) + (rad.anvant ? ' − redan använt ' + kr(rad.anvant) : '') + ' = ' + kr(rad.kvarForst) + ' kvar. ' +
        'Det lägsta av ' + kr(rad.steg1) + ' och ' + kr(rad.kvarForst) + ' är <b>' + kr(rad.avdrag) + '</b>' +
        (rad.forlorat ? ' (' + kr(rad.forlorat) + ' ryms inte)' : '') + '.</li>';
    }).join('') + '</ul>' + R('tak') + '</li>';
    h += '<li><p><b>Rotavdrag ' + arTal + ':</b> ' + kr(ar.avdrag) + '</p></li>';
    return h + '</ol>';
  }

  function personTabell(res) {
    var dela = !!res.ar2;
    var rader = res.ar1.rader.map(function (rad, i) {
      var r2 = dela ? res.ar2.rader[i] : null;
      var avdrag = rad.avdrag + (r2 ? r2.avdrag : 0);
      var k = rad.kostnad + (r2 ? r2.kostnad : 0);
      return '<tr><th scope="row">' + esc(rad.namn) + '</th><td>' + kr(k) + '</td>' +
        (dela ? '<td>' + kr(rad.avdrag) + '</td><td>' + kr(r2.avdrag) + '</td>' : '') +
        '<td><b>' + kr(avdrag) + '</b></td><td>' + kr(k - avdrag) + '</td><td>' + kr(rad.kvarEfter) + '</td></tr>';
    }).join('');
    return '<div class="tabell-wrap"><table class="tabell"><thead><tr><th scope="col">Ägare</th><th scope="col">Del av arbetet</th>' +
      (dela ? '<th scope="col">Avdrag ' + S.ar + '</th><th scope="col">Avdrag ' + (S.ar + 1) + '</th>' : '') +
      '<th scope="col">Rotavdrag</th><th scope="col">Betalar för arbetet</th><th scope="col">Kvar av rot ' + S.ar + '</th></tr></thead><tbody>' + rader + '</tbody></table></div>';
  }

  function sammanfattning(res, stopp) {
    var mat = tolka(S.material);
    var avdrag = stopp ? 0 : res.avdrag;
    var arText = res.ar2 ? S.ar + ' och ' + (S.ar + 1) : String(S.ar);
    var prelim = (regler1().status !== 'fastställt' || (res.ar2 && regler2().status !== 'fastställt')) ? ' <span class="prelim">preliminärt</span>' : '';
    var h = '<div class="resultat-topp' + (stopp ? ' har-stopp' : '') + '">' +
      '<p><span class="arsmarke">Beskattningsår ' + arText + '</span>' + prelim + '</p>' +
      '<p class="stor-etikett">Ert rotavdrag</p>' +
      '<p class="stor-summa">' + kr(avdrag) + '</p>';
    if (stopp) {
      h += '<p class="stopp-text">Med era svar blir det inget rotavdrag – se nedan varför. Om villkoren uppfylls skulle avdraget bli ' + kr(res.avdrag) + '.</p>';
    } else if (res.forlorat > 0) {
      h += '<p class="forlorat-text">' + kr(res.forlorat) + ' av avdraget ryms inte inom taket.</p>';
    }
    h += '<dl class="summering">' +
      '<div><dt>Arbetskostnad</dt><dd>' + kr(res.kostnad) + '</dd></div>' +
      '<div><dt>Rotavdrag</dt><dd>' + (avdrag ? '−' : '') + kr(avdrag) + '</dd></div>' +
      '<div class="delsumma"><dt>Ni betalar för arbetet</dt><dd>' + kr(res.kostnad - avdrag) + '</dd></div>' +
      (mat ? '<div><dt>Material och övrigt</dt><dd>' + kr(mat) + '</dd></div><div class="delsumma"><dt>Totalt att betala</dt><dd>' + kr(res.kostnad - avdrag + mat) + '</dd></div>' : '') +
      '</dl></div>';
    return h;
  }

  function obesvarade() {
    var saknas = [];
    if (!S.bostad) { saknas.push([1, 'vilken sorts bostad']); }
    if (!S.agande) { saknas.push([1, 'om ni äger bostaden']); }
    if (!S.utforare) { saknas.push([1, 'vem som gör jobbet']); }
    if (!S.arbete) { saknas.push([2, 'vad som ska göras']); }
    if (!S.betalning) { saknas.push([3, 'hur ni betalar']); }
    return saknas;
  }

  function renderResultat() {
    var el = $('#resultat');
    if (kostnad() === 0) {
      el.innerHTML = '<div class="ruta ruta-info"><p>Fyll i vad arbetet kostar i <button type="button" class="lanklik" data-ga-steg="2">steg 2</button> så räknar vi ut ert rotavdrag.</p></div>';
      return;
    }
    var res = berakna();
    var v = sorterade(varningar(res));
    var stopp = v.some(function (w) { return w.niva === 'stopp'; });
    var h = sammanfattning(res, stopp);

    var saknas = obesvarade();
    if (saknas.length) {
      h += '<div class="ruta ruta-info"><p class="ruta-rubrik"><span class="ruta-etikett">Obesvarat</span> Svara gärna på alla frågor</p><p>Ni har inte svarat på ' +
        saknas.map(function (s) { return '<button type="button" class="lanklik" data-ga-steg="' + s[0] + '">' + s[1] + '</button>'; }).join(', ') +
        '. Svaren behövs för att vi ska kunna varna om något villkor inte är uppfyllt.</p></div>';
    }
    if (v.length) { h += '<h2>Att tänka på</h2>' + v.map(varningHtml).join(''); }
    h += '<h2>Per ägare</h2>' + personTabell(res);
    h += '<h2>Så har vi räknat</h2><p class="hjalp">Klicka på ”Vilken regel gäller?” för att se regel, lagrum och källa.</p>';
    h += utrakningHtml(res.ar1, S.ar, true);
    if (res.ar2) { h += utrakningHtml(res.ar2, S.ar + 1, true); }
    if (res.ar2) { h += '<p><b>Totalt rotavdrag:</b> ' + kr(res.ar1.avdrag) + ' + ' + kr(res.ar2.avdrag) + ' = ' + kr(res.avdrag) + '</p>'; }
    h += '<div class="notis">' + arsskifteNotis() + '</div>';
    el.innerHTML = h;
  }

  /* ---------- simulering och jämförelse ---------- */
  function renderSimKontroller() {
    var n = S.personer.length;
    var andelar = andelarProcent();
    var K = kostnad();
    var r2 = regler2();
    var h = '<div class="sim-grupp"><h3>Fördelning mellan ägarna</h3>';
    if (n === 1) {
      h += '<p class="hjalp">En ägare – inget att fördela. Är ni fler som äger bostaden kan ni lägga till dem i <button type="button" class="lanklik" data-ga-steg="4">steg 4</button>.</p>';
    } else {
      for (var i = 0; i < n - 1; i++) {
        h += '<div class="reglage"><label for="sim-andel-' + i + '">' + esc(namn(i)) + '</label>' +
          '<input type="range" id="sim-andel-' + i + '" min="0" max="100" step="1" data-sim-andel="' + i + '" value="' + andelar[i] + '">' +
          '<span class="belopp-falt kort-falt"><input type="number" min="0" max="100" step="any" aria-label="Andel för ' + esc(namn(i)) + ' i procent" data-sim-andel-tal="' + i + '" value="' + (Math.round(andelar[i] * 10) / 10) + '"><span>%</span></span></div>';
      }
      h += '<p class="reglage-rest">' + esc(namn(n - 1)) + ': <output data-andel-rest>' + pct(andelar[n - 1]) + '</output> (resten)</p>';
      h += '<div class="knapprad"><button type="button" class="knapp liten" data-fordela="lika">Dela lika</button><button type="button" class="knapp liten" data-fordela="basta">Bästa fördelning</button></div>';
    }
    h += '</div><div class="sim-grupp"><h3>Vilket år ni betalar</h3><div class="val val-rad">' + valbaraAr.map(function (y) {
      return '<label><input type="radio" name="sim-ar" value="' + y + '"' + (y === S.ar ? ' checked' : '') + '><span><b>' + y + '</b></span></label>';
    }).join('') + '</div>';
    h += '<label class="kryss"><input type="checkbox" id="sim-dela"' + (S.delaAr && r2 ? ' checked' : '') + (r2 ? '' : ' disabled') + '> Dela upp betalningen: en del ' + S.ar + ', resten ' + (S.ar + 1) + '</label>';
    if (!r2) { h += '<p class="hjalp liten">Appen har inga regler för ' + (S.ar + 1) + ' ännu.</p>'; }
    if (S.delaAr && r2) {
      var k1 = Math.min(K, tolka(S.kostnadAr1));
      h += '<div class="reglage"><label for="sim-k1">Arbetskostnad som betalas ' + S.ar + '</label>' +
        '<input type="range" id="sim-k1" min="0" max="' + Math.round(K) + '" step="' + Math.max(100, Math.round(K / 200 / 100) * 100) + '" data-sim-k1 value="' + Math.round(k1) + '">' +
        '<span class="belopp-falt"><input type="text" inputmode="numeric" aria-label="Arbetskostnad som betalas ' + S.ar + ' i kronor" data-sim-k1-tal value="' + talFormat.format(Math.round(k1)) + '"><span>kr</span></span></div>' +
        '<p class="reglage-rest">Resten, <output data-k2>' + kr(K - k1) + '</output>, betalas ' + (S.ar + 1) + '.</p>';
    }
    h += '</div>';
    $('#sim-kontroller').innerHTML = h;
  }

  function synkaSimVarden() {
    var andelar = andelarProcent();
    $$('[data-andel-rest]').forEach(function (o) { o.textContent = pct(andelar[andelar.length - 1]); });
    $$('[data-sim-andel]').forEach(function (r) { var i = Number(r.getAttribute('data-sim-andel')); if (document.activeElement !== r) { r.value = andelar[i]; } });
    $$('[data-sim-andel-tal]').forEach(function (r) { var i = Number(r.getAttribute('data-sim-andel-tal')); if (document.activeElement !== r) { r.value = Math.round(andelar[i] * 10) / 10; } });
    $$('[data-person-andel]').forEach(function (r) { var i = Number(r.getAttribute('data-person-andel')); if (document.activeElement !== r) { r.value = Math.round(andelar[i] * 10) / 10; } });
    var K = kostnad();
    var k1 = Math.min(K, tolka(S.kostnadAr1));
    var k2 = $('[data-k2]'); if (k2) { k2.textContent = kr(K - k1); }
    var rk = $('[data-sim-k1]'); if (rk && document.activeElement !== rk) { rk.value = Math.round(k1); }
    var tk = $('[data-sim-k1-tal]'); if (tk && document.activeElement !== tk) { tk.value = talFormat.format(Math.round(k1)); }
  }

  var senasteJamforelse = [];
  function renderJamforelse() {
    var el = $('#jamforelse');
    var K = kostnad();
    if (K === 0) { el.innerHTML = ''; return; }
    var n = S.personer.length;
    var personer = personerForBerakning();
    var r1 = regler1();
    var r2 = regler2();
    var rader = [];
    var eget = berakna();
    rader.push({ namn: 'Ert upplägg', res: eget, aktuell: true });
    var lika = Berakning.jamnaAndelar(n);
    var ettAr = function (andelar) { return berakna({ andelar: andelar, delaAr: false }); };
    if (n > 1) {
      rader.push({ namn: 'Allt ' + S.ar + ', lika fördelning', res: ettAr(lika), satt: { andelar: lika, delaAr: false } });
    } else if (S.delaAr) {
      rader.push({ namn: 'Allt ' + S.ar, res: ettAr([1]), satt: { andelar: [1], delaAr: false } });
    }
    var basta = Berakning.bastaAndelar(r1, K, personer);
    var bastaRes = ettAr(basta);
    if (n > 1) {
      rader.push({ namn: 'Allt ' + S.ar + ', bästa fördelning', res: bastaRes, satt: { andelar: basta, delaAr: false } });
    }
    if (r2 && bastaRes.forlorat > 0) {
      var upp = Berakning.bastaUppdelning(r1, r2, K, personer);
      if (upp && upp.avdrag > bastaRes.avdrag + MARGINAL) {
        rader.push({ namn: kr(upp.kostnadAr1) + ' betalas ' + S.ar + ', resten ' + (S.ar + 1) + (n > 1 ? ' (' + upp.andelar.map(function (x) { return pct(x * 100); }).join(' / ') + ')' : ''),
          res: upp, satt: { andelar: upp.andelar, delaAr: true, kostnadAr1: upp.kostnadAr1 } });
      }
    }
    // Ta bort upplägg som ger samma sak som ett tidigare
    var unika = [];
    rader.forEach(function (r) {
      var dubblett = unika.some(function (u) { return Math.abs(u.res.avdrag - r.res.avdrag) <= MARGINAL && !r.aktuell && (u.aktuell || u.res.kostnadAr1 === r.res.kostnadAr1); });
      if (!dubblett) { unika.push(r); }
    });
    senasteJamforelse = unika;
    var max = Math.max.apply(null, unika.map(function (r) { return r.res.avdrag; }));
    var stopp = varningar(eget).some(function (w) { return w.niva === 'stopp'; });
    var h = '<h3>Jämför upplägg</h3>' +
      (stopp ? '<p class="hjalp">Med era svar blir det inget rotavdrag. Jämförelsen visar vad avdraget skulle bli om villkoren uppfylls.</p>' : '') +
      '<div class="tabell-wrap"><table class="tabell jamfor"><thead><tr><th scope="col">Upplägg</th><th scope="col">Rotavdrag</th><th scope="col">Ni betalar för arbetet</th><th scope="col"><span class="visuellt-dold">Välj</span></th></tr></thead><tbody>';
    unika.forEach(function (r, i) {
      var bast = r.res.avdrag >= max - MARGINAL;
      h += '<tr' + (r.aktuell ? ' class="aktuell"' : '') + '><th scope="row">' + r.namn + (bast ? ' <span class="badge badge-ja">Mest avdrag</span>' : '') + '</th>' +
        '<td><b>' + kr(r.res.avdrag) + '</b></td><td>' + kr(r.res.kostnad - r.res.avdrag) + '</td>' +
        '<td>' + (r.aktuell ? '<span class="hjalp liten">Valt nu</span>' : '<button type="button" class="knapp liten" data-anvand="' + i + '">Använd</button>') + '</td></tr>';
    });
    h += '</tbody></table></div>';
    var diff = max - eget.avdrag;
    h += diff > MARGINAL
      ? '<div class="ruta ruta-varning"><p>Ni kan få <b>' + kr(diff) + '</b> mer i rotavdrag med ett annat upplägg.</p></div>'
      : '<div class="ruta ruta-ok"><p>Ert upplägg ger redan så mycket rotavdrag som möjligt med de här uppgifterna.</p></div>';
    el.innerHTML = h;
  }

  function anvandUpplagg(i) {
    var r = senasteJamforelse[i];
    if (!r || !r.satt) { return; }
    S.andelar = r.satt.andelar.map(function (x) { return x * 100; });
    S.delaAr = !!r.satt.delaAr;
    if (r.satt.kostnadAr1 !== undefined) { S.kostnadAr1 = String(r.satt.kostnadAr1); }
    spara();
    renderPersoner();
    renderSimKontroller();
    uppdatera();
  }

  /* ---------- uppdatera allt som beror på svaren ---------- */
  function uppdatera() {
    var K = kostnad();
    var res = K > 0 ? berakna() : null;
    var v = varningar(res);
    [1, 2, 3, 4].forEach(function (steg) {
      var box = $('[data-varningar="' + steg + '"]');
      if (box) { box.innerHTML = sorterade(v.filter(function (w) { return w.steg === steg; })).map(varningHtml).join(''); }
    });
    $('#fraga-husalder').hidden = S.bostad === 'bostadsratt' || S.bostad === 'hyresratt';
    $('#arsskifte-notis-steg3').innerHTML = arsskifteNotis();

    var lb = $('#livebar');
    if (S.steg === 5) {
      lb.hidden = true;
    } else {
      lb.hidden = false;
      var stopp = v.some(function (w) { return w.niva === 'stopp'; });
      lb.innerHTML = res
        ? '<span>Ert rotavdrag just nu <small>Beskattningsår ' + S.ar + (res.ar2 ? '–' + (S.ar + 1) : '') + '</small></span><b>' + (stopp ? '0 kr <small>villkor ej uppfyllt</small>' : kr(res.avdrag)) + '</b>'
        : '<span>Fyll i vad arbetet kostar så räknar vi direkt.</span>';
    }
    if (S.steg === 5) {
      renderResultat();
      renderJamforelse();
      synkaSimVarden();
    }
  }

  /* ---------- fyll formuläret från sparat tillstånd ---------- */
  function fyllFormular() {
    ['bostad', 'agande', 'husalder', 'utforare', 'betalning'].forEach(function (namn) {
      $$('input[name="' + namn + '"]').forEach(function (r) { r.checked = r.value === S[namn]; });
    });
    $('#arbetskostnad').value = S.arbetskostnad ? talFormat.format(tolka(S.arbetskostnad)) : '';
    $('#material').value = S.material ? talFormat.format(tolka(S.material)) : '';
    fyllArbeten();
    fyllAr();
    renderPersoner();
  }

  /* ---------- händelser i guiden ---------- */
  function hanteraInmatning(e) {
    var t = e.target;
    var namnAttr = t.name;
    if (t.type === 'radio' && ['bostad', 'agande', 'husalder', 'utforare', 'betalning'].indexOf(namnAttr) >= 0) {
      S[namnAttr] = t.value;
      if (namnAttr === 'bostad') { fyllArbeten(); }
    } else if (t.type === 'radio' && (namnAttr === 'ar' || namnAttr === 'sim-ar')) {
      S.ar = Number(t.value);
      if (!regler2()) { S.delaAr = false; }
      fyllAr();
      renderPersoner();
      if (S.steg === 5) { renderSimKontroller(); }
    } else if (t.id === 'arbete') {
      S.arbete = t.value;
      visaArbetsInfo();
    } else if (t.id === 'arbetskostnad' || t.id === 'material') {
      S[t.id] = t.value;
    } else if (t.hasAttribute('data-person-namn')) {
      S.personer[Number(t.getAttribute('data-person-namn'))].namn = t.value;
    } else if (t.hasAttribute('data-person-anvant')) {
      S.personer[Number(t.getAttribute('data-person-anvant'))].anvantRot = t.value;
    } else if (t.hasAttribute('data-person-andel') || t.hasAttribute('data-sim-andel') || t.hasAttribute('data-sim-andel-tal')) {
      var i = Number(t.getAttribute('data-person-andel') || t.getAttribute('data-sim-andel') || t.getAttribute('data-sim-andel-tal'));
      var andelar = andelarProcent();
      var ovriga = 0;
      for (var j = 0; j < andelar.length - 1; j++) { if (j !== i) { ovriga += andelar[j]; } }
      andelar[i] = Math.min(Math.max(Number(t.value) || 0, 0), 100 - ovriga);
      S.andelar = andelar;
    } else if (t.id === 'sim-dela') {
      S.delaAr = t.checked;
      if (S.delaAr && !tolka(S.kostnadAr1)) {
        var upp = Berakning.bastaUppdelning(regler1(), regler2(), kostnad(), personerForBerakning());
        S.kostnadAr1 = String(upp ? upp.kostnadAr1 : Math.round(kostnad() / 2));
      }
      renderSimKontroller();
    } else if (t.hasAttribute('data-sim-k1') || t.hasAttribute('data-sim-k1-tal')) {
      S.kostnadAr1 = String(Math.min(kostnad(), tolka(t.value)));
    } else {
      return;
    }
    spara();
    uppdatera();
  }

  function formateraBelopp(e) {
    var t = e.target;
    if (t.id === 'arbetskostnad' || t.id === 'material' || t.hasAttribute('data-person-anvant') || t.hasAttribute('data-sim-k1-tal')) {
      var n = tolka(t.value);
      t.value = n ? talFormat.format(Math.round(n)) : '';
    }
  }

  function hanteraKlick(e) {
    var t = e.target.closest('button, a');
    if (!t) { return; }
    if (t.hasAttribute('data-steg') && t.closest('#stegrad')) { visaSteg(Number(t.getAttribute('data-steg')), false); return; }
    if (t.hasAttribute('data-ga-steg')) { visaVy('rakna'); visaSteg(Number(t.getAttribute('data-ga-steg')), true); return; }
    if (t.hasAttribute('data-vy-lank')) { e.preventDefault(); visaVy(t.getAttribute('data-vy-lank')); return; }
    if (t.hasAttribute('data-vy')) { visaVy(t.getAttribute('data-vy')); return; }
    if (t.hasAttribute('data-fordela')) { fordela(t.getAttribute('data-fordela')); return; }
    if (t.hasAttribute('data-anvand')) { anvandUpplagg(Number(t.getAttribute('data-anvand'))); return; }
    if (t.hasAttribute('data-sok')) { $('#sok').value = t.getAttribute('data-sok'); renderGuide(); return; }
    if (t.hasAttribute('data-filter')) { valtFilter = t.getAttribute('data-filter'); renderGuide(); return; }
    if (t.hasAttribute('data-rakna-arbete')) { raknaPaArbete(t.getAttribute('data-rakna-arbete')); return; }
    switch (t.id) {
      case 'nasta': visaSteg(Math.min(5, S.steg + 1), true); spara(); break;
      case 'tillbaka': visaSteg(Math.max(1, S.steg - 1), true); spara(); break;
      case 'antal-plus': andraAntal(1); break;
      case 'antal-minus': andraAntal(-1); break;
      case 'skriv-ut': byggUtskrift(); window.print(); break;
      case 'borja-om':
      case 'rensa':
        S = nyttTillstand();
        spara();
        fyllFormular();
        visaVy('rakna');
        visaSteg(1, true);
        break;
    }
  }

  /* ---------- regelguiden ---------- */
  var valtFilter = 'alla';
  function guidePoster() {
    var poster = [];
    ROT.arbeten.forEach(function (a) { poster.push({ typ: 'arbete', data: a, hay: [a.namn, a.sok, a.text, a.brText].join(' ') }); });
    ROT.regler.forEach(function (r) { poster.push({ typ: 'regel', data: r, hay: [r.rubrik, r.sok, r.text, r.lagrum].join(' ') }); });
    ROT.rakneexempel.forEach(function (x) { poster.push({ typ: 'exempel', data: x, hay: [x.rubrik, x.sok, x.text].join(' ') }); });
    ROT.begrepp.forEach(function (b) { poster.push({ typ: 'begrepp', data: b, hay: [b.ord, b.text].join(' ') }); });
    poster.forEach(function (p) { p.hay = p.hay.toLowerCase(); });
    return poster;
  }
  var POSTER = guidePoster();
  var TYP_NAMN = { arbete: 'Arbete', regel: 'Villkor', exempel: 'Räkneexempel', begrepp: 'Ord' };

  function arbeteExempel(a) {
    var r = regler1();
    var steg1 = Math.floor(a.exempel * r.procent);
    var en = Math.min(steg1, r.takRot);
    var h = '<div class="exempel"><p><b>Räkneexempel (' + S.ar + '):</b> Arbetskostnad ' + kr(a.exempel) + ' × ' + Math.round(r.procent * 100) + ' % = ' + kr(steg1) + '. ';
    if (steg1 > r.takRot) {
      h += 'En ägare får högst ' + kr(en) + ' eftersom taket slår i. Två ägare kan tillsammans få ' + kr(Math.min(steg1, 2 * r.takRot)) + '.';
    } else {
      h += 'Rotavdraget blir ' + kr(en) + ' och ni betalar ' + kr(a.exempel - en) + ' för arbetet.';
    }
    return h + '</p></div>';
  }

  function postHtml(p) {
    var d = p.data;
    var h = '<article class="post post-' + p.typ + '"><p class="post-typ">' + TYP_NAMN[p.typ] + '</p>';
    if (p.typ === 'arbete') {
      h += '<h3>' + esc(d.namn) + '</h3><p class="badgerad"><span class="badge-etikett">Villa, radhus, fritidshus, ägarlägenhet:</span> ' + statusBadge(d.status) + '</p>' +
        '<p>' + esc(d.text) + '</p>' +
        '<p class="badgerad"><span class="badge-etikett">Bostadsrätt:</span> ' + statusBadge(d.br) + '</p>' +
        (d.brText ? '<p>' + esc(d.brText) + '</p>' : (d.br === 'nej' && d.status !== 'nej' ? '<p>I en bostadsrätt ger bara arbete inne i lägenheten avdrag.</p>' : ''));
      if (d.om) { h += '<p class="hjalp liten">Räknas som om- eller tillbyggnad: femårsregeln gäller.</p>'; }
      if (d.status !== 'nej') { h += arbeteExempel(d); }
      if (d.status !== 'nej' || d.br !== 'nej') { h += '<button type="button" class="knapp liten" data-rakna-arbete="' + d.id + '">Räkna på det här</button>'; }
    } else if (p.typ === 'regel') {
      var k = ROT.kallor[d.kalla];
      h += '<h3>' + esc(d.rubrik) + '</h3><p>' + esc(d.text) + '</p><p class="lagrum"><b>Lagrum:</b> ' + esc(d.lagrum) + '</p>' +
        '<p class="kalla"><b>Källa:</b> <a href="' + esc(k.url) + '" target="_blank" rel="noopener">' + esc(k.namn) + '</a></p>';
    } else if (p.typ === 'exempel') {
      var r1 = regler1();
      var r2 = d.kostnadAr1 ? regler2() : null;
      var res = Berakning.scenario({ regler1: r1, regler2: r2, kostnad: d.arbetskostnad, kostnadAr1: r2 ? d.kostnadAr1 : undefined,
        personer: d.personer, andelar: d.andelar.map(function (x) { return x / 100; }) });
      h += '<h3>' + esc(d.rubrik) + '</h3><p>' + esc(d.text) + '</p>' + utrakningHtml(res.ar1, S.ar, false);
      if (res.ar2) { h += utrakningHtml(res.ar2, S.ar + 1, false); }
      else if (d.kostnadAr1) { h += '<p class="hjalp liten">Appen har inga regler för ' + (S.ar + 1) + ' ännu, så andra året räknas inte.</p>'; }
      h += '<p class="exempel-svar"><b>Svar:</b> ' + kr(res.avdrag) + ' i rotavdrag totalt.</p>';
      if (d.id === 'ex-anvant') {
        var b = Berakning.bastaAndelar(r1, d.arbetskostnad, d.personer);
        var br = Berakning.beraknaAr(r1, d.arbetskostnad, d.personer, b);
        h += '<p class="hjalp">Med bästa fördelning (' + b.map(function (x) { return pct(x * 100); }).join(' / ') + ') blir det ' + kr(br.avdrag) + '.</p>';
      }
    } else {
      h += '<h3>' + esc(d.ord) + '</h3><p>' + esc(d.text) + '</p>';
    }
    return h + '</article>';
  }

  function renderGuide() {
    var q = ($('#sok').value || '').toLowerCase().trim();
    var ord = q.split(/\s+/).filter(Boolean);
    $$('.filter button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-filter') === valtFilter)); });
    var traffar = POSTER.filter(function (p) {
      if (valtFilter !== 'alla' && p.typ !== valtFilter) { return false; }
      return ord.every(function (o) { return p.hay.indexOf(o) >= 0; });
    });
    $('#traffar').textContent = (q ? traffar.length + ' träffar för ”' + q + '”' : traffar.length + ' poster') + ' · Belopp för beskattningsår ' + S.ar;
    $('#guide-lista').innerHTML = traffar.length ? traffar.map(postHtml).join('')
      : '<div class="ruta ruta-info"><p>Inga träffar. Pröva ett annat ord, eller kontrollera hos <a href="' + ROT.kallor['skv-ger-arbetet'].url + '" target="_blank" rel="noopener">Skatteverket</a> om arbetet ger rotavdrag.</p></div>';
  }

  function raknaPaArbete(id) {
    var a = hitta(ROT.arbeten, id);
    S.arbete = id;
    if (!kostnad() && a) { S.arbetskostnad = String(a.exempel); }
    spara();
    fyllFormular();
    visaVy('rakna');
    visaSteg(2, true);
  }

  /* ---------- om appen, sidfot, årsbanner ---------- */
  function renderOm() {
    var v = ROT.version;
    var arRader = allaAr.map(function (y) {
      var r = ROT.ar[y];
      return '<tr><th scope="row">' + y + '</th><td>' + Math.round(r.procent * 100) + ' %</td><td>' + kr(r.takRot) + '</td><td>' + kr(r.takRotOchRut) + '</td><td>' + esc(r.status) + '</td></tr>';
    }).join('');
    var kallor = Object.keys(ROT.kallor).map(function (k) {
      return '<li><a href="' + esc(ROT.kallor[k].url) + '" target="_blank" rel="noopener">' + esc(ROT.kallor[k].namn) + '</a></li>';
    }).join('');
    $('#om-innehall').innerHTML =
      '<div class="kort"><h2>Kontrollstämpel</h2><dl class="faktalista">' +
      '<div><dt>Appens version</dt><dd>' + esc(v.app) + '</dd></div>' +
      '<div><dt>Regelunderlag</dt><dd>' + esc(v.regelunderlag) + '</dd></div>' +
      '<div><dt>Senast kontrollerat</dt><dd><b>' + esc(v.kontrollerad) + '</b></dd></div>' +
      '</dl><p class="hjalp liten">Kontrollerat mot: ' + v.kontrolleradMot.map(function (k) {
        return '<a href="' + esc(ROT.kallor[k].url) + '" target="_blank" rel="noopener">' + esc(ROT.kallor[k].namn) + '</a>';
      }).join(', ') + '.</p>' + (v.oppet ? '<p class="hjalp liten"><b>Ej kontrollerat än:</b> ' + esc(v.oppet) + '</p>' : '') + '</div>' +
      '<div class="kort"><h2>Belopp per beskattningsår</h2><div class="tabell-wrap"><table class="tabell"><thead><tr><th scope="col">År</th><th scope="col">Procent av arbetskostnaden</th><th scope="col">Tak rot per person</th><th scope="col">Tak rot + rut</th><th scope="col">Status</th></tr></thead><tbody>' + arRader + '</tbody></table></div>' +
      allaAr.map(function (y) { return '<p class="hjalp liten"><b>' + y + ':</b> ' + esc(ROT.ar[y].kommentar) + '</p>'; }).join('') + '</div>' +
      '<div class="kort"><h2>Viktigt att veta</h2><p>Appen hjälper er att planera. Den är inte ett beslut eller en rådgivning från Skatteverket. Det är Skatteverket som beslutar om rotavdrag, och reglerna kan ändras. Kontrollera alltid hos Skatteverket innan ni bestämmer er.</p></div>' +
      '<div class="kort"><h2>Din information</h2><p>Du behöver inget konto. Svaren sparas bara i den här webbläsaren så att de finns kvar om du laddar om sidan. Inget skickas till någon server.</p><button type="button" class="knapp" id="rensa">Rensa mina svar</button></div>' +
      '<div class="kort"><h2>Uppdatering och underhåll</h2><p>Alla belopp, regler, lagrum, arbeten och exempel finns samlade i filen <code>js/regler.js</code>. Hur de uppdateras inför ett nytt beskattningsår står i <a href="UNDERHALL.md">UNDERHALL.md</a>, och alla ändringar finns i <a href="CHANGELOG.md">CHANGELOG.md</a>.</p></div>' +
      '<div class="kort"><h2>Källor</h2><ul>' + kallor + '</ul></div>';
  }

  function renderSidfot() {
    var v = ROT.version;
    $('#sidfot').innerHTML = '<p><b>Rotavdragsappen ' + esc(v.app) + '</b> · Regelunderlag ' + esc(v.regelunderlag) + ', senast kontrollerat <b>' + esc(v.kontrollerad) + '</b> mot Skatteverket och lagtext (se Om appen) · Gäller beskattningsår ' + allaAr.join(' och ') + '</p>' +
      '<p>Ingen inloggning. Dina svar stannar i webbläsaren. Appen ersätter inte Skatteverkets besked. <button type="button" class="lanklik" data-vy-lank="om">Om appen</button></p>';
  }

  function renderArsbanner() {
    var el = $('#arsbanner');
    var sista = allaAr[allaAr.length - 1];
    var manad = idag.getMonth() + 1;
    var text = '';
    var niva = 'info';
    if (iAr > sista) {
      niva = 'varning';
      text = 'Regelunderlaget gäller bara till och med ' + sista + '. Kontrollera årets belopp och regler hos Skatteverket.';
    } else if (manad >= 11) {
      text = '<b>Snart årsskifte.</b> Rotavdraget räknas på det år ni betalar. Betalar ni efter 31 december ' + iAr + ' gäller ' + (iAr + 1) + ' års belopp och regler.';
    } else if (manad === 1) {
      text = '<b>Nytt år.</b> Kontrollera att årets belopp och regler stämmer. Hantverkaren ska senast 31 januari begära utbetalning för arbete ni betalade i fjol.';
    }
    if (text) { el.className = 'arsbanner arsbanner-' + niva; el.innerHTML = '<div class="wrap">' + text + '</div>'; el.hidden = false; }
  }

  function visaVy(vy) {
    ['rakna', 'guide', 'om'].forEach(function (n) { $('#vy-' + n).hidden = n !== vy; });
    $$('.flik').forEach(function (b) {
      if (b.getAttribute('data-vy') === vy) { b.setAttribute('aria-current', 'page'); } else { b.removeAttribute('aria-current'); }
    });
    if (vy === 'guide') { renderGuide(); }
    if (vy === 'om') { renderOm(); }
    window.scrollTo(0, 0);
  }

  /* ---------- utskrift / PDF ---------- */
  var SVAR = {
    bostad: { smahus: 'Villa, radhus eller fritidshus', bostadsratt: 'Bostadsrätt', agarlagenhet: 'Ägarlägenhet', hyresratt: 'Hyresrätt eller hyrd bostad' },
    agande: { ja: 'Ja, står som ägare', nykopt: 'Nyköpt, ska flytta in', dold: 'Dold ägare', nej: 'Nej' },
    husalder: { over5: 'Mer än fem år sedan', under5: 'Under de senaste fem åren', vetej: 'Vet inte' },
    utforare: { foretag: 'Företag med F-skatt', slakt: 'Släkting eller familj', sjalv: 'Vi själva' },
    betalning: { elektronisk: 'Kort, Swish, bankgiro eller överföring', kontant: 'Kontant' }
  };
  function byggUtskrift() {
    var el = $('#utskrift');
    if (!kostnad()) { el.innerHTML = '<h1>Rotavdrag – sammanställning</h1><p>Ingen uträkning ännu. Fyll i arbetskostnaden först.</p>'; return; }
    var res = berakna();
    var v = sorterade(varningar(res));
    var stopp = v.some(function (w) { return w.niva === 'stopp'; });
    var a = valtArbete();
    var svar = function (f) { return (SVAR[f] && SVAR[f][S[f]]) || '–'; };
    var datum = idag.toLocaleDateString('sv-SE');
    var h = '<h1>Rotavdrag – sammanställning</h1>' +
      '<p class="utskrift-meta">Utskriven ' + datum + ' · Beskattningsår ' + S.ar + (res.ar2 ? ' och ' + (S.ar + 1) : '') + ' · Rotavdragsappen ' + esc(ROT.version.app) + '</p>' +
      sammanfattning(res, stopp) +
      '<h2>Uppgifter</h2><table class="tabell"><tbody>' +
      '<tr><th>Bostad</th><td>' + svar('bostad') + '</td></tr>' +
      '<tr><th>Äger bostaden</th><td>' + svar('agande') + '</td></tr>' +
      (S.bostad === 'smahus' || S.bostad === 'agarlagenhet' ? '<tr><th>Huset byggdes färdigt</th><td>' + svar('husalder') + '</td></tr>' : '') +
      '<tr><th>Arbete</th><td>' + (a ? esc(a.namn) : (S.arbete === 'annat' ? 'Annat eller flera arbeten' : '–')) + '</td></tr>' +
      '<tr><th>Utförs av</th><td>' + svar('utforare') + '</td></tr>' +
      '<tr><th>Betalning</th><td>' + svar('betalning') + '</td></tr>' +
      '<tr><th>Arbetskostnad</th><td>' + kr(res.kostnad) + (res.ar2 ? ' (' + kr(res.kostnadAr1) + ' betalas ' + S.ar + ', ' + kr(res.kostnad - res.kostnadAr1) + ' betalas ' + (S.ar + 1) + ')' : '') + '</td></tr>' +
      '<tr><th>Material och övrigt</th><td>' + kr(tolka(S.material)) + '</td></tr>' +
      '</tbody></table>' +
      '<h2>Per ägare</h2>' + personTabell(res) +
      '<h2>Så har vi räknat</h2>' + utrakningHtml(res.ar1, S.ar, false) + (res.ar2 ? utrakningHtml(res.ar2, S.ar + 1, false) : '');
    if (v.length) {
      h += '<h2>Att tänka på</h2><ul class="utskrift-varningar">' + v.map(function (w) {
        var r = hitta(ROT.regler, w.regel);
        return '<li><b>' + NIVA_ETIKETT[w.niva] + ': ' + w.rubrik + (/[.?!]$/.test(w.rubrik) ? '' : '.') + '</b> ' + w.text + (r ? ' <i>(' + esc(r.lagrum) + ')</i>' : '') + '</li>';
      }).join('') + '</ul>';
    }
    h += '<div class="notis">' + arsskifteNotis() + '</div>' +
      '<p class="utskrift-fot">Regelunderlag ' + esc(ROT.version.regelunderlag) + ', senast kontrollerat ' + esc(ROT.version.kontrollerad) + ' mot Skatteverkets vägledning och lag (2009:194). ' +
      'Sammanställningen är en planering och inte ett besked från Skatteverket. Det är Skatteverket som beslutar om rotavdrag.</p>';
    el.innerHTML = h;
  }

  /* ---------- start ---------- */
  function start() {
    var form = $('#guide');
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    var valElement = function (t) { return t.type === 'radio' || t.type === 'checkbox' || t.tagName === 'SELECT'; };
    // Textfält och reglage räknas om medan man skriver/drar; val räknas om när de ändras.
    form.addEventListener('input', function (e) { if (!valElement(e.target)) { hanteraInmatning(e); } });
    form.addEventListener('change', function (e) {
      if (valElement(e.target)) { hanteraInmatning(e); } else { formateraBelopp(e); }
    });
    document.addEventListener('click', hanteraKlick);
    $('#sok').addEventListener('input', renderGuide);
    window.addEventListener('beforeprint', byggUtskrift);

    fyllFormular();
    renderSidfot();
    renderArsbanner();
    visaSteg(S.steg || 1, false);
  }

  start();
})();
