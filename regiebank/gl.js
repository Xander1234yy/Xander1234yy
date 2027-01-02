/* Regiebank – GPU-compositor (WebGL 1). Tekent rechthoeken met textuur of kleur,
   met optionele wipe-masker, chroma key en luma key. Coördinaten in pixels, oorsprong linksboven. */
window.RBGL = function RBGL(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const VS = `
precision highp float;
attribute vec2 aPos;
uniform vec4 uDst; uniform vec2 uVp; uniform vec4 uUv; uniform float uRot;
varying vec2 vUv; varying vec2 vPx;
void main(){
  vec2 hs = uDst.zw * 0.5, o = aPos * uDst.zw - hs;
  float cs = cos(uRot), sn = sin(uRot);
  vec2 px = uDst.xy + hs + vec2(o.x * cs - o.y * sn, o.x * sn + o.y * cs);
  vPx = px;
  vUv = mix(uUv.xy, uUv.zw, aPos);
  gl_Position = vec4(px.x / uVp.x * 2.0 - 1.0, 1.0 - px.y / uVp.y * 2.0, 0.0, 1.0);
}`;
  const FS = `
precision highp float;
varying vec2 vUv; varying vec2 vPx;
uniform sampler2D uTex; uniform int uUseTex; uniform vec4 uColor; uniform float uAlpha;
uniform vec2 uVp; uniform int uWipe; uniform float uP; uniform float uSoft; uniform float uBw; uniform vec3 uBc;
uniform int uChroma; uniform vec2 uKey; uniform float uSim; uniform float uSmooth; uniform float uSpill; uniform int uKeyDom;
uniform int uLuma;
void main(){
  vec4 c = uUseTex == 1 ? texture2D(uTex, vUv) : uColor;
  float a = c.a;
  if (uWipe > 0) {
    /* d = afstand (pixels) tot de wipe-rand: negatief = binnen (nieuw beeld). Rand schuift ver genoeg door dat zachte rand en kader bij 0 en 1 helemaal weg zijn */
    float pad = uSoft + uBw + 1.0, d;
    vec2 m = vPx - uVp * 0.5;
    if (uWipe == 1) d = vPx.x - mix(-pad, uVp.x + pad, uP);
    else if (uWipe == 2) d = vPx.y - mix(-pad, uVp.y + pad, uP);
    else if (uWipe == 3) d = length(m) - mix(-pad, length(uVp) * 0.5 + pad, uP);
    else if (uWipe == 4) d = (abs(m.x) + abs(m.y)) * 0.7071 - mix(-pad, (uVp.x + uVp.y) * 0.5 * 0.7071 + pad, uP);
    else if (uWipe == 5) d = abs(m.x) - mix(-pad, uVp.x * 0.5 + pad, uP);
    else d = max(abs(m.x) / uVp.x, abs(m.y) / uVp.y) * uVp.x - mix(-pad, uVp.x * 0.5 + pad, uP);
    float s = max(uSoft * 0.5, 0.75), hb = uBw * 0.5;
    float inner = 1.0 - smoothstep(-s, s, d + hb), cov = 1.0 - smoothstep(-s, s, d - hb);
    if (cov <= 0.001) discard;
    if (uBw > 0.0) c.rgb = mix(uBc, c.rgb, inner / cov);
    a = mix(1.0, a, inner / cov) * cov;
  }
  if (uChroma == 1) {
    vec3 rgb = c.rgb * 255.0;
    float cb = -0.169 * rgb.r - 0.331 * rgb.g + 0.5 * rgb.b;
    float cr = 0.5 * rgb.r - 0.419 * rgb.g - 0.081 * rgb.b;
    float d = distance(vec2(cb, cr), uKey);
    float k = clamp((d - uSim * 255.0) / max(1.0, uSmooth * 255.0), 0.0, 1.0);
    a *= k;
    if (uSpill > 0.0 && dot(vec2(cb, cr), uKey) > 0.0) {
      if (uKeyDom == 1) { float lim = (c.r + c.b) * 0.5; if (c.g > lim) c.g -= (c.g - lim) * uSpill; }
      else if (uKeyDom == 2) { float lim = (c.r + c.g) * 0.5; if (c.b > lim) c.b -= (c.b - lim) * uSpill; }
    }
  }
  if (uLuma == 1) a *= smoothstep(0.04, 0.18, max(c.r, max(c.g, c.b)));
  gl_FragColor = vec4(c.rgb, a * uAlpha);
}`;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  let prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  } catch (e) { console.warn('WebGL-shader faalt', e); return null; }
  gl.useProgram(prog);
  const U = {};
  ['uDst', 'uVp', 'uUv', 'uRot', 'uSoft', 'uBw', 'uBc', 'uTex', 'uUseTex', 'uColor', 'uAlpha', 'uWipe', 'uP', 'uChroma', 'uKey', 'uSim', 'uSmooth', 'uSpill', 'uKeyDom', 'uLuma'].forEach((n) => { U[n] = gl.getUniformLocation(prog, n); });
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.uniform1i(U.uTex, 0);
  let vpW = 1, vpH = 1, frameNo = 0;
  const texs = new Map();
  let lost = false;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; });

  function tex(key, src, ver) {
    let t = texs.get(key);
    if (!t) {
      t = { tex: gl.createTexture(), frame: -1 };
      gl.bindTexture(gl.TEXTURE_2D, t.tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      texs.set(key, t);
    }
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    /* alleen uploaden als er echt een nieuw beeld is: zelfde versie = textuur van vorige keer hergebruiken
       (een stilstaand testbeeld of een video die geen nieuw frame heeft kost dan niets) */
    if (t.frame !== frameNo && (ver === undefined || ver !== t.ver || src !== t.src)) {
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); t.ver = ver; t.src = src; } catch (e) { return null; }
    }
    t.frame = frameNo;
    return t.tex;
  }
  function viewport(x, y, w, h, canvasH) {
    gl.viewport(x, canvasH - y - h, w, h);
    gl.enable(gl.SCISSOR_TEST); gl.scissor(x, canvasH - y - h, w, h);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    vpW = w; vpH = h;
    gl.uniform2f(U.uVp, w, h);
  }
  const WIPES = { h: 1, v: 2, circle: 3, diamond: 4, barn: 5, box: 6 };
  function draw(o) {
    gl.uniform4f(U.uDst, o.x || 0, o.y || 0, o.w ?? vpW, o.h ?? vpH);
    const uv = o.uv || [0, 0, 1, 1];
    gl.uniform4f(U.uUv, uv[0], uv[1], uv[2], uv[3]);
    if (o.tex) { gl.bindTexture(gl.TEXTURE_2D, o.tex); gl.uniform1i(U.uUseTex, 1); }
    else { const c = o.color || [0, 0, 0, 1]; gl.uniform4f(U.uColor, c[0], c[1], c[2], c[3] ?? 1); gl.uniform1i(U.uUseTex, 0); }
    gl.uniform1f(U.uAlpha, o.alpha ?? 1);
    gl.uniform1i(U.uWipe, o.wipe ? WIPES[o.wipe.type] || 1 : 0);
    gl.uniform1f(U.uP, o.wipe ? o.wipe.p : 0);
    gl.uniform1f(U.uSoft, o.wipe ? o.wipe.soft || 0 : 0); gl.uniform1f(U.uBw, o.wipe ? o.wipe.bw || 0 : 0);
    { const c = o.wipe?.bc || [1, 1, 1]; gl.uniform3f(U.uBc, c[0], c[1], c[2]); }
    gl.uniform1f(U.uRot, o.rot || 0);
    if (o.chroma) {
      const k = o.chroma;
      gl.uniform1i(U.uChroma, 1); gl.uniform2f(U.uKey, k.cb, k.cr); gl.uniform1f(U.uSim, k.sim); gl.uniform1f(U.uSmooth, k.smooth);
      gl.uniform1f(U.uSpill, k.spill); gl.uniform1i(U.uKeyDom, k.dom);
    } else gl.uniform1i(U.uChroma, 0);
    gl.uniform1i(U.uLuma, o.luma ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
  return {
    gl, tex, viewport, draw,
    frame() { frameNo++; return !lost && !gl.isContextLost(); },
    forget(key) { const t = texs.get(key); if (t) { gl.deleteTexture(t.tex); texs.delete(key); } },
  };
};
