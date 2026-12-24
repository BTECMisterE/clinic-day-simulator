// Hands-on vital signs for the exam room: place the fingers and stethoscope, pump the cuff, turn the valve, and count
// against the watch. index.html passes in what this file needs (see "Hands-on vitals" there).
// Technique follows the AMCA CMAC Study Guide, 3.04.6: count pulse and respirations for one full minute, and for blood
// pressure find where the wrist pulse stops, release the cuff for one minute, then pump 30 above that number.
window.VITALS = function (E) {
'use strict';
var $ = E.$, B = null, at = { pf: '', st: '', bf: '' };
// Where things can be placed on the picture of the arm: [id, what it is called, left, top, does it work].
var WRIST = [['thumb', 'Thumb side of the wrist', 492, 146, 1], ['mid', 'Middle of the wrist', 492, 116], ['little', 'Little-finger side of the wrist', 492, 86]];
var ELBOW = [['cuff', 'On top of the cuff', 150, 112], ['inner', 'Inner side of the elbow bend, just below the cuff', 268, 86, 1], ['outer', 'Outer side of the elbow bend', 268, 146], ['arm', 'Middle of the forearm', 380, 112]];
var good = function (L, id) { return L.some(function (x) { return x[0] === id && x[4]; }); };
var name = function (L, id) { return (L.filter(function (x) { return x[0] === id; })[0] || [])[1] || ''; };

function arm(cuff, box) {
  var V = box.split(' ').map(Number);
  return function (spots) {
    return '<div class="vt-arm" style="aspect-ratio:' + V[2] + '/' + V[3] + '"><svg viewBox="' + box + '" role="img" aria-label="' + (cuff ? 'Right arm, palm up, with a cuff on the upper arm. ' : 'Right wrist, palm up. ') + 'The thumb is at the bottom.">' +
      '<path d="M0 44C90 38 190 48 262 58C330 50 400 62 478 76L540 68C580 60 610 66 668 74Q684 82 668 90L616 92L680 98Q694 106 680 114L618 112L674 122Q686 131 672 137L610 131L646 146Q654 156 640 158C606 156 590 156 566 158C590 170 604 182 612 196Q612 210 598 206C574 196 552 180 528 164L478 156C410 172 340 180 262 172C190 182 90 190 0 186Z" fill="#e3b184" stroke="#a86b3c" stroke-width="2"/>' +
      '<path d="M262 64Q250 114 264 166M478 80Q472 116 479 152" fill="none" stroke="#a86b3c" stroke-width="2" opacity=".7"/><path d="M330 96C390 92 430 100 474 104M330 122C390 120 430 120 474 122" fill="none" stroke="#c48a58" stroke-width="2" opacity=".7"/>' +
      (cuff ? '<path d="M52 34Q135 28 214 40Q222 114 214 190Q135 200 52 196Q42 114 52 34Z" fill="#2c4a6e" stroke="#17171a" stroke-width="2"/><path id="cuffair" d="M66 48Q135 42 202 52Q208 114 202 178Q135 186 66 182Q58 114 66 48Z" fill="#3f6697"/><path d="M196 86h22" stroke="#ffd23f" stroke-width="5"/><text x="134" y="178" text-anchor="middle" font-size="14" fill="#fff" font-family="Archivo,Arial">Cuff</text>' : '') +
      '<text x="' + (cuff ? 578 : 580) + '" y="222" font-size="15" text-anchor="middle" fill="currentColor" font-family="Archivo,Arial">Thumb</text></svg>' + spots.map(function (s) {
        return s[0].map(function (x) { return '<button type="button" class="vt-spot" data-vt="' + s[1] + ':' + x[0] + '" aria-label="' + s[2] + ': ' + x[1] + '" title="' + x[1] + '" aria-pressed="false" style="left:' + ((x[2] - V[0]) / V[2] * 100) + '%;top:' + ((x[3] - V[1]) / V[3] * 100) + '%"></button>'; }).join('');
      }).join('') + '</div>';
  };
}
var leg = function (id) { return '<p class="small" id="' + id + '" role="status"></p>'; };

// ---- what each instrument looks like ----
// Drawing an instrument again puts the hands back at the start.
function pulse() {
  at.pf = ''; return '<h3>Pulse at the wrist</h3><p>Tap the spot where you put your fingertips. When you feel the beat, start the watch and count.</p>' +
    arm(false, '330 30 350 205')([[WRIST, 'pf', 'Put your fingertips here']]) + leg('vtp') + E.watch() + '<p id="cnt" class="vt-mid" role="status">Ready</p><div class="row">' + secs('p') + '</div>';
}
function resp() {
  return '<h3>Breathing</h3><p>One rise and one fall of the chest is one breath. The patient is already breathing, so start the watch when you are ready and count.</p>' + E.chest + E.watch() +
    '<p id="rcnt" class="vt-mid" role="status">Ready</p><div class="row"><button type="button" class="quiet" data-vt="keep">Keep your fingers on the wrist, as if still counting the pulse</button><button type="button" class="quiet" data-vt="told">Tell the patient you are counting breaths</button></div><div class="row">' + secs('r') + '</div>';
}
function secs(k) { return [15, 30, 60].map(function (n) { return '<button type="button"' + (n < 60 ? ' class="quiet"' : '') + ' data-vt="' + k + n + '">Count for ' + n + ' seconds</button>'; }).join(''); }
function bp() {
  at.st = at.bf = ''; return '<h3>Take the blood pressure</h3><p>Put on headphones. Everything here is done by hand: place your fingertips and the stethoscope on the arm, squeeze the bulb and turn the valve.</p>' +
    '<ol class="vt-how"><li>Feel the wrist pulse. Pump until it stops, and note that number.</li><li>Let all the air out and rest the arm for one minute.</li><li>Place the stethoscope. Pump to 30 above your number.</li><li>Open the valve just a little and listen. The first sound is the top number. The last sound is the bottom number.</li></ol>' +
    arm(true, '0 20 700 210')([[ELBOW, 'st', 'Put the stethoscope here'], [WRIST.filter(function (x) { return x[0] !== 'mid'; }), 'bf', 'Put your fingertips here']]) + leg('vtb') +
    '<div class="vt-bp"><div>' + E.gauge + '<p id="bcnt" class="vt-mid" aria-live="polite">Valve closed. Cuff empty.</p></div>' +
    '<div class="vt-hand"><button type="button" class="vt-bulb" data-vt="sq"><b>Squeeze</b><span>the bulb</span></button><label for="valve">Valve: <b id="vlab">closed</b></label><input type="range" id="valve" min="0" max="100" value="0" aria-valuetext="closed"><div class="vt-ends"><span>Closed</span><span>Wide open</span></div>' +
    '<button type="button" class="quiet" data-vt="rest">Rest the arm for one minute</button><button type="button" class="quiet" data-vt="flash" id="flash" aria-pressed="' + !!E.S().flash + '">Flash with each sound: ' + (E.S().flash ? 'on' : 'off') + '</button></div></div>' +
    '<p class="small">Each small line on the gauge is 2. Slide the valve slowly: the needle should fall about 2 to 3 points each second. Use the flash only if you cannot use sound.</p>';
}

// ---- hands ----

function put(k, id) {
  at[k] = id; [].forEach.call(document.querySelectorAll('[data-vt^="' + k + ':"]'), function (b) { b.setAttribute('aria-pressed', b.dataset.vt === k + ':' + id); });
  if (k === 'pf') $('cnt').textContent = 'Ready';
  if (k === 'pf') place('vtp', 'Fingertips: ' + name(WRIST, id) + '. ' + (good(WRIST, id) ? 'You feel a beat.' : 'You feel nothing. Try another spot.'));
  else { place('vtb', [at.st && 'Stethoscope: ' + name(ELBOW, at.st), at.bf && 'Fingertips: ' + name(WRIST, at.bf) + (good(WRIST, at.bf) ? '' : ' (no beat here)')].filter(Boolean).join('. ') + '.'); start(); }
}
function place(id, x) { var e = $(id); if (e) e.textContent = x; }
function throb(k) { var b = document.querySelector('[data-vt^="' + k + ':"][aria-pressed=true]'); if (!b) return; b.classList.add('beat'); setTimeout(function () { b.classList.remove('beat'); }, 140); }

// ---- counting ----
function count(k, D) {
  var t = E.T(), t0 = Date.now(), out = $(k === 'p' ? 'cnt' : 'rcnt'), tail = D === 60 ? '' : ' Multiply your count by ' + 60 / D + '.';
  if (k === 'p' && !good(WRIST, at.pf)) { out.textContent = at.pf ? 'You do not feel a beat there. Move your fingertips.' : 'Put your fingertips on the wrist first.'; return; }
  E.stop(); var n = Math.round(t.v.pulse * D / 60), k7 = [0, .32, -.3, .1, .36, -.25, .02], i = 0;
  var beats = Array.from({ length: n }, function (_, j) { return (j + .5 + (t.v.rhythm === 'Irregular' ? k7[j % 7] : 0)) * D / n; });
  E.add(setInterval(function () {
    var s = (Date.now() - t0) / 1000;
    if (k === 'p' && i < n && s >= beats[i]) { i++; E.thump(); throb('pf'); }
    if (s < D) { out.textContent = 'Counting. ' + Math.ceil(D - s) + ' seconds left.'; return; }
    E.stop(); t[k === 'p' ? 'cp' : 'cr'] = D; if (k === 'r') t.rt = !!t.told; E.save(); out.textContent = 'Time is up. How many ' + (k === 'p' ? 'beats' : 'breaths') + '? Write it on the notepad.' + tail; E.coach();
  }, 40));
  out.textContent = 'Counting.';
}
// The chest keeps moving the whole time. A patient who knows you are counting breathes differently.
var ph = 0, was = 0;
setInterval(function () {
  var c = $('chest'), now = Date.now(), dt = Math.min(.5, (now - was) / 1000); was = now; if (!c || !E.S()) return; var t = E.T(); if (!t || !t.v) return;
  ph += dt * (t.v.resp + (t.told ? 8 : 0)) / 60; c.setAttribute('transform', 'translate(150 120) scale(' + (1 + .07 * (1 - Math.cos(ph * 2 * Math.PI)) / 2) + ') translate(-150 -120)');
}, 50);

// ---- blood pressure ----
function say(x) { var e = $('bcnt'); if (e && e.textContent !== x) e.textContent = x; }
function start() {
  if (B && B.on) return; var keep = B && B.t === E.T() ? B.rested : 0; E.stop();
  B = { on: 1, t: E.T(), v: 0, tg: 0, rate: 0, lb: 0, last: Date.now(), peak: 0, re: 0, fast: 0, down: 0, heard: 0, rested: keep }; E.add(setInterval(tick, 40));
}
function squeeze() {
  start(); if (B.rate > 0) { say('The valve is open, so the air leaks out. Close it first.'); return; }
  if (B.v < 5 && !B.tg) { B.rs = B.rested; B.rested = 0; }
  if (B.down && B.v > 20) B.re = 1; B.tg = Math.min(290, Math.max(B.tg, B.v) + 12); say('Pumping');
}
// The valve works like a real one: a small turn lets air out slowly, a big turn dumps it.
function valve(x) {
  start(); x = +x; B.rate = x < 4 ? 0 : 30 * Math.pow(x / 100, 2); var w = !B.rate ? 'closed' : B.rate < 1.6 ? 'barely open' : B.rate <= 5 ? 'open a little' : B.rate < 15 ? 'open halfway' : 'wide open';
  $('vlab').textContent = w; $('valve').setAttribute('aria-valuetext', w);
  if (B.rate && B.v > 4) { if (!B.down) B.peak = Math.max(B.v, B.peak); B.down = 1; B.tg = B.v; }
  if (B.v > 4) say('Valve ' + w + (B.rate ? '. Listen.' : '.'));
}
function tick() {
  var b = B, now = Date.now(), dt = Math.min(.2, (now - b.last) / 1000), t = b.t, V = t.v; b.last = now; if (!$('ndl') || t !== E.T()) { b.on = 0; return; }
  if (b.rate && b.v > 0) {
    b.v -= b.rate * dt; b.tg = b.v; if (b.rate > 5 && b.v < V.sys + 4 && b.v > V.dia - 4) b.fast = 1;
    if (b.v <= 0) {
      b.v = b.tg = 0; t.bp = { peak: Math.round(b.peak), re: b.re, fast: b.fast, rs: !!b.rs, st: at.st }; b.down = b.re = b.fast = b.peak = 0; E.save(); E.coach();
      say(b.heard || !good(WRIST, at.bf) ? (b.heard ? 'Cuff empty. Write both numbers on the notepad.' : 'Cuff empty. You heard no beats. Check where the stethoscope sits, rest the arm and try again.') : 'Cuff empty. Now rest the arm for one minute.'); b.heard = 0;
    }
  } else if (b.v < b.tg) b.v = Math.min(b.tg, b.v + 60 * dt);
  var beat = now - b.lb > 60000 / (V.pulse || 72); if (beat) b.lb = now;
  var on = b.v > 0 && b.v <= V.sys + .5 && b.v >= V.dia - .5, ear = good(ELBOW, at.st), fg = good(WRIST, at.bf);
  if (beat && on && ear) { E.kor((b.v - V.dia) / (V.sys - V.dia)); if (b.down) b.heard = 1; }
  if (beat && fg && b.v <= V.sys) throb('bf');
  if (fg && b.v > V.sys && !t.pal) { t.pal = 1; E.save(); }
  if (b.fg !== (fg && b.v > V.sys)) { b.fg = fg && b.v > V.sys; if (fg) place('vtb', (at.st ? 'Stethoscope: ' + name(ELBOW, at.st) + '. ' : '') + 'Fingertips: ' + name(WRIST, at.bf) + '. ' + (b.fg ? 'The pulse is gone.' : 'You feel a beat.')); }
  var wob = ear && b.v > V.dia - 10 && b.v < V.sys + 15 && now - b.lb < 130 ? 1.3 : 0; $('ndl').innerHTML = E.dial(Math.max(0, b.v + wob));
  $('beat').setAttribute('r', E.S().flash && on && ear && now - b.lb < 160 ? 14 : 0); var c = $('cuffair'); if (c) c.setAttribute('fill', b.v > 20 ? '#5b8bc4' : '#3f6697');
}
function rest(btn) {
  start(); if (B.v > 1) { say('Let all the air out first.'); return; }
  var n = 60; btn.disabled = true; var x = setInterval(function () { n -= 5; if (!btn.isConnected) { clearInterval(x); return; } say('Resting the arm: ' + Math.max(0, n) + ' seconds left (sped up).'); if (n <= 0) { clearInterval(x); btn.disabled = false; B.rested = 1; say('The arm is rested. Ready to pump.'); } }, 220);
}

function act(a, btn) {
  var m = a.match(/^(pf|st|bf):(\w+)$/); if (m) return put(m[1], m[2]);
  if ((m = a.match(/^([pr])(\d+)$/))) return count(m[1], +m[2]);
  var S = E.S(), t = E.T();
  if (a === 'sq') squeeze(); else if (a === 'rest') rest(btn);
  else if (a === 'flash') { S.flash = !S.flash; btn.setAttribute('aria-pressed', S.flash); btn.textContent = 'Flash with each sound: ' + (S.flash ? 'on' : 'off'); E.save(); }
  else if (a === 'told') { t.told = 1; $('rcnt').textContent = 'The patient nods and starts to breathe on purpose. This is not their resting rate anymore.'; E.save(); }
  else if (a === 'keep') { $('rcnt').textContent = t.told ? 'You take the wrist again and talk about something else. The breathing settles.' : 'Your fingers stay on the wrist. The patient does not notice.'; t.told = 0; E.save(); }
}

var css = document.createElement('style');
css.textContent = '.vt-arm{position:relative;width:100%;max-width:640px;margin:10px auto}.inst .vt-arm svg{max-width:none;width:100%;height:100%;margin:0}.vt-spot{position:absolute;transform:translate(-50%,-50%);width:44px;height:44px;min-height:0;padding:0;border-radius:50%;border:2px dashed #17171a;background:rgba(255,255,255,.55)}.vt-spot:hover{background:rgba(255,255,255,.85)}' +
  '.vt-spot[aria-pressed=true]{border:4px solid #17171a;background:#8d9199}.vt-spot[data-vt^=pf][aria-pressed=true],.vt-spot[data-vt^=bf][aria-pressed=true]{background:#fff;border-color:#1d5fa8}.vt-spot.beat{background:#a3161d!important}' +
  '@media(max-width:560px){.vt-spot{width:28px;height:28px}}' +
  '.vt-mid{text-align:center;font-weight:600}.vt-how{margin:8px 0;padding-left:22px}.vt-bp{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(180px,1fr);gap:16px;align-items:center}@media(max-width:560px){.vt-bp{grid-template-columns:minmax(0,1fr)}}' +
  '.vt-hand{display:grid;gap:10px;justify-items:center}.vt-bulb{width:130px;height:150px;border-radius:50% 50% 46% 46%/42% 42% 58% 58%;background:#2b2b30;border-color:#17171a;display:grid;align-content:center;touch-action:manipulation;user-select:none;-webkit-user-select:none}.vt-bulb b{font-size:19px}.vt-bulb span{font-weight:400}.vt-bulb:active{transform:scaleX(.82)}' +
  '.vt-hand input[type=range]{padding:0;border:0;background:transparent;accent-color:#a3161d}.vt-ends{display:flex;justify-content:space-between;width:100%;font-size:13px;margin-top:-8px}.vt-hand label{font-size:16px}';
document.head.appendChild(css);

// Graded steps for these tools: [step, why, done].
var CHECKS = {
  pulse: ['Counted the pulse for one full minute', 'Time an adult’s pulse for one full minute. A shorter count can miss an uneven beat.', function (t) { return t.cp === 60; }],
  resp: ['Counted the breaths for one full minute, without telling the patient', 'Watch the chest for one full minute. People change their breathing when they know you are counting.', function (t) { return t.cr === 60 && !t.rt; }],
  steth: ['Placed the stethoscope over the brachial artery, below the cuff', 'It sits on the inner side of the elbow bend. Anywhere else, the sounds are faint or missing.', function (t) { return !!t.bp && good(ELBOW, t.bp.st); }],
  rest: ['Rested the arm for one minute before pumping again', 'Release the cuff for one minute. Pumping again right away can change the reading.', function (t) { return !!t.bp && t.bp.rs; }]
};
return { pulse: pulse, resp: resp, bp: bp, act: act, valve: valve, off: function () { if (B) B.on = 0; }, CHECKS: CHECKS };
};
