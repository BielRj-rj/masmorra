/**
 * Visualizador WebGL de Relight 2D->3D em tempo real (inspirado no Vídeo 4):
 * Ilumina qualquer sprite ou cenário 2D usando Albedo + Normal Map + Depth Map + Roughness Map
 * com luz pontual 3D arrastável colorida a 60 FPS.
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
uniform float uLightEnergy;
uniform float uLightRange;
uniform float uAmbient;
uniform float uSpecPower;
uniform float uAspect;

void main() {
  vec4 alb = texture2D(uAlbedo, vUv);
  if (alb.a < 0.05) discard;

  vec3 nrm = normalize(texture2D(uNormal, vUv).rgb * 2.0 - 1.0);
  float depth = texture2D(uDepth, vUv).r;
  float rough = clamp(texture2D(uRough, vUv).r, 0.12, 1.0);

  vec3 fragPos = vec3(vUv.x * uAspect, vUv.y, depth * 0.18);
  vec3 lightPos = vec3(uLightPos.x * uAspect, uLightPos.y, uLightPos.z);
  vec3 toLight = lightPos - fragPos;
  float dist = length(toLight);
  vec3 L = toLight / max(dist, 0.0001);

  float atten = clamp(1.0 - dist / max(0.05, uLightRange), 0.0, 1.0);
  atten = atten * atten;

  float ndl = max(dot(nrm, L), 0.0);
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 H = normalize(L + V);
  float shininess = mix(48.0, 4.0, rough);
  float spec = pow(max(dot(nrm, H), 0.0), shininess) * (1.0 - rough) * uSpecPower;

  // Contraste de temperatura: ambiente frio azul-ardósia vs luz pontual colorida
  vec3 ambientCol = alb.rgb * vec3(0.65, 0.78, 1.0) * uAmbient;
  vec3 litCol = alb.rgb * uLightColor * ndl * uLightEnergy * atten;
  vec3 specCol = uLightColor * spec * uLightEnergy * atten;

  vec3 finalCol = ambientCol + litCol + specCol;
  // Tonemap suave estilo filmic
  finalCol = finalCol / (finalCol + vec3(0.75)) * 1.45;
  gl_FragColor = vec4(finalCol, alb.a);
}
`;

export class RelightRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = canvas.getContext('webgl', { premultipliedAlpha: false, alpha: true });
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
    const mapPairs = [
      ['albedo', albedoImg],
      ['normal', normalImg],
      ['depth', depthImg],
      ['rough', roughImg],
    ];
    for (const [k, img] of mapPairs) {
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
    const units = [
      ['uAlbedo', 'albedo', 0],
      ['uNormal', 'normal', 1],
      ['uDepth', 'depth', 2],
      ['uRough', 'rough', 3],
    ];
    for (const [uName, tKey, unit] of units) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, this.textures[tKey]);
      gl.uniform1i(gl.getUniformLocation(this.prog, uName), unit);
    }

    gl.uniform3f(gl.getUniformLocation(this.prog, 'uLightPos'), opts.lx, opts.ly, opts.lz);
    gl.uniform3f(gl.getUniformLocation(this.prog, 'uLightColor'), opts.r, opts.g, opts.b);
    gl.uniform1f(gl.getUniformLocation(this.prog, 'uLightEnergy'), opts.energy);
    gl.uniform1f(gl.getUniformLocation(this.prog, 'uLightRange'), opts.range);
    gl.uniform1f(gl.getUniformLocation(this.prog, 'uAmbient'), opts.ambient);
    gl.uniform1f(gl.getUniformLocation(this.prog, 'uSpecPower'), opts.spec);
    gl.uniform1f(gl.getUniformLocation(this.prog, 'uAspect'), this.aspect);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
