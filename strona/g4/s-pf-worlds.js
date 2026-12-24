const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const span = (v, a, b) => clamp((v - a) / (b - a));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const REST = 0.34; // share of every colour step in which the picture stands still
const SLANT = 0.5; // the seam leans like the zip across the backpack
const LEAN = `${Math.atan(SLANT)}rad`; // the same lean as an angle
const TILT = Math.atan(SLANT); // turn of the light on the seam
const ZOOM = 3; // camera steps after the colours: buckle, zip, all three backpacks
const ZIP = [0.671, 0.308]; // where the buckle sits in the product photo
const ZIP_MACRO = [0.535, 0.489]; // and in the close-up
const PULLS = 0.08; // width of the buckle in the product photo
const PULLS_MACRO = 0.611; // and in the close-up
const SLICE = [0.31, 0.4487]; // phones load only this part of the close-up: left edge and width
// The backpacks fly in formation: x and y in percent of the screen, size, turn, depth. First wide screens, then phones.
const WING = [
  [[24.5, 56, 0.58, -9, 0.6], [23, 47, 0.56, -9, 0.6]],
  [[75.5, 56, 0.58, 9, 0.6], [77, 47, 0.56, 9, 0.6]],
  [[50, 55.5, 0.7, 0, 1], [50, 65, 0.8, 0, 1]],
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
    this.pushIn = this.push.firstElementChild;
    this.pushImg = this.push.querySelector('img');
    this.inner = this.worlds.map((el) => el.firstElementChild);
    this.bags = this.worlds.map((el) => el.querySelector('.w__bag'));
    this.words = this.worlds.map((el) => el.querySelector('.w__word'));
    this.seen = new Map();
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
      this.measure();
      // Fetch and decode the later pictures ahead of time, three at once, so scrolling stays smooth and no scene opens on an empty frame.
      setTimeout(async () => {
        const all = [...this.querySelectorAll('img[loading=lazy]')];
        while (all.length) await Promise.all(all.splice(0, 3).map((img) => { img.loading = 'eager'; return img.decode?.().catch(() => {}); }));
      }, 300);
      this.wake();
    };
    this.onScroll = () => { this.extend(); this.wake(); };
    this.onResize = () => { this.measure(); this.wake(true); };
    addEventListener('scroll', this.onScroll, { passive: true });
    addEventListener('wheel', this.extend, { passive: true, once: true });
    addEventListener('touchstart', this.extend, { passive: true, once: true });
    addEventListener('resize', this.onResize);
    // Sizes are read once and kept, so no frame has to wait for the layout.
    this.watch = new ResizeObserver(() => this.measure());
    this.watch.observe(document.body);
    this.measure();
    // With a mouse the backpack turns a little towards the pointer.
    if (matchMedia('(hover:hover) and (pointer:fine)').matches && !this.still.matches) {
      this.stage.addEventListener('pointermove', (e) => {
        const rest = this.pos > this.last + 0.05;
        const x = rest ? 0 : e.clientX / this.box.w - 0.5;
        const y = rest ? 0 : e.clientY / this.box.h - 0.5;
        this.bags.forEach((el, n) => { if (n === this.active) this.put(el.firstElementChild, 'transform', `perspective(1400px) rotateY(${(x * 13).toFixed(2)}deg) rotateX(${(y * -7).toFixed(2)}deg)`); });
      }, { passive: true });
    }
    this.addEventListener('change', (event) => this.go(Number(event.target.value)));
    if (scrollY > 0) this.extend();
    this.querySelectorAll('.w__bag img').forEach((img) => img.decode?.().catch(() => {}));
    this.draw(this.goal());
  }

  disconnectedCallback() {
    removeEventListener('scroll', this.onScroll);
    removeEventListener('resize', this.onResize);
    this.watch.disconnect();
    cancelAnimationFrame(this.frame);
  }

  measure() {
    const w = this.stage.clientWidth;
    const h = this.stage.clientHeight;
    const top = this.getBoundingClientRect().top + scrollY;
    const bag = this.bags[this.last];
    const m = { w, h, top, run: this.offsetHeight - 2 * h, b: bag.offsetWidth, bx: bag.offsetLeft, by: bag.offsetTop, side: this.things.map((el) => (el.offsetLeft + el.offsetWidth / 2 < w / 2 ? -1 : 1)) };
    if (this.box && ['w', 'h', 'top', 'run', 'b'].every((k) => this.box[k] === m[k])) return;
    this.box = m;
    this.dirty = true;
    this.stage.style.setProperty('--m', `${this.close()}px`);
  }

  // Width of the zip close-up: large enough to cover the screen while it fades in.
  close() { return Math.max(this.box.w * 1.25, this.box.h * 1.9); }

  // Writes a style only when it really changes.
  put(el, key, value) {
    let kept = this.seen.get(el);
    if (!kept) this.seen.set(el, (kept = {}));
    if (kept[key] === value) return;
    kept[key] = value;
    el.style[key] = value;
  }

  go(n) {
    if (this.still.matches) { this.draw(n); return; }
    this.extend();
    scrollTo({ top: this.box.top + (this.box.run * n) / this.end, behavior: 'smooth' });
  }

  goal() {
    const { run, h, top } = this.box; // during the last screen the next scene wipes in
    if (run <= 0) return 0;
    const y = scrollY - top;
    return y < run ? Math.max(0, y / run) * this.end : this.end + clamp((y - run) / h);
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
    let next = this.pos + (goal - this.pos) * (1 - Math.exp(-dt * (this.box.w < 768 ? 16 : 10)));
    if (Math.abs(goal - next) < 0.0008) next = goal;
    if (next !== this.pos || this.dirty) this.draw(next);
    this.dirty = false;
    if (next !== goal) this.frame = requestAnimationFrame((n) => this.tick(n));
  }

  // Shows a layer from the slanted seam to the right edge. The frame leans and slides, its content leans and slides back,
  // so the graphics card does all the work and nothing is painted again.
  cut(el, inner, x) {
    this.put(el, 'transform', x > 0 ? `translate3d(${x}px,0,0) skewX(-${LEAN})` : 'none');
    this.put(inner, 'transform', x > 0 ? `skewX(${LEAN}) translate3d(${-x}px,0,0)` : 'none');
  }

  draw(at) {
    this.pos = at;
    this.tail = clamp(at - this.end);
    at = Math.min(at, this.end);
    const p = Math.min(at, this.last);
    const i = Math.min(this.last - 1, Math.floor(p));
    const m = ease(clamp((p - i - REST / 2) / (1 - REST)));
    const { w, h } = this.box;
    const lean = h * SLANT;

    const zoom = ease(span(at, this.last + 0.1, this.last + 0.92));
    const swap = ease(span(at, this.last + 1.18, this.last + 1.86));
    const out = span(at, this.last + 2.12, this.last + 2.92);

    let x = (w + lean) * (1 - m);
    let arc = Math.sin(Math.PI * m);
    const pose = `perspective(1600px) translateY(${arc * -h * 0.02}px) rotateY(${(m - 0.5) * arc * -46}deg) rotate(${arc * -4}deg) scale(${1 + arc * 0.07})`;
    this.worlds.forEach((el, n) => {
      const on = zoom < 0.985 && ((n === i && m < 1) || (n === i + 1 && m > 0));
      this.put(el, 'visibility', on ? 'visible' : 'hidden');
      if (!on) return;
      this.cut(el, this.inner[n], n === i + 1 && m < 1 ? x : 0);
      this.put(this.words[n], 'transform', `translate(-50%,-50%) translateX(${(n - i - m) * w * 0.09}px)`);
      this.put(this.bags[n], 'transform', pose);
    });

    this.things.forEach((el, n) => {
      const k = [1.3, 0.8, 1.7, 2, 1][n];
      const r = [24, -13, -28, 16, -16][n];
      const away = zoom * w * 0.62 * this.box.side[n];
      if (zoom < 0.7) this.put(el, 'transform', `translate(${away}px,${Math.sin(p * 1.9 + n * 1.7) * 26 * k - arc * 30 * k}px) rotate(${r + Math.sin(p * 1.4 + n) * 14 + arc * 16 * (n % 2 ? 1 : -1)}deg) scale(${1 + zoom * 1.6})`);
    });
    this.put(this.thingsBox, 'opacity', 1 - span(zoom, 0.25, 0.7));
    this.put(this.thingsBox, 'visibility', zoom < 0.7 ? 'visible' : 'hidden');

    if (zoom > 0) this.put(this.bags[this.last].firstElementChild, 'transform', 'none');
    this.camera(zoom, swap, out, w, h);

    if (swap > 0 && swap < 1) { x = (w + lean) * (1 - swap); arc = Math.sin(Math.PI * swap); }
    const pushed = swap > 0 && out < 1;
    this.put(this.push, 'visibility', pushed ? 'visible' : 'hidden');
    if (pushed) {
      this.cut(this.push, this.pushIn, swap < 1 && out === 0 ? x : 0);
      const pull = ease(span(out, 0, 0.62));
      this.put(this.pushImg, 'transform', `translateY(${pull * h * -0.16}px) scale(${lerp(1.22, 1, swap) * lerp(1, 0.2, pull)}) rotate(${pull * -24}deg)`);
      this.put(this.push, 'opacity', 1 - span(out, 0.1, 0.36));
    }

    const burst = span(out, 0.05, 1);
    const tail = this.tail;
    this.put(this.star, 'visibility', out > 0 ? 'visible' : 'hidden');
    if (out > 0) this.fly(at, out, burst, tail, w, h);
    this.put(this.push, 'zIndex', out > 0 ? 1 : 0);

    this.put(this.veil, 'opacity', span(zoom, 0.7, 1) * (1 - span(out, 0, 0.25)));
    this.put(this.seam, 'opacity', arc > 0.02 ? Math.min(1, arc * 2) : 0);
    if (arc > 0.02) this.put(this.seam, 'transform', `translate3d(${x - lean / 2}px,0,0) rotate(${TILT}rad)`);

    this.put(this.ui, 'opacity', 1 - span(at, this.last + 0.08, this.last + 0.28));
    this.put(this.ui, 'visibility', at < this.last + 0.28 ? 'visible' : 'hidden');
    [[0.78, 1.42], [1.62, 2.2], [2.72, 9]].forEach(([a, z], n) => {
      const on = at > this.last + a && at < this.last + z;
      if (this.caps[n].hasAttribute('data-on') !== on) this.caps[n].toggleAttribute('data-on', on);
    });

    const active = Math.round(i + m);
    if (active !== this.active) {
      this.active = active;
      this.says.forEach((el, n) => el.toggleAttribute('data-on', n === active));
      this.inputs[active].checked = true;
    }
  }

  // The backpacks fly out of the zip into formation.
  fly(at, out, burst, tail, w, h) {
    this.put(this.star, 'opacity', span(out, 0, 0.3));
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
      this.put(el, 'transform', `translate3d(${((px5 - 50) / 100) * w}px,${((py5 - 50) / 100) * h + Math.sin(drift * 1.3 + n * 2) * 7 * depth}px,0) rotate(${roll}deg) scale(${lerp(far, size, u) * (1 + tail * depth * 0.08)})`);
      this.put(el, 'opacity', lead ? 1 : span(u, 0, 0.25));
    });
    this.put(this.sky, 'transform', `translateY(${tail * -4 + (1 - burst) * 4}%) scale(${lerp(1.22, 1, 1 - (1 - burst) ** 2)})`);
    this.put(this.five, 'transform', `translateY(${(1 - ease(span(burst, 0.15, 0.8))) * 42 - tail * 14}%)`);
    this.put(this.five, 'opacity', span(burst, 0.15, 0.5));
    this.clouds.forEach((el, n) => {
      this.put(el, 'transform', `translate(${(n ? 1 : -1) * ((1 - burst) * 30 + tail * 9)}%,${(1 - burst) * 40 - tail * 16}%) scaleX(${n ? -1 : 1})`);
    });
  }

  // Flies into the buckle: the product photo grows until its buckle matches the one in the close-up, which fades in on top.
  camera(t, swap, out, w, h) {
    const on = t > 0 && swap < 1;
    this.put(this.macro, 'visibility', on && t > 0.84 ? 'visible' : 'hidden');
    if (!on) return;
    const { b, bx, by } = this.box;
    const size = this.close();
    const tall = size / 1.5;
    const full = (PULLS_MACRO * size) / (PULLS * b);
    const s = full ** t;
    const zx = bx + ZIP[0] * b;
    const zy = by + ZIP[1] * b;
    const px = lerp(zx, w / 2, t);
    const py = lerp(zy, h * 0.46, t);
    this.put(this.inner[this.last], 'transform', `translate3d(${px - zx * s}px,${py - zy * s}px,0) scale(${s})`);
    if (t <= 0.84) return;
    const k = (s / full) * (1 + swap * 0.12);
    const left = w < 768 ? SLICE[0] : 0;
    this.put(this.macro, 'transform', `translate3d(${px - (ZIP_MACRO[0] - left) * size * k}px,${py - ZIP_MACRO[1] * tall * k}px,0) scale(${k})`);
    this.put(this.macro, 'opacity', span(t, 0.85, 0.97));
  }
}
if (!customElements.get('s-pf-worlds')) customElements.define('s-pf-worlds', PfWorlds);
