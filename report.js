// "Report a problem" button for every page except the clinic day page, which has its own with task details.
// Add it to a page with one line, before the page's other scripts so it can note their errors:
//   <script src="../report.js"></script>
// The report opens Mr. E's Google Form with the student, page, screen and script errors filled in.
// Test: report.test.js (it fails if a page forgets the line above).
(function () {
'use strict';
var FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSda7LuIptl_kL883btDJBU596jbqXIC5J7D9Jwebjl76609ug/viewform?usp=pp_url';
var HOME = new URL('.', document.currentScript.src).pathname, errs = [];
function err(m) { errs.push(String(m || 'error').slice(0, 150)); if (errs.length > 6) errs.shift(); }
addEventListener('error', function (e) { if (e.message) err(e.message + ' @' + String(e.filename || '').split('/').pop() + ':' + (e.lineno || '')); });
addEventListener('unhandledrejection', function (e) { err(e.reason && e.reason.message || e.reason); });

function name() {
  try { if (window.ACCT) return ACCT.name() || ''; } catch (e) {}
  try { var u = firebase.auth().currentUser; if (u && u.displayName) return u.displayName; } catch (e) {}
  try { return JSON.parse(localStorage.getItem('clinicday1_user')).name || ''; } catch (e) { return ''; }
}
function page() { return document.title.split(/ [·-] /)[0] + ' (' + (location.pathname.replace(HOME, '') || 'index.html') + ')'; }
// The headings that say which activity or question is open.
function screen() {
  return [].filter.call(document.querySelectorAll('h1, h2[data-f]'), function (h) { return h.getClientRects().length; })
    .slice(0, 3).map(function (h) { return h.textContent.trim().slice(0, 120); }).join(' > ') || '-';
}
function where() { return 'Page: ' + page() + ' | Screen: ' + screen() + ' | Window: ' + innerWidth + 'x' + innerHeight + ' | ' + (errs.length ? 'script errors: ' + errs.join(' ; ') : 'no script errors'); }

function build() {
  // A shadow root keeps the page's styles and the button's styles apart.
  var host = document.createElement('div'); host.id = 'report'; document.body.appendChild(host);
  var r = host.attachShadow({ mode: 'open' });
  r.innerHTML = '<style>' +
    ':host{all:initial}*{box-sizing:border-box}[hidden]{display:none!important}@media print{:host{display:none!important}}' +
    'button,textarea,div{font:16px/1.4 Archivo,Arial,sans-serif;color:var(--ink,#17171a)}' +
    'button{font-weight:600;min-height:44px;padding:9px 16px;border:2px solid var(--line,#b9b9be);background:var(--bg,#fff);border-radius:6px;cursor:pointer}' +
    'button:focus-visible,textarea:focus-visible{outline:3px solid #1d5fa8;outline-offset:2px}' +
    '#open{position:fixed;right:10px;bottom:10px;z-index:7;font-size:14px;padding:6px 11px;opacity:.9}' +
    '#send{background:#a3161d;border-color:#a3161d;color:#fff}' +
    '#box{position:fixed;z-index:60;right:10px;bottom:10px;width:min(430px,calc(100vw - 20px));max-height:calc(100vh - 20px);overflow:auto;background:var(--bg,#fff);border:2px solid var(--ink,#17171a);border-radius:10px;padding:14px 16px}' +
    'h2{margin:0 0 6px;font-size:19px}h2:focus{outline:none}p{margin:0 0 8px;font-size:14px}label{font-size:14px}' +
    'textarea{display:block;width:100%;min-height:86px;padding:7px 8px;border:2px solid var(--line,#b9b9be);border-radius:7px;background:var(--bg,#fff)}' +
    '.row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}</style>' +
    '<button type="button" id="open">Report a problem</button>' +
    '<div id="box" role="dialog" aria-labelledby="t" hidden><h2 id="t" tabindex="-1">Report a problem</h2><p>Say what you were doing and what went wrong. The page you are on is added for you.</p>' +
    '<label for="x">What went wrong</label><textarea id="x" maxlength="1500" placeholder="The Next button did nothing after I picked an answer."></textarea>' +
    '<div class="row"><button type="button" id="send">Send report</button><button type="button" id="copy">Copy it instead</button><button type="button" id="close">Close</button></div><p id="msg" role="status" style="margin:8px 0 0"></p></div>';
  var $ = function (id) { return r.getElementById(id); };
  function show(on) { $('box').hidden = !on; $('open').hidden = on; $('msg').textContent = ''; (on ? $('t') : $('open')).focus({ preventScroll: true }); }
  $('open').onclick = function () { show(true); };
  $('close').onclick = function () { show(false); };
  $('send').onclick = function () {
    window.open(FORM + '&entry.1449324794=' + encodeURIComponent(name()) + '&entry.1907294216=' + encodeURIComponent($('x').value.trim() || '(not described)') + '&entry.1163963976=' + encodeURIComponent(where()), '_blank');
    $('msg').textContent = 'The form opens in a new tab. Press Submit there.';
  };
  $('copy').onclick = function () {
    var t = 'What went wrong: ' + ($('x').value.trim() || '(not described)') + '\n\nStudent: ' + (name() || 'not signed in') + '\n' + where().split(' | ').join('\n') + '\nReported: ' + new Date().toLocaleString();
    var no = function () { $('msg').textContent = 'Copying is blocked here. Use Send report.'; };
    try { navigator.clipboard.writeText(t).then(function () { $('msg').textContent = 'Copied.'; }, no); } catch (e) { no(); }
  };
  // Typing a report must not press the page's own shortcut keys.
  ['keydown', 'keyup', 'keypress'].forEach(function (n) { $('box').addEventListener(n, function (e) { e.stopPropagation(); if (n === 'keydown' && e.key === 'Escape') show(false); }); });
  // Room at the end of the page so the button never covers the last line. Not on paper.
  var s = document.createElement('style'); s.textContent = '@media screen{body::after{content:"";display:block;height:64px}}'; document.head.appendChild(s);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
