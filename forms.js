// Shared by every page: draws each Google Form live and sends answers to it.
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// ===== Built-in forms (repair request + rental application) =====
// Each form is drawn live from its Google Form through the "form reader" web app
// in the Repair log's Apps Script. Edit the Google Form and this page follows on
// its own (within about 5 minutes). Answers go to the real Google Form.
const FORM_READER_URL = "https://script.google.com/macros/s/AKfycbxBjLxoFuxEwaQCDsztIIReANT9X0FBW-5e8TJhe-2RY30JfNoodoFC_g8VT0zO-nwC/exec";
const SITE_FORMS = {
  repair: { url: "https://docs.google.com/forms/d/e/1FAIpQLSexdAoUL87HmuHnAQLa_MY4wdikNYXkweq0xq58SJeI2FsKRw/viewform", form: "rform", done: "r-done", again: "r-again", fallback: "r-fallback", send: "Send repair request", open: "Open the repair request form" },
  apply:  { url: "https://docs.google.com/forms/d/e/1FAIpQLSdXxxXEvBpAoYFLr5hSfMYtsKD84LVtKFoUu-jRlH8TUhjKww/viewform", form: "aform", done: "a-done", again: "a-again", fallback: "a-fallback", send: "Submit application", open: "Open the rental application" },
  waitlist: { url: "https://docs.google.com/forms/d/e/1FAIpQLSeUmwHIujqVANiadwlSGnOuy2JQCRL2CrpXqttEdt2ePRnFGA/viewform", form: "wform", done: "w-done", again: "w-again", fallback: "w-fallback", send: "Join the waitlist", open: "Open the waitlist form", onRender: () => pickHome() },
  showing: { url: "https://docs.google.com/forms/d/e/1FAIpQLSelo2VLUGBna-oeIN_6FkPS--luIqaDPJjtfdDHh8JS4fkFSw/viewform", form: "sform", done: "s-done", again: "s-again", fallback: "s-fallback", send: "Book this time", open: "Open the showing form", closed: "No times are open right now. Please check back in a day or two, or reply to your invite email and we'll find a time with you.", onRender: () => fillApp() }
};
const REPAIR_FORM_URL = SITE_FORMS.repair.url;
function mountForm(key) {
  const cfg = SITE_FORMS[key], rf = document.getElementById(cfg.form), done = document.getElementById(cfg.done);
  document.getElementById(cfg.fallback).href = cfg.url;
  let spec = null;
  const fallback = msg => { rf.innerHTML = `<p>${esc(msg)}</p><a class="btn solid" href="${esc(cfg.url)}" target="_blank" rel="noopener">${esc(cfg.open)}</a>`; };
  const inputType = t => /mail/i.test(t) ? 'email' : /phone/i.test(t) && !/&|and/i.test(t) ? 'tel' : 'text';
  const auto = t => /full name|your name|^name/i.test(t) ? 'name' : /mail/i.test(t) ? 'email' : /phone/i.test(t) && !/&|and/i.test(t) ? 'tel' : /current address/i.test(t) ? 'street-address' : 'off';
  const field = (q, i) => {
    const id = key[0] + 'q' + i, star = q.required ? ' <span class="req" aria-hidden="true">*</span>' : '';
    const help = q.help ? `<p class="help" id="${id}-h">${esc(q.help)}</p>` : '';
    const desc = q.help ? ` aria-describedby="${id}-h"` : '';
    const req = q.required ? ' required aria-required="true"' : '';
    if (q.type === 'section') return `<h3>${esc(q.title)}</h3>${help}`;
    if (q.type === 'text') return `<div class="q" data-i="${i}"><label class="t" for="${id}">${esc(q.title)}${star}</label>${help}<input id="${id}" type="${inputType(q.title)}"${desc}${req} autocomplete="${auto(q.title)}"><span class="err" hidden></span></div>`;
    if (q.type === 'date') return `<div class="q" data-i="${i}"><label class="t" for="${id}">${esc(q.title)}${star}</label>${help}<input id="${id}" type="date"${desc}${req}><span class="err" hidden></span></div>`;
    if (q.type === 'paragraph') return `<div class="q" data-i="${i}"><label class="t" for="${id}">${esc(q.title)}${star}</label>${help}<textarea id="${id}"${desc}${req}></textarea><span class="err" hidden></span></div>`;
    if (q.type === 'select') return `<div class="q" data-i="${i}"><label class="t" for="${id}">${esc(q.title)}${star}</label>${help}<select id="${id}"${desc}><option value="">Choose…</option>${q.choices.map(c=>`<option>${esc(c)}</option>`).join('')}</select><span class="err" hidden></span></div>`;
    if (q.type === 'radio' || q.type === 'checkbox') {
      const opts = q.choices.map((c, j) => `<label><input type="${q.type}" name="${id}" id="${id}-${j}" value="${esc(c)}"> ${esc(c)}</label>`).join('');
      const other = q.other ? `<label><input type="${q.type}" name="${id}" id="${id}-o" value="__other_option__"> Other</label>` : '';
      const otherBox = q.other ? `<input type="text" class="other" id="${id}-ot" aria-label="${esc(q.title)}: other" placeholder="Other (type here)">` : '';
      return `<fieldset class="q" data-i="${i}"><legend>${esc(q.title)}${star}</legend>${help}<div class="chips">${opts}${other}</div>${otherBox}<span class="err" hidden></span></fieldset>`;
    }
    return '';
  };
  const render = s => {
    spec = s;
    if (!s || s.error || !s.items) return fallback("Tap below to open the form.");
    if (!s.accepting) return cfg.closed ? (rf.innerHTML = `<p>${esc(cfg.closed)}</p>`) : fallback("This form isn't taking responses right now. Please call or text us.");
    if (s.items.some(q => q.type === 'unsupported')) return fallback("Tap below to open the form.");
    rf.innerHTML = s.items.map(field).join('') + `<div><button class="btn solid" type="submit">${esc(cfg.send)}</button> <span class="note msg" role="status"></span></div>`;
    rf.querySelectorAll('.other').forEach(o => o.addEventListener('input', () => { const box = o.closest('.q').querySelector('input[value="__other_option__"]'); if (o.value && box && !box.checked) box.checked = true; }));
    if (cfg.onRender) cfg.onRender(rf);
  };
  const answers = () => {
    const p = new URLSearchParams(), problems = [];
    spec.items.forEach((q, i) => {
      if (!q.entry) return;
      const el = rf.querySelector(`[data-i="${i}"]`), err = el.querySelector('.err'), key2 = 'entry.' + q.entry;
      let vals = [];
      if (['text', 'paragraph', 'select', 'date'].includes(q.type)) { const v = el.querySelector('input,textarea,select').value.trim(); if (v) vals = [v]; }
      else {
        el.querySelectorAll('input:checked').forEach(b => vals.push(b.value));
        const ot = el.querySelector('.other');
        if (vals.includes('__other_option__')) { if (ot && ot.value.trim()) p.append(key2 + '.other_option_response', ot.value.trim()); else vals = vals.filter(v => v !== '__other_option__'); }
      }
      let msg = '';
      if (q.required && !vals.length) msg = 'Please answer this one.';
      else if (vals.length && q.type === 'text' && /mail/i.test(q.title) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(vals[0])) msg = 'That email doesn\'t look right.';
      el.classList.toggle('bad', !!msg); err.hidden = !msg; err.textContent = msg;
      if (!err.id) err.id = el.querySelector('input,textarea,select').id.replace(/-\d+$/, '') + '-err';
      el.querySelectorAll('input,textarea,select').forEach(c => {
        const d = (c.getAttribute('aria-describedby') || '').split(' ').filter(x => x && x !== err.id);
        if (msg) { c.setAttribute('aria-invalid', 'true'); d.push(err.id); } else c.removeAttribute('aria-invalid');
        if (d.length) c.setAttribute('aria-describedby', d.join(' ')); else c.removeAttribute('aria-describedby');
      });
      if (msg) problems.push(el);
      if (q.type === 'date' && vals.length) { const [y, m, d] = vals[0].split('-'); p.append(key2 + '_year', y); p.append(key2 + '_month', String(+m)); p.append(key2 + '_day', String(+d)); }
      else vals.forEach(v => p.append(key2, v));
    });
    if (spec.pages > 1) p.append('pageHistory', Array.from({ length: spec.pages }, (_, n) => n).join(','));
    return { p, problems };
  };
  rf.addEventListener('submit', async e => {
    e.preventDefault();
    if (!spec || !spec.items) return;
    const { p, problems } = answers();
    const msg = rf.querySelector('.msg'), btn = rf.querySelector('button[type=submit]');
    if (problems.length) { msg.textContent = 'A few answers are missing.'; problems[0].scrollIntoView({ block: 'center' }); (problems[0].querySelector('input,textarea,select') || problems[0]).focus({ preventScroll: true }); return; }
    btn.disabled = true; msg.textContent = 'Sending…';
    try {
      await fetch(spec.action, { method: 'POST', mode: 'no-cors', body: p });
      rf.hidden = true; done.hidden = false; done.focus();
    } catch (err) {
      msg.textContent = "Couldn't send. Check your connection, or use the Google Forms link below.";
    } finally { btn.disabled = false; }
  });
  document.getElementById(cfg.again).addEventListener('click', () => { render(spec); rf.hidden = false; done.hidden = true; });
  // Show the copy saved on this device in the last day right away (not for showing times, which change often),
  // then swap in the fresh copy if it changed and the visitor hasn't started typing.
  const store = 'form_' + key, sig = s => JSON.stringify(s && s.items) + (s && s.accepting);
  let typed = false; rf.addEventListener('input', () => { typed = true; });
  let saved = null;
  if (key !== 'showing') { try { saved = JSON.parse(localStorage.getItem(store)); } catch (e) {} }
  if (saved && !(Date.now() - (saved.savedAt || 0) < 86400000)) saved = null;   // only trust a copy from the last day
  if (saved && saved.items) render(saved);
  const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 20000);
  fetch(FORM_READER_URL + '?form=' + key, { signal: ctl.signal }).then(r => r.json()).then(s => {
      if (s && s.items && !s.error) { try { localStorage.setItem(store, JSON.stringify(Object.assign({}, s, { savedAt: Date.now() }))); } catch (e) {} }
      if (!saved || (!typed && s && s.items && sig(s) !== sig(saved))) render(s);
    })
    .catch(() => { if (!saved) fallback("Tap below to open the form."); })
    .finally(() => clearTimeout(timer));
}
// The waitlist page pre-ticks the home passed as ?home=...
let wlHome = new URLSearchParams(location.search).get('home');
function pickHome(){ if (!wlHome) return; document.querySelectorAll('#wform input[type=checkbox]').forEach(b => { if (b.value === wlHome) b.checked = true; }); }
// The showing page fills in the Application ID passed as ?app=... (from the invite email)
const showApp = new URLSearchParams(location.search).get('app');
function fillApp(){ if (!showApp) return; const q = [...document.querySelectorAll('#sform .q')].find(el => /application id/i.test(el.textContent)); const inp = q && q.querySelector('input'); if (inp) inp.value = showApp; }
