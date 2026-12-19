// A small watercolour engine. Every wash is a shape that spreads from a wet centre,
// dries with a dark rim, settles into the paper grain and glazes over what is under it.
// The website and the film both use this file.

const rnd = (s) => () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x6d2b79f5 | 0), ((s ^ (s >>> 13)) >>> 0) / 4294967296);
export const rand = rnd;

// ---- tiling noise: R slow clouds, G medium clouds, B paper tooth, A fine fibres
function noiseTile(N = 512) {
  const out = new Uint8Array(N * N * 4), layer = (seed, cells, oct) => {
    const f = new Float32Array(N * N); let amp = 1, tot = 0;
    for (let o = 0; o < oct; o++) {
      const c = cells << o, r = rnd(seed + o * 77), g = Float32Array.from({ length: c * c }, r);
      for (let y = 0; y < N; y++) { const v = y / N * c, j = v | 0, b = v - j, sb = b * b * (3 - 2 * b), j1 = (j + 1) % c;
        for (let x = 0; x < N; x++) { const u = x / N * c, i = u | 0, a = u - i, sa = a * a * (3 - 2 * a), i1 = (i + 1) % c;
          f[y * N + x] += amp * ((g[j * c + i] * (1 - sa) + g[j * c + i1] * sa) * (1 - sb) + (g[j1 * c + i] * (1 - sa) + g[j1 * c + i1] * sa) * sb); } }
      tot += amp; amp *= .52;
    }
    let lo = 9, hi = -9; for (const v of f) { const q = v / tot; if (q < lo) lo = q; if (q > hi) hi = q; }
    return f.map((v) => (v / tot - lo) / (hi - lo));
  };
  [layer(11, 4, 5), layer(52, 9, 5), layer(93, 70, 2), layer(34, 128, 2)].forEach((l, k) => { for (let i = 0; i < N * N; i++) out[i * 4 + k] = l[i] * 255; });
  return out;
}

const VS = `#version 300 es
in vec2 a; uniform vec4 uBox; uniform vec4 uCam; uniform vec2 uRes; uniform vec4 uTf; out vec2 vUv; out vec2 vW;
void main(){ vUv = a; vec2 l = uBox.xy + a * uBox.zw; l.x *= uTf.w; float c = cos(uTf.z), s = sin(uTf.z); vec2 w = uTf.xy + vec2(l.x*c - l.y*s, l.x*s + l.y*c);
  vW = w; vec2 p = (w - uCam.xy) * uCam.z; gl_Position = vec4(p.x / uRes.x * 2., -p.y / uRes.y * 2., 0., 1.); }`;

const PAPER = `
vec3 paper(vec2 w){ float a = texture(uN, w*.0062).b, b = texture(uN, w*.0062 + vec2(.0016,.0022)).b, f = texture(uN, w*.0021).a;
  float big = texture(uN, w*.0004).r; return vec3(.958,.955,.936) + (a-b)*.085 + (f-.5)*.012 - big*.018; }`;

const WASH = `#version 300 es
precision highp float; in vec2 vUv; in vec2 vW; out vec4 o;
uniform sampler2D uM, uN, uL; uniform vec3 uC, uC2; uniform vec4 uP; uniform vec4 uQ; uniform vec4 uR; uniform vec4 uS; uniform vec2 uSize; uniform int uPass; uniform vec4 uLB; uniform float uGrad;
// uP: progress, density, seed, wobble · uQ: centre xy (world), reach, body · uR: run, sweep on, sweep x, lift texture on · uS: soft, fade, time, edge
${PAPER}
float m(vec2 u, float l){ return (u.x<0.||u.y<0.||u.x>1.||u.y>1.) ? 0. : textureLod(uM,u,l).r; }
void main(){
  vec2 sd = vec2(uP.z*.137, uP.z*.291);
  vec4 n = texture(uN, vW*.00085 + sd), n2 = texture(uN, vW*.0042 + sd.yx), g = texture(uN, vW*.0062);
  vec2 wp = ((n2.rg-.5)*uP.w*2. + (texture(uN, vW*.017).rg-.5)*uP.w*.7) / uSize;
  vec2 u = vUv + wp; float M = m(u, uS.x);
  if (uR.x > 0.) { float d = uR.x * pow(texture(uN, vec2(vW.x*.0031 + sd.x, .3)).g, 3.) * 2.4; for (int k=1;k<7;k++){ float q = float(k)/6.; M = max(M, m(u - vec2(0., d*q/uSize.y), uS.x) * (1. - q*.45)); } }
  M = smoothstep(.5 - .2 - uS.x*.06, .5 + .2 + uS.x*.06, M);
  float big = m(u, 5.2), mid = m(u, 3.4);
  float G = uP.x*uQ.z*1.45 - distance(vW, uQ.xy) + (n2.r-.5)*uQ.z*.5 + (n.g-.5)*uQ.z*.35;
  float fr = smoothstep(0., uQ.z*.035 + 5., G), wet = 1. - smoothstep(0., uQ.z*.16 + 12., G);
  float cov = M*fr, L = 0., rim = 0.;
  if (uR.y > .5) { float s = uR.z - vW.x + (n2.g-.5)*260. + (n.r-.5)*420.; L = smoothstep(0., 46., s); rim = smoothstep(-70., 0., s)*(1.-smoothstep(0., 60., s)); if (uR.y > 1.5) { L = 1. - smoothstep(-30., 20., s); rim = 0.; } }
  if (uR.w > .5) { vec2 q = (vW - uLB.xy)/uLB.zw + (n2.rg-.5)*.03; float t = textureLod(uL, q, 1.).r + (n2.g-.5)*.3*step(.02,textureLod(uL,q,2.).r); L = max(L, smoothstep(.3,.62,t)); rim = max(rim, smoothstep(.12,.3,t)*(1.-smoothstep(.34,.62,t))); if (uR.w > 1.5) { L = 1. - smoothstep(.2,.5,t); rim = 0.; } }
  float edge = smoothstep(1., .52, mid)*.75 + smoothstep(1., .4, big)*.35;
  float back = 1. - smoothstep(0., .035, abs(n2.r - .5 + (n.r-.5)*.5));
  float D = .62 + ((n.r-.5)*.62 + (n.g-.5)*.3 + (n2.g-.5)*.2)*(1.-uS.z) + edge*.42*uS.w + wet*.55*step(uP.x,.999) + back*.13 + (g.b-.5)*.36 + (g.a-.5)*.12 + rim*.6;
  cov *= (1. - L*(max(uR.y,uR.w) > 1.5 ? 1. : .955)) * uS.y; D = max(.05, D) * uP.y;
  if (uPass == 0) { o = vec4(paper(vW), cov*uQ.w); return; }
  float k = clamp(smoothstep(.22,.78, n.r*.82 + n2.r*.18)*(1.-abs(uGrad)*.55) + uGrad*.28 + uGrad*(vUv.y-.5)*1.7, 0., 1.);
  vec3 T = pow(mix(uC, uC2, k), vec3(D)); o = vec4(mix(vec3(1.), T, cov), 1.);
}`;

const FLAT = `#version 300 es
precision highp float; in vec2 vUv; in vec2 vW; out vec4 o; uniform sampler2D uM, uN, uL; uniform int uPass; uniform vec3 uC; uniform float uA; uniform vec3 uK; uniform vec4 uLB;
${PAPER}
void main(){ if (uPass == 0) { o = vec4(paper(vW), 1.); return; }
  float a = texture(uM, vUv).a, g = texture(uN, vW*.0105).b*.65 + texture(uN, vW*.021).a*.35; float c = a * smoothstep(g*.62 - .06, g*.62 + .3, a*1.02) * uA; if (uK.x > .5) { float s = uK.y - vW.x + (texture(uN, vW*.0042).g-.5)*260. + (texture(uN, vW*.00085).r-.5)*420.; float l = smoothstep(0.,46.,s); c *= uK.x > 1.5 ? l : 1.-l; } if (uK.z > .5) { float t = textureLod(uL, (vW-uLB.xy)/uLB.zw, 1.).r, l = smoothstep(.3,.6,t); c *= uK.z > 1.5 ? l : 1.-l; } o = vec4(mix(vec3(1.), uC, c), 1.); }`;

export const hex = (h) => [1, 3, 5].map((i) => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 1));

export class Paint {
  constructor(canvas, { preserve = false } = {}) {
    const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: preserve, premultipliedAlpha: false });
    if (!gl) throw new Error('no webgl2');
    this.c = canvas; this.cam = [0, 0, 1];
    const prog = (f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
      gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
    this.wash = prog(WASH); this.flat = prog(FLAT);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const N = 512; this.noise = this.tex(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, noiseTile(N)); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    this.none = this.tex(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
    this.pc = document.createElement('canvas'); this.px = this.pc.getContext('2d'); this.ptex = this.tex(); this.liftTex = null; this.sweep = null; this.lift = 0; this.liftBox = [0, 0, 1, 1];
    gl.enable(gl.BLEND);
  }
  tex() { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; }
  upload(t, src, mip) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); } }
  // a mask from path strings; box = [x, y, w, h] in world units
  mask(box, paths, scale) {
    const pad = 46, b = [box[0] - pad, box[1] - pad, box[2] + pad * 2, box[3] + pad * 2], s = scale || Math.min(1, 900 / Math.max(b[2], b[3])), c = document.createElement('canvas'); c.width = Math.max(8, Math.round(b[2] * s)); c.height = Math.max(8, Math.round(b[3] * s));
    const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.scale(c.width / b[2], c.height / b[3]); x.translate(-b[0], -b[1]);
    if (typeof paths === 'function') paths(x); else for (const p of [].concat(paths)) { if (typeof p === 'string') { x.fillStyle = '#fff'; x.fill(new Path2D(p)); } else if (p.cut) { x.fillStyle = '#000'; x.fill(new Path2D(p.cut)); } else if (p.line) { x.strokeStyle = '#fff'; x.lineWidth = p.w; x.lineCap = x.lineJoin = 'round'; x.stroke(new Path2D(p.line)); } }
    const t = this.tex(); this.upload(t, c, true); return { t, b };
  }
  size(w, h) { if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; } if (this.pc.width !== w || this.pc.height !== h) { this.pc.width = w; this.pc.height = h; } this.gl.viewport(0, 0, w, h); }
  begin(cam) { // cam: world centre x, y, pixels per unit
    this.cam = cam; const gl = this.gl, W = this.c.width, H = this.c.height, [x, y, z] = cam; this.view = [x - W / 2 / z, y - H / 2 / z, W / z, H / z];
    gl.disable(gl.BLEND); this.quad(this.flat, this.view, [0, 0, 0, 1]); gl.uniform1i(this.flat.u.uPass, 0); this.bind(this.flat, this.none); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.BLEND);
    this.px.setTransform(1, 0, 0, 1, 0, 0); this.px.clearRect(0, 0, W, H); this.px.setTransform(z, 0, 0, z, W / 2 - x * z, H / 2 - y * z); this.px.lineCap = this.px.lineJoin = 'round'; this.used = false;
  }
  quad(P, b, tf) { const gl = this.gl; gl.useProgram(P.p); gl.uniform4f(P.u.uBox, ...b); gl.uniform4f(P.u.uCam, ...this.cam, 0); gl.uniform2f(P.u.uRes, this.c.width, this.c.height); gl.uniform4f(P.u.uTf, ...tf); }
  bind(P, t) { const gl = this.gl; [[t, 'uM'], [this.noise, 'uN'], [this.liftTex || this.none, 'uL']].forEach(([x, n], i) => { if (P.u[n] === undefined) return; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(P.u[n], i); }); gl.activeTexture(gl.TEXTURE0); }
  // lay down one wash
  lay(k, o = {}) {
    const { x = 0, y = 0, rot = 0, sc = 1, flip = 1, p = 1, d = 1, col, col2 = col, seed = 1, wob = 5, body = 0, run = 0, sweep = this.sweep, lift = this.lift, calm = 0, soft = 0, fade = 1, edge = 1, grad = 0, from } = o; if (p <= 0 || fade <= 0) return;
    const gl = this.gl, P = this.wash, u = P.u, b = k.b.map((v) => v * sc), v = this.view, R = Math.hypot(b[2], b[3]) / 2, cx = x + (b[0] + b[2] / 2) * flip, cy = y + b[1] + b[3] / 2; if (!rot && (cx + R < v[0] || cx - R > v[0] + v[2] || cy - R > v[1] + v[3] || cy + R + run * 2 < v[1])) return;
    const bb = run ? [b[0], b[1], b[2], b[3]] : b; this.quad(P, bb, [x, y, rot, flip]); this.bind(P, k.t);
    const f0 = from ? Math.hypot(Math.max(Math.abs(from[0] * sc - b[0]), Math.abs(from[0] * sc - b[0] - b[2])), Math.max(Math.abs(from[1] * sc - b[1]), Math.abs(from[1] * sc - b[1] - b[3]))) * 1.06 : R * 1.04, f = from ? [x + from[0] * sc * flip, y + from[1] * sc] : [cx, cy];
    gl.uniform3f(u.uC, ...hex(col)); gl.uniform3f(u.uC2, ...hex(col2)); gl.uniform4f(u.uP, p, d, seed, wob); gl.uniform4f(u.uQ, ...f, f0, body); gl.uniform4f(u.uR, run, sweep ? sweep[1] : 0, sweep ? sweep[0] : 0, lift || 0); gl.uniform4f(u.uS, soft, fade, calm, edge); gl.uniform2f(u.uSize, b[2], b[3]); gl.uniform4f(u.uLB, ...this.liftBox); gl.uniform1f(u.uGrad, grad);
    if (body) { gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1i(u.uPass, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    gl.blendFunc(gl.DST_COLOR, gl.ZERO); gl.uniform1i(u.uPass, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  // pencil on the same sheet; flushed over whatever was painted so far
  pencil(path, { x = 0, y = 0, rot = 0, sc = 1, flip = 1, p = 1, w = 2.6, a = .8, twice = true } = {}) {
    if (p <= 0 || a <= 0) return; const c = this.px; this.used = true; c.save(); c.translate(x, y); c.rotate(rot); c.scale(sc * flip, sc); c.lineWidth = w / sc; c.strokeStyle = '#000'; const P = new Path2D(path); let L = 0;
    if (p < 1) { L = len(path); c.setLineDash([L * p, L * 2]); } c.globalAlpha = a; c.stroke(P); if (twice) { c.translate(1.6 / sc, -1.2 / sc); c.globalAlpha = a * .42; c.lineWidth = w * .7 / sc; c.stroke(P); } c.restore();
  }
  flush(col = '#34363a', a = 1) { if (!this.used) return; const gl = this.gl, P = this.flat; this.upload(this.ptex, this.pc); this.quad(P, this.view, [0, 0, 0, 1]); this.bind(P, this.ptex); gl.uniform1i(P.u.uPass, 1); gl.uniform3f(P.u.uC, ...hex(col)); gl.uniform1f(P.u.uA, a); gl.uniform3f(P.u.uK, this.sweep ? this.sweep[1] : 0, this.sweep ? this.sweep[0] : 0, this.lift || 0); gl.uniform4f(P.u.uLB, ...this.liftBox); gl.blendFunc(gl.DST_COLOR, gl.ZERO); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); const c = this.px; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.pc.width, this.pc.height); c.restore(); this.used = false; }
}

const lens = new Map(); let sp;
export function len(d) { if (!lens.has(d)) { sp ||= document.createElementNS('http://www.w3.org/2000/svg', 'path'); let best = 0; for (const s of d.split(/(?=M)/)) { sp.setAttribute('d', s); best = Math.max(best, sp.getTotalLength()); } lens.set(d, best + 2); } return lens.get(d); }
