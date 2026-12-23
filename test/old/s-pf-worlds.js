const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const span = (v, a, b) => clamp((v - a) / (b - a));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const REST = 0.34; // share of every colour step in which the picture stands still
const SLANT = 0.5; // the seam leans like the zip across the backpack
const ZOOM = 3; // camera steps after the colours: zip, buckle, all five backpacks
const ZIP = [0.5, 0.21]; // where the zip pulls sit in the front photo
const ZIP_MACRO = [0.474, 0.189]; // and in the close-up
const PULLS = 0.049; // distance between the two pulls in the front photo
const PULLS_MACRO = 0.111; // and in the close-up
// The five backpacks fly in formation: x and y in percent of the screen, size, turn, depth. First wide screens, then phones.
const WING = [
  [[28.5, 59, 0.6, -9, 0.7], [20, 50, 0.6, -10, 0.7]],
  [[10, 47, 0.42, -15, 0.4], [16, 72, 0.44, -14, 0.5]],
  [[71.5, 59, 0.6, 9, 0.7], [80, 50, 0.6, 10, 0.7]],
  [[90, 47, 0.42, 14, 0.4], [84, 72, 0.44, 13, 0.5]],
  [[50, 58.5, 0.74, 0, 1], [50, 60, 0.8, 0, 1]],
];

class PfWorlds extends HTMLElement {
  connectedCallback() {
    this.stage = this.querySelector('.w');
    this.worlds = [...this.querySelectorAll('.w__world')];
    this.says = [...this.querySelectorAll('.w__say>div')];
    this.inputs = [...this.querySelectorAll('input')];
    this.seam = this.querySelector('.w__seam');
    this.ui = this.querySelector('.w__ui');
    this.things = [...this.querySelectorAll('.w__things img')];
    this.thingsBox = this.querySelector('.w__things');
    this.macro = this.querySelector('.w__macro');
    this.push = this.querySelector('.w__push');
    this.pushImg = this.push.firstElementChild;
    this.veil = this.querySelector('.w__veil');
    this.star = this.querySelector('.w__star');
    this.rays = [...this.star.querySelectorAll('.bag')];
    this.sky = this.star.querySelector('.sky');
    this.five = this.star.querySelector('.w__five');
    this.clouds = [...this.star.querySelectorAll('.cloud')];
    this.tail = 0;
    this.caps = [...this.querySelectorAll('.w__cap')];
    this.last = this.worlds.length - 1;
    this.end = this.last + ZOOM;
    this.still = matchMedia('(prefers-reduced-motion: reduce)');
    this.pos = 0;
    // The scroll length is added with the first scroll, so a still page never shows an empty gap.
    this.extend = () => {
      if (this.still.matches || this.hasAttribute('data-long')) return;
      this.toggleAttribute('data-long', true);
      // Fetch and decode the later pictures ahead of time, so no scene opens on an empty frame.
      setTimeout(() => this.querySelectorAll('img[loading=lazy]').forEach((img) => { img.loading = 'eager'; img.decode?.().catch(() => {}); }), 500);
      this.wake();
    };
    this.onScroll = () => { this.extend(); this.wake(); };
    this.onResize = () => this.wake(true);
    addEventListener('scroll', this.onScroll, { passive: true });
    addEventListener('wheel', this.extend, { passive: true, once: true });
    addEventListener('touchstart', this.extend, { passive: true, once: true });
    addEventListener('resize', this.onResize);
    this.addEventListener('change', (event) => this.go(Number(event.target.value)));
    if (scrollY > 0) this.extend();
    this.querySelectorAll('.w__bag img').forEach((img) => img.decode?.().catch(() => {}));
    this.draw(this.goal());
  }

  disconnectedCallback() {
    removeEventListener('scroll', this.onScroll);
    removeEventListener('resize', this.onResize);
    cancelAnimationFrame(this.frame);
  }

  go(n) {
    if (this.still.matches) { this.draw(n); return; }
    this.extend();
    const room = this.offsetHeight - this.stage.offsetHeight - innerHeight;
    scrollTo({ top: this.getBoundingClientRect().top + scrollY + (room * n) / this.end, behavior: 'smooth' });
  }

  goal() {
    const run = this.offsetHeight - this.stage.offsetHeight - innerHeight; // during the last screen the next scene wipes in
    if (run <= 0) return 0;
    const y = -this.getBoundingClientRect().top;
    return y < run ? Math.max(0, y / run) * this.end : this.end + clamp((y - run) / innerHeight);
  }

  wake(now) {
    if (now) this.dirty = true;
    if (this.frame || this.still.matches) return;
    this.time = 0;
    this.frame = requestAnimationFrame((t) => this.tick(t));
  }

  tick(t) {
    this.frame = 0;
    const goal = this.goal();
    const dt = this.time ? clamp((t - this.time) / 1000, 0.004, 0.25) : 0.016;
    this.time = t;
    let next = this.pos + (goal - this.pos) * (1 - Math.exp(-dt * 9));
    if (Math.abs(goal - next) < 0.0008) next = goal;
    if (next !== this.pos || this.dirty) this.draw(next);
    this.dirty = false;
    if (next !== goal) this.frame = requestAnimationFrame((n) => this.tick(n));
  }

  // Shows el from the slanted seam to the right edge.
  cut(el, x, w, lean) {
    el.style.clipPath = x > 0 ? `polygon(${x}px 0,${w + lean}px 0,${w + lean}px 100%,${x - lean}px 100%)` : 'none';
  }

  draw(at) {
    this.pos = at;
    this.tail = clamp(at - this.end);
    at = Math.min(at, this.end);
    const p = Math.min(at, this.last);
    const i = Math.min(this.last - 1, Math.floor(p));
    const m = ease(clamp((p - i - REST / 2) / (1 - REST)));
    const w = this.stage.clientWidth;
    const h = this.stage.clientHeight;
    const lean = h * SLANT;
    const style = this.stage.style;

    const zoom = ease(span(at, this.last + 0.1, this.last + 0.92));
    const swap = ease(span(at, this.last + 1.18, this.last + 1.86));
    const out = span(at, this.last + 2.12, this.last + 2.92);

    let x = (w + lean) * (1 - m);
    let arc = Math.sin(Math.PI * m);
    this.worlds.forEach((el, n) => {
      const on = zoom < 1 && ((n === i && m < 1) || (n === i + 1 && m > 0));
      el.style.visibility = on ? 'visible' : 'hidden';
      el.toggleAttribute('data-on', on && !zoom);
      if (n === i + 1 && m < 1) this.cut(el, x, w, lean); else el.style.clipPath = 'none';
      if (on) el.style.setProperty('--wx', `${(n - i - m) * w * 0.09}px`);
    });
    style.setProperty('--ry', `${(m - 0.5) * arc * -46}deg`);
    style.setProperty('--rz', `${arc * -4}deg`);
    style.setProperty('--bs', 1 + arc * 0.07);
    style.setProperty('--by', `${arc * -h * 0.02}px`);

    this.things.forEach((el, n) => {
      const k = [1.3, 0.8, 1.7, 2, 1][n];
      const r = [24, -13, -28, 16, -16][n];
      const away = zoom * w * (el.offsetLeft + el.offsetWidth / 2 < w / 2 ? -0.62 : 0.62);
      el.style.transform = `translate(${away}px,${Math.sin(p * 1.9 + n * 1.7) * 26 * k - arc * 30 * k}px) rotate(${r + Math.sin(p * 1.4 + n) * 14 + arc * 16 * (n % 2 ? 1 : -1)}deg) scale(${1 + zoom * 1.6})`;
    });
    this.thingsBox.style.opacity = 1 - span(zoom, 0.25, 0.7);
    this.thingsBox.style.visibility = zoom < 0.7 ? 'visible' : 'hidden';

    this.camera(zoom, swap, out, w, h);

    if (swap > 0 && swap < 1) { x = (w + lean) * (1 - swap); arc = Math.sin(Math.PI * swap); }
    this.push.style.visibility = swap > 0 && out < 1 ? 'visible' : 'hidden';
    if (swap > 0 && out === 0) this.cut(this.push, swap < 1 ? x : 0, w, lean); else this.push.style.clipPath = 'none';
    const pull = ease(span(out, 0, 0.62));
    this.pushImg.style.transform = `translateY(${pull * h * -0.16}px) scale(${lerp(1.22, 1, swap) * lerp(1, 0.2, pull)}) rotate(${pull * -24}deg)`;
    this.pushImg.style.borderRadius = `${pull * 50}%`;
    this.push.style.opacity = 1 - span(out, 0.1, 0.36);

    const burst = span(out, 0.05, 1);
    const tail = this.tail;
    this.star.style.visibility = out > 0 ? 'visible' : 'hidden';
    this.star.style.opacity = span(out, 0, 0.3);
    const b = this.worlds[0].lastElementChild.offsetWidth;
    const narrow = w < 768 ? 1 : 0;
    const drift = at * 1.7;
    this.rays.forEach((el, n) => {
      const [x5, y5, size, turn, depth] = WING[n][narrow];
      const lead = n === this.last;
      const u = 1 - (1 - span(burst, lead ? 0 : 0.12 + (1 - depth) * 0.3, lead ? 0.85 : 0.72 + (1 - depth) * 0.4)) ** 3;
      const far = lead ? 1.75 : 0.16;
      const px5 = lerp(lead ? 50 : 50 + (x5 - 50) * 0.25, x5, u);
      const py5 = lerp(lead ? 62 : 40, y5, u) - tail * depth * 26;
      const roll = turn * u + Math.sin(drift + n * 1.4) * 2.2 + (lead ? (1 - u) * -16 : 0);
      el.style.transform = `translate(${((px5 - 50) / 100) * w}px,${((py5 - 50) / 100) * h + Math.sin(drift * 1.3 + n * 2) * 7 * depth}px) rotate(${roll}deg) scale(${lerp(far, size, u) * (1 + tail * depth * 0.08)})`;
      el.style.opacity = lead ? 1 : span(u, 0, 0.25);
    });
    this.sky.style.transform = `translateY(${tail * -4 + (1 - burst) * 4}%) scale(${lerp(1.22, 1, 1 - (1 - burst) ** 2)})`;
    this.five.style.transform = `translateY(${(1 - ease(span(burst, 0.15, 0.8))) * 42 - tail * 14}%)`;
    this.five.style.opacity = span(burst, 0.15, 0.5);
    this.clouds.forEach((el, n) => {
      el.style.transform = `translate(${(n ? 1 : -1) * ((1 - burst) * 30 + tail * 9)}%,${(1 - burst) * 40 - tail * 16}%) scaleX(${n ? -1 : 1})`;
    });
    this.star.style.zIndex = 0;
    this.push.style.zIndex = out > 0 ? 1 : 0;

    this.veil.style.opacity = span(zoom, 0.7, 1) * (1 - span(out, 0, 0.25));
    this.seam.style.opacity = arc > 0.02 ? Math.min(1, arc * 2) : 0;
    this.seam.style.transform = `translateX(${x - lean / 2}px) rotate(${Math.atan2(lean, h)}rad)`;

    this.ui.style.opacity = 1 - span(at, this.last + 0.08, this.last + 0.28);
    this.ui.style.visibility = at < this.last + 0.28 ? 'visible' : 'hidden';
    [[0.78, 1.42], [1.62, 2.2], [2.72, 9]].forEach(([a, z], n) => {
      this.caps[n].toggleAttribute('data-on', at > this.last + a && at < this.last + z);
    });

    const active = Math.round(i + m);
    if (active !== this.active) {
      this.active = active;
      this.says.forEach((el, n) => el.toggleAttribute('data-on', n === active));
      this.inputs[active].checked = true;
    }
  }

  // Flies into the zip: the front photo grows until its pulls match those of the close-up, which fades in on top.
  camera(t, swap, out, w, h) {
    const world = this.worlds[this.last];
    const on = t > 0 && swap < 1;
    this.macro.style.visibility = on ? 'visible' : 'hidden';
    if (!on) { world.style.transform = 'none'; return; }
    const bag = world.lastElementChild;
    const b = bag.offsetWidth;
    const size = Math.max(w * 1.06, h * 1.6); // the whole 3:2 picture, so it is never stretched past its own pixels
    const tall = size / 1.5;
    this.stage.style.setProperty('--m', `${size}px`);
    const full = (PULLS_MACRO * size) / (PULLS * b);
    const s = full ** t;
    const zx = bag.offsetLeft + ZIP[0] * b;
    const zy = bag.offsetTop + ZIP[1] * b;
    const qx = w / 2 + (ZIP_MACRO[0] - 0.5) * size;
    const qy = Math.min(h * 0.2, ZIP_MACRO[1] * tall);
    const px = lerp(zx, qx, t);
    const py = lerp(zy, qy, t);
    world.style.transform = `translate(${px - zx * s}px,${py - zy * s}px) scale(${s})`;
    const k = (s / full) * (1 + swap * 0.12);
    this.macro.style.transform = `translate(${px - ZIP_MACRO[0] * size * k}px,${py - ZIP_MACRO[1] * tall * k}px) scale(${k})`;
    const soft = 1 - span(t, 0.78, 1);
    const mask = soft ? `radial-gradient(farthest-side at 50% 50%,#000 ${lerp(100, 45, soft)}%,transparent ${lerp(150, 100, soft)}%)` : "none";
    this.macro.style.webkitMaskImage = mask;
    this.macro.style.maskImage = mask;
    this.macro.style.opacity = span(t, 0.45, 0.78);
    if (t > 0.79) world.style.visibility = "hidden";
  }
}
if (!customElements.get('s-pf-worlds')) customElements.define('s-pf-worlds', PfWorlds);
