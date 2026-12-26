/**
 * Marionnette de Gallu. L'illustration est découpée en calques (corps, basse, deux mains, pouce, manche), chacun posé
 * sur une maille souple. Chaque calque tourne autour de sa vraie articulation, et les quatre cordes sont dessinées en direct.
 * Les coordonnées sont celles de l'illustration, en pixels (1024 × 1024).
 */
import { galluBus } from './galluBus';

/** Cadre montré : l'illustration, avec de la place au-dessus pour sauter. */
export const VIEW = { x: 56, y: 0, w: 976, h: 960 };

/** Du fond vers l'avant : [rôle, x, y, largeur, hauteur, x dans la planche, y dans la planche]. */
const LAYERS = [
  [0, 0, 0, 1024, 1024, 0, 0], // corps
  [3, 729, 418, 38, 38, 1500, 16], // pouce gauche, derrière le manche
  [1, 260, 290, 750, 640, 1284, 290], // basse
  [2, 669, 436, 139, 207, 1300, 16], // main gauche
  [4, 276, 545, 205, 151, 1040, 16], // main droite
  [5, 259, 426, 181, 186, 1580, 16], // manche de chemise
] as const;
/** Les cordes passent au-dessus de la basse et sous les mains. */
const STRINGS_AFTER = 2;

/** Repère de la basse : origine au chevalet, x vers le sillet. Mi, La, Ré, Sol : écart au chevalet, au sillet, épaisseur. */
const SCALE = 573;
const STRINGS = [[-22, -14.4, 4.4], [-7.3, -4.8, 3.7], [7.3, 4.8, 3], [22, 14.4, 2.4]] as const;
const fretX = (n: number) => SCALE * 2 ** (-n / 12);

const MOTION = `
uniform float fret, wave, handY, elbow, rock, breath, lean, bob, hop, squash, spin;
uniform vec4 view;
const vec2 ALONG = vec2(.8334, -.5527);
const vec2 ACROSS = vec2(.5527, .8334);
float bump(vec2 d, vec2 r) { d /= r; return exp(-dot(d, d)); }
vec2 turn(vec2 v, vec2 c, float a) { v -= c; float s = sin(a), k = cos(a); return c + vec2(k * v.x - s * v.y, s * v.x + k * v.y); }
/** La basse balance autour de l'attache de sa sangle. */
vec2 swing(vec2 v) { return turn(v, vec2(575., 507.), rock); }
/** Tout le personnage part des pieds, qui restent plantés. */
vec4 stand(vec2 v, float h) {
  float tall = (905. - v.y) / 800.;
  v.x = 505. + (v.x - 505.) * (1. - .55 * (breath + squash) * h);
  v.y = 905. - (905. - v.y) * (1. + (breath + squash) * h);
  v.y += bob * h;
  v.x += lean * h * tall * 800.;
  v.y += hop;
  // Pirouette : la marionnette de papier tourne sur elle-même.
  v.x = 544. + (v.x - 544.) * cos(spin);
  vec2 n = (v - view.xy) / view.zw;
  return vec4(n.x * 2. - 1., 1. - n.y * 2., 0., 1.);
}`;

const VERTEX = `
attribute vec2 p;
varying vec2 q, uv;
uniform float head, headX, headY, comb, wattle, jaw, tail, tailWave, tap, index, middle, press1, press2, press3;
uniform float part;
uniform vec4 box;
uniform vec2 sheet;
${MOTION}
vec2 body(vec2 p) {
  vec2 v = p;
  // Bec : la partie basse remonte vers la partie haute, en entraînant le haut des barbillons.
  float wJaw = smoothstep(296., 318., p.y) * (1. - smoothstep(332., 400., p.y)) * smoothstep(512., 572., p.x) * (1. - smoothstep(592., 628., p.x));
  v.y -= 15. * jaw * wJaw;
  // Barbillons et crête suivent la tête avec un temps de retard.
  float wWattle = smoothstep(318., 385., p.y) * (1. - smoothstep(398., 440., p.y)) * smoothstep(498., 520., p.x) * (1. - smoothstep(592., 616., p.x));
  v.x += wattle * wWattle;
  float up = clamp((222. - p.y) / 125., 0., 1.) * smoothstep(395., 415., p.x) * (1. - smoothstep(605., 640., p.x));
  v.x += comb * up * up;
  v.y += abs(comb) * .18 * up * up;
  // Tête : pivote à la base du cou.
  float wHead = (1. - smoothstep(330., 480., p.y)) * smoothstep(330., 400., p.x) * (1. - smoothstep(640., 720., p.x));
  v = mix(v, turn(v, vec2(520., 468.), head) + vec2(headX, headY), wHead);
  // Queue : le bout bouge plus que la base, comme une plume.
  float far = clamp((345. - p.x) / 235., 0., 1.);
  float wTail = smoothstep(0., .35, far) * smoothstep(330., 380., p.y) * (1. - smoothstep(715., 760., p.y));
  v = mix(v, turn(v, vec2(335., 580.), tail * (.35 + .9 * far) + tailWave * far * sin(p.y * .017)), wTail);
  // La manche gauche suit la main sur le manche de la basse.
  v += ALONG * fret * .6 * bump(p - vec2(700., 570.), vec2(46., 80.));
  // Pointe du pied droit : le talon reste au sol.
  float wToe = smoothstep(590., 660., p.x) * smoothstep(838., 872., p.y) * (1. - smoothstep(690., 740., p.x));
  v.y -= tap * wToe * smoothstep(585., 690., p.x);
  return v;
}
void main() {
  q = box.xy + p * box.zw;
  uv = (sheet + p * box.zw) / vec2(2048., 1024.);
  vec2 v = q;
  float h = 1.;
  if (part < .5) {
    v = body(q);
    h = 1. - smoothstep(560., 905., q.y);
  } else if (part < 1.5) {
    v = swing(q);
  } else if (part < 2.5) {
    // Trois doigts qui appuient chacun leur tour ; la main entière glisse, ou se lève pour saluer.
    v -= ACROSS * press1 * bump(q - vec2(752., 450.), vec2(28., 18.));
    v -= ACROSS * press2 * bump(q - vec2(722., 469.), vec2(24., 14.));
    v -= ACROSS * press3 * bump(q - vec2(717., 489.), vec2(24., 14.));
    v = mix(swing(v + ALONG * fret), turn(v, vec2(694., 612.), wave), step(.001, wave) * smoothstep(0., .25, wave));
  } else if (part < 3.5) {
    v = swing(v + ALONG * fret + ACROSS * 30. * smoothstep(0., .15, wave));
  } else if (part < 4.5) {
    // Index et majeur pincent en alternance, comme un vrai bassiste.
    v -= ACROSS * index * bump(q - vec2(462., 618.), vec2(40., 17.));
    v -= ACROSS * middle * bump(q - vec2(462., 655.), vec2(44., 19.));
    v += ACROSS * handY * smoothstep(285., 400., q.x);
    v = swing(turn(v, vec2(312., 560.), elbow));
  } else {
    v = turn(v, vec2(405., 460.), elbow * .45);
  }
  gl_Position = stand(v, h);
}`;

/** Une corde : elle ne vibre qu'entre le chevalet et la case appuyée. */
const STRING_VERTEX = `
attribute vec2 p;
varying float side;
uniform vec4 string;
uniform float wide;
${MOTION}
void main() {
  float x = mix(-4., 573., p.x);
  float y = mix(string.x, string.y, p.x) + string.z * sin(3.14159 * clamp(x / string.w, 0., 1.)) + p.y * (wide * .5 + 1.);
  side = p.y * (wide * .5 + 1.);
  gl_Position = stand(swing(vec2(341., 732.) + ALONG * x + ACROSS * y), 1.);
}`;
const STRING_FRAGMENT = `
precision highp float;
varying float side;
uniform float wide, glow;
void main() {
  float a = 1. - smoothstep(wide * .5 - .6, wide * .5 + .8, abs(side));
  vec3 c = mix(vec3(.9, .86, .94), vec3(1., .84, .42), glow);
  gl_FragColor = vec4(c * a, a);
}`;

const FRAGMENT = `
precision highp float;
varying vec2 q, uv;
uniform sampler2D art;
uniform float part;
uniform vec2 look;
uniform float lid, smile;
const vec3 SKIN = vec3(.859, .439, .188);
const vec3 INK = vec3(.075, .04, .1);
vec4 eyelid(vec4 col, vec2 c, vec2 r, float floorY) {
  vec2 d = (q - c) / r;
  float inside = 1. - smoothstep(.97, 1.06, length(d));
  if (inside <= 0. || q.y > floorY) return col;
  float top = c.y - r.y * 1.08;
  float y = mix(top, floorY - 1., lid) + 2.5 * (1. - d.x * d.x) * lid;
  float cover = 1. - smoothstep(y - 1., y + .6, q.y);
  float line = smoothstep(.04, .2, lid) * (1. - smoothstep(1.1, 2.6, abs(q.y - y)));
  col.rgb = mix(col.rgb, SKIN, cover * inside);
  // Yeux rieurs : la joue remonte.
  float low = floorY - smile * r.y * (1.05 - .5 * d.x * d.x);
  float cheek = smoothstep(low - .6, low + 1., q.y) * step(.02, smile);
  float cheekLine = step(.02, smile) * (1. - smoothstep(1.1, 2.6, abs(q.y - low)));
  col.rgb = mix(col.rgb, SKIN, cheek * inside);
  col.rgb = mix(col.rgb, INK, max(line, cheekLine) * inside);
  return col;
}
void main() {
  if (part > .5) { gl_FragColor = texture2D(art, uv); return; }
  vec2 a = vec2(513.7, 252.), ra = vec2(20., 21.), b = vec2(584., 249.), rb = vec2(11., 17.);
  vec2 s = q;
  s -= look * (1. - smoothstep(.3, .92, length((q - a) / ra)));
  s -= look * .6 * (1. - smoothstep(.3, .92, length((q - b) / rb)));
  vec4 col = texture2D(art, s / vec2(2048., 1024.));
  col = eyelid(col, a, ra, 266. + (q.x - 513.) * .1);
  col = eyelid(col, b, rb, 254.5 + (q.x - 574.) * .42);
  gl_FragColor = col;
}`;

/** Ressort amorti : c'est lui qui donne du poids aux mouvements. */
class Spring {
  v = 0;
  constructor(public x = 0, private stiffness = 120, private damping = 14) {}
  step(target: number, dt: number): number {
    this.v += ((target - this.x) * this.stiffness - this.v * this.damping) * dt;
    this.x += this.v * dt;
    return this.x;
  }
}

const ease = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const DEG = Math.PI / 180;

const UNIFORMS = ['head', 'headX', 'headY', 'comb', 'wattle', 'jaw', 'tail', 'tailWave', 'tap', 'index', 'middle', 'press1', 'press2', 'press3', 'lid', 'smile'] as const;
const SHARED = ['fret', 'wave', 'handY', 'elbow', 'rock', 'breath', 'lean', 'bob', 'hop', 'squash', 'spin'] as const;
type Pose = Record<(typeof UNIFORMS)[number] | (typeof SHARED)[number], number> & { lookX: number; lookY: number };

export interface Puppet {
  /** Gallu remue le bec pendant ce nombre de millisecondes. */
  talk: (ms: number) => void;
  resize: () => void;
  start: () => void;
  stop: () => void;
  dispose: () => void;
}

/** Rend null si la carte graphique n'est pas disponible : l'appelant garde alors l'image fixe. */
export function createPuppet(canvas: HTMLCanvasElement, art: HTMLImageElement, shadow: HTMLElement | null, calm: boolean): Puppet | null {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl || gl.isContextLost()) return null;
  const shader = (type: number, source: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    return s;
  };
  const link = (vertex: string, fragment: string) => {
    const program = gl.createProgram()!;
    gl.attachShader(program, shader(gl.VERTEX_SHADER, vertex));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fragment));
    gl.bindAttribLocation(program, 0, 'p');
    gl.linkProgram(program);
    return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
  };
  const skin = link(VERTEX, FRAGMENT);
  const wire = link(STRING_VERTEX, STRING_FRAGMENT);
  if (!skin || !wire) return null;

  /** Maille rectangulaire ; `down` = 1 donne un simple ruban, pour les cordes. */
  const mesh = (across: number, down: number, place: (x: number, y: number) => [number, number]) => {
    const points: number[] = [];
    const triangles: number[] = [];
    for (let y = 0; y <= down; y++) for (let x = 0; x <= across; x++) points.push(...place(x / across, y / down));
    for (let y = 0; y < down; y++) for (let x = 0; x < across; x++) {
      const a = y * (across + 1) + x;
      const c = a + across + 1;
      triangles.push(a, a + 1, c, a + 1, c + 1, c);
    }
    const vertices = gl.createBuffer();
    const order = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, order);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(triangles), gl.STATIC_DRAW);
    return {
      use: () => {
        gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, order);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      },
      draw: () => gl.drawElements(gl.TRIANGLES, triangles.length, gl.UNSIGNED_SHORT, 0),
      free: () => {
        gl.deleteBuffer(vertices);
        gl.deleteBuffer(order);
      },
    };
  };
  gl.enableVertexAttribArray(0);
  const fine = mesh(128, 128, (x, y) => [x, y]);
  const coarse = mesh(24, 24, (x, y) => [x, y]);
  const ribbon = mesh(40, 1, (x, y) => [x, y * 2 - 1]);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);
  const locate = (program: WebGLProgram, names: readonly string[]) => Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(program, n)]));
  const at = locate(skin, [...UNIFORMS, ...SHARED, 'view', 'look', 'part', 'box', 'sheet']);
  const atWire = locate(wire, [...SHARED, 'view', 'string', 'wide', 'glow']);
  for (const [program, where] of [[skin, at], [wire, atWire]] as const) {
    gl.useProgram(program);
    gl.uniform4f(where.view, VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  }

  const head = new Spring(0, 90, 11);
  const headY = new Spring(0, 160, 15);
  const comb = new Spring(0, 150, 7);
  const wattle = new Spring(0, 95, 6);
  const tail = new Spring(0, 55, 6);
  const lean = new Spring(0, 60, 11);
  const bob = new Spring(0, 260, 20);
  const index = new Spring(0, 620, 24);
  const middle = new Spring(0, 620, 24);
  const press = [new Spring(0, 380, 26), new Spring(0, 380, 26), new Spring(0, 380, 26)];
  const handY = new Spring(0, 240, 24);
  const elbow = new Spring(0, 170, 15);
  const fret = new Spring(0, 150, 21);
  const wave = new Spring(0, 90, 15);
  const rock = new Spring(0, 70, 9);
  const bounce = new Spring(0, 260, 15);
  const jaw = new Spring(0, 420, 30);
  const lookX = new Spring(0, 130, 20);
  const lookY = new Spring(0, 130, 20);

  let raf = 0;
  let last = 0;
  let clock = Math.random() * 20;
  let blinkAt = 1.5;
  let blinkTwice = false;
  let gazeUntil = 0;
  let gaze = { x: 0, y: 0 };
  let gesture = { kind: '', from: 0, next: 4 };
  let talkUntil = 0;
  let pointer = { x: 0, y: 0, at: -1e9 };
  let playMix = 0;
  /** Dernière attaque entendue, doigt qui a pincé, position de la main gauche, et énergie de chaque corde. */
  let heard = galluBus.pluckAt;
  let bounced = galluBus.eventAt;
  let finger = 0;
  let strokeAt = -1e9;
  let string = 1;
  let held = 0;
  let position = 2;
  let lickStep = -1;
  const energy = [0, 0, 0, 0];
  const stop = [SCALE, SCALE, SCALE, SCALE];

  const strike = (now: number, onString: number, onFret: number) => {
    string = Math.max(0, Math.min(3, onString));
    held = onFret;
    finger = 1 - finger;
    strokeAt = now;
    energy[string] = 1;
    stop[string] = fretX(Math.min(onFret, 17));
    // Une case par doigt : la main ne se déplace que si la note sort de ses quatre cases.
    if (onFret > 0 && onFret < position) position = onFret;
    else if (onFret > position + 3) position = onFret - 3;
  };

  const onPointer = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width * 0.5);
    const dy = e.clientY - (r.top + r.height * 0.27);
    const len = Math.hypot(dx, dy) || 1;
    const reach = Math.min(1, len / 160);
    pointer = { x: (dx / len) * reach, y: (dy / len) * reach, at: performance.now() };
  };
  window.addEventListener('pointermove', onPointer, { passive: true });

  function pose(now: number, dt: number): Pose {
    clock += dt;
    const bus = galluBus;
    const age = (now - bus.eventAt) / 1000;
    const event = age < 2 ? bus.event : null;
    const talking = now < talkUntil;
    playMix += ((bus.playing ? 1 : 0) - playMix) * Math.min(1, dt * 5);

    // En musique : tout part du temps réellement joué.
    const beats = bus.beat + (bus.playing ? ((now - bus.beatAt) / 60_000) * bus.bpm : 0);
    const phase = beats - Math.floor(beats);
    const hit = Math.exp(-phase * 4.5) * playMix;
    const counted = Math.exp(-Math.max(0, now - bus.countAt) / 130);
    const sway = Math.sin(Math.PI * beats) * playMix;
    const idle = 1 - playMix;

    // Au repos : respiration, et un petit geste de temps en temps.
    if (clock > gesture.next) {
      const kinds = ['penche', 'pied', 'queue', 'notes', 'secoue'];
      gesture = { kind: kinds[Math.floor(Math.random() * kinds.length)], from: clock, next: clock + 5 + Math.random() * 5 };
    }
    const g = clock - gesture.from;
    const doing = (kind: string, seconds: number) => (gesture.kind === kind && g < seconds && idle > 0.6 ? 1 : 0);
    const tilt = doing('penche', 2.2) * Math.sin((g / 2.2) * Math.PI) * 9;
    const shake = doing('secoue', 0.9) * Math.sin(g * 26) * 5 * (1 - g / 0.9);
    const lick = doing('notes', 1.6);

    // Petite phrase jouée dans le vide : fondamentale, quinte, octave.
    if (lick) {
      const step = Math.floor(g * 3.4);
      if (step !== lickStep) {
        const [onString, onFret] = [[1, 3], [2, 5], [3, 5], [2, 5], [1, 3], [0, 3]][step % 6];
        strike(now, onString, onFret);
      }
      lickStep = step;
    } else lickStep = -1;
    if (bus.pluckAt !== heard) {
      heard = bus.pluckAt;
      strike(now, bus.string, bus.fret);
    }

    let raise = 0;
    let hop = 0;
    let squash = 0;
    let smile = 0;
    let spin = 0;
    let dance = 0;
    let headDeg = Math.sin(clock * 0.9) * 1.6 * idle + tilt + shake + 8 * hit + 8 * counted + sway * 3.6;
    let headTarget = 9 * hit + 8 * counted;
    let tailDeg = Math.sin(clock * 1.25) * 3.5 * idle + sway * 9 + doing('queue', 1.4) * Math.sin(g * 14) * 9;
    if (event === 'bravo') {
      // Deux sauts : on se tasse, on décolle, on se tasse à l'arrivée.
      const t = age / 0.62;
      const u = t % 1;
      if (t < 2) {
        const air = u > 0.18 ? Math.sin(((u - 0.18) / 0.82) * Math.PI) : 0;
        hop = -58 * air * (t < 1 ? 1 : 0.7);
        squash = u < 0.18 ? -0.07 * Math.sin((u / 0.18) * Math.PI) : 0.022 * air;
        tailDeg += Math.sin(age * 22) * 9;
      }
      smile = ease(0, 0.15, age) * (1 - ease(1.6, 2, age));
      headDeg += Math.sin(age * 10) * 4;
    } else if (event === 'courage') {
      headDeg += -9 * ease(0, 0.3, age) * (1 - ease(1.5, 2, age));
      headTarget += Math.sin(Math.min(age, 1.2) * 10.5) * 7 * (1 - ease(1, 1.4, age));
    } else if (event === 'coucou') {
      headDeg += Math.sin(age * 9) * 7 * (1 - ease(0.8, 1.4, age));
      // La main gauche lâche le manche et salue.
      raise = ease(0, 0.18, age) * (1 - ease(1.25, 1.6, age)) * (40 + 15 * Math.sin(age * 15));
      hop = -26 * Math.max(0, Math.sin(Math.min(1, age / 0.4) * Math.PI));
      smile = ease(0, 0.1, age) * (1 - ease(1, 1.4, age)) * 0.8;
    }

    if (event === 'joue') {
      // Il danse d'un pied sur l'autre, une note de chaque côté, de plus en plus fort.
      const power = Math.min(1, 0.4 + bus.combo * 0.06);
      const side = bus.combo % 2 ? 1 : -1;
      const fade = 1 - ease(0.45, 1, age);
      if (bounced !== bus.eventAt) bounce.v -= 950 * power;
      dance = side * 4.5 * power * fade;
      headDeg -= side * 10 * power * fade;
      headTarget += 12 * power * Math.exp(-age * 8);
      tailDeg += side * 14 * power * fade;
      smile = 0.8 * (1 - ease(0.9, 1.4, age));
    } else if (event === 'pirouette' || event === 'final') {
      spin = 2 * Math.PI * ease(0.1, 0.8, age);
      hop = -46 * Math.sin(ease(0.05, 0.85, age) * Math.PI);
      squash = age < 0.1 ? -0.06 * Math.sin((age / 0.1) * Math.PI) : 0;
      smile = ease(0, 0.15, age) * (1 - ease(1.5, 2, age));
      if (event === 'final' && age > 0.85) {
        // La fin de l'air : un salut, puis un petit saut de joie.
        const t = Math.min(1, (age - 0.85) / 0.55);
        hop = -40 * Math.sin(t * Math.PI);
        headTarget += 16 * Math.sin(ease(1.4, 1.95, age) * Math.PI);
        tailDeg += Math.sin(age * 22) * 9;
      }
    } else if (event === 'rock') {
      const fade = 1 - ease(1.1, 1.6, age);
      headTarget += 20 * Math.abs(Math.sin(age * 9)) * fade;
      headDeg += 9 * Math.sin(age * 18) * fade;
      dance = 2 * Math.sin(age * 9) * fade;
      smile = 0.6 * fade;
    }
    bounced = bus.eventAt;
    hop += Math.min(4, bounce.step(0, dt));

    const h = head.step(headDeg, dt);
    headY.step(headTarget, dt);
    // La crête, les barbillons et la queue sont tirés par la vitesse de la tête et du corps.
    comb.step(-head.v * 0.55 + sway * 5 + Math.sin(clock * 1.7) * 1.2, dt);
    wattle.step(-head.v * 0.42 - lean.v * 1.4 + Math.sin(clock * 1.3) * 1, dt);
    tail.step(tailDeg - lean.v * 0.6, dt);
    lean.step((sway * 2.6 + Math.sin(clock * 0.55) * 0.5 * idle + tilt * 0.12 + dance), dt);
    bob.step(20 * hit + 9 * counted, dt);

    const stroke = (now - strokeAt) / 1000;
    const strumming = playMix > 0.4 || lick > 0 || ((event === 'joue' || event === 'final') && age < 1.2);
    const pinch = stroke < 0.08 ? 30 : 0;
    index.step(finger === 0 ? pinch : 0, dt);
    middle.step(finger === 1 ? pinch : 0, dt);
    handY.step(strumming ? [-12, 0, 11, 21][string] : 0, dt);
    elbow.step((strumming ? 2.5 * Math.exp(-stroke * 9) : 0) + sway * 1.5 + Math.sin(clock * 1.1) * 0.8 * idle, dt);
    // L'index se pose au milieu de la vraie case ; au-delà de la 7e, le bras de Gallu est trop court.
    const reach = (fretX(position) + fretX(position - 1)) / 2 - 499;
    fret.step(strumming ? Math.max(-90, Math.min(48, reach)) : 0, dt);
    const down = strumming && held > 0 ? Math.min(2, held - position) : -1;
    press.forEach((s, i) => s.step(!strumming ? 0 : i === down ? [11, 7, 2, -3][string] : -6, dt));
    wave.step(raise * DEG, dt);
    rock.step(sway * 1.7 - 1.2 * hit - (event === 'bravo' && age < 1.3 ? 3 * Math.sin(age * 10) : 0) + Math.sin(clock * 0.8) * 0.5 * idle, dt);
    for (let i = 0; i < 4; i++) energy[i] *= Math.exp(-dt * (bus.playing || lick ? 2.6 : 1.8));

    const speak = talking ? 0.5 + 0.5 * Math.sin(now * 0.021) * Math.sin(now * 0.0127 + 1) : 0.12 + 0.1 * Math.sin(clock * 0.7) + hit * 0.25;
    jaw.step(event === 'bravo' || event === 'final' ? 0 : speak, dt);

    if (clock > blinkAt + 0.17) {
      blinkTwice = !blinkTwice && Math.random() < 0.25;
      blinkAt = clock + (blinkTwice ? 0.08 : 1.8 + Math.random() * 3.6);
    }
    const b = (clock - blinkAt) / 0.17;
    const lid = b > 0 && b < 1 ? Math.sin(b * Math.PI) : 0;

    if (now - pointer.at < 2200 && !bus.playing) gaze = { x: pointer.x * 6, y: pointer.y * 5 };
    else if (clock > gazeUntil) {
      gazeUntil = clock + 0.9 + Math.random() * 2.4;
      // En jouant, il jette des coups d'œil à son manche.
      gaze = bus.playing && Math.random() < 0.5 ? { x: 5, y: 3 } : Math.random() < 0.45 ? { x: 0, y: 0 } : { x: (Math.random() - 0.5) * 10, y: (Math.random() - 0.5) * 5 };
    }

    // Le pied se lève après le temps et retombe pile dessus.
    const lift = ease(0.4, 0.75, phase) * (1 - ease(0.9, 1, phase));
    const tap = 34 * lift * playMix + doing('pied', 2.4) * 24 * Math.max(0, Math.sin(g * 7.8));

    return {
      head: h * DEG, headX: lean.x * 1.5, headY: headY.x, comb: comb.x, wattle: wattle.x, jaw: Math.max(-0.1, Math.min(1, jaw.x)),
      tail: tail.x * DEG, tailWave: 0.05 * Math.sin(clock * 1.9), index: index.x, middle: middle.x,
      press1: press[0].x, press2: press[1].x, press3: press[2].x, fret: fret.x, wave: Math.max(0, wave.x), handY: handY.x,
      elbow: elbow.x * DEG, rock: rock.x * DEG,
      breath: 0.008 * Math.sin(clock * 1.75) * idle, lean: lean.x * DEG, bob: bob.x, tap, hop, squash, spin, lid, smile,
      lookX: lookX.step(gaze.x, dt), lookY: lookY.step(gaze.y, dt),
    };
  }

  function drawStrings(now: number) {
    gl!.useProgram(wire);
    ribbon.use();
    STRINGS.forEach(([bridge, nut, wide], i) => {
      const buzz = calm ? 0 : energy[i] * (5.5 - i * 0.7) * Math.sin(now * (0.085 + i * 0.013));
      gl!.uniform4f(atWire.string, bridge, nut, buzz, stop[i]);
      gl!.uniform1f(atWire.wide, wide);
      gl!.uniform1f(atWire.glow, calm ? 0 : Math.min(1, energy[i] * 1.3));
      ribbon.draw();
    });
  }

  function draw(now: number) {
    const dt = Math.min(0.034, last ? (now - last) / 1000 : 0.016);
    last = now;
    const v = pose(now, dt);
    if (calm) for (const n of [...UNIFORMS, ...SHARED]) if (n !== 'lid' && n !== 'jaw' && n !== 'smile') v[n] = 0;
    gl!.useProgram(wire);
    for (const n of SHARED) gl!.uniform1f(atWire[n], v[n]);
    gl!.useProgram(skin);
    for (const n of [...UNIFORMS, ...SHARED]) gl!.uniform1f(at[n], v[n]);
    gl!.uniform2f(at.look, v.lookX, v.lookY);
    gl!.clear(gl!.COLOR_BUFFER_BIT);
    LAYERS.forEach(([part, x, y, w, h, sx, sy], i) => {
      const grid = part === 0 ? fine : coarse;
      gl!.useProgram(skin);
      grid.use();
      gl!.uniform1f(at.part, part);
      gl!.uniform4f(at.box, x, y, w, h);
      gl!.uniform2f(at.sheet, sx, sy);
      grid.draw();
      if (i === STRINGS_AFTER) drawStrings(now);
    });
    if (shadow) {
      const k = 1 + v.hop / 260;
      shadow.style.transform = `translateX(-50%) scaleX(${k})`;
      shadow.style.opacity = String(0.55 * k);
    }
  }
  const loop = (now: number) => {
    draw(now);
    raf = window.requestAnimationFrame(loop);
  };

  const resize = () => {
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    gl.viewport(0, 0, canvas.width, canvas.height);
    draw(performance.now());
  };
  resize();

  return {
    talk: (ms) => {
      talkUntil = performance.now() + ms;
    },
    resize,
    start: () => {
      if (raf) return;
      last = 0;
      raf = window.requestAnimationFrame(loop);
    },
    stop: () => {
      window.cancelAnimationFrame(raf);
      raf = 0;
    },
    dispose: () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onPointer);
      gl.deleteTexture(texture);
      for (const grid of [fine, coarse, ribbon]) grid.free();
      gl.deleteProgram(skin);
      gl.deleteProgram(wire);
    },
  };
}
