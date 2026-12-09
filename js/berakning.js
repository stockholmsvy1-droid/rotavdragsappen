/*
 * BERÄKNING AV ROTAVDRAG
 * Rena räknefunktioner utan koppling till sidan, så att de kan testas
 * (se tests/berakning.test.js). Alla belopp i hela kronor.
 *
 * Tvåstegsberäkningen per person:
 *   Steg 1: personens del av arbetskostnaden × procentsatsen
 *   Steg 2: det lägsta av steg 1 och personens kvarvarande utrymme
 *           (årets tak minus redan använt rotavdrag)
 */
(function (global) {
  'use strict';

  var MARGINAL = 5; // skillnader under 5 kr räknas som lika (avrundning)

  function tal(v) {
    var n = Number(v);
    return isFinite(n) && n > 0 ? n : 0;
  }

  /* Kvarvarande rotutrymme för en person ett visst år. */
  function utrymme(regler, anvantRot) {
    return Math.max(0, regler.takRot - tal(anvantRot));
  }

  /* Ett år: arbetskostnad fördelad på personer enligt andelar (0–1). */
  function beraknaAr(regler, kostnad, personer, andelar) {
    kostnad = tal(kostnad);
    var rader = personer.map(function (p, i) {
      var andel = tal(andelar[i]);
      var personKostnad = kostnad * andel;
      var steg1 = Math.floor(personKostnad * regler.procent + 1e-6);
      var kvarForst = utrymme(regler, p.anvantRot);
      var avdrag = Math.min(steg1, kvarForst);
      return {
        namn: p.namn,
        andel: andel,
        kostnad: Math.round(personKostnad),
        steg1: steg1,
        anvant: tal(p.anvantRot),
        kvarForst: kvarForst,
        avdrag: avdrag,
        forlorat: steg1 - avdrag,
        kvarEfter: kvarForst - avdrag,
        takSlarI: steg1 > kvarForst
      };
    });
    var summa = function (f) { return rader.reduce(function (s, r) { return s + r[f]; }, 0); };
    return {
      regler: regler,
      kostnad: Math.round(kostnad),
      steg1Totalt: Math.floor(kostnad * regler.procent + 1e-6),
      rader: rader,
      avdrag: summa('avdrag'),
      forlorat: summa('forlorat')
    };
  }

  /*
   * Ett helt upplägg, eventuellt uppdelat på två år.
   *   regler1, regler2 – årets och nästa års regler (regler2 får saknas)
   *   kostnad          – total arbetskostnad
   *   kostnadAr1       – del som betalas första året (utelämnas = allt)
   *   personer         – [{ namn, anvantRot }] (redan använt gäller år 1)
   *   andelar          – andelar 0–1, samma båda åren
   */
  function scenario(o) {
    var kostnad = tal(o.kostnad);
    var k1 = (o.regler2 && o.kostnadAr1 !== undefined && o.kostnadAr1 !== null)
      ? Math.min(kostnad, tal(o.kostnadAr1)) : kostnad;
    var ar1 = beraknaAr(o.regler1, k1, o.personer, o.andelar);
    var ar2 = null;
    if (o.regler2 && kostnad - k1 > 0) {
      var nya = o.personer.map(function (p) { return { namn: p.namn, anvantRot: 0 }; });
      ar2 = beraknaAr(o.regler2, kostnad - k1, nya, o.andelar);
    }
    return {
      kostnad: Math.round(kostnad),
      kostnadAr1: Math.round(k1),
      ar1: ar1,
      ar2: ar2,
      avdrag: ar1.avdrag + (ar2 ? ar2.avdrag : 0),
      forlorat: ar1.forlorat + (ar2 ? ar2.forlorat : 0)
    };
  }

  function jamnaAndelar(n) {
    var a = [];
    for (var i = 0; i < n; i++) { a.push(1 / n); }
    return a;
  }

  /*
   * Bästa fördelning ett år: så lika som möjligt, men ingen får en större
   * del än vad som ryms i personens kvarvarande utrymme ("vattenfyllnad").
   * Ger alltid största möjliga totala avdrag: min(steg 1, summa utrymme).
   */
  function bastaAndelar(regler, kostnad, personer) {
    var n = personer.length;
    kostnad = tal(kostnad);
    if (n === 0) { return []; }
    if (kostnad === 0) { return jamnaAndelar(n); }
    var tak = personer.map(function (p) {
      return utrymme(regler, p.anvantRot) / (kostnad * regler.procent);
    });
    var andelar = new Array(n);
    var aktiva = personer.map(function (_, i) { return i; });
    var kvar = 1;
    var andrat = true;
    while (andrat && aktiva.length) {
      andrat = false;
      var lika = kvar / aktiva.length;
      var fortfarande = [];
      for (var j = 0; j < aktiva.length; j++) {
        var i = aktiva[j];
        if (tak[i] <= lika) { andelar[i] = tak[i]; kvar -= tak[i]; andrat = true; }
        else { fortfarande.push(i); }
      }
      aktiva = fortfarande;
    }
    if (aktiva.length) {
      aktiva.forEach(function (i) { andelar[i] = kvar / aktiva.length; });
    } else if (kvar > 1e-9) {
      // Alla tak slår i: resten av kostnaden delas lika (ger inget mer avdrag).
      for (var k = 0; k < n; k++) { andelar[k] += kvar / n; }
    }
    return andelar;
  }

  /*
   * Bästa uppdelning över årsskiftet med samma fördelning båda åren.
   * Prövar några fördelningar och belopp för år 1 och väljer det som ger
   * mest avdrag (vid lika: mer betalt år 1, dvs. mindre att skjuta upp).
   */
  function bastaUppdelning(regler1, regler2, kostnad, personer) {
    kostnad = tal(kostnad);
    if (!regler2 || kostnad === 0) { return null; }
    var n = personer.length;
    var u1 = personer.map(function (p) { return utrymme(regler1, p.anvantRot); });
    var u2 = personer.map(function () { return regler2.takRot; });
    var sum = function (a) { return a.reduce(function (s, x) { return s + x; }, 0); };
    var prop = function (u) {
      var s = sum(u);
      return s > 0 ? u.map(function (x) { return x / s; }) : jamnaAndelar(n);
    };
    var kandidater = [jamnaAndelar(n), prop(u1), prop(u1.map(function (x, i) { return x + u2[i]; }))];
    var belopp = [kostnad, Math.min(kostnad, Math.ceil(sum(u1) / regler1.procent))];
    var steg = 400;
    for (var s = 0; s <= steg; s++) { belopp.push(Math.round(kostnad * s / steg)); }
    var alla = [];
    kandidater.forEach(function (andelar) {
      belopp.forEach(function (k1) {
        var r = scenario({ regler1: regler1, regler2: regler2, kostnad: kostnad, kostnadAr1: k1, personer: personer, andelar: andelar });
        r.andelar = andelar;
        alla.push(r);
      });
    });
    var max = Math.max.apply(null, alla.map(function (r) { return r.avdrag; }));
    // Bland upplägg som ger (nästan) mest: välj det som betalar mest första året.
    var bast = null;
    alla.forEach(function (r) {
      if (r.avdrag >= max - MARGINAL && (!bast || r.kostnadAr1 > bast.kostnadAr1)) { bast = r; }
    });
    return bast;
  }

  var Berakning = {
    MARGINAL: MARGINAL,
    utrymme: utrymme,
    beraknaAr: beraknaAr,
    scenario: scenario,
    jamnaAndelar: jamnaAndelar,
    bastaAndelar: bastaAndelar,
    bastaUppdelning: bastaUppdelning
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = Berakning; }
  else { global.Berakning = Berakning; }
})(this);
