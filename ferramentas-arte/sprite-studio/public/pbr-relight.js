/**
 * Visualizador WebGL de Relight 2D->3D PRO (Vídeo 4):
 * - Albedo + Normal Map + Depth Map + Roughness Map
 * - Luz pontual 3D arrastável + Rim Light (contraluz colorida estilo Hades/Aura)
 * - Efeito Parallax 2.5D guiado pelo Depth Map
 * - 5 modos de inspeção: Iluminado 3D, Dividido (Antes × Depois), Normal, Depth e Roughness
 */

const VS_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FS_SRC = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uAlbedo;
uniform sampler2D uNormal;
uniform sampler2D uDepth;
uniform sampler2D uRough;
uniform vec3 uLightPos;
uniform vec3 uLightColor;
uniform vec3 uRimColor;
uniform float uLightEnergy;
uniform float uLightRange;
uniform float uAmbient;
uniform float uSpecPower;
uniform float uRimStrength;
uniform float uParallax;
uniform float uAspect;
uniform float uViewMode; // 0=lit, 1=split, 2=normal, 3=depth, 4=rough

void main() {
  vec2 uv = vUv;
  if (uParallax > 0.001) {
    float d0 = texture2D(uDepth, uv).r;
    vec2 shift = (vec2(uLightPos.x, uLightPos.y) - vec2(0.5)) * (d0 - 0.5) * uParallax * 0.045;
    uv = clamp(uv - shift, 0.001, 0.999);
  }

  vec4 alb = texture2D(uAlbedo, uv);
  if (alb.a < 0.05) discard;

  vec3 nrmTex = texture2D(uNormal, uv).rgb;
  vec3 nrm = normalize(nrmTex * 2.0 - 1.0);
  float depth = texture2D(uDepth, uv).r;
  float rough = clamp(texture2D(uRough, uv).r, 0.12, 1.0);

  if (uViewMode > 1.5 && uViewMode < 2.5) { gl_FragColor = vec4(nrmTex, alb.a); return; }
  if (uViewMode > 2.5 && uViewMode < 3.5) { gl_FragColor = vec4(vec3(depth), alb.a); return; }
  if (uViewMode > 3.5) { gl_FragColor = vec4(vec3(rough), alb.a); return; }

  // Modo Split: esquerda = 2D original sem luz, direita = 3D PBR iluminado
  if (uViewMode > 0.5 && uViewMode < 1.5) {
    if (abs(vUv.x - 0.5) < 0.003) {
      gl_FragColor = vec4(1.0, 0.8, 0.25, 1.0);
      return;
    }
    if (vUv.x < 0.5) {
      gl_FragColor = alb;
      return;
    }
  }

  vec3 fragPos = vec3(uv.x * uAspect, uv.y, depth * 0.20);
  vec3 lightPos = vec3(uLightPos.x * uAspect, uLightPos.y, uLightPos.z);
  vec3 toLight = lightPos - fragPos;
  float dist = length(toLight);
  vec3 L = toLight / max(dist, 0.0001);

  float atten = clamp(1.0 - dist / max(0.05, uLightRange), 0.0, 1.0);
  atten = atten * atten;

  float ndl = max(dot(nrm, L), 0.0);
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 H = normalize(L + V);
  float shininess = mix(52.0, 4.0, rough);
  float spec = pow(max(dot(nrm, H), 0.0), shininess) * (1.0 - rough) * uSpecPower;

  // Rim light de borda (estilo Hades / Aura)
  float rimFactor = pow(clamp(1.0 - max(dot(nrm, V), 0.0), 0.0, 1.0), 2.4) * uRimStrength;

  vec3 ambientCol = alb.rgb * vec3(0.62, 0.76, 1.0) * uAmbient;
  vec3 litCol = alb.rgb * uLightColor * ndl * uLightEnergy * atten;
  vec3 specCol = uLightColor * spec * uLightEnergy * atten;
  vec3 rimCol = uRimColor * rimFactor * (0.4 + 0.6 * depth);

  vec3 finalCol = ambientCol + litCol + specCol + rimCol;
  finalCol = finalCol / (finalCol + vec3(0.72)) * 1.44;
  gl_FragColor = vec4(finalCol, alb.a);
}
`;

export class RelightRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = canvas.getContext('webgl', { premultipliedAlpha: false, alpha: true, preserveDrawingBuffer: true });
    this.ready = false;
    this.textures = {};
    this.aspect = 1;
    if (!this.gl) return;
    this._init();
  }

  _compile(type, src) {
    const gl = this.gl;
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.error('Relight shader error:', gl.getShaderInfoLog(sh));
    }
    return sh;
  }

  _init() {
    const gl = this.gl;
    const prog = gl.createProgram();
    gl.attachShader(prog, this._compile(gl.VERTEX_SHADER, VS_SRC));
    gl.attachShader(prog, this._compile(gl.FRAGMENT_SHADER, FS_SRC));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    this.prog = prog;

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    for (const key of ['albedo', 'normal', 'depth', 'rough']) {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      this.textures[key] = tex;
    }
  }

  uploadMaps(albedoImg, normalImg, depthImg, roughImg) {
    if (!this.gl) return;
    const gl = this.gl;
    this.aspect = albedoImg.width / Math.max(1, albedoImg.height);
    for (const [k, img] of [['albedo', albedoImg], ['normal', normalImg], ['depth', depthImg], ['rough', roughImg]]) {
      gl.bindTexture(gl.TEXTURE_2D, this.textures[k]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    }
    this.ready = true;
  }

  render(opts) {
    if (!this.gl || !this.ready) return;
    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0.05, 0.06, 0.10, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    gl.useProgram(this.prog);
    for (const [uName, tKey, unit] of [['uAlbedo', 'albedo', 0], ['uNormal', 'normal', 1], ['uDepth', 'depth', 2], ['uRough', 'rough', 3]]) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, this.textures[tKey]);
      gl.uniform1i(gl.getUniformLocation(this.prog, uName), unit);
    }

    gl.uniform3f(gl.getUniformLocation(this.prog, 'uLightPos'), opts.lx, opts.ly, opts.lz);
    gl.uniform3f(gl.getUniformLocation(this.prog, 'uLightColor'), opts.r, opts.g, opts.b);
    gl.uniform3f(gl.getUniformLocation(this.prog, 'uRimColor'), opts.rimR ?? 0.35, opts.rimG ?? 0.78, opts.rimB ?? 1.0);
    gl.uniform1f(gl.getUniformLocation(this.prog, 'uLightEnergy'), opts.energy);
    gl.uniform1f(gl.getUniformLocation(this.prog, 'uLightRange'), opts.range);
    gl.uniform1f(gl.getUniformLocation(this.prog, 'uAmbient'), opts.ambient);
    gl.uniform1f(gl.getUniformLocation(this.prog, 'uSpecPower'), opts.spec);
    gl.uniform1f(gl.getUniformLocation(this.prog, 'uRimStrength'), opts.rim ?? 0.65);
    gl.uniform1f(gl.getUniformLocation(this.prog, 'uParallax'), opts.parallax ?? 0.45);
    gl.uniform1f(gl.getUniformLocation(this.prog, 'uAspect'), this.aspect);
    gl.uniform1f(gl.getUniformLocation(this.prog, 'uViewMode'), Number(opts.viewMode ?? 0));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
