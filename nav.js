// The drop-down menus. Two parts:
// 1. The Main Menu button in the black bar of every page. It lists every practice area (from menu.js), plus the
//    teacher pages for teachers. It takes the place of the page's plain Main Menu link.
// 2. NAV.fold(), a section that hides its choices until it is tapped. The start page and the modules draw with it.
// Load it after account.js and menu.js, and before the page's own script.
(function () {
'use strict';
var HOME = new URL('.', document.currentScript.src).href, KEY = 'clinicday1_open';
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };

// ---- sections that open and close ----
// Which section is open is kept until the tab closes, so a student comes back to where they were.
// The value "all" opens every section. The tests use it.
function state() { try { return sessionStorage.getItem(KEY) || ''; } catch (e) { return ''; } }
function opened() { try { return JSON.parse(state()) || {}; } catch (e) { return {}; } }
// set: sections with the same set take turns, so opening one closes the others. key: this section's name in the set.
// title and note are plain text. icon is a path from MENU_ICONS or finished HTML such as a face. body is HTML.
function fold(set, key, title, note, body, icon) {
  var all = state() === 'all', on = all || opened()[set] === key;
  return '<details class="fold" data-set-of="' + esc(set) + '" data-key="' + esc(key) + '"' + (all ? '' : ' name="' + esc(set) + '"') + (on ? ' open' : '') + '><summary>' +
    (icon ? icon.charAt(0) === '<' ? icon : '<svg class="foldi" viewBox="0 0 24 24" aria-hidden="true"><path d="' + icon + '"/></svg>' : '') +
    '<span class="foldt"><h2>' + esc(title) + '</h2>' + (note ? '<span>' + esc(note) + '</span>' : '') + '</span></summary><div class="foldb">' + body + '</div></details>';
}
// Opens the section that holds an element, so it can take the focus.
function reveal(el) { var d = el && el.closest('details.fold'); if (d) d.open = true; return el; }
var tapped = null;
document.addEventListener('click', function (e) { var s = e.target.closest && e.target.closest('.fold > summary'); if (s) tapped = s.parentNode; });
document.addEventListener('toggle', function (e) {
  var d = e.target; if (!d.classList || !d.classList.contains('fold') || !d.isConnected || state() === 'all') return;
  var o = opened(), set = d.dataset.setOf, key = d.dataset.key;
  if (d.open) o[set] = key; else if (o[set] === key) delete o[set]; else return;
  try { sessionStorage.setItem(KEY, JSON.stringify(o)); } catch (x) {}
  // Closing a long section above can push the tapped one off the top of the screen.
  if (d.open && tapped === d) { tapped = null; if (d.getBoundingClientRect().top < 0) d.scrollIntoView({ block: 'start' }); }
}, true);

// ---- the Main Menu button ----
function link(href, name) { return '<li><a href="' + esc(HOME + href) + '">' + esc(name) + '</a></li>'; }
function panel() {
  var T = window.ACCT && ACCT.teacher(), me = window.ACCT && ACCT.id();
  return '<ul>' + link('', 'Start page') + link('live/', 'Live clinic') + (me ? link('my.html', 'My strengths and progress') : '') + '</ul>' +
    (window.MENU || []).map(function (g) { return '<details name="navgroup"><summary>' + esc(g.group) + '</summary><ul>' + g.items.map(function (x) { return link(x.href || '#go=' + x.set, x.name); }).join('') + '</ul></details>'; }).join('') +
    (T ? '<details name="navgroup"><summary>Teacher tools</summary><ul>' + tools().map(function (t) { return link(t[0], t[1]); }).join('') + '</ul></details>' : '');
}
// The teacher pages, also listed on the start page (tracker.js).
function tools() {
  return [['board.html', 'Student progress'], ['assignments.html', 'Classes and assignments'], ['board.html#missed', 'Most missed questions']]
    .concat(ACCT.admin() ? [['assignments.html#addteacher', 'Manage teachers']] : [], [['teachers.html', 'Teacher tutorial']]);
}
var bar = document.querySelector('.bar'), old = bar && bar.querySelector('a[href="../"],a[href="./"]'), wrap, btn, box;
function show(on) { if (on) box.innerHTML = panel(); box.hidden = !on; btn.setAttribute('aria-expanded', on); }
if (bar) {
  wrap = document.createElement('span'); wrap.className = 'navw';
  wrap.innerHTML = '<button type="button" class="navb" aria-expanded="false" aria-controls="navp">Main Menu</button><nav class="navp" id="navp" aria-label="Main Menu" hidden></nav>';
  btn = wrap.firstChild; box = wrap.lastChild;
  if (old) old.replaceWith(wrap); else { var ic = bar.querySelector('.acctw'); bar.insertBefore(wrap, ic ? ic.nextSibling : bar.firstChild); }
  document.addEventListener('click', function (e) {
    if (e.target === btn) show(box.hidden); else if (!box.hidden && (!wrap.contains(e.target) || e.target.closest('a'))) show(false);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !box.hidden) { show(false); btn.focus(); } });
}

var css = document.createElement('style');
css.textContent = '.fold{border:2px solid var(--line,#b9b9be);border-radius:10px;background:var(--bg,#fff)}.fold>summary{display:flex;align-items:center;gap:14px;min-height:60px;padding:10px 16px 10px 14px;border-radius:8px;cursor:pointer;list-style:none}.fold>summary::-webkit-details-marker{display:none}.fold>summary:hover{background:var(--soft,#ececee)}' +
  '.fold>summary::after{content:"";flex:none;width:10px;height:10px;margin:-6px 4px 0 auto;border:solid currentColor;border-width:0 3px 3px 0;transform:rotate(45deg)}.fold[open]>summary::after{margin-top:6px;transform:rotate(225deg)}' +
  '.foldt h2{margin:0;font-size:19px;line-height:1.25}.foldt>span{display:block;font-size:14px;line-height:1.35}.foldb{padding:6px 14px 14px}.foldi{flex:none;width:44px;height:44px;padding:9px;border-radius:10px;background:var(--red,#a3161d);fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}' +
  '.folds,.games.folds{display:grid;grid-template-columns:minmax(0,1fr);gap:12px}' +
  // One activity under its own name: the picture at the left, what it is and the Start button at the right.
  '.games.folds .game{display:grid;grid-template:none/minmax(0,210px) minmax(0,1fr);gap:10px 20px;align-items:center;border:0;padding:0}.games.folds .game>svg{grid-row:span 2}.games.folds .game>button{justify-self:start}@media(max-width:560px){.games.folds .game{grid-template-columns:minmax(0,1fr)}.games.folds .game>svg{grid-row:auto}.games.folds .game>button{justify-self:stretch}}' +
  '.bar .navw{position:relative;display:inline-block;margin:-7px 0}.bar .navb{box-sizing:border-box;min-height:38px;padding:6px 14px;border:2px solid #fff;border-radius:6px;background:transparent;color:#fff;font:600 16px/1.3 Archivo,Arial,sans-serif;cursor:pointer}.bar .navb:hover,.bar .navb[aria-expanded=true]{background:#fff;color:#17171a}.bar .navb:focus-visible{outline:3px solid #8fc1ff;outline-offset:2px}' +
  '.bar .navb::after{content:"";display:inline-block;width:7px;height:7px;margin:0 2px 3px 10px;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg)}.bar .navb[aria-expanded=true]::after{margin-bottom:-1px;transform:rotate(225deg)}' +
  '.bar .navp{position:absolute;top:calc(100% + 10px);left:0;z-index:60;box-sizing:border-box;width:300px;max-width:calc(100vw - 32px);max-height:calc(100vh - 80px);overflow-y:auto;padding:8px;border:2px solid #b9b9be;border-radius:10px;background:#fff;color:#17171a;color-scheme:light;font-size:16px;font-weight:400;line-height:1.3;box-shadow:0 8px 24px rgba(0,0,0,.25)}.bar .navp[hidden]{display:none}' +
  '.bar .navp ul{list-style:none;margin:0;padding:0}.bar .navp li{margin:0}.bar .navp a{display:flex;align-items:center;min-height:44px;box-sizing:border-box;margin:0;padding:6px 12px;border-radius:6px;color:#17171a;text-decoration:none}.bar .navp>ul a,.bar .navp summary{font-weight:700}.bar .navp details ul{margin:0 0 6px 12px;border-left:2px solid #b9b9be;padding-left:4px}' +
  '.bar .navp details{border-top:1px solid #dcdde0}.bar .navp summary{display:flex;align-items:center;min-height:44px;padding:6px 12px;border-radius:6px;cursor:pointer;list-style:none}.bar .navp summary::-webkit-details-marker{display:none}.bar .navp summary::after{content:"";width:7px;height:7px;margin:-4px 4px 0 auto;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg)}.bar .navp details[open] summary::after{margin-top:4px;transform:rotate(225deg)}' +
  '.bar .navp a:hover,.bar .navp summary:hover{background:#ececee}.bar .navp :focus-visible{outline:3px solid #1d5fa8;outline-offset:-3px}' +
  // During a shift the start page's bar has Save and exit, which keeps the work, so the menu steps aside.
  'body:has(#vStart[hidden]) .bar .navw{display:none}@media(max-width:560px){.bar .navw{position:static}.bar{position:relative;row-gap:12px}.bar .navp{left:16px;right:16px;top:calc(100% + 6px);width:auto}}@media print{.bar .navw{display:none}}';
document.head.appendChild(css);
window.NAV = { fold: fold, reveal: reveal, tools: tools };
})();
