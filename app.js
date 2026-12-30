/* ==========================================================================
   Finch Developer Software — Central Hub
   Vanilla JS, zero external dependencies.
   ========================================================================== */
(function () {
  'use strict';

  var VERSION = '1.1.0';
  var RELEASE_BASE = 'https://github.com/finch-devsoft/finch-code/releases/download/v' + VERSION;
  var RELEASE_PAGE = 'https://github.com/finch-devsoft/finch-code/releases/tag/v' + VERSION;
  var RAW_BASE = 'https://raw.githubusercontent.com/finch-devsoft/finch-code/main';
  var PRODUCTS = (window.FINCH_PRODUCTS || []).slice();
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function bySlug(slug) {
    for (var i = 0; i < PRODUCTS.length; i++) if (PRODUCTS[i].slug === slug) return PRODUCTS[i];
    return PRODUCTS[0] || null;
  }

  /* ---------- Toast ---------- */
  function toast(msg) {
    var wrap = $('#toast-wrap');
    if (!wrap) return;
    var el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(function () {
      el.classList.add('out');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 300);
    }, 3200);
  }

  function copyText(text) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      return ok;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return fallback(); });
    }
    return Promise.resolve(fallback());
  }

  /* ---------- Theme ---------- */
  function currentTheme() { return document.documentElement.getAttribute('data-theme') || 'dark'; }
  var SUN_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  var MOON_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>';
  function syncThemeIcons() {
    var isDark = currentTheme() === 'dark';
    $$('[data-toggle-theme]').forEach(function (b) { b.innerHTML = isDark ? SUN_SVG : MOON_SVG; });
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isDark ? '#0a0d13' : '#f7f8fb');
  }
  function toggleTheme() {
    var next = currentTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('finch-site-theme', next); } catch (e) {}
    syncThemeIcons();
  }
  syncThemeIcons();

  /* ---------- OS detection ---------- */
  function detectPlatform() {
    var ua = navigator.userAgent || '';
    var plat = navigator.platform || '';
    var s = (ua + ' ' + plat).toLowerCase();
    var arch = (/aarch64|arm64/.test(s)) ? 'arm64' : 'x64';
    if (/mac|iphone|ipad|ipod/.test(s)) return { os: 'mac', arch: arch === 'arm64' ? 'arm64' : 'arm64', label: 'macOS', archLabel: 'Apple Silicon' };
    if (/win/.test(s)) return { os: 'win', arch: /arm/.test(s) ? 'arm64' : 'x64', label: 'Windows', archLabel: arch === 'arm64' ? 'ARM64' : 'x64' };
    return { os: 'linux', arch: arch, label: 'Linux', archLabel: arch === 'arm64' ? 'ARM64' : 'x64' };
  }
  var DETECTED = detectPlatform();
  var heroOsName = $('#hero-os-name');
  if (heroOsName) heroOsName.textContent = DETECTED.label;
  var kbdHint = $('#kbd-hint');
  if (kbdHint && !/Mac/.test(navigator.platform || navigator.userAgent || '')) kbdHint.textContent = 'Ctrl K';

  /* ---------- Announcement banner ---------- */
  (function initAnnounce() {
    var banner = $('#announce-banner');
    var closeBtn = $('#announce-close');
    if (!banner) return;
    try { if (sessionStorage.getItem('finch-announce-dismissed') === '1') banner.classList.add('dismissed'); } catch (e) {}
    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        banner.classList.add('dismissed');
        try { sessionStorage.setItem('finch-announce-dismissed', '1'); } catch (e) {}
      });
    }
  })();

  /* ---------- Header, scroll progress, mobile drawer ---------- */
  (function initHeader() {
    var header = $('#site-header');
    var progress = $('#scroll-progress');
    function onScroll() {
      var y = window.scrollY || window.pageYOffset || 0;
      if (header) header.classList.toggle('scrolled', y > 8);
      if (progress) {
        var h = document.documentElement.scrollHeight - window.innerHeight;
        progress.style.width = (h > 0 ? Math.min(100, (y / h) * 100) : 0) + '%';
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    var toggle = $('#mobile-toggle');
    var drawer = $('#mobile-drawer');
    var menuSvg = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
    var closeSvg = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
    function closeDrawer() {
      if (!drawer || !toggle) return;
      drawer.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.innerHTML = menuSvg;
      document.body.classList.remove('no-scroll');
    }
    if (toggle && drawer) {
      toggle.addEventListener('click', function () {
        var open = drawer.classList.toggle('open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        toggle.innerHTML = open ? closeSvg : menuSvg;
        document.body.classList.toggle('no-scroll', open);
      });
      $$('a, button', drawer).forEach(function (el) {
        if (el.closest('[data-mobile-group] > button')) return;
        el.addEventListener('click', function () { closeDrawer(); });
      });
    }
    $$('[data-mobile-group] > button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var g = btn.parentElement;
        var exp = g.classList.toggle('expanded');
        btn.setAttribute('aria-expanded', exp ? 'true' : 'false');
        var span = btn.querySelector('span');
        if (span) span.textContent = exp ? '−' : '+';
      });
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 1180 && drawer && drawer.classList.contains('open')) closeDrawer();
    });
  })();

  /* ---------- Mega menus ---------- */
  (function initMega() {
    var items = $$('[data-nav-item]');
    function closeAll(except) {
      items.forEach(function (it) {
        if (it === except) return;
        it.classList.remove('open');
        var b = it.querySelector('[data-mega-toggle]');
        if (b) b.setAttribute('aria-expanded', 'false');
      });
    }
    items.forEach(function (it) {
      var btn = it.querySelector('[data-mega-toggle]');
      var timer = null;
      function open() {
        clearTimeout(timer);
        closeAll(it);
        it.classList.add('open');
        if (btn) btn.setAttribute('aria-expanded', 'true');
      }
      function scheduleClose() {
        clearTimeout(timer);
        timer = setTimeout(function () {
          it.classList.remove('open');
          if (btn) btn.setAttribute('aria-expanded', 'false');
        }, 160);
      }
      it.addEventListener('mouseenter', open);
      it.addEventListener('mouseleave', scheduleClose);
      if (btn) {
        btn.addEventListener('click', function (e) {
          e.stopPropagation();
          if (it.classList.contains('open')) {
            it.classList.remove('open');
            btn.setAttribute('aria-expanded', 'false');
          } else {
            open();
          }
        });
      }
      it.addEventListener('focusout', function (e) {
        if (!it.contains(e.relatedTarget)) {
          it.classList.remove('open');
          if (btn) btn.setAttribute('aria-expanded', 'false');
        }
      });
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.nav-item')) closeAll(null);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeAll(null);
    });

    // Populate mega IDE columns
    var colA = ['finch-code', 'finch-script', 'finch-pyde', 'finch-rustygo', 'finch-webby', 'finch-docker'];
    var colB = ['finch-cmonster', 'finch-cup-of-java', 'finch-database', 'finch-shell', 'finch-php', 'finch-etcetera'];
    function renderCol(ids) {
      return ids.map(function (slug) {
        var p = bySlug(slug);
        if (!p) return '';
        var tag = p.tagline.length > 38 ? p.tagline.slice(0, 36) + '…' : p.tagline;
        return '<li><div class="mega-link" style="padding:4px 6px">' +
          '<a href="/#ide-' + esc(slug) + '" style="display:flex;align-items:center;gap:10px;flex:1;min-width:0;padding:3px 4px">' +
            '<img src="/assets/ides/' + esc(slug) + '/icon-128.png" alt="" width="30" height="30">' +
            '<span class="mega-link-text"><strong>' + esc(p.shortName === 'Finch Code' ? 'Finch Code — ALL' : p.name) +
              (p.bigApp ? ' <span class="pill pill-accent" style="font-size:0.58rem;padding:0 6px">Flagship</span>' : '') +
            '</strong><span>' + esc(tag) + '</span></span>' +
          '</a>' +
          '<button class="mega-ide-dl" type="button" data-download-slug="' + esc(slug) + '" aria-label="Download ' + esc(p.name) + '" title="Download ' + esc(p.name) + '" style="opacity:1">' +
            '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>' +
          '</button>' +
        '</div></li>';
      }).join('');
    }
    var a = $('#mega-ides-a'), b = $('#mega-ides-b');
    if (a) a.innerHTML = renderCol(colA);
    if (b) b.innerHTML = renderCol(colB);

    var mIdeList = $('#mobile-ide-list');
    if (mIdeList) {
      mIdeList.innerHTML = PRODUCTS.map(function (p) {
        return '<a href="/#ide-' + esc(p.slug) + '"><img src="/assets/ides/' + esc(p.slug) + '/icon-128.png" alt="">' + esc(p.name) + '</a>';
      }).join('');
    }
  })();

  /* ---------- Reveal animations & counters ---------- */
  (function initReveals() {
    var els = $$('.reveal');
    if (reducedMotion || !('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('in'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
        });
      }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
      els.forEach(function (el) { io.observe(el); });
    }

    var counters = $$('[data-count]');
    counters.forEach(function (el) {
      var target = parseInt(el.getAttribute('data-count'), 10) || 0;
      if (reducedMotion || !('IntersectionObserver' in window)) { el.textContent = String(target); return; }
      var cio = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          cio.unobserve(el);
          var start = performance.now();
          function tick(now) {
            var t = Math.min(1, (now - start) / 900);
            var eased = 1 - Math.pow(1 - t, 3);
            el.textContent = String(Math.round(target * eased));
            if (t < 1) requestAnimationFrame(tick);
          }
          requestAnimationFrame(tick);
        });
      }, { threshold: 0.4 });
      cio.observe(el);
    });
  })();

  /* ---------- WebGL Hero Shader (dependency-free) ---------- */
  (function initWebGL() {
    var canvas = $('#hero-webgl');
    if (!canvas) return;
    var gl = null;
    try {
      var attrs = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: false };
      gl = canvas.getContext('webgl', attrs) || canvas.getContext('experimental-webgl', attrs);
    } catch (e) { gl = null; }
    if (!gl) return; // fallback gradient stays visible

    var vsSrc = [
      'attribute vec2 a_pos;',
      'void main(){ gl_Position = vec4(a_pos, 0.0, 1.0); }'
    ].join('\n');

    var fsSrc = [
      'precision mediump float;',
      'uniform vec2 u_res;',
      'uniform float u_time;',
      'uniform vec2 u_mouse;',
      'uniform float u_light;',
      'mat2 rot(float a){ float s=sin(a), c=cos(a); return mat2(c,-s,s,c); }',
      'float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }',
      'float noise(vec2 p){',
      '  vec2 i = floor(p); vec2 f = fract(p);',
      '  f = f*f*(3.0-2.0*f);',
      '  float a = hash(i), b = hash(i+vec2(1.0,0.0)), c = hash(i+vec2(0.0,1.0)), d = hash(i+vec2(1.0,1.0));',
      '  return mix(mix(a,b,f.x), mix(c,d,f.x), f.y);',
      '}',
      'float fbm(vec2 p){',
      '  float v = 0.0; float a = 0.5;',
      '  for(int i=0;i<5;i++){ v += a*noise(p); p = rot(0.52)*p*2.03 + vec2(1.7, 9.2); a *= 0.5; }',
      '  return v;',
      '}',
      'void main(){',
      '  vec2 uv = gl_FragCoord.xy / u_res.xy;',
      '  vec2 p = uv - 0.5;',
      '  p.x *= u_res.x / max(u_res.y, 1.0);',
      '  float t = u_time * 0.055;',
      '  vec2 m = (u_mouse - 0.5) * 0.45;',
      '  vec2 q = vec2(fbm(p*1.35 + vec2(t, -t*0.7) + m), fbm(p*1.35 + vec2(5.2, 1.3) - t*0.8));',
      '  vec2 r = vec2(fbm(p*1.8 + 2.6*q + vec2(1.7,9.2) + t*0.5), fbm(p*1.8 + 2.2*q + vec2(8.3,2.8) - t*0.4));',
      '  float f = fbm(p*1.6 + 2.4*r + m*0.5);',
      '  float band1 = smoothstep(0.32, 0.78, f);',
      '  float band2 = smoothstep(0.42, 0.85, length(r) * 0.85);',
      '  float band3 = smoothstep(0.3, 0.8, q.x);',
      '  vec3 orange = vec3(1.0, 0.52, 0.16);',
      '  vec3 coral  = vec3(1.0, 0.28, 0.40);',
      '  vec3 violet = vec3(0.45, 0.34, 0.98);',
      '  vec3 cyan   = vec3(0.10, 0.68, 0.85);',
      '  vec3 darkBg = vec3(0.039, 0.051, 0.075);',
      '  vec3 lightBg = vec3(0.969, 0.973, 0.984);',
      '  vec3 bloom = orange * band1 * 0.62 + coral * band2 * 0.46 + violet * band3 * 0.42 + cyan * (1.0 - band1) * band3 * 0.16;',
      '  vec2 glowPos1 = vec2(0.85 + m.x*0.5, 0.62 + m.y*0.4);',
      '  vec2 glowPos2 = vec2(0.12 + m.x*0.3, 0.85 + m.y*0.3);',
      '  float radial1 = exp(-3.2 * length((uv - glowPos1) * vec2(1.4, 1.0)) );',
      '  float radial2 = exp(-3.8 * length((uv - glowPos2) * vec2(1.2, 1.0)) );',
      '  bloom += orange * radial1 * 0.35 + violet * radial2 * 0.32;',
      '  float leftShade = smoothstep(0.05, 0.62, uv.x);',
      '  float topShade = smoothstep(1.0, 0.72, uv.y);',
      '  float bottomFade = smoothstep(0.0, 0.28, uv.y);',
      '  float intensity = (0.28 + 0.72 * leftShade) * (0.45 + 0.55 * topShade) * bottomFade;',
      '  vec3 darkCol = darkBg + bloom * intensity * 0.52;',
      '  vec3 lightCol = lightBg - (vec3(1.0) - (orange*0.5 + coral*0.3 + violet*0.4)) * bloom * intensity * 0.16;',
      '  lightCol = mix(lightBg, lightCol, 0.85);',
      '  vec3 col = mix(darkCol, lightCol, u_light);',
      '  gl_FragColor = vec4(col, 1.0);',
      '}'
    ].join('\n');

    function compile(type, src) {
      var sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    }

    var vs = compile(gl.VERTEX_SHADER, vsSrc);
    var fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return;
    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;

    gl.useProgram(prog);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var aPos = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    var uRes = gl.getUniformLocation(prog, 'u_res');
    var uTime = gl.getUniformLocation(prog, 'u_time');
    var uMouse = gl.getUniformLocation(prog, 'u_mouse');
    var uLight = gl.getUniformLocation(prog, 'u_light');

    var mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
    var visible = true;
    var raf = null;
    var startTime = performance.now();

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.35);
      var w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      var h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    }

    function draw(now) {
      raf = null;
      resize();
      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, reducedMotion ? 12.0 : (now - startTime) / 1000);
      gl.uniform2f(uMouse, mouse.x, mouse.y);
      gl.uniform1f(uLight, currentTheme() === 'light' ? 1.0 : 0.0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!reducedMotion && visible && !document.hidden) raf = requestAnimationFrame(draw);
    }

    function kick() { if (!raf) raf = requestAnimationFrame(draw); }

    window.addEventListener('pointermove', function (e) {
      mouse.tx = e.clientX / Math.max(1, window.innerWidth);
      mouse.ty = 1 - (e.clientY / Math.max(1, window.innerHeight));
    }, { passive: true });

    window.addEventListener('resize', kick, { passive: true });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) kick(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { visible = en.isIntersecting; if (visible) kick(); });
      }, { threshold: 0.01 }).observe(canvas);
    }
    document.addEventListener('click', function (e) {
      if (e.target.closest('[data-toggle-theme]')) setTimeout(kick, 30);
    });
    canvas.addEventListener('webglcontextlost', function (e) {
      e.preventDefault();
      if (raf) cancelAnimationFrame(raf);
      raf = null;
      canvas.style.display = 'none';
    });
    kick();
  })();

  /* ---------- Hero interactive mockup + subtle tilt ---------- */
  (function initMockup() {
    var select = $('#mock-ide-select');
    var fileList = $('#mock-file-list');
    var codeEl = $('#mock-code');
    var tabName = $('#mock-tab-name');
    var langTag = $('#mock-lang-tag');
    var winTitle = $('#mock-window-title');
    var banner = $('#mock-ai-banner');
    var bannerMsg = $('#mock-ai-msg');
    var bannerBtn = $('#mock-ai-btn');
    var syncLabel = $('#mock-sync-label');
    if (!select || !fileList || !codeEl) return;

    var FILES = [
      {
        name: 'app.ts', lang: 'TypeScript', match: ['finch-script', 'finch-code'],
        bad: '<span class="ln">1</span><span class="tk-kw">export function</span> <span class="tk-fn">greet</span>(user: string) {\n<span class="ln">2</span>  <span class="tk-kw">const</span> prefix = <span class="tk-str">"Hello"</span>;\n<span class="ln">3</span>  <span class="tk-kw">return</span> prefix + <span class="tk-str">" "</span> + <span class="tk-err">user;</span>\n<span class="ln">4</span>}\n\n<span class="ln">5</span>console.<span class="tk-fn">log</span>(<span class="tk-fn">greet</span>(<span class="tk-str">"Finch"</span>);',
        good: '<span class="ln">1</span><span class="tk-kw">export function</span> <span class="tk-fn">greet</span>(user: string) {\n<span class="ln">2</span>  <span class="tk-kw">const</span> prefix = <span class="tk-str">"Hello"</span>;\n<span class="ln">3</span>  <span class="tk-kw">return</span> prefix + <span class="tk-str">" "</span> + user;\n<span class="ln">4</span>}\n\n<span class="ln">5</span>console.<span class="tk-fn">log</span>(<span class="tk-fn">greet</span>(<span class="tk-str">"Finch"</span>));',
        hasErr: true, errLine: 5, fixMsg: 'Closed the missing parenthesis on line 5.'
      },
      {
        name: 'main.py', lang: 'Python', match: ['finch-pyde', 'finch-code'],
        bad: '<span class="ln">1</span><span class="tk-kw">def</span> <span class="tk-fn">fib</span>(n: int) -> list[int]:\n<span class="ln">2</span>    seq = [<span class="tk-num">0</span>, <span class="tk-num">1</span>]\n<span class="ln">3</span>    <span class="tk-kw">for</span> _ <span class="tk-kw">in</span> <span class="tk-fn">range</span>(<span class="tk-num">2</span>, n):\n<span class="ln">4</span>        seq.<span class="tk-fn">append</span>(seq[-<span class="tk-num">1</span>] + seq[-<span class="tk-num">2</span>]\n<span class="ln">5</span>    <span class="tk-kw">return</span> seq[:n]',
        good: '<span class="ln">1</span><span class="tk-kw">def</span> <span class="tk-fn">fib</span>(n: int) -> list[int]:\n<span class="ln">2</span>    seq = [<span class="tk-num">0</span>, <span class="tk-num">1</span>]\n<span class="ln">3</span>    <span class="tk-kw">for</span> _ <span class="tk-kw">in</span> <span class="tk-fn">range</span>(<span class="tk-num">2</span>, n):\n<span class="ln">4</span>        seq.<span class="tk-fn">append</span>(seq[-<span class="tk-num">1</span>] + seq[-<span class="tk-num">2</span>])\n<span class="ln">5</span>    <span class="tk-kw">return</span> seq[:n]',
        hasErr: true, errLine: 4, fixMsg: 'Added missing closing parenthesis on line 4.'
      },
      {
        name: 'server.rs', lang: 'Rust', match: ['finch-rustygo', 'finch-code'],
        code: '<span class="ln">1</span><span class="tk-kw">use</span> std::collections::HashMap;\n\n<span class="ln">3</span><span class="tk-kw">fn</span> <span class="tk-fn">main</span>() {\n<span class="ln">4</span>    <span class="tk-kw">let mut</span> ports = HashMap::new();\n<span class="ln">5</span>    ports.<span class="tk-fn">insert</span>(<span class="tk-str">"web"</span>, <span class="tk-num">8080</span>);\n<span class="ln">6</span>    <span class="tk-fn">println!</span>(<span class="tk-str">"{:?}"</span>, ports);\n<span class="ln">7</span>}'
      },
      {
        name: 'index.html', lang: 'HTML', match: ['finch-webby', 'finch-code'],
        code: '<span class="ln">1</span>&lt;<span class="tk-kw">section</span> <span class="tk-fn">class</span>=<span class="tk-str">"hero"</span>&gt;\n<span class="ln">2</span>  &lt;<span class="tk-kw">h1</span>&gt;Built with Finch Webby&lt;/<span class="tk-kw">h1</span>&gt;\n<span class="ln">3</span>  &lt;<span class="tk-kw">p</span>&gt;Semantic markup, zero clutter.&lt;/<span class="tk-kw">p</span>&gt;\n<span class="ln">4</span>&lt;/<span class="tk-kw">section</span>&gt;'
      },
      {
        name: 'main.go', lang: 'Go', match: ['finch-rustygo', 'finch-code'],
        code: '<span class="ln">1</span><span class="tk-kw">package</span> main\n\n<span class="ln">3</span><span class="tk-kw">import</span> <span class="tk-str">"fmt"</span>\n\n<span class="ln">5</span><span class="tk-kw">func</span> <span class="tk-fn">main</span>() {\n<span class="ln">6</span>    fmt.<span class="tk-fn">Println</span>(<span class="tk-str">"Finch family"</span>)\n<span class="ln">7</span>}'
      },
      {
        name: 'Dockerfile', lang: 'Dockerfile', match: ['finch-docker', 'finch-code'],
        code: '<span class="ln">1</span><span class="tk-kw">FROM</span> node:22-slim\n<span class="ln">2</span><span class="tk-kw">WORKDIR</span> /app\n<span class="ln">3</span><span class="tk-kw">COPY</span> . .\n<span class="ln">4</span><span class="tk-kw">EXPOSE</span> <span class="tk-num">3000</span>\n<span class="ln">5</span><span class="tk-kw">CMD</span> [<span class="tk-str">"node"</span>, <span class="tk-str">"index.js"</span>]'
      }
    ];

    var IDE_META = {
      'finch-code': { label: 'Finch Code IDE', exts: '*' },
      'finch-script': { label: 'Finch Script', exts: ['ts', 'js'] },
      'finch-pyde': { label: 'Finch Pyde', exts: ['py'] },
      'finch-rustygo': { label: 'Finch Rustygo', exts: ['rs', 'go'] },
      'finch-webby': { label: 'Finch Webby', exts: ['html', 'css'] },
      'finch-docker': { label: 'Finch Docker Support IDE', exts: ['dockerfile'] }
    };

    var state = { slug: select.value || 'finch-code', file: 'app.ts', fixed: {} };

    function canEdit(file, slug) {
      var m = IDE_META[slug];
      if (!m || m.exts === '*') return true;
      var ext = file.name.indexOf('.') >= 0 ? file.name.split('.').pop().toLowerCase() : file.name.toLowerCase();
      return m.exts.indexOf(ext) >= 0;
    }

    function matchingSlugFor(file) {
      for (var i = 0; i < file.match.length; i++) if (file.match[i] !== 'finch-code') return file.match[i];
      return 'finch-code';
    }

    function renderFiles() {
      fileList.innerHTML = FILES.map(function (f) {
        var editable = canEdit(f, state.slug);
        return '<button class="mock-file' + (state.file === f.name ? ' active' : '') + '" type="button" data-mock-file="' + esc(f.name) + '">' +
          '<span>' + esc(f.name) + '</span>' + (editable ? '' : '<span class="lock-tag" title="View-only in this IDE">read-only</span>') +
        '</button>';
      }).join('');
      $$('[data-mock-file]', fileList).forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.file = btn.getAttribute('data-mock-file');
          render();
        });
      });
    }

    function render() {
      var file = FILES.filter(function (f) { return f.name === state.file; })[0] || FILES[0];
      var meta = IDE_META[state.slug] || IDE_META['finch-code'];
      var editable = canEdit(file, state.slug);
      var isFixed = !!state.fixed[file.name];

      winTitle.textContent = meta.label + ' — ~/Projects/acme-app';
      tabName.textContent = file.name + (editable && file.hasErr && !isFixed ? ' •' : '');
      langTag.textContent = editable ? ('Editable · Synced · ' + file.lang) : ('View-only · Read-only · ' + file.lang);
      syncLabel.textContent = editable ? 'Live sync ON' : 'Live sync ON · view-only';

      var content = file.code || (isFixed ? file.good : file.bad);
      codeEl.innerHTML = content;
      codeEl.style.opacity = editable ? '1' : '0.88';

      if (!editable) {
        var matchSlug = matchingSlugFor(file);
        var matchProd = bySlug(matchSlug);
        var matchName = matchProd ? matchProd.shortName : 'matching IDE';
        banner.className = 'mock-ai-banner info';
        bannerMsg.textContent = file.name + ' opens view-only in ' + meta.label + ' — shared folder stays synced.';
        bannerBtn.textContent = 'Open in ' + matchName + ' →';
        bannerBtn.setAttribute('data-handoff-slug', matchSlug);
      } else if (file.hasErr && !isFixed) {
        banner.className = 'mock-ai-banner';
        bannerMsg.textContent = 'Finch AI (' + file.lang + ') spotted a syntax error on line ' + file.errLine + '.';
        bannerBtn.textContent = 'Auto Fix';
        bannerBtn.setAttribute('data-handoff-slug', '');
      } else {
        banner.className = 'mock-ai-banner ok';
        bannerMsg.textContent = isFixed ? 'Fixed locally with qwen2.5-coder:0.5b — free & synced to other IDEs.' : 'No syntax errors — editing natively in ' + meta.label + '.';
        bannerBtn.textContent = isFixed ? 'Replay error' : 'Reset demo';
        bannerBtn.setAttribute('data-handoff-slug', '');
      }
      renderFiles();
    }

    select.addEventListener('change', function () {
      state.slug = select.value;
      render();
    });

    if (bannerBtn) {
      bannerBtn.addEventListener('click', function () {
        var handoff = bannerBtn.getAttribute('data-handoff-slug');
        if (handoff) {
          openDownloadModal(handoff);
          return;
        }
        var file = FILES.filter(function (f) { return f.name === state.file; })[0];
        if (!file) return;
        state.fixed[file.name] = !state.fixed[file.name];
        render();
      });
    }

    render();

    // Gentle 3D tilt following cursor
    var hero = $('.hero');
    var mockup = $('#ide-mockup');
    if (hero && mockup && !reducedMotion && window.matchMedia('(pointer: fine)').matches) {
      hero.addEventListener('mousemove', function (e) {
        var r = hero.getBoundingClientRect();
        var nx = (e.clientX - r.left) / r.width - 0.5;
        var ny = (e.clientY - r.top) / r.height - 0.5;
        mockup.style.transform = 'rotateY(' + (-6 + nx * 8).toFixed(2) + 'deg) rotateX(' + (3 - ny * 8).toFixed(2) + 'deg)';
      });
      hero.addEventListener('mouseleave', function () {
        mockup.style.transform = '';
      });
    }
  })();

  /* ---------- Marquee ---------- */
  (function initMarquee() {
    var track = $('#marquee-track');
    if (!track) return;
    function batch() {
      return PRODUCTS.map(function (p) {
        return '<a class="marquee-item" href="/#ide-' + esc(p.slug) + '" data-marquee-slug="' + esc(p.slug) + '">' +
          '<img src="/assets/ides/' + esc(p.slug) + '/icon-128.png" alt="" loading="lazy">' + esc(p.shortName) +
        '</a>';
      }).join('');
    }
    track.innerHTML = batch() + batch();
  })();

  /* ---------- Finch People sample pipeline preview ---------- */
  var PEOPLE = [
    { id: 1, name: 'Maya Chen', role: 'Senior Python Engineer', stack: 'Python · Django', loc: 'Remote · UTC+8', status: 'hired', color: '#6366f1' },
    { id: 2, name: 'Diego Alvarez', role: 'Rust Systems Developer', stack: 'Rust · Go', loc: 'Berlin', status: 'interviewing', color: '#f97316' },
    { id: 3, name: 'Sara Okafor', role: 'Frontend Engineer', stack: 'TypeScript · React', loc: 'London', status: 'offer', color: '#14b8d4' },
    { id: 4, name: 'Liam Novak', role: 'DevOps & Docker Engineer', stack: 'Docker · Bash', loc: 'Prague', status: 'hired', color: '#10b981' },
    { id: 5, name: 'Aisha Rahman', role: 'Data / SQL Engineer', stack: 'PostgreSQL · SQL', loc: 'Remote · UTC+1', status: 'interviewing', color: '#8b5cf6' },
    { id: 6, name: 'Tomás Silva', role: 'C++ Graphics Engineer', stack: 'C++ · CMake', loc: 'Porto', status: 'not_hired', color: '#ec4899' },
    { id: 7, name: 'Emily Park', role: 'Java Backend Developer', stack: 'Java · Spring', loc: 'Toronto', status: 'not_hired', color: '#eab308' }
  ];
  var STATUS_META = {
    interviewing: { label: 'Interviewing', cls: 'st-interviewing' },
    offer: { label: 'Offer sent', cls: 'st-offer' },
    hired: { label: 'Hired', cls: 'st-hired' },
    not_hired: { label: "Not hired", cls: 'st-not_hired' }
  };
  var STATUS_ORDER = ['interviewing', 'offer', 'hired', 'not_hired'];
  var peopleFilter = 'all';
  var peopleQuery = '';

  function initials(name) {
    return name.split(/\s+/).map(function (w) { return w[0]; }).slice(0, 2).join('').toUpperCase();
  }

  function renderPeopleList(listEl, countsPrefix) {
    if (!listEl) return;
    var q = peopleQuery.trim().toLowerCase();
    var filtered = PEOPLE.filter(function (p) {
      var okF = peopleFilter === 'all' || p.status === peopleFilter;
      var okQ = !q || (p.name + ' ' + p.role + ' ' + p.stack + ' ' + p.loc).toLowerCase().indexOf(q) >= 0;
      return okF && okQ;
    });
    listEl.innerHTML = filtered.length ? filtered.map(function (p) {
      var st = STATUS_META[p.status];
      return '<div class="person-row">' +
        '<div class="avatar" style="background:' + esc(p.color) + '">' + esc(initials(p.name)) + '</div>' +
        '<div><div class="person-name">' + esc(p.name) + '</div><div class="person-meta">' + esc(p.role) + ' · ' + esc(p.stack) + ' · ' + esc(p.loc) + '</div></div>' +
        '<button type="button" class="status-btn ' + st.cls + '" data-person-cycle="' + p.id + '" title="Click to move stage">' + st.label + '</button>' +
      '</div>';
    }).join('') : '<div style="text-align:center;padding:28px;color:#8fa0b8;font-size:0.88rem">No people match this filter.</div>';

    $$('[data-person-cycle]', listEl).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = parseInt(btn.getAttribute('data-person-cycle'), 10);
        for (var i = 0; i < PEOPLE.length; i++) {
          if (PEOPLE[i].id === id) {
            var idx = STATUS_ORDER.indexOf(PEOPLE[i].status);
            PEOPLE[i].status = STATUS_ORDER[(idx + 1) % STATUS_ORDER.length];
            toast(PEOPLE[i].name + ' moved to “' + STATUS_META[PEOPLE[i].status].label + '” (sample preview)');
          }
        }
        renderAllPeopleWidgets();
      });
    });
    renderPeopleCounts();
  }

  function renderPeopleCounts() {
    var counts = { hired: 0, offer: 0, interviewing: 0, not_hired: 0 };
    PEOPLE.forEach(function (p) { if (counts[p.status] != null) counts[p.status]++; });
    Object.keys(counts).forEach(function (k) {
      var el = document.getElementById('pc-' + k);
      if (el) el.textContent = String(counts[k]);
    });
    $$('[data-kanban-count]').forEach(function (el) {
      var st = el.getAttribute('data-kanban-count');
      var n = PEOPLE.filter(function (p) { return p.status === st; }).length;
      el.textContent = String(n);
    });
  }

  function renderAllPeopleWidgets() {
    renderPeopleList($('#people-list'));
    renderKanban();
  }

  function renderKanban() {
    var board = $('#kanban-board');
    if (!board) return;
    var stages = ['interviewing', 'offer', 'hired', 'not_hired'];
    board.innerHTML = stages.map(function (st) {
      var list = PEOPLE.filter(function (p) {
        var q = peopleQuery.trim().toLowerCase();
        var okQ = !q || (p.name + ' ' + p.role + ' ' + p.stack).toLowerCase().indexOf(q) >= 0;
        return p.status === st && okQ;
      });
      return '<div class="kanban-col" data-stage="' + st + '">' +
        '<div class="kanban-col-head"><span>' + STATUS_META[st].label + '</span><span class="kanban-count">' + list.length + '</span></div>' +
        list.map(function (p) {
          var moves = STATUS_ORDER.filter(function (s) { return s !== st; }).map(function (target) {
            return '<button type="button" class="kanban-move" data-k-move="' + p.id + '" data-k-to="' + target + '">→ ' + STATUS_META[target].label + '</button>';
          }).join('');
          return '<div class="kanban-card">' +
            '<div class="kanban-card-top">' +
              '<div class="avatar" style="background:' + esc(p.color) + ';width:34px;height:34px;font-size:0.76rem">' + esc(initials(p.name)) + '</div>' +
              '<div><div style="font-weight:700;font-size:0.88rem">' + esc(p.name) + '</div><div style="font-size:0.75rem;color:var(--muted)">' + esc(p.role) + '</div></div>' +
            '</div>' +
            '<div style="font-size:0.75rem;color:var(--muted);margin-bottom:9px">' + esc(p.stack) + ' · ' + esc(p.loc) + '</div>' +
            '<div class="kanban-card-actions">' + moves + '</div>' +
          '</div>';
        }).join('') +
      '</div>';
    }).join('');

    $$('[data-k-move]', board).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = parseInt(btn.getAttribute('data-k-move'), 10);
        var to = btn.getAttribute('data-k-to');
        PEOPLE.forEach(function (p) {
          if (p.id === id) { p.status = to; toast(p.name + ' moved to “' + STATUS_META[to].label + '” (preview)'); }
        });
        renderAllPeopleWidgets();
      });
    });
  }

  (function initPeopleWidgets() {
    if ($('#people-list')) {
      $$('[data-people-filter]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          peopleFilter = btn.getAttribute('data-people-filter');
          $$('[data-people-filter]').forEach(function (b) { b.classList.toggle('active', b === btn); });
          renderPeopleList($('#people-list'));
        });
      });
      var search = $('#people-search');
      if (search) search.addEventListener('input', function () {
        peopleQuery = search.value;
        renderPeopleList($('#people-list'));
      });
      renderPeopleList($('#people-list'));
    }
    if ($('#kanban-board')) {
      renderKanban();
      var kSearch = $('#kanban-search');
      if (kSearch) kSearch.addEventListener('input', function () { peopleQuery = kSearch.value; renderKanban(); });
      var addForm = $('#person-add-form');
      if (addForm) {
        addForm.addEventListener('submit', function (e) {
          e.preventDefault();
          var nameEl = $('#new-person-name'), roleEl = $('#new-person-role'), statusEl = $('#new-person-status'), stackEl = $('#new-person-stack');
          var name = (nameEl.value || '').trim();
          if (!name) { toast('Enter a name first'); return; }
          var colors = ['#6366f1', '#14b8d4', '#f97316', '#10b981', '#ec4899', '#8b5cf6'];
          PEOPLE.push({
            id: Date.now(),
            name: name,
            role: (roleEl.value || '').trim() || 'Developer',
            stack: (stackEl.value || '').trim() || 'Full-stack',
            loc: 'Added locally',
            status: statusEl.value || 'interviewing',
            color: colors[PEOPLE.length % colors.length]
          });
          nameEl.value = ''; roleEl.value = ''; stackEl.value = '';
          renderKanban();
          toast(name + ' added to the sample preview board (not sent to any server)');
        });
      }
    }
  })();

  /* ---------- .ics calendar reminder (client-side generated) ---------- */
  function downloadIcsReminder() {
    var now = new Date();
    var year = now.getMonth() >= 1 ? now.getFullYear() + 1 : now.getFullYear();
    var stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    var dtStart = String(year) + '0101';
    var dtEnd = String(year) + '0102';
    var ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Finch Developer Software//Finch People Launch//EN',
      'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      'UID:finch-people-' + year + '@finchcode.surge.sh',
      'DTSTAMP:' + stamp + 'Z',
      'DTSTART;VALUE=DATE:' + dtStart,
      'DTEND;VALUE=DATE:' + dtEnd,
      'SUMMARY:Finch People — Coming January',
      'DESCRIPTION:Finch People launches in January! Keep track of your developers\\, who you hired\\, who you didn\'t\\, and a bunch more. Details: https://finchcode.surge.sh/finch-people.html',
      'URL:https://finchcode.surge.sh/finch-people.html',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');
    var blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'finch-people-coming-january.ics';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 1000);
    toast('Downloaded January calendar reminder (Jan ' + year + ')');
  }

  /* ---------- Family grid, flagship card, filters ---------- */
  var familyFilter = 'all';
  var familyQuery = '';

  function bigAppNoteHtml(p) {
    if (!p.bigApp) return '';
    return '<div class="big-app-note"><strong>Big app — not ideal for everyone.</strong> Minimum <strong>' + esc(p.minRamGb) + ' GB RAM</strong>. Finch checks total RAM in GB at launch and warns if you’re below 1.5 GB.</div>';
  }

  function renderFamily() {
    var flagSlot = $('#flagship-slot');
    var grid = $('#ide-grid');
    if (!flagSlot || !grid || !PRODUCTS.length) return;

    var flagship = bySlug('finch-code');
    var q = familyQuery.trim().toLowerCase();

    function matchesSearch(p) {
      if (!q) return true;
      var hay = [p.name, p.slug, p.shortName, p.tagline, p.summary, (p.langBadges || []).join(' '), (p.languages || []).join(' ')].join(' ').toLowerCase();
      return hay.indexOf(q) >= 0;
    }

    var showFlag = false;
    if (familyFilter === 'all' || familyFilter === 'flagship') showFlag = matchesSearch(flagship);
    else if (q && matchesSearch(flagship) && familyFilter === 'all') showFlag = true;

    if (showFlag && flagship) {
      flagSlot.innerHTML =
        '<div class="flagship-card" id="ide-finch-code" style="--card-accent:' + esc(flagship.accent) + ';--card-accent2:' + esc(flagship.accent2) + '">' +
          '<div class="flagship-icon-wrap"><img src="/assets/ides/finch-code/icon-256.png" alt="Finch Code IDE icon" width="96" height="96"></div>' +
          '<div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:6px">' +
              '<span class="pill pill-accent">Flagship · ALL Languages</span>' +
              '<span class="pill">Min ' + esc(flagship.minRamGb) + ' GB RAM</span>' +
              '<span class="pill">macOS · Windows · Linux · Pi ARM64</span>' +
            '</div>' +
            '<h3>Finch Code IDE — ALL</h3>' +
            '<p>' + esc(flagship.summary) + ' One editor for JS/TS, Python, Rust, Go, C/C++, Java, SQL, HTML/CSS, Shell, Docker, PHP, and everything else.</p>' +
            '<div class="lang-chips" style="margin-top:12px">' + (flagship.langBadges || []).map(function (l) { return '<span class="lang-chip">' + esc(l) + '</span>'; }).join('') + '</div>' +
          '</div>' +
          '<div class="flagship-actions">' +
            '<button class="btn btn-primary" type="button" data-download-slug="finch-code">Download Flagship</button>' +
            '<a class="btn btn-secondary btn-sm" href="/brandkits/finch-code-brandkit.zip" download>Brand Kit (.zip)</a>' +
          '</div>' +
        '</div>' +
        '<div class="big-app-note" style="margin-top:10px;font-size:0.8rem"><strong>Heads up on the flagship:</strong> Finch Code IDE — ALL is a big app and explicitly not ideal for everyone or low-RAM machines. Minimum <strong>1.5 GB RAM</strong> (focused IDEs below need ~1 GB). It detects your machine’s total RAM in GB on launch and warns you when memory is tight.</div>';
      flagSlot.classList.remove('hidden');
    } else {
      flagSlot.innerHTML = '';
      flagSlot.classList.add('hidden');
    }

    var focused = PRODUCTS.filter(function (p) {
      if (p.slug === 'finch-code') return false;
      if (!matchesSearch(p)) return false;
      if (familyFilter === 'all') return true;
      if (familyFilter === 'flagship') return false;
      return (p.categories || []).indexOf(familyFilter) >= 0;
    });

    grid.innerHTML = focused.map(function (p) {
      return '<article class="ide-card" id="ide-' + esc(p.slug) + '" style="--card-accent:' + esc(p.accent) + ';--card-accent2:' + esc(p.accent2) + '">' +
        '<div class="ide-card-head">' +
          '<img src="/assets/ides/' + esc(p.slug) + '/icon-256.png" alt="' + esc(p.name) + ' icon" width="54" height="54" loading="lazy">' +
          '<div><h3 class="ide-card-title">' + esc(p.name) + '</h3><div class="ide-card-tagline">' + esc(p.tagline) + '</div></div>' +
        '</div>' +
        '<p class="ide-card-summary">' + esc(p.summary) + '</p>' +
        '<div class="lang-chips">' + (p.langBadges || []).slice(0, 5).map(function (l) { return '<span class="lang-chip">' + esc(l) + '</span>'; }).join('') + '</div>' +
        '<div class="ide-meta-row">' +
          '<span class="pill">Min ' + esc(p.minRamGb) + ' GB RAM</span>' +
          '<span class="pill">macOS · Win · Linux</span>' +
        '</div>' +
        '<div class="ide-card-actions">' +
          '<button class="btn btn-primary btn-sm" type="button" data-download-slug="' + esc(p.slug) + '">Download</button>' +
          '<a class="btn btn-ghost btn-sm" href="/brandkits/' + esc(p.slug) + '-brandkit.zip" download title="Download ' + esc(p.name) + ' brand kit">Brand kit</a>' +
        '</div>' +
      '</article>';
    }).join('');

    var totalShown = focused.length + (showFlag ? 1 : 0);
    var countEl = $('#family-count');
    if (countEl) countEl.textContent = 'Showing ' + totalShown + ' of 12 IDEs · Version v' + VERSION + ' · Brand kits and per-OS builds included for every product.';
    var emptyEl = $('#family-empty');
    if (emptyEl) emptyEl.classList.toggle('hidden', totalShown !== 0);
  }

  (function initFamilyControls() {
    if (!$('#ide-grid')) return;
    renderFamily();
    $$('[data-family-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        familyFilter = btn.getAttribute('data-family-filter');
        $$('[data-family-filter]').forEach(function (b) { b.classList.toggle('active', b === btn); });
        renderFamily();
      });
    });
    var s = $('#family-search-input');
    if (s) s.addEventListener('input', function () { familyQuery = s.value; renderFamily(); });

    var bk = $('#brandkit-links');
    if (bk) {
      bk.innerHTML = PRODUCTS.map(function (p) {
        return '<a class="pill" href="/brandkits/' + esc(p.slug) + '-brandkit.zip" download title="' + esc(p.name) + ' brand kit" style="padding:5px 10px;gap:6px">' +
          '<img src="/assets/ides/' + esc(p.slug) + '/icon-128.png" alt="" style="width:18px;height:18px;border-radius:4px">' + esc(p.shortName.replace('Finch ', '')) +
        '</a>';
      }).join('');
    }

    // Deep links & anchor links to #ide-<slug> (reset filters so card is visible, then highlight)
    function jumpInstant(el, center) {
      var root = document.documentElement;
      var prev = root.style.scrollBehavior;
      root.style.scrollBehavior = 'auto';
      var rect = el.getBoundingClientRect();
      var pad = parseFloat(getComputedStyle(root).scrollPaddingTop) || 118;
      var y = window.pageYOffset + rect.top - (center ? Math.max(pad, (window.innerHeight - rect.height) / 2) : pad);
      window.scrollTo(0, Math.max(0, Math.round(y)));
      root.style.scrollBehavior = prev;
    }

    function revealIdeCard(slug, instant) {
      var target = document.getElementById('ide-' + slug);
      if (!target) {
        // reset filters to reveal
        familyFilter = 'all';
        familyQuery = '';
        $$('[data-family-filter]').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-family-filter') === 'all'); });
        var si = $('#family-search-input');
        if (si) si.value = '';
        renderFamily();
        target = document.getElementById('ide-' + slug);
      }
      if (target) {
        setTimeout(function () {
          if (instant || reducedMotion) jumpInstant(target, true);
          else target.scrollIntoView({ behavior: 'smooth', block: 'center' });
          target.classList.remove('flash-highlight');
          void target.offsetWidth;
          target.classList.add('flash-highlight');
        }, instant ? 10 : 60);
      }
    }
    window.revealIdeCard = revealIdeCard;

    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href]');
      if (!a) return;
      var href = a.getAttribute('href') || '';
      var m = href.match(/^(?:\/|)#([a-zA-Z0-9_-]+)$/);
      if (!m) return;
      var id = m[1];
      if (id.indexOf('ide-') === 0 && $('#ide-grid')) {
        e.preventDefault();
        closeMobileDrawerUi();
        try { history.pushState(null, '', '#' + id); } catch (err) {}
        revealIdeCard(id.slice(4));
        return;
      }
      var target = document.getElementById(id);
      if (target) {
        e.preventDefault();
        closeMobileDrawerUi();
        try { history.pushState(null, '', '#' + id); } catch (err) {}
        target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
      }
    });

    function handleInitialHash() {
      if (location.hash && location.hash.indexOf('#ide-') === 0) {
        revealIdeCard(location.hash.slice(5), true);
      } else if (location.hash && location.hash !== '#') {
        var target = null; try { target = document.querySelector(location.hash); } catch (e) {}
        if (target) setTimeout(function () { jumpInstant(target, false); }, 30);
      }
    }
    setTimeout(handleInitialHash, 120);
    window.addEventListener('load', function () {
      if (location.hash && location.hash.indexOf('#ide-') === 0) handleInitialHash();
    });
  })();

  /* ---------- Code tabs & copy buttons ---------- */
  (function initTabsAndCopy() {
    $$('[data-tab-group]').forEach(function (bar) {
      var group = bar.getAttribute('data-tab-group');
      var btns = $$('[data-tab-target]', bar);
      btns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          btns.forEach(function (b) { b.classList.remove('active'); });
          btn.classList.add('active');
          var targetId = btn.getAttribute('data-tab-target');
          btns.forEach(function (b) {
            var p = document.getElementById(b.getAttribute('data-tab-target'));
            if (p) p.classList.toggle('hidden', b.getAttribute('data-tab-target') !== targetId);
          });
        });
      });
      bar.setAttribute('data-group-name', group);
    });

    function bindCopy(el, textFn) {
      el.addEventListener('click', function () {
        var txt = textFn();
        copyText(txt).then(function () {
          var old = el.textContent;
          el.textContent = 'Copied ✓';
          el.classList.add('copied');
          toast('Copied to clipboard');
          setTimeout(function () { el.textContent = old || 'Copy'; el.classList.remove('copied'); }, 1800);
        });
      });
    }

    $$('[data-copy-target]').forEach(function (btn) {
      bindCopy(btn, function () {
        var t = $(btn.getAttribute('data-copy-target'));
        return t ? t.textContent.trim() : '';
      });
    });

    $$('[data-copy-active-tab]').forEach(function (btn) {
      var group = btn.getAttribute('data-copy-active-tab');
      bindCopy(btn, function () {
        var bar = document.querySelector('[data-tab-group="' + group + '"]');
        if (!bar) return '';
        var active = bar.querySelector('.tab-btn.active');
        var panel = active ? document.getElementById(active.getAttribute('data-tab-target')) : null;
        return panel ? panel.textContent.trim() : '';
      });
    });

    // Auto-enhance all .cmd-block elements with a Copy button
    $$('.cmd-block').forEach(function (block) {
      if (block.querySelector('.copy-btn')) return;
      var cmd = block.getAttribute('data-cmd') || block.textContent.trim();
      block.setAttribute('data-cmd', cmd);
      block.innerHTML = '<span class="cmd-text">' + esc(cmd) + '</span>';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'copy-btn';
      btn.textContent = 'Copy';
      block.appendChild(btn);
      bindCopy(btn, function () { return cmd; });
    });
  })();

  /* ---------- FAQ accordion ---------- */
  (function initFaq() {
    $$('.faq-item').forEach(function (item, idx) {
      var q = item.querySelector('.faq-q');
      if (!q) return;
      if (idx === 0) { item.classList.add('open'); q.setAttribute('aria-expanded', 'true'); }
      q.addEventListener('click', function () {
        var open = item.classList.toggle('open');
        q.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });
  })();

  /* ---------- RAM estimator ---------- */
  (function initRamCheck() {
    var sel = $('#req-ram-select');
    var out = $('#req-result');
    if (!sel || !out) return;
    if (navigator.deviceMemory) {
      var m = Number(navigator.deviceMemory);
      if (m <= 1) sel.value = '1';
      else if (m <= 2) sel.value = '2';
      else if (m <= 4) sel.value = '4';
      else if (m <= 8) sel.value = '8';
      else sel.value = '16';
    }
    function update() {
      var ram = parseFloat(sel.value);
      if (ram < 1.5) {
        out.innerHTML = '<strong style="color:#fda4af">Below the 1.5 GB minimum for Finch Code IDE — ALL.</strong> The flagship is a big app and not ideal for everyone — avoid it on this machine. Consider a focused lightweight IDE on a minimal desktop, or upgrade RAM. Finch’s startup RAM check will warn you below 1.5 GB.';
      } else if (ram < 4) {
        out.innerHTML = '<strong style="color:#fcd34d">Focused IDEs recommended (Finch Code IDE — ALL meets the 1.5 GB minimum here, but it is still a big app).</strong> At ' + ram + ' GB total RAM, pick a specialized ~1 GB IDE like <button type="button" class="btn-link" style="font-size:inherit" data-download-slug="finch-pyde">Finch Pyde</button>, <button type="button" class="btn-link" style="font-size:inherit" data-download-slug="finch-script">Finch Script</button>, or <button type="button" class="btn-link" style="font-size:inherit" data-download-slug="finch-webby">Finch Webby</button> for smoother performance alongside Docker and your browser.';
      } else {
        out.innerHTML = '<strong style="color:#6ee7b7">Great news — all 12 IDEs run comfortably here, including Finch Code IDE — ALL.</strong> For heavier workflows running Docker containers and local AI together, 8 GB+ is ideal. ' +
          '<button type="button" class="btn btn-primary btn-xs" style="margin-left:8px" data-download-slug="finch-code">Download Finch Code IDE — ALL</button>';
      }
    }
    sel.addEventListener('change', update);
    update();
  })();

  /* ---------- Download Modal ---------- */
  var dlState = { slug: 'finch-code', os: DETECTED.os };

  function checksumLinksHtml(os) {
    var files = [];
    if (os === 'mac') files = ['sha256sums-mac-arm64.txt', 'sha256sums-mac-x64.txt'];
    else if (os === 'win') files = ['sha256sums-win-x64.txt', 'sha256sums-win-arm64.txt'];
    else files = ['sha256sums-linux-x64.txt', 'sha256sums-linux-arm64.txt'];
    return files.map(function (f) {
      var shortLabel = f.replace('sha256sums-', '').replace('.txt', '');
      return '<a href="' + RELEASE_BASE + '/' + f + '" target="_blank" rel="noopener" style="color:var(--text-2)">SHA-256 ' + esc(shortLabel) + ' ↗</a>';
    }).join('');
  }

  function assetUrl(slug, os, arch, ext) {
    return RELEASE_BASE + '/' + slug + '-' + VERSION + '-' + os + '-' + arch + '.' + ext;
  }

  function dlArchCard(title, sub, primaryLabel, primaryHref, altLinksHtml) {
    return '<div class="dl-arch-card">' +
      '<div class="dl-arch-top"><span class="dl-arch-name">' + esc(title) + '</span><span class="pill">v' + VERSION + '</span></div>' +
      '<div class="dl-arch-meta">' + esc(sub) + '</div>' +
      '<a class="btn btn-primary btn-sm" href="' + esc(primaryHref) + '" target="_blank" rel="noopener" style="margin-top:4px">' + esc(primaryLabel) + '</a>' +
      (altLinksHtml ? '<div class="dl-alt-formats" style="margin:0">' + altLinksHtml + '</div>' : '') +
    '</div>';
  }

  function cmdHtml(cmd) {
    return '<div class="cmd-block" data-cmd="' + esc(cmd) + '" style="margin-bottom:10px"><span class="cmd-text">' + esc(cmd) + '</span><button type="button" class="copy-btn" data-inline-cmd="' + esc(cmd) + '">Copy</button></div>';
  }

  function renderDownloadModal() {
    var body = $('#dl-modal-body');
    var titleEl = $('#dl-modal-title');
    var p = bySlug(dlState.slug) || bySlug('finch-code');
    if (!body || !p) return;
    if (titleEl) titleEl.textContent = 'Download ' + p.name;

    var osTabs = [
      { id: 'mac', label: 'macOS' },
      { id: 'win', label: 'Windows' },
      { id: 'linux', label: 'Linux' },
      { id: 'rpi', label: 'Raspberry Pi' }
    ];

    var html = '<div class="dl-product-head">' +
      '<img src="/assets/ides/' + esc(p.slug) + '/icon-256.png" alt="">' +
      '<div style="flex:1">' +
        '<div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:5px">' +
          '<span class="pill pill-accent">v' + VERSION + '</span>' +
          '<span class="pill">Min ' + esc(p.minRamGb) + ' GB RAM</span>' +
          '<span class="pill">Free local AI included</span>' +
        '</div>' +
        '<div style="font-size:1.15rem;font-weight:700">' + esc(p.name) + '</div>' +
        '<div style="font-size:0.85rem;color:var(--muted)">' + esc(p.tagline) + '</div>' +
      '</div>' +
    '</div>';

    if (p.bigApp) html += '<div class="big-app-note" style="margin-bottom:18px"><strong>Big app — not ideal for everyone.</strong> Minimum <strong>1.5 GB RAM</strong>. The app detects your total RAM in GB on startup and warns below 1.5 GB. Prefer a lighter option? Choose a focused IDE like <button type="button" class="btn-link" style="font-size:inherit" data-dl-switch="finch-pyde">Finch Pyde</button> or <button type="button" class="btn-link" style="font-size:inherit" data-dl-switch="finch-script">Finch Script</button>.</div>';

    html += '<div class="dl-os-tabs" role="tablist" aria-label="Choose operating system">';
    osTabs.forEach(function (t) {
      html += '<button type="button" class="dl-os-tab' + (dlState.os === t.id ? ' active' : '') + '" data-dl-os="' + t.id + '" role="tab" aria-selected="' + (dlState.os === t.id ? 'true' : 'false') + '">' + t.label + '</button>';
    });
    html += '</div>';

    var slug = p.slug;
    var aptPkg = p.aptPackage || slug;

    if (dlState.os === 'mac') {
      html += '<p class="dl-note" style="margin:0 0 14px;color:var(--text-2)"><strong>Requires macOS 12.0 Monterey or newer.</strong> Available for Apple Silicon (arm64) and Intel (x64). Bundled as <code>' + esc(p.productName || p.name) + '.app</code>.</p>';
      html += '<div class="dl-arch-grid">' +
        dlArchCard('Apple Silicon (arm64)', 'M1, M2, M3, M4 and later', 'Download .dmg', assetUrl(slug, 'mac', 'arm64', 'dmg'),
          '<a href="' + assetUrl(slug, 'mac', 'arm64', 'zip') + '" target="_blank" rel="noopener">.zip for arm64</a>') +
        dlArchCard('Intel (x64)', 'Intel-based Macs on macOS 12+', 'Download .dmg', assetUrl(slug, 'mac', 'x64', 'dmg'),
          '<a href="' + assetUrl(slug, 'mac', 'x64', 'zip') + '" target="_blank" rel="noopener">.zip for x64</a>') +
      '</div>';
      html += '<div class="dl-section"><h4>Install &amp; upgrade with Homebrew</h4>' +
        cmdHtml('brew tap finch-devsoft/finch && brew install --cask ' + slug) +
        '<p class="dl-note">Future upgrades via Homebrew: run <code>brew update &amp;&amp; brew upgrade</code> (or <code>brew upgrade --cask ' + esc(slug) + '</code>).</p>' +
      '</div>';
      html += '<div class="dl-section"><h4>Or run the macOS installer script</h4>' +
        cmdHtml('curl -fsSL ' + RAW_BASE + '/mac-dl/install.sh | bash -s -- ' + slug + ' --brew') +
      '</div>';
    } else if (dlState.os === 'win') {
      html += '<p class="dl-note" style="margin:0 0 14px;color:var(--text-2)"><strong>Requires Windows 10 64-bit version 1809 (build 17763) or newer, or Windows 11.</strong> Native NSIS setup (`.exe`) with Start Menu shortcuts, or portable `.zip`.</p>';
      html += '<div class="dl-arch-grid">' +
        dlArchCard('Windows x64', '64-bit Intel / AMD PCs', 'Download .exe installer', assetUrl(slug, 'win', 'x64', 'exe'),
          '<a href="' + assetUrl(slug, 'win', 'x64', 'zip') + '" target="_blank" rel="noopener">Portable .zip (x64)</a>') +
        dlArchCard('Windows ARM64', 'Snapdragon / ARM-based PCs', 'Download .exe installer', assetUrl(slug, 'win', 'arm64', 'exe'),
          '<a href="' + assetUrl(slug, 'win', 'arm64', 'zip') + '" target="_blank" rel="noopener">Portable .zip (arm64)</a>') +
      '</div>';
      html += '<div class="dl-section"><h4>One-line PowerShell installer</h4>' +
        cmdHtml('& ([scriptblock]::Create((irm ' + RAW_BASE + '/windows-dl/install.ps1))) -Product ' + slug) +
        '<p class="dl-note">Upgrade later with Help → Upgrade in the app, <code>finch upgrade ' + esc(slug) + '</code>, or re-running the command above. 32-bit Windows, Windows 7/8, and pre-1809 builds are not supported.</p>' +
      '</div>';
    } else if (dlState.os === 'linux') {
      html += '<div style="padding:11px 14px;border-radius:10px;background:rgba(251,113,133,0.1);border:1px solid rgba(251,113,133,0.3);color:#fda4af;font-size:0.84rem;margin-bottom:14px"><strong>Red Hat-based distros are NOT supported:</strong> RHEL, Fedora, CentOS, Rocky Linux, and AlmaLinux. Supported on Debian, Ubuntu, Mint, Pop!_OS, Arch, and other non-Red Hat distros (x64 &amp; arm64).</div>';
      html += '<div class="dl-arch-grid">' +
        dlArchCard('Linux x64 (64-bit Intel/AMD)', 'Debian/Ubuntu (.deb) or universal builds', 'Download .deb (x64)', assetUrl(slug, 'linux', 'x64', 'deb'),
          '<a href="' + assetUrl(slug, 'linux', 'x64', 'tar.gz') + '" target="_blank" rel="noopener">.tar.gz</a><a href="' + assetUrl(slug, 'linux', 'x64', 'AppImage') + '" target="_blank" rel="noopener">AppImage</a>') +
        dlArchCard('Linux ARM64 (aarch64)', 'ARM64 laptops &amp; boards (incl. Pi 4/5)', 'Download .deb (arm64)', assetUrl(slug, 'linux', 'arm64', 'deb'),
          '<a href="' + assetUrl(slug, 'linux', 'arm64', 'tar.gz') + '" target="_blank" rel="noopener">.tar.gz</a><a href="' + assetUrl(slug, 'linux', 'arm64', 'AppImage') + '" target="_blank" rel="noopener">AppImage</a>') +
      '</div>';
      html += '<div class="dl-section"><h4>APT repository — automatic upgrades</h4>' +
        cmdHtml('curl -fsSL https://finch-devsoft.github.io/finch-apt/setup.sh | sudo bash') +
        cmdHtml('sudo apt install ' + aptPkg) +
        '<p class="dl-note" style="margin-bottom:6px">After repo setup, upgrade with:</p>' +
        cmdHtml('sudo apt update && sudo apt upgrade') +
        (slug === 'finch-docker' ? '<p class="dl-note">Note: the APT package for Finch Docker Support IDE is <code>finch-docker-ide</code> so the <code>finch-docker</code> CLI helper stays available.</p>' : '') +
      '</div>';
      html += '<div class="dl-section"><h4>Direct installer (Arch, or user-local install without APT)</h4>' +
        cmdHtml('curl -fsSL ' + RAW_BASE + '/linux-dl/install.sh | bash -s -- ' + slug) +
      '</div>';
    } else if (dlState.os === 'rpi') {
      html += '<p class="dl-note" style="margin:0 0 14px;color:var(--text-2)">For <strong>Raspberry Pi 4 and Raspberry Pi 5</strong>, we recommend the <strong>lightweight ARM64 files</strong> on <strong>Ubuntu (64-bit)</strong> or <strong>Raspberry Pi OS (64-bit)</strong>. 32-bit (armhf) Raspberry Pi OS is not supported.</p>';
      if (p.bigApp) {
        html += '<div class="big-app-note" style="margin-bottom:14px">On Raspberry Pi boards, a focused IDE is a much lighter choice than the flagship. Try <button type="button" class="btn-link" style="font-size:inherit" data-dl-switch="finch-pyde">Finch Pyde</button>, <button type="button" class="btn-link" style="font-size:inherit" data-dl-switch="finch-script">Finch Script</button>, or <button type="button" class="btn-link" style="font-size:inherit" data-dl-switch="finch-shell">Finch Shell</button>.</div>';
      }
      html += '<div class="dl-section" style="border-top:none;padding-top:0"><h4>Recommended: Raspberry Pi lightweight installer</h4>' +
        cmdHtml('curl -fsSL ' + RAW_BASE + '/rpi/install.sh | bash -s -- ' + slug) +
        '<p class="dl-note">Installs the ARM64 build with Pi-friendly flags (reduced GPU/sandbox load) into your user directory.</p>' +
      '</div>';
      html += '<div class="dl-arch-grid">' +
        dlArchCard('Linux ARM64 .tar.gz', 'Lightweight archive — Ubuntu / Pi OS 64-bit', 'Download ARM64 .tar.gz', assetUrl(slug, 'linux', 'arm64', 'tar.gz'),
          '<a href="' + assetUrl(slug, 'linux', 'arm64', 'AppImage') + '" target="_blank" rel="noopener">.AppImage (arm64)</a>') +
        dlArchCard('Linux ARM64 .deb', 'For Ubuntu 64-bit on Pi (APT support)', 'Download ARM64 .deb', assetUrl(slug, 'linux', 'arm64', 'deb'),
          '') +
      '</div>';
    }

    html += '<div class="dl-section" style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center;font-size:0.84rem">' +
      '<div style="display:flex;gap:16px;flex-wrap:wrap">' +
        '<a href="/brandkits/' + esc(slug) + '-brandkit.zip" download style="color:var(--accent);font-weight:600">Brand Kit (.zip)</a>' +
        '<a href="' + RELEASE_PAGE + '" target="_blank" rel="noopener" style="color:var(--accent);font-weight:600">All release files &amp; notes ↗</a>' +
        checksumLinksHtml(dlState.os) +
      '</div>' +
      '<span style="color:var(--muted)">All Finch IDEs include Finch AI, Docker tools &amp; GitHub OAuth</span>' +
    '</div>';

    body.innerHTML = html;

    // Bind OS tabs, inline copy buttons, switch-product links
    $$('[data-dl-os]', body).forEach(function (btn) {
      btn.addEventListener('click', function () {
        dlState.os = btn.getAttribute('data-dl-os');
        renderDownloadModal();
      });
    });
    $$('[data-dl-switch]', body).forEach(function (btn) {
      btn.addEventListener('click', function () {
        dlState.slug = btn.getAttribute('data-dl-switch');
        renderDownloadModal();
      });
    });
    $$('[data-inline-cmd]', body).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cmd = btn.getAttribute('data-inline-cmd');
        copyText(cmd).then(function () {
          btn.textContent = 'Copied ✓';
          btn.classList.add('copied');
          setTimeout(function () { btn.textContent = 'Copy'; btn.classList.remove('copied'); }, 1800);
        });
      });
    });
  }

  function closeMobileDrawerUi() {
    var d = $('#mobile-drawer'), t = $('#mobile-toggle');
    if (d) d.classList.remove('open');
    if (t) t.setAttribute('aria-expanded', 'false');
  }

  function openDownloadModal(slug, os) {
    var m = $('#download-modal');
    if (!m) return;
    closeMobileDrawerUi();
    dlState.slug = slug || 'finch-code';
    dlState.os = os || DETECTED.os || 'linux';
    renderDownloadModal();
    m.classList.add('open');
    document.body.classList.add('no-scroll');
  }

  function closeModal(m) {
    if (!m) return;
    m.classList.remove('open');
    if (!$('.modal-backdrop.open')) document.body.classList.remove('no-scroll');
  }

  // Global delegated click handlers for dynamic content
  document.addEventListener('click', function (e) {
    var dlBtn = e.target.closest('[data-download-slug]');
    if (dlBtn) {
      e.preventDefault();
      e.stopPropagation();
      openDownloadModal(dlBtn.getAttribute('data-download-slug'), dlBtn.getAttribute('data-os') || undefined);
      return;
    }
    var centerBtn = e.target.closest('[data-open-download-center]');
    if (centerBtn) {
      e.preventDefault();
      openDownloadModal('finch-code', DETECTED.os);
      return;
    }
    var icsBtn = e.target.closest('[data-ics-reminder]');
    if (icsBtn) { downloadIcsReminder(); return; }

    var themeBtn = e.target.closest('[data-toggle-theme]');
    if (themeBtn) { toggleTheme(); return; }

    var closeBtn = e.target.closest('[data-close-modal]');
    if (closeBtn) { closeModal(closeBtn.closest('.modal-backdrop')); return; }

    if (e.target.classList && e.target.classList.contains('modal-backdrop')) {
      closeModal(e.target);
    }
  });

  /* ---------- Command palette (Cmd/Ctrl + K) ---------- */
  var paletteItems = [];
  var paletteFiltered = [];
  var paletteIndex = 0;

  function buildPaletteIndex() {
    var items = [];
    PRODUCTS.forEach(function (p) {
      items.push({
        label: 'Download ' + p.name,
        sub: p.tagline,
        tag: p.bigApp ? 'Flagship' : 'IDE',
        img: '/assets/ides/' + p.slug + '/icon-128.png',
        keywords: (p.name + ' ' + p.slug + ' ' + p.shortName + ' ' + p.tagline + ' ' + (p.languages || []).join(' ') + ' ' + (p.langBadges || []).join(' ') + ' download').toLowerCase(),
        run: function () { openDownloadModal(p.slug); }
      });
      items.push({
        label: p.name + ' — view details in family grid',
        sub: 'Jump to product card',
        tag: 'Go to',
        img: '/assets/ides/' + p.slug + '/icon-128.png',
        keywords: (p.name + ' ' + p.slug + ' details specs overview').toLowerCase(),
        run: function () {
          if (window.revealIdeCard) window.revealIdeCard(p.slug);
          else window.location.href = '/#ide-' + p.slug;
        }
      });
    });

    var links = [
      { label: 'Finch People — Coming January', sub: 'Product page & hiring board preview', tag: 'New', href: '/finch-people.html', icon: '/assets/finch-people-icon-256.png' },
      { label: 'Finch People spotlight (homepage)', sub: 'Interactive sample pipeline', tag: 'Section', href: '/#finch-people', icon: '/assets/finch-people-icon-256.png' },
      { label: 'Finch AI — free local Ollama & API keys', sub: 'qwen2.5-coder:0.5b · Auto Fix · chat', tag: 'Section', href: '/#ai' },
      { label: 'Docker & docker.sh', sub: 'Built-in Docker & run IDEs in containers', tag: 'Section', href: '/#docker' },
      { label: 'GitHub OAuth & remote repository editing', sub: 'Device Flow, commits, branches', tag: 'Section', href: '/#github' },
      { label: 'Cross-IDE shared folders & view-only files', sub: 'Live sync between Finch IDEs', tag: 'Section', href: '/#sync' },
      { label: 'Install & Upgrade (APT, Homebrew, PowerShell)', sub: 'sudo apt upgrade · brew upgrade', tag: 'Section', href: '/#upgrades' },
      { label: 'System Requirements & RAM checker', sub: 'macOS 12+, Windows 10 1809+, Linux, Red Hat unsupported, RPi', tag: 'Section', href: '/#requirements' },
      { label: 'FAQ', sub: 'Common questions answered', tag: 'Section', href: '/#faq' }
    ];
    links.forEach(function (l) {
      items.push({
        label: l.label,
        sub: l.sub,
        tag: l.tag,
        img: l.icon || null,
        keywords: (l.label + ' ' + l.sub + ' ' + l.tag).toLowerCase(),
        run: function () {
          if (l.href.charAt(0) === '/' && l.href.indexOf('#') > 0) {
            var hash = l.href.split('#')[1];
            var isHome = document.body.getAttribute('data-page') === 'home';
            if (isHome) {
              var el = document.getElementById(hash);
              if (el) el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
            } else window.location.href = l.href;
          } else window.location.href = l.href;
        }
      });
    });

    items.push({
      label: 'Download for my OS (' + DETECTED.label + ')',
      sub: 'Open Download Center',
      tag: 'Action',
      keywords: 'download center my os ' + DETECTED.label.toLowerCase(),
      run: function () { openDownloadModal('finch-code', DETECTED.os); }
    });
    items.push({
      label: 'Toggle light / dark theme',
      sub: 'Switch website color scheme',
      tag: 'Action',
      keywords: 'theme dark light color mode',
      run: toggleTheme
    });
    items.push({
      label: 'Download Finch People January reminder (.ics)',
      sub: 'Add launch month to your calendar',
      tag: 'Action',
      keywords: 'finch people january calendar reminder ics',
      run: downloadIcsReminder
    });
    items.push({
      label: 'Open GitHub Releases page',
      sub: 'All versions, notes, and checksums on GitHub',
      tag: 'External',
      keywords: 'github releases source code changelog',
      run: function () { window.open('https://github.com/finch-devsoft/finch-code/releases', '_blank', 'noopener'); }
    });
    paletteItems = items;
  }
  buildPaletteIndex();

  function renderPalette() {
    var input = $('#palette-input');
    var results = $('#palette-results');
    if (!input || !results) return;
    var q = input.value.trim().toLowerCase();
    var terms = q.split(/\s+/).filter(Boolean);
    paletteFiltered = paletteItems.filter(function (it) {
      if (!terms.length) return it.tag === 'IDE' || it.tag === 'Flagship' || it.tag === 'New' || it.tag === 'Action';
      return terms.every(function (t) { return (it.label + ' ' + it.keywords + ' ' + it.sub).toLowerCase().indexOf(t) >= 0; });
    }).slice(0, 24);
    paletteIndex = Math.max(0, Math.min(paletteIndex, paletteFiltered.length - 1));

    if (!paletteFiltered.length) {
      results.innerHTML = '<div style="padding:28px;text-align:center;color:var(--muted)">No results for “' + esc(q) + '”.</div>';
      return;
    }
    results.innerHTML = paletteFiltered.map(function (it, i) {
      return '<button type="button" class="palette-item' + (i === paletteIndex ? ' selected' : '') + '" data-p-idx="' + i + '">' +
        (it.img ? '<img src="' + esc(it.img) + '" alt="">' : '<span class="mega-ico-box" style="width:26px;height:26px;font-size:0.75rem">→</span>') +
        '<span style="flex:1;min-width:0"><span style="display:block;font-weight:600;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(it.label) + '</span><span style="display:block;font-size:0.77rem;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(it.sub) + '</span></span>' +
        '<span class="p-sub">' + esc(it.tag) + '</span>' +
      '</button>';
    }).join('');

    $$('[data-p-idx]', results).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = parseInt(btn.getAttribute('data-p-idx'), 10);
        runPaletteItem(idx);
      });
    });
  }

  function runPaletteItem(idx) {
    var it = paletteFiltered[idx];
    if (!it) return;
    closeModal($('#palette-modal'));
    setTimeout(it.run, 40);
  }

  function openPalette() {
    var m = $('#palette-modal');
    var input = $('#palette-input');
    if (!m || !input) return;
    closeMobileDrawerUi();
    m.classList.add('open');
    document.body.classList.add('no-scroll');
    input.value = '';
    paletteIndex = 0;
    renderPalette();
    setTimeout(function () { input.focus(); }, 40);
  }

  (function initPalette() {
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-open-palette]');
      if (t) { e.preventDefault(); openPalette(); }
    });
    document.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        var m = $('#palette-modal');
        if (m && m.classList.contains('open')) closeModal(m);
        else openPalette();
        return;
      }
      if (e.key === 'Escape') {
        $$('.modal-backdrop.open').forEach(closeModal);
        return;
      }
      var pm = $('#palette-modal');
      if (!pm || !pm.classList.contains('open')) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        paletteIndex = Math.min(paletteFiltered.length - 1, paletteIndex + 1);
        renderPalette();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        paletteIndex = Math.max(0, paletteIndex - 1);
        renderPalette();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        runPaletteItem(paletteIndex);
      }
    });
    var input = $('#palette-input');
    if (input) input.addEventListener('input', function () { paletteIndex = 0; renderPalette(); });
  })();

  // Footer year
  var yr = $('#year');
  if (yr) yr.textContent = String(new Date().getFullYear());
})();
