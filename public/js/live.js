/* Live demos: real design markup in a shadow root, scaled to fit, played while visible. */
(function () {
  var RM = matchMedia('(prefers-reduced-motion:reduce)').matches, E = 'cubic-bezier(.22,1,.36,1)', all = [], held = RM;
  var st = document.createElement('style'); st.textContent = '@font-face{font-family:\'Schibsted Grotesk\';font-weight:400 900;font-style:normal;font-display:swap;src:url(xp/f/schibsted-grotesk-400.woff2) format(\'woff2\')}@font-face{font-family:\'IBM Plex Mono\';font-weight:600;font-style:normal;font-display:swap;src:url(xp/f/ibm-plex-mono-600.woff2) format(\'woff2\')}@font-face{font-family:\'Bricolage Grotesque\';font-weight:200 800;font-style:normal;font-display:swap;src:url(xp/f/bricolage-grotesque-200.woff2) format(\'woff2\')}@font-face{font-family:\'Figtree\';font-weight:300 900;font-style:normal;font-display:swap;src:url(xp/f/figtree-300.woff2) format(\'woff2\')}@font-face{font-family:\'Libre Franklin\';font-weight:100 900;font-style:normal;font-display:swap;src:url(xp/f/libre-franklin-100.woff2) format(\'woff2\')}@font-face{font-family:\'Source Serif 4\';font-weight:200 900;font-style:normal;font-display:swap;src:url(xp/f/source-serif-4-200.woff2) format(\'woff2\')}@font-face{font-family:\'Libre Baskerville\';font-weight:400;font-style:normal;font-display:swap;src:url(xp/f/libre-baskerville-400.woff2) format(\'woff2\')}@font-face{font-family:\'Libre Baskerville\';font-weight:400;font-style:italic;font-display:swap;src:url(xp/f/libre-baskerville-400i.woff2) format(\'woff2\')}@font-face{font-family:\'Newsreader\';font-weight:200 800;font-style:normal;font-display:swap;src:url(xp/f/newsreader-200.woff2) format(\'woff2\')}@font-face{font-family:\'Poppins\';font-weight:300;font-style:normal;font-display:swap;src:url(xp/f/poppins-300.woff2) format(\'woff2\')}@font-face{font-family:\'Engraving CC\';font-weight:400 900;font-style:normal;font-display:swap;src:url(xp/f/engraving-cc-400.woff2) format(\'woff2\')}@font-face{font-family:\'Cormorant SC\';font-weight:600;font-style:normal;font-display:swap;src:url(xp/f/cormorant-sc-600.woff2) format(\'woff2\')}@font-face{font-family:\'Pretendard\';font-weight:400;font-style:normal;font-display:swap;src:url(xp/f/pretendard-400.woff2) format(\'woff2\')}@font-face{font-family:\'Pretendard\';font-weight:500;font-style:normal;font-display:swap;src:url(xp/f/pretendard-500.woff2) format(\'woff2\')}@font-face{font-family:\'Pretendard\';font-weight:600;font-style:normal;font-display:swap;src:url(xp/f/pretendard-600.woff2) format(\'woff2\')}'; document.head.appendChild(st);
  function off(e) { if (e) e.style.display = 'none'; } function on(e) { if (e) e.style.display = 'contents'; }
  function money(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, ','); }

  function Demo(host, d, css, key) {
    var me = this, sh = host.shadowRoot || host.attachShadow({ mode: 'open' });
    me.key = key; me.host = host; me.run = 0; me.vis = false; me.took = false; me.hov = false;
    me.render = function () {
      sh.innerHTML = '<style>:host{display:block;position:relative;overflow:hidden;contain:content}#r{position:absolute;left:0;top:0;transform-origin:0 0;overflow:hidden;color:#111;text-align:left}#tap{position:absolute;z-index:9;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:rgba(23,71,214,.28);box-shadow:inset 0 0 0 2px rgba(23,71,214,.7);opacity:0;pointer-events:none}' + css + '</style><div id="r">' + d.html + '</div><div id="tap"></div>';
      me.r = sh.getElementById('r'); me.r.style.width = d.w + 'px'; me.r.style.height = d.h + 'px'; me.fit();
      me.r.querySelectorAll('input,button').forEach(function (e) { e.tabIndex = -1; }); if (B[key]) B[key].call(me);
    };
    me.fit = function () { me.k = host.clientWidth / d.w; if (me.r) me.r.style.transform = 'scale(' + me.k + ')'; };
    me.q = function (s) { return me.r.querySelector(s); }; me.a = function (s) { return [].slice.call(me.r.querySelectorAll(s)); };
    me.txt = function (s, t) { return me.a(s).filter(function (e) { return e.textContent.trim().indexOf(t) === 0; })[0]; };
    me.wait = function (ms) { var id = me.run; return new Promise(function (ok, no) { var left = ms, last = performance.now(); (function f() { if (id !== me.run) return no('stop'); var n = performance.now(); if (!me.hov) left -= n - last; last = n; left <= 0 ? ok() : setTimeout(f, Math.min(60, Math.max(10, left))); })(); }); };
    me.tap = function (e) {
      var a = e.getBoundingClientRect(), b = host.getBoundingClientRect(), t = sh.getElementById('tap'); t.style.left = a.left - b.left + a.width / 2 + 'px'; t.style.top = a.top - b.top + a.height / 2 + 'px';
      t.animate([{ opacity: 0, transform: 'scale(1.5)' }, { opacity: 1, transform: 'scale(1)', offset: .4 }, { opacity: 1, transform: 'scale(.72)', offset: .6 }, { opacity: 0, transform: 'scale(1.2)' }], { duration: 900, easing: 'ease-out' });
      return me.wait(480).then(function () { e.click(); return me.wait(260); });
    };
    me.type = async function (i, s) { i.value = ''; for (var k = 1; k <= s.length; k++) { i.value = s.slice(0, k); i.dispatchEvent(new Event('input', { bubbles: true })); await me.wait(75); } };
    me.count = async function (e, a, b, ms, f) { for (var k = 0; k <= 24; k++) { e.textContent = f(Math.round(a + (b - a) * (1 - Math.pow(1 - k / 24, 3)))); await me.wait(ms / 24); } };
    me.start = async function () {
      if (me.on || held || me.took || !me.vis || !P[key]) return; me.on = true; me.run++;
      try { for (;;) { await P[key].call(me); await me.wait(200); } } catch (x) { if (x !== 'stop') throw x; }
    };
    me.stop = function () { me.on = false; me.run++; var v = me.r && me.q('video'); if (v) v.pause(); };
    me.sync = function () { if (me.vis) { var v = me.q('video'); if (v && !held) { v.muted = true; v.play().catch(function () {}); } me.start(); } else me.stop(); };
    me.render();
    host.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') me.hov = true; }); host.addEventListener('pointerleave', function () { me.hov = false; });
    host.addEventListener('pointerdown', function () { if (T[key]) { me.took = true; me.stop(); } });
  }

  /* ---------- behaviour: what works when you use it ---------- */
  function form(me, only) {
    var s = { from: '', to: '', email: '', spain: false }, inp = me.a('.cell input'), F = inp[0], G = inp[1], mail = me.q('input[type=email]'), det = me.q('[data-if=showDetails]'), ns = me.q('[data-if=notSent]'), se = me.q('[data-if=isSent]'), pin = me.q('.sign strong'), err = me.q('[role=alert]'), go = me.q('.go'), seg = me.a('.seg button'), opt = me.a('.opt');
    go.disabled = false; me.q('form').noValidate = true; off(det); off(se); me.a('datalist').forEach(function (e) { e.remove(); }); F.removeAttribute('list'); G.removeAttribute('list');
    me.a('input').forEach(function (i) { i.removeAttribute('value'); i.autocomplete = 'off'; });
    function up() { if (pin) pin.textContent = G.value.trim() || 'Your city'; if (!only) { F.value.trim().length > 1 && G.value.trim().length > 1 ? on(det) : off(det); } err.textContent = ''; }
    F.addEventListener('input', up); G.addEventListener('input', up);
    me.q('.swap').addEventListener('click', function () { var t = F.value; F.value = G.value; G.value = t; up(); });
    seg.forEach(function (b, i) { b.addEventListener('click', function () { seg.forEach(function (c, k) { c.style.background = k === i ? '#111' : 'transparent'; c.style.color = k === i ? '#fff' : '#444'; }); }); });
    function pick(i) { opt.forEach(function (o, k) { o.style.borderColor = k === i ? '#E60000' : '#DDD'; o.style.background = k === i ? '#FFF5F5' : '#fff'; o.querySelector('input').checked = k === i; }); }
    opt.forEach(function (o, i) { o.addEventListener('click', function (e) { e.preventDefault(); pick(i); }); }); pick(0);
    me.q('form').addEventListener('submit', function (e) {
      e.preventDefault(); var a = F.value.trim().length > 1, b = G.value.trim().length > 1;
      if (!a || !b) { err.textContent = !a && !b ? 'Enter a pickup city and a delivery city.' : !a ? 'Enter the city where we pick up.' : 'Enter the city where we deliver.'; return; }
      if (!/^\S+@\S+\.\S+$/.test(mail.value)) { err.textContent = 'Enter an email like name@company.com.'; return; }
      go.textContent = 'Sending your request'; setTimeout(function () { var p = se.querySelectorAll('p'); p[0].textContent = F.value.trim() + ' to ' + G.value.trim() + ', request sent'; p[1].querySelector('strong').textContent = mail.value; off(ns); on(se); }, 1200);
    });
    var again = se.querySelector('button'); again.addEventListener('click', function () { F.value = G.value = mail.value = ''; go.textContent = 'Request a Quote'; pick(0); up(); on(ns); off(se); });
    me.F = F; me.G = G; me.mail = mail; me.go = go; me.again = again; me.opt = opt;
  }
  function asm(me, svg, ms) { svg.classList.remove('asm'); void svg.getBoundingClientRect(); var i = 0; svg.querySelectorAll('path').forEach(function (p) { p.style.setProperty('--i', p.getAttribute('fill') === 'none' ? 0 : i++); }); svg.style.setProperty('--s', ms / i + 'ms'); svg.classList.add('asm'); }
  function leads(me) {
    me.q('.plate img').animate([{ transform: 'scale(1.14)' }, { transform: 'scale(1)' }], { duration: 5200, easing: 'ease-out' });
    me.a('.lead').forEach(function (l, i) { var o = { duration: 900, delay: 500 + i * 420, easing: E, fill: 'backwards' }; l.querySelector('.d').animate([{ transform: 'translateY(-5px) scaleX(0)' }, { transform: 'translateY(-5px)' }], o); l.querySelector('.v').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 1000 + i * 420, fill: 'backwards' }); });
  }
  function lines(me) {
    me.a('h1 .ln').forEach(function (l, i) { l.animate([{ opacity: 0, transform: 'translateY(34px)' }, { opacity: 1, transform: 'none' }], { duration: 1100, delay: 200 + i * 520, easing: E, fill: 'backwards' }); });
    me.q('img').animate([{ transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 9000, easing: 'ease-out' });
  }
  var T = { 'destia-0': 1, 'destia-1': 1, 'destia-2': 1, 'destia-3': 1, 'latent-2': 1, 'sport-0': 1, 'sport-1': 1, 'sport-2': 1, 'wisdom-3': 1 };
  var B = {
    'latent-0': function () { var me = this, s = me.a('svg').filter(function (e) { return e.querySelectorAll('path').length > 50; })[0]; me.s = s; s.addEventListener('click', function () { asm(me, s, 2600); }); },
    'latent-1': function () { var me = this; me.s = me.a('.ph2 svg'); me.s.forEach(function (s, i) { s.addEventListener('click', function () { asm(me, s, i ? 3400 : 2200); }); }); },
    'latent-2': function () {
      var b = this.a('.seg button'), L = this.q('[data-if=isLine]'), S = this.q('[data-if=some]'), F = this.a('[data-if=isFull]');
      function set(d) { b.forEach(function (e, i) { e.style.background = i === d ? '#17141F' : '#fff'; e.style.color = i === d ? '#fff' : '#17141F'; e.setAttribute('aria-pressed', i === d); }); d === 0 ? on(L) : off(L); d > 0 ? on(S) : off(S); F.forEach(d === 2 ? on : off); }
      b.forEach(function (e, i) { e.tabIndex = 0; e.addEventListener('click', function () { set(i); }); }); set(2); this.b = b;
    },
    'destia-0': function () { form(this, true); }, 'destia-1': function () { form(this); },
    'destia-2': function () {
      var me = this, b = me.a('.seg button'), P = me.a('.v4 > div:first-child > p, .v4 p'), E1 = me.q('.mapw [data-if=inEurope]'), S1 = me.q('.mapw [data-if=inSpain]');
      function set(sp) {
        b.forEach(function (e, i) { var o = (i === 0) === sp; e.style.background = o ? '#111' : 'transparent'; e.style.color = o ? '#fff' : '#444'; }); sp ? (on(S1), off(E1)) : (on(E1), off(S1));
        P[0].textContent = sp ? 'Domestic transport across Spain' : 'International transport throughout Europe'; P[1].textContent = sp ? 'Example route: Madrid to Valencia' : 'Example route: Madrid to Lyon';
        var l = (sp ? S1 : E1).querySelector('path[d^="M188 615"]'), n = l.getTotalLength(); l.animate([{ strokeDasharray: n + ' ' + n, strokeDashoffset: n }, { strokeDasharray: n + ' ' + n, strokeDashoffset: 0 }], { duration: 1100, easing: E });
      }
      b.forEach(function (e, i) { e.tabIndex = 0; e.addEventListener('click', function () { set(i === 0); }); }); set(false); this.b = b;
    },
    'destia-3': function () {
      var me = this, t = me.q('.rw img'), li = me.a('.proc li'), R = me.r; t.style.transition = 'top .9s ' + E; li.forEach(function (l) { l.style.transition = 'opacity .5s'; });
      me.go = function (p) { t.style.top = p * 100 + '%'; var y = p * me.r.offsetHeight; li.forEach(function (l) { var a = (l.getBoundingClientRect().top - R.getBoundingClientRect().top) / me.k; l.style.opacity = y + 40 > a ? 1 : .28; }); };
      R.addEventListener('pointermove', function (e) { if (me.hov || me.took) { me.go(Math.max(.05, Math.min(.95, (e.clientY - R.getBoundingClientRect().top) / R.getBoundingClientRect().height))); } });
    },
    'destia-4': function () { var me = this, t = me.q('.stage img'); t.addEventListener('click', function () { t.animate([{ transform: 'none' }, { transform: 'translateX(1500px)', offset: .5 }, { transform: 'translateX(-1500px)', offset: .5001 }, { transform: 'none' }], { duration: 3200, easing: 'ease-in-out' }); }); me.t = t; },
    'safariland-1': function () { var me = this, f = me.q('figure > div'); me.drop = function () { f.animate([{ opacity: 0, transform: 'translateY(-70px) rotate(7deg)' }, { opacity: 1, transform: 'rotate(-1.5deg)', offset: .7 }, { opacity: 1, transform: 'none' }], { duration: 1100, easing: E }); me.a('figure span').forEach(function (s, i) { s.animate([{ opacity: 0, scale: .3 }, { opacity: 1, scale: 1 }], { duration: 420, delay: 1000 + i * 140, easing: E, fill: 'backwards' }); }); }; f.addEventListener('click', me.drop); },
    'safariland-2': function () { var me = this; me.r.addEventListener('click', function () { leads(me); }); }, 'safariland-3': function () { var me = this; me.r.addEventListener('click', function () { leads(me); }); },
    'wisdom-0': function () {
      var h = this.q('h1'), me = this; var sp = h.querySelector('span'), t = h.firstChild.textContent.trim().split('\n'); h.textContent = '';
      t.forEach(function (x) { var s = document.createElement('span'); s.className = 'ln'; s.style.display = 'block'; s.textContent = x; h.append(s); }); sp.className = 'ln'; sp.style.display = 'block'; h.append(sp); h.style.whiteSpace = 'normal'; me.r.addEventListener('click', function () { lines(me); });
    },
    'wisdom-1': function () {
      var me = this, box = me.txt('h2', 'Where would').parentElement.parentElement.nextElementSibling; me.c = [].slice.call(box.children); me.c.forEach(function (c) { c.dataset.c = 1; }); me.box = box;
      me.pick = function (k) { box.classList.toggle('pk', k >= 0); me.c.forEach(function (c, i) { c.classList.toggle('on', i === k); }); }; me.c.forEach(function (c, i) { c.addEventListener('pointerenter', function () { me.pick(i); }); }); box.addEventListener('pointerleave', function () { me.pick(-1); });
    },
    'wisdom-3': function () {
      var me = this, b = me.q('[role=img]'); b.parentElement.style.perspective = '1100px'; b.style.transition = 'transform .5s ' + E; me.b = b;
      me.r.addEventListener('pointermove', function (e) { var a = me.r.getBoundingClientRect(); b.style.transform = 'rotateY(' + ((e.clientX - a.left) / a.width - .3) * 46 + 'deg) rotateX(' + (.5 - (e.clientY - a.top) / a.height) * 18 + 'deg)'; });
    },
    'sport-0': function () { this.sc = this.q('.scr'); },
    'sport-1': function () {
      var me = this, b = me.q('.btn.or'), g = me.a('h2').filter(function (h) { return /going/.test(h.textContent); })[0].nextElementSibling, av = g.children[0], tx = g.children[1], inn = false, was = tx.innerHTML;
      b.style.transition = 'background-color .3s,color .3s'; b.tabIndex = 0;
      b.addEventListener('click', function () {
        inn = !inn; if (inn) { var s = av.lastElementChild.cloneNode(true); s.querySelector('img').src = 'xp/a/a03b6e.webp'; s.className = 'me'; av.append(s); s.animate([{ transform: 'scale(0)', marginLeft: '-32px' }, { transform: 'scale(1.18)', offset: .7 }, { transform: 'none' }], { duration: 480, easing: E }); tx.innerHTML = was.replace('6 going', '7 going').replace('2 spots left', '1 spot left'); b.textContent = 'You\u2019re in'; b.style.background = '#1E7A4A'; b.style.color = '#fff'; }
        else { me.a('.me').forEach(function (e) { e.remove(); }); tx.innerHTML = was; b.textContent = 'Join and pay'; b.style.background = ''; b.style.color = ''; }
      }); me.b = b;
    },
    'sport-2': function () {
      var me = this, b = me.q('.btn.or'), box = b.parentElement, card = box.parentElement, bars = [].slice.call(card.querySelector('[aria-label*="booked"] > span').children), left = card.querySelector('.s12.w5'), chf = card.querySelector('.s14.t2.num'), bk = me.a('b.num')[0].firstChild, fill = me.a('.s12.t2')[0], n = 0, p = box.querySelector('p'), lab = b.innerHTML, pt = p.innerHTML, busy = false; b.tabIndex = 0;
      function set(k) { n = k; bars.forEach(function (e, i) { e.style.transition = 'background-color .3s'; e.style.background = i < 6 + k ? 'var(--ink)' : '#DEDCD7'; }); left.textContent = k === 2 ? 'Full' : 2 - k + ' left'; left.style.color = k === 2 ? 'var(--green)' : 'var(--orink)'; chf.textContent = 'CHF ' + (150 + 25 * k) + ' booked'; bk.textContent = 19 + k + ' '; fill.textContent = 8 - k + ' left to fill'; }
      me.reset = function () { set(0); b.innerHTML = lab; p.innerHTML = pt; busy = false; b.style.opacity = 1; };
      b.addEventListener('click', function () { if (n === 2) return me.reset(); if (busy) return; busy = true; b.textContent = 'Offered'; b.style.opacity = .6; setTimeout(function () { set(1); }, 900); setTimeout(function () { set(2); p.innerHTML = '<span class="w5">Both spots</span> are taken'; }, 1900); }); me.b = b;
    },
    'sport-3': function () {
      var me = this, bars = me.a('span').filter(function (s) { return s.style.width === '28px' && s.style.height; }), tot = me.a('b.num')[0]; me.grow = function () { bars.forEach(function (b, i) { b.style.transformOrigin = '50% 100%'; b.animate([{ transform: 'scaleY(0)' }, { transform: 'none' }], { duration: 800, delay: i * 110, easing: E, fill: 'backwards' }); }); }; me.tot = tot; me.r.addEventListener('click', me.grow);
    },
    'sport-4': function () { var me = this, d = me.a('span').filter(function (s) { return s.style.width === '44px' && s.style.height === '48px'; }); me.pop = function () { d.forEach(function (e, i) { e.animate([{ opacity: 0, transform: 'translateY(14px) scale(.8)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 200 + i * 260, easing: E, fill: 'backwards' }); }); var g = me.txt('span.row', 'Court 2 is free'); if (g) g.animate([{ opacity: 0, transform: 'translateX(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: 2100, easing: E, fill: 'backwards' }); }; me.r.addEventListener('click', me.pop); },
    'sport-5': function () { var me = this; me.pop = function () { me.a('.s15').forEach(function (e, i) { e.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: 200 + (i % 3) * 420 + (i > 2 ? 1300 : 0), easing: E, fill: 'backwards' }); }); }; }
  };

  /* ---------- autoplay: the same controls, pressed for you ---------- */
  var P = {
    'latent-0': async function () { asm(this, this.s, 2600); await this.wait(8000); },
    'latent-1': async function () { asm(this, this.s[0], 2200); asm(this, this.s[1], 3400); await this.wait(8500); },
    'latent-2': async function () { await this.wait(1800); for (var i = 0; i < 3; i++) { await this.tap(this.b[i]); await this.wait(2200); } },
    'latent-3': async function () { var t = this.a('.t'); await this.wait(500); for (var i = 0; i < t.length; i++) { t[i].classList.add('hov'); await this.wait(1000); t[i].classList.remove('hov'); } },
    'destia-0': async function () { var c = ['Lyon', 'Paris', 'Milan', 'Munich']; for (var i = 0; i < 4; i++) { await this.type(this.G, c[i]); await this.wait(1900); } },
    'destia-1': async function () { await this.wait(700); await this.type(this.F, 'Madrid'); await this.wait(350); await this.type(this.G, 'Lyon'); await this.wait(700); await this.tap(this.opt[1]); await this.wait(400); await this.type(this.mail, 'ana@example.com'); await this.wait(500); await this.tap(this.go); await this.wait(4200); await this.tap(this.again); await this.wait(600); },
    'destia-2': async function () { await this.wait(2400); await this.tap(this.b[0]); await this.wait(2600); await this.tap(this.b[1]); },
    'destia-3': async function () { var s = [.16, .4, .54, .69, .84]; for (var i = 0; i < 5; i++) { this.go(s[i]); await this.wait(1300); } await this.wait(1200); },
    'destia-4': async function () { var d = this.a('dd'), me = this; me.t.animate([{ transform: 'translateX(-1400px)' }, { transform: 'none' }], { duration: 2200, easing: 'cubic-bezier(.16,1,.3,1)' }); me.a('figcaption span').forEach(function (s, i) { s.style.transformOrigin = i ? '0 50%' : '100% 50%'; s.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 900, delay: 1700, easing: E, fill: 'backwards' }); }); await me.count(d[0], 0, 5500, 1500, function (n) { return money(n) + ' kg'; }); await me.count(d[1], 0, 15, 600, String); await me.wait(5200); },
    'safariland-1': async function () { this.drop(); await this.wait(7500); },
    'safariland-2': async function () { leads(this); await this.wait(8000); }, 'safariland-3': async function () { await this.wait(700); leads(this); await this.wait(7300); },
    'wisdom-0': async function () { lines(this); await this.wait(11000); },
    'wisdom-1': async function () { for (var i = 0; i < this.c.length; i++) { this.pick(i); await this.wait(1500); } this.pick(-1); await this.wait(1200); },
    'wisdom-2': async function () { var r = this.a('.row'); for (var i = 0; i < r.length; i++) { r[i].classList.add('on'); await this.wait(1200); r[i].classList.remove('on'); } await this.wait(400); },
    'wisdom-3': async function () { this.b.style.transition = 'transform 2.2s cubic-bezier(.45,.05,.55,.95)'; this.b.style.transform = 'rotateY(-24deg) rotateX(4deg)'; await this.wait(2300); this.b.style.transform = 'rotateY(16deg) rotateX(-2deg)'; await this.wait(2300); this.b.style.transition = 'transform .5s ' + E; },
    'sport-0': async function () { var s = this.sc, m = s.scrollHeight - s.clientHeight, y = [0, 390, 700, m]; for (var i = 0; i < 4; i++) { s.scrollTo({ top: y[i], behavior: 'smooth' }); await this.wait(i ? 2300 : 2600); } },
    'sport-1': async function () { await this.wait(1500); await this.tap(this.b); await this.wait(3200); this.b.click(); await this.wait(900); },
    'sport-2': async function () { await this.wait(1900); await this.tap(this.b); await this.wait(4600); this.reset(); await this.wait(700); },
    'sport-3': async function () { this.grow(); await this.count(this.tot, 0, 320, 1100, function (n) { return Math.floor(n / 60) + ' h ' + n % 60 + ' min'; }); await this.wait(5500); },
    'sport-4': async function () { this.pop(); await this.wait(7000); }, 'sport-5': async function () { this.pop(); await this.wait(8000); }
  };

  var root = document.getElementById('xr'), io = new IntersectionObserver(function (es) { es.forEach(function (e) { var d = e.target.__d; if (!d) return; d.vis = e.isIntersecting; d.sync(); }); }, { root: root, threshold: .3 });
  var ro = new ResizeObserver(function (es) { es.forEach(function (e) { if (e.target.__d) e.target.__d.fit(); }); });
  function mount(art) {
    var p = art.dataset.p; if (art.__m) return; art.__m = 1;
    function go() { var X = window.XPD[p]; art.querySelectorAll('[data-live]').forEach(function (h) { var i = +h.dataset.live, d = h.__d = new Demo(h, X.d[i], X.css, p + '-' + i); all.push(d); io.observe(h); ro.observe(h); }); }
    if (window.XPD && XPD[p]) return go(); var s = document.createElement('script'); s.src = 'xp/' + p + '.js'; s.onload = go; s.onerror = function () { art.__m = 0; }; document.head.appendChild(s);
  }
  window.XPL = { mount: mount, hold: function (h) { held = h; all.forEach(function (d) { h ? d.stop() : (d.took = false, d.vis && d.sync()); }); }, stop: function () { all.forEach(function (d) { d.stop(); d.vis = false; }); }, wake: function (art) { art.querySelectorAll('[data-live]').forEach(function (h) { if (h.__d) { h.__d.took = false; io.unobserve(h); io.observe(h); } }); }, held: function () { return held; } };
})();
