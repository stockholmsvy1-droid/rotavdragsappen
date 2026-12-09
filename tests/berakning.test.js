/*
 * Tester för räknefunktionerna. Kör med:  node tests/berakning.test.js
 * Kräver bara Node.js, inga paket.
 */
'use strict';
var assert = require('assert');
var ROT = require('../js/regler.js');
var B = require('../js/berakning.js');

var r26 = ROT.ar[2026];
var r27 = ROT.ar[2027];
var antal = 0;
function test(namn, fn) { fn(); antal++; console.log('  ok  ' + namn); }

console.log('Rotavdragsappen – tester');

test('regelunderlaget har version, kontrolldatum och år', function () {
  assert.ok(/^\d+\.\d+\.\d+$/.test(ROT.version.app));
  assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(ROT.version.kontrollerad));
  assert.ok(r26 && r26.procent > 0 && r26.takRot > 0);
});

test('alla regler och arbeten pekar på en källa som finns', function () {
  ROT.regler.forEach(function (r) { assert.ok(ROT.kallor[r.kalla], r.id); });
  ROT.arbeten.forEach(function (a) {
    assert.ok(['ja', 'nej', 'grans'].indexOf(a.status) >= 0, a.id);
    assert.ok(['ja', 'nej', 'grans'].indexOf(a.br) >= 0, a.id);
  });
});

test('en ägare: 30 % av 100 000 = 30 000', function () {
  var r = B.beraknaAr(r26, 100000, [{ anvantRot: 0 }], [1]);
  assert.strictEqual(r.avdrag, 30000);
  assert.strictEqual(r.forlorat, 0);
});

test('taket 50 000 slår i vid 250 000 i arbetskostnad', function () {
  var r = B.beraknaAr(r26, 250000, [{ anvantRot: 0 }], [1]);
  assert.strictEqual(r.steg1Totalt, 75000);
  assert.strictEqual(r.avdrag, 50000);
  assert.strictEqual(r.forlorat, 25000);
  assert.ok(r.rader[0].takSlarI);
});

test('två ägare delar lika: 2 × 30 000', function () {
  var r = B.beraknaAr(r26, 200000, [{ anvantRot: 0 }, { anvantRot: 0 }], [0.5, 0.5]);
  assert.strictEqual(r.avdrag, 60000);
});

test('redan använt avdrag minskar utrymmet (steg 2)', function () {
  var r = B.beraknaAr(r26, 100000, [{ anvantRot: 40000 }, { anvantRot: 0 }], [0.5, 0.5]);
  assert.strictEqual(r.rader[0].avdrag, 10000);
  assert.strictEqual(r.rader[1].avdrag, 15000);
  assert.strictEqual(r.avdrag, 25000);
});

test('bästa fördelning ger hela 30 000 när en delägare har lite kvar', function () {
  var p = [{ anvantRot: 40000 }, { anvantRot: 0 }];
  var a = B.bastaAndelar(r26, 100000, p);
  var r = B.beraknaAr(r26, 100000, p, a);
  assert.ok(Math.abs(a[0] + a[1] - 1) < 1e-9);
  assert.ok(r.avdrag >= 30000 - B.MARGINAL);
});

test('bästa fördelning är lika när ingen har använt något', function () {
  var a = B.bastaAndelar(r26, 100000, [{ anvantRot: 0 }, { anvantRot: 0 }, { anvantRot: 0 }]);
  a.forEach(function (x) { assert.ok(Math.abs(x - 1 / 3) < 1e-9); });
});

test('bästa fördelning när alla tak slår i: summa utrymme', function () {
  var p = [{ anvantRot: 45000 }, { anvantRot: 0 }];
  var a = B.bastaAndelar(r26, 400000, p);
  var r = B.beraknaAr(r26, 400000, p, a);
  assert.strictEqual(r.avdrag, 55000);
  assert.ok(Math.abs(a[0] + a[1] - 1) < 1e-9);
});

test('uppdelning över årsskiftet: 300 000 ger 50 000 + 39 999 (avrundas nedåt)', function () {
  var s = B.scenario({ regler1: r26, regler2: r27, kostnad: 300000, kostnadAr1: 166667, personer: [{ anvantRot: 0 }], andelar: [1] });
  assert.strictEqual(s.ar1.avdrag, 50000);
  assert.strictEqual(s.ar2.avdrag, 39999);
  assert.strictEqual(s.avdrag, 89999);
});

test('bästa uppdelning hittar maxbeloppet', function () {
  var b = B.bastaUppdelning(r26, r27, 300000, [{ anvantRot: 0 }]);
  assert.ok(b.avdrag >= 90000 - B.MARGINAL);
  assert.ok(b.kostnadAr1 >= 166666 && b.kostnadAr1 < 170000, 'år 1: ' + b.kostnadAr1);
  var b2 = B.bastaUppdelning(r26, r27, 400000, [{ anvantRot: 30000 }, { anvantRot: 0 }]);
  assert.ok(b2.avdrag >= 120000 - B.MARGINAL, 'fick ' + b2.avdrag);
});

test('utan nästa års regler blir det ingen uppdelning', function () {
  assert.strictEqual(B.bastaUppdelning(r26, undefined, 300000, [{ anvantRot: 0 }]), null);
  var s = B.scenario({ regler1: r26, kostnad: 300000, kostnadAr1: 100000, personer: [{ anvantRot: 0 }], andelar: [1] });
  assert.strictEqual(s.ar2, null);
  assert.strictEqual(s.kostnadAr1, 300000);
});

test('tomma och negativa värden räknas som noll', function () {
  var r = B.beraknaAr(r26, '', [{ anvantRot: '' }], [1]);
  assert.strictEqual(r.avdrag, 0);
  var r2 = B.beraknaAr(r26, -5000, [{ anvantRot: -100 }], [1]);
  assert.strictEqual(r2.avdrag, 0);
});

test('räkneexemplen i regelunderlaget går att räkna', function () {
  ROT.rakneexempel.forEach(function (ex) {
    var s = B.scenario({ regler1: r26, regler2: ex.kostnadAr1 ? r27 : null, kostnad: ex.arbetskostnad, kostnadAr1: ex.kostnadAr1,
      personer: ex.personer, andelar: ex.andelar.map(function (x) { return x / 100; }) });
    assert.ok(s.avdrag > 0, ex.id);
  });
});

console.log(antal + ' tester gick igenom.');
