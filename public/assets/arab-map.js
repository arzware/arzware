/* Arzware map: the Arab world in 3D relief, with routes from Beirut to Jeddah, Riyadh and Dubai.
   Raw WebGL (no libraries) for the terrain, a 2D canvas on top for the routes, pins and labels.
   Imagery: NASA Blue Marble, Natural Earth shaded relief and NOAA ETOPO1 (all public domain),
   baked by tools/map/build-map-assets.py into /assets/map/. REGION and GRID must match that script.
   Loads its assets only when the map nears the viewport; draws one still frame with reduced motion;
   without WebGL it shows a still image instead. */
(function () {
  'use strict';
  var box = document.getElementById('arab-map');
  if (!box) return;
  var glc = box.querySelector('.map-gl'), fx = box.querySelector('.map-fx');
  var ver = (document.currentScript && document.currentScript.src.split('?')[1]) || '';
  var asset = function (name) { return '/assets/map/' + name + (ver ? '?' + ver : ''); };
  var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');

  var REGION = { w: -19, e: 63, s: -3, n: 43 }, NX = 320, NY = 180, H_MAX = 4600;
  var LONC = 22, LATC = 20, S = 0.05, COSL = Math.cos(20 * Math.PI / 180), EXAG = 80;
  var RAD = Math.PI / 180;

  // The part of the map that must stay in frame: Atlantic coast of Morocco to Oman, Syria to Somalia.
  var ROI = [[-17.5, 35], [-17.5, 20], [-14, 13], [0, 39.5], [12, 40.5], [36, 40], [44, 39], [60.5, 25], [52, 11], [47, 5], [36, 11]];
  var AR = document.documentElement.lang === 'ar';   // Arabic page: Arabic city names
  var HOME = { name: AR ? 'بيروت' : 'Beirut', lon: 35.5, lat: 33.89 };
  var CITIES = [
    { name: AR ? 'جدة' : 'Jeddah', lon: 39.19, lat: 21.49, side: 'left' },
    { name: AR ? 'الرياض' : 'Riyadh', lon: 46.68, lat: 24.71, side: 'below' },
    { name: AR ? 'دبي' : 'Dubai', lon: 55.27, lat: 25.2, side: 'right' }
  ];

  var heights = null; // Float32Array of metres, NX x NY, row 0 = north
  function heightAt(lon, lat) {
    if (!heights) return 0;
    var gx = (lon - REGION.w) / (REGION.e - REGION.w) * NX - 0.5, gy = (REGION.n - lat) / (REGION.n - REGION.s) * NY - 0.5;
    var x0 = Math.max(0, Math.min(NX - 2, Math.floor(gx))), y0 = Math.max(0, Math.min(NY - 2, Math.floor(gy)));
    var u = Math.max(0, Math.min(1, gx - x0)), v = Math.max(0, Math.min(1, gy - y0));
    var a = heights[y0 * NX + x0], b = heights[y0 * NX + x0 + 1], c = heights[(y0 + 1) * NX + x0], d = heights[(y0 + 1) * NX + x0 + 1];
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
  }
  function world(lon, lat, lift) {
    return [(lon - LONC) * COSL * S, heightAt(lon, lat) / 1000 * (S / 111) * EXAG + (lift || 0), (LATC - lat) * S];
  }

  /* ---- tiny matrix helpers (column-major, like WebGL) ---- */
  function persp(fovy, aspect, near, far) {
    var f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
    return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0];
  }
  function lookAt(e, c, u) {
    var z0 = e[0] - c[0], z1 = e[1] - c[1], z2 = e[2] - c[2], l = Math.hypot(z0, z1, z2);
    z0 /= l; z1 /= l; z2 /= l;
    var x0 = u[1] * z2 - u[2] * z1, x1 = u[2] * z0 - u[0] * z2, x2 = u[0] * z1 - u[1] * z0; l = Math.hypot(x0, x1, x2);
    x0 /= l; x1 /= l; x2 /= l;
    var y0 = z1 * x2 - z2 * x1, y1 = z2 * x0 - z0 * x2, y2 = z0 * x1 - z1 * x0;
    return [x0, y0, z0, 0, x1, y1, z1, 0, x2, y2, z2, 0,
      -(x0 * e[0] + x1 * e[1] + x2 * e[2]), -(y0 * e[0] + y1 * e[1] + y2 * e[2]), -(z0 * e[0] + z1 * e[1] + z2 * e[2]), 1];
  }
  function mul(a, b) {
    var o = new Array(16);
    for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) {
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
    return o;
  }
  function project(m, p) { // -> [ndcX, ndcY, w]
    var x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13];
    var w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
    return [x / w, y / w, w];
  }

  /* ---- camera: framed to the ROI for the current canvas shape, with a slow sway ---- */
  var W = 1, H = 1, dpr = 1, cam = null;
  var FOV = 30 * RAD, YAW = 9 * RAD, PITCH = 56 * RAD;
  function camera(dist, target, yaw, pitch) {
    var eye = [target[0] + dist * Math.sin(yaw) * Math.cos(pitch), target[1] + dist * Math.sin(pitch), target[2] + dist * Math.cos(yaw) * Math.cos(pitch)];
    return mul(persp(FOV, W / H, 0.05, 40), lookAt(eye, target, [0, 1, 0]));
  }
  function frame() { // distance and target so the ROI fills the canvas, centred
    var pts = ROI.map(function (q) { return world(q[0], q[1]); }), target = [0, 0, 0], dist = 4, mx = W / H > 1.6 ? 0.9 : 0.94;
    for (var it = 0; it < 3; it++) {
      var lo = 0.5, hi = 30;
      for (var k = 0; k < 28; k++) {
        dist = (lo + hi) / 2;
        var m = camera(dist, target, YAW, PITCH), bx0 = 9, bx1 = -9, by0 = 9, by1 = -9;
        for (var i = 0; i < pts.length; i++) { var p = project(m, pts[i]); bx0 = Math.min(bx0, p[0]); bx1 = Math.max(bx1, p[0]); by0 = Math.min(by0, p[1]); by1 = Math.max(by1, p[1]); }
        if (bx1 - bx0 < 2 * mx && by1 - by0 < 2 * mx * 0.96) hi = dist; else lo = dist;
      }
      dist = hi;
      // re-centre: move the target so the ROI's box is centred in the view
      var mm = camera(dist, target, YAW, PITCH), cx0 = 9, cx1 = -9, cy0 = 9, cy1 = -9;
      pts.forEach(function (q) { var p = project(mm, q); cx0 = Math.min(cx0, p[0]); cx1 = Math.max(cx1, p[0]); cy0 = Math.min(cy0, p[1]); cy1 = Math.max(cy1, p[1]); });
      var ox = (cx0 + cx1) / 2, oy = (cy0 + cy1) / 2;
      // NDC offset to a move on the ground: along the view's right axis, and along its forward axis
      // (a ground step of d shows up on screen as d * sin(pitch)).
      var span = Math.tan(FOV / 2) * dist, r = ox * span * (W / H), f = oy * span / Math.sin(PITCH);
      target = [target[0] + r * Math.cos(YAW) - f * Math.sin(YAW), 0, target[2] - r * Math.sin(YAW) - f * Math.cos(YAW)];
    }
    cam = { dist: dist, target: target };
  }

  /* ---- WebGL terrain ---- */
  var gl = null, prog, buf, ibuf, tex, nIdx, uMvp, uLight, aP, aUv, aN, ready = false;
  var VS = 'attribute vec3 p;attribute vec2 uv;attribute vec3 n;uniform mat4 mvp;varying vec2 vUv;varying vec3 vN;' +
    'void main(){vUv=uv;vN=n;gl_Position=mvp*vec4(p,1.);}';
  // Focus: three soft ellipses (North Africa; Arabia and the Levant; the Horn) fade the rest of the region into the page.
  // (smoothstep is always called with edge0 < edge1: the reverse is undefined in GLSL ES.)
  var FS = 'precision mediump float;uniform sampler2D tex;uniform vec3 light;varying vec2 vUv;varying vec3 vN;' +
    'float ell(vec2 ll,vec2 c,vec2 r){return length((ll-c)/r);}' +
    'void main(){vec3 c=texture2D(tex,vUv).rgb;vec3 n=normalize(vN);float d=max(dot(n,light),0.);' +
    'c*=.5+.62*d;' +
    'vec2 ll=vec2(' + REGION.w + '.+vUv.x*' + (REGION.e - REGION.w) + '.,' + REGION.n + '.-vUv.y*' + (REGION.n - REGION.s) + '.);' +
    'float e=min(min(ell(ll,vec2(6.,26.5),vec2(31.,14.5)),ell(ll,vec2(43.,25.5),vec2(19.5,15.))),ell(ll,vec2(47.,9.5),vec2(7.,7.)));' +
    'float a=(1.-smoothstep(.8,1.2,e))*smoothstep(0.,.07,vUv.x)*(1.-smoothstep(.93,1.,vUv.x))*smoothstep(0.,.1,vUv.y)*(1.-smoothstep(.9,1.,vUv.y));' +
    'c*=.7+.3*(1.-smoothstep(.55,1.,e));c=mix(c,vec3(.07,.16,.18),(1.-smoothstep(0.,.5,vUv.y))*.3);' +
    // a soft pool of light over the Levant and the Gulf, where the routes are
    'c*=.84+.26*(1.-smoothstep(0.,1.,length((ll-vec2(42.,26.5))/vec2(24.,15.))));' +
    'gl_FragColor=vec4(c*a,a);}';

  function initGL() {
    try { gl = glc.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true }); } catch (e) { gl = null; }
    if (!gl) return false;
    function sh(type, src) { var o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; }
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    uMvp = gl.getUniformLocation(prog, 'mvp'); uLight = gl.getUniformLocation(prog, 'light');
    aP = gl.getAttribLocation(prog, 'p'); aUv = gl.getAttribLocation(prog, 'uv'); aN = gl.getAttribLocation(prog, 'n');
    return true;
  }

  function buildMesh(bytes) {
    heights = new Float32Array(NX * NY);
    for (var i = 0; i < NX * NY; i++) heights[i] = bytes[i] / 255 * H_MAX;
    var v = new Float32Array(NX * NY * 8), dxw = (REGION.e - REGION.w) / NX * COSL * S, dzw = (REGION.n - REGION.s) / NY * S;
    var k = (S / 111) * EXAG / 1000;
    for (var y = 0; y < NY; y++) for (var x = 0; x < NX; x++) {
      var lon = REGION.w + (x + 0.5) / NX * (REGION.e - REGION.w), lat = REGION.n - (y + 0.5) / NY * (REGION.n - REGION.s);
      var h = heights[y * NX + x] * k, o = (y * NX + x) * 8;
      var hl = heights[y * NX + Math.max(0, x - 1)] * k, hr = heights[y * NX + Math.min(NX - 1, x + 1)] * k;
      var hu = heights[Math.max(0, y - 1) * NX + x] * k, hd = heights[Math.min(NY - 1, y + 1) * NX + x] * k;
      var nx = -(hr - hl) / (2 * dxw), nz = -(hd - hu) / (2 * dzw), nl = Math.hypot(nx, 1, nz);
      v[o] = (lon - LONC) * COSL * S; v[o + 1] = h; v[o + 2] = (LATC - lat) * S;
      v[o + 3] = (lon - REGION.w) / (REGION.e - REGION.w); v[o + 4] = (REGION.n - lat) / (REGION.n - REGION.s);
      v[o + 5] = nx / nl; v[o + 6] = 1 / nl; v[o + 7] = nz / nl;
    }
    var idx = new Uint16Array((NX - 1) * (NY - 1) * 6), j = 0;
    for (var yy = 0; yy < NY - 1; yy++) for (var xx = 0; xx < NX - 1; xx++) {
      var a = yy * NX + xx, b = a + 1, c = a + NX, d = c + 1;
      idx[j++] = a; idx[j++] = c; idx[j++] = b; idx[j++] = b; idx[j++] = c; idx[j++] = d;
    }
    nIdx = j;
    buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    ibuf = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibuf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  }

  function uploadTexture(img) {
    tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    var an = gl.getExtension('EXT_texture_filter_anisotropic') || gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
    if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  }

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    var w = box.clientWidth, h = box.clientHeight;
    W = Math.max(1, Math.round(w * dpr)); H = Math.max(1, Math.round(h * dpr));
    glc.width = W; glc.height = H; fx.width = W; fx.height = H;
    if (heights) frame();
  }

  var LIGHT = (function () { var l = [-0.55, 0.72, -0.42], n = Math.hypot(l[0], l[1], l[2]); return [l[0] / n, l[1] / n, l[2] / n]; })();
  var mvp = null, px = 0, py = 0, tx = 0, ty = 0;
  function render(t, dt) {
    var still = reduceMQ.matches;
    // ease the pointer tilt
    var k = 1 - Math.pow(0.94, (dt || 33) / 33);   // same speed whatever the frame rate
    px += (tx - px) * k; py += (ty - py) * k;
    var yaw = YAW + (still ? 0 : Math.sin(t * 0.11) * 2.2 * RAD) + px * 2.5 * RAD;
    var pitch = PITCH + (still ? 0 : Math.sin(t * 0.083) * 1.2 * RAD) + py * 1.5 * RAD;
    mvp = camera(cam.dist, cam.target, yaw, pitch);
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibuf);
    gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(aUv); gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 32, 12);
    gl.enableVertexAttribArray(aN); gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, 32, 20);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniformMatrix4fv(uMvp, false, new Float32Array(mvp));
    gl.uniform3fv(uLight, LIGHT);
    gl.drawElements(gl.TRIANGLES, nIdx, gl.UNSIGNED_SHORT, 0);
    routes(still ? 0 : t, still);
  }

  /* ---- routes, pins and labels (2D canvas over the terrain) ---- */
  var ctx = fx.getContext('2d');
  function scr(p) { var q = project(mvp, p); return [(q[0] * 0.5 + 0.5) * W, (0.5 - q[1] * 0.5) * H]; }
  var N = 56;
  CITIES.forEach(function (c, i) { c.offset = i * 0.9; });
  function arc(c) {
    var a = world(HOME.lon, HOME.lat), b = world(c.lon, c.lat), d = Math.hypot(b[0] - a[0], b[2] - a[2]), pts = [], ground = [];
    for (var j = 0; j <= N; j++) {
      var u = j / N, lon = HOME.lon + (c.lon - HOME.lon) * u, lat = HOME.lat + (c.lat - HOME.lat) * u, g = world(lon, lat);
      pts.push(scr([g[0], a[1] + (b[1] - a[1]) * u + Math.sin(Math.PI * u) * d * 0.24, g[2]]));
      ground.push(scr(g));
    }
    return { pts: pts, ground: ground };
  }
  function routes(t, still) {
    ctx.clearRect(0, 0, W, H);
    var pins = [];
    var CYCLE = CITIES.length * 0.9 * 4.5, s = dpr;
    CITIES.forEach(function (c) {
      var A = arc(c), pts = A.pts;
      // shadow of the route on the ground
      ctx.strokeStyle = 'rgba(8,20,22,.45)'; ctx.lineWidth = 2 * s; ctx.setLineDash([1.5 * s, 4 * s]); ctx.beginPath();
      A.ground.forEach(function (q, j) { j ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); ctx.stroke();
      // the route itself, faint and dashed
      ctx.strokeStyle = 'rgba(255,210,140,.55)'; ctx.lineWidth = 1.3 * s; ctx.setLineDash([3 * s, 4 * s]); ctx.beginPath();
      pts.forEach(function (q, j) { j ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); ctx.stroke(); ctx.setLineDash([]);
      // phase: 0..1 the light travels along the route, 1..1.6 a ring pulses at the city
      var phase = still ? 1 : (((t + c.offset * 4.5) % CYCLE) / 4.5) * 1.6 - 0.1;
      if (still || (phase > 0 && phase < 1.6)) {
        var head = Math.min(Math.max(phase, 0), 1), tail = Math.max(0, head - 0.55), i0 = Math.floor(tail * N), i1 = Math.ceil(head * N);
        if (phase < 1.35 || still) for (var k = i0; k < i1; k++) {
          var f = (k - i0) / Math.max(1, i1 - i0), fade = phase > 1 && !still ? Math.max(0, 1 - (phase - 1) / 0.35) : 1;
          ctx.strokeStyle = 'rgba(255,190,90,' + ((still ? 0.85 : 0.15 + 0.85 * f) * fade) + ')';
          ctx.lineWidth = (1.4 + 2.6 * f) * s; ctx.lineCap = 'round'; ctx.beginPath();
          ctx.moveTo(pts[k][0], pts[k][1]); ctx.lineTo(pts[k + 1][0], pts[k + 1][1]); ctx.stroke();
        }
        if (!still && phase < 1) {
          var hq = pts[Math.round(head * N)], glow = ctx.createRadialGradient(hq[0], hq[1], 0, hq[0], hq[1], 11 * s);
          glow.addColorStop(0, 'rgba(255,226,173,.95)'); glow.addColorStop(1, 'rgba(255,226,173,0)');
          ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(hq[0], hq[1], 11 * s, 0, 7); ctx.fill();
          ctx.fillStyle = '#fff3dc'; ctx.beginPath(); ctx.arc(hq[0], hq[1], 2.4 * s, 0, 7); ctx.fill();
        }
      }
      var cp = scr(world(c.lon, c.lat));
      if (!still && phase > 1 && phase < 1.6) {
        var r = (phase - 1) / 0.6; ctx.strokeStyle = 'rgba(255,111,91,' + (0.9 * (1 - r)) + ')'; ctx.lineWidth = 1.6 * s;
        ctx.beginPath(); ctx.arc(cp[0], cp[1], (3 + 16 * r) * s, 0, 7); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(10,23,26,.92)'; ctx.beginPath(); ctx.arc(cp[0], cp[1], 4.6 * s, 0, 7); ctx.fill();
      ctx.fillStyle = '#ff6f5b'; ctx.beginPath(); ctx.arc(cp[0], cp[1], 3 * s, 0, 7); ctx.fill();
      pins.push([c, cp]);
    });
    var hp = scr(world(HOME.lon, HOME.lat)), pr = still ? 0.5 : (t * 0.45) % 1;
    ctx.strokeStyle = 'rgba(255,178,63,' + (1 - pr) + ')'; ctx.lineWidth = 2 * s;
    ctx.beginPath(); ctx.arc(hp[0], hp[1], (5 + 14 * pr) * s, 0, 7); ctx.stroke();
    ctx.fillStyle = 'rgba(10,23,26,.92)'; ctx.beginPath(); ctx.arc(hp[0], hp[1], 7 * s, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffb23f'; ctx.beginPath(); ctx.arc(hp[0], hp[1], 4.6 * s, 0, 7); ctx.fill();
    placed = [[hp[0] - 8 * s, hp[1] - 8 * s, hp[0] + 8 * s, hp[1] + 8 * s]].concat(pins.map(function (q) { return [q[1][0] - 5 * s, q[1][1] - 5 * s, q[1][0] + 5 * s, q[1][1] + 5 * s]; }));
    label(HOME.name, hp, 'home');
    pins.forEach(function (q) { label(q[0].name, q[1], q[0].side); });
  }
  // Labels: each tries its preferred side first, then the others, avoiding pins and earlier labels.
  var placed = [];
  var SIDES = { left: ['left', 'below', 'above', 'right'], right: ['right', 'above', 'below', 'left'], below: ['below', 'above', 'right', 'left'], home: ['home', 'above', 'right', 'below'] };
  function label(text, p, where) {
    var strong = where === 'home', s = dpr, fs = (W / s < 560 ? 11.5 : 12.5) + (strong ? 1 : 0);
    ctx.font = (strong ? '600 ' : '500 ') + (fs * s) + 'px "DM Sans", "IBM Plex Sans Arabic", system-ui, sans-serif';
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    var w = ctx.measureText(text).width, h = fs * s, best = null;
    SIDES[where].some(function (side) {
      var x = p[0], y = p[1];
      if (side === 'home' || side === 'left') x -= w + (side === 'home' ? 13 : 10) * s;
      else if (side === 'right') x += 10 * s;
      else { x -= w / 2; y += (side === 'below' ? 1 : -1) * 15 * s; }
      var r = [x - 2 * s, y - h / 2 - 2 * s, x + w + 2 * s, y + h / 2 + 2 * s];
      var ok = r[0] > 2 * s && r[2] < W - 2 * s && r[1] > 2 * s && r[3] < H - 2 * s && !placed.some(function (q) { return r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]; });
      if (!best || ok) best = { x: x, y: y, r: r };
      return ok;
    });
    placed.push(best.r);
    ctx.shadowColor = 'rgba(0,0,0,.75)'; ctx.shadowBlur = 7 * s;
    ctx.fillStyle = strong ? '#ffb23f' : 'rgba(255,255,255,.92)';
    ctx.fillText(text, best.x, best.y); ctx.shadowBlur = 0;
  }

  /* ---- loading, fallback and the loop ---- */
  function fallback() {
    if (box.classList.contains('map-still')) return;
    box.classList.add('map-still');
    var img = new Image();
    img.className = 'map-poster'; img.alt = ''; img.decoding = 'async';
    img.src = asset('arab-poster.jpg');
    box.insertBefore(img, box.firstChild);
  }

  var visible = false, raf = 0, t0 = performance.now(), last = 0;
  // Even frame pacing, shared with site.js. A machine that can't keep up draws the map at a lower resolution.
  var maxDpr = 2, due = window.arzPacer ? window.arzPacer(function () { if (maxDpr > 1) { maxDpr = 1; size(); } }) : function (now) { return now - last > 15; };
  function loop(now) {
    raf = 0;
    if (!ready || !visible || document.hidden) return;
    if (due(now)) { var dt = Math.min(now - last, 100); last = now; render((now - t0) / 1000, dt); }
    if (!reduceMQ.matches || Math.abs(tx - px) + Math.abs(ty - py) > 0.002) raf = requestAnimationFrame(loop);
  }
  function kick() { if (!raf && ready && visible && !document.hidden) raf = requestAnimationFrame(loop); }

  function start() {
    if (!window.fetch || !initGL()) { fallback(); return; }
    var img = new Image(), bytes = null, pic = false;
    function go() {
      if (!bytes || !pic) return;
      try { buildMesh(bytes); uploadTexture(img); } catch (e) { fallback(); return; }
      size(); ready = true; box.classList.add('map-live');
      render(0); kick();
    }
    img.decoding = 'async';
    img.onload = function () { pic = true; go(); };
    img.onerror = fallback;
    img.src = asset('arab-relief.webp');
    fetch(asset('arab-height.bin')).then(function (r) { if (!r.ok) throw r; return r.arrayBuffer(); })
      .then(function (b) { bytes = new Uint8Array(b); go(); }, fallback);
    glc.addEventListener('webglcontextlost', function (e) { e.preventDefault(); ready = false; fallback(); });
  }

  var started = false;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting && !started) { started = true; start(); }
      });
    }, { rootMargin: '600px 0px' }).observe(box);
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; kick(); }).observe(box);
  } else { started = true; visible = true; start(); }

  window.addEventListener('resize', function () { if (ready) { size(); render((performance.now() - t0) / 1000); } });
  document.addEventListener('visibilitychange', kick);
  if (reduceMQ.addEventListener) reduceMQ.addEventListener('change', function () { if (ready) { render(0); kick(); } });
  // A gentle tilt toward the pointer (mouse and pen only).
  box.parentNode.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch' || !ready || reduceMQ.matches) return;
    var r = box.getBoundingClientRect();
    tx = Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width * 2 - 1));
    ty = Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height * 2 - 1));
    kick();
  });
  box.parentNode.addEventListener('pointerleave', function () { tx = 0; ty = 0; kick(); });
})();
