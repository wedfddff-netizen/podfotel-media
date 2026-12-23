const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const span = (v, a, b) => clamp((v - a) / (b - a));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const soft = (t) => t * t * (3 - 2 * t);
const SET = 2720; // the layers were measured on a set of 2720 by 1530
const SLANT = 0.5;
const RAD = Math.PI / 180;

// The front panel turns on its hinge. Inside and outside have their own hinge line and picture.
const FLAP = {
  flapIn: { at: [651, 1138], hinge: [[1060, 1140], [1525, 1212]] },
  flapOut: { at: [1043, 506], hinge: [[1050, 1235], [1530, 1315]] },
};
const FLAT = [[1090, 1445], [630, 1305]]; // free edge lying on the floor, right and left
const UP = [[1545, 560], [1050, 515]]; // and closed
const TURN = 22.7; // the angle at which the camera sees the panel edge-on

// What flies in: name, middle of its place in the backpack, turn, scale, share of the arc.
const THINGS = [
  ['laptop', 1378, 650, 24, 0.62, 0],
  ['sweter', 1318, 1139, 12, 0.95, 1],
  ['koszulki', 1311, 1047, 20, 1.1, 2],
  ['buty', 1296, 936, 14, 0.95, 3],
  ['okulary', 1262, 655, -14, 0.85, 4],
  ['kosmetyczka', 1229, 760, -14, 0.92, 4],
  ['paszport', 1440, 700, -10, 0.7, 5],
  ['sluchawki', 1429, 790, 4, 0.75, 5],
  ['termos', 1506, 850, 24, 0.82, 6],
];

// CSS matrix that lays the four points of src onto dst.
function quad(src, dst) {
  const m = [];
  src.forEach(([x, y], i) => {
    const [u, v] = dst[i];
    m.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  });
  for (let c = 0; c < 8; c += 1) {
    let best = c;
    for (let r = c + 1; r < 8; r += 1) if (Math.abs(m[r][c]) > Math.abs(m[best][c])) best = r;
    [m[c], m[best]] = [m[best], m[c]];
    for (let r = 0; r < 8; r += 1) {
      if (r === c) continue;
      const f = m[r][c] / m[c][c];
      for (let k = c; k < 9; k += 1) m[r][k] -= f * m[c][k];
    }
  }
  const h = m.map((row, i) => row[8] / row[i]);
  return `matrix3d(${h[0]},${h[3]},0,${h[6]},${h[1]},${h[4]},0,${h[7]},0,0,1,0,${h[2]},${h[5]},0,1)`;
}

const show = (el, on) => { el.style.visibility = on ? 'visible' : 'hidden'; };

class PfFilms extends HTMLElement {
  connectedCallback() {
    this.scenes = [...this.querySelectorAll('.fm')].map((box, n, all) => {
      const l = {};
      box.querySelectorAll('[data-l]').forEach((el) => { l[el.dataset.l] = el; });
      return {
        box, l, name: box.dataset.scene, last: n === all.length - 1, pos: null,
        pin: box.querySelector('.fm__pin'), set: box.querySelector('.fm__set'), edge: box.querySelector('.fm__edge'),
        says: [...box.querySelectorAll('.fm__say>div')], list: [...box.querySelectorAll('.fm__list li')],
        bag: box.querySelector('.fm__bag'), hand: box.querySelector('.fm__hand'),
      };
    });
    this.still = matchMedia('(prefers-reduced-motion: reduce)');
    // Like the opening, the scroll length is added with the first scroll.
    this.extend = () => {
      if (this.still.matches || this.hasAttribute('data-long')) return;
      this.toggleAttribute('data-long', true);
      // Fetch and decode the later pictures ahead of time, so no scene opens on an empty frame.
      setTimeout(() => this.querySelectorAll('img[loading=lazy]').forEach((img) => { img.loading = 'eager'; img.decode?.().catch(() => {}); }), 500);
      this.wake();
    };
    this.onScroll = () => { this.extend(); this.wake(); };
    this.onResize = () => { this.scenes.forEach((s) => { s.pos = null; }); this.wake(); };
    addEventListener('scroll', this.onScroll, { passive: true });
    addEventListener('wheel', this.extend, { passive: true, once: true });
    addEventListener('touchstart', this.extend, { passive: true, once: true });
    addEventListener('resize', this.onResize);
    this.rest();
    if (scrollY > 0) this.extend();
  }

  disconnectedCallback() {
    removeEventListener('scroll', this.onScroll);
    removeEventListener('resize', this.onResize);
    cancelAnimationFrame(this.frame);
  }

  // Still pictures for visitors who do not scroll or do not want movement.
  rest() {
    const at = { pack: 0.02, lap: 0.6, gate: 1, seat: 0.3 };
    this.scenes.forEach((s) => { this[s.name](s, at[s.name], 1); });
  }

  wake() {
    if (this.frame || this.still.matches || !this.hasAttribute('data-long')) return;
    this.time = 0;
    this.frame = requestAnimationFrame((t) => this.tick(t));
  }

  tick(t) {
    this.frame = 0;
    const dt = this.time ? clamp((t - this.time) / 1000, 0.004, 0.25) : 0.016;
    this.time = t;
    const h = innerHeight;
    const boxes = this.scenes.map((s) => s.box.getBoundingClientRect());
    let busy = false;
    this.scenes.forEach((s, n) => {
      const box = boxes[n];
      const near = box.top < h && box.bottom > 0;
      // covered by the next scene
      const hidden = !near || (!s.last && boxes[n + 1].top <= 0);
      if (hidden) { show(s.pin, false); s.pos = null; return; }
      show(s.pin, true);
      const room = box.height - h - (s.last ? 0 : h);
      const goal = -box.top / room; // below 0 while the scene wipes in, above 1 while the next one does
      s.pos = s.pos === null ? goal : s.pos + (goal - s.pos) * (1 - Math.exp(-dt * 9));
      if (Math.abs(goal - s.pos) < 0.0004) s.pos = goal; else busy = true;
      const w = s.pin.clientWidth;
      const enter = clamp(1 - box.top / h);
      const lean = h * SLANT;
      const x = (w + lean) * (1 - soft(enter));
      s.pin.style.transform = box.top > 0 ? `translateY(${-box.top}px)` : 'none';
      s.pin.style.clipPath = enter < 1 ? `polygon(${x}px 0,${w + lean}px 0,${w + lean}px 100%,${x - lean}px 100%)` : 'none';
      s.edge.style.opacity = enter < 1 ? Math.min(1, Math.sin(Math.PI * enter) * 2.4) : 0;
      s.edge.style.transform = `translateX(${x - lean / 2 - 3}px) rotate(${Math.atan2(lean, h)}rad)`;
      this[s.name](s, s.pos, enter);
      s.says.forEach((el) => { el.toggleAttribute('data-on', enter > 0.62 && s.pos >= Number(el.dataset.from) && s.pos < Number(el.dataset.to)); });
    });
    if (busy) this.frame = requestAnimationFrame((n) => this.tick(n));
  }

  camera(s, z, x = 0, y = 0) {
    s.set.style.transform = `translate(${x}%,${y}%) scale(${z})`;
  }

  pack(s, p, enter) {
    const { l } = s;
    const k = s.set.offsetWidth / SET;
    const narrow = s.pin.clientWidth < 768;
    const come = 1 - ease(clamp(enter * 0.62 + span(p, 0, 0.07) * 0.38));
    const done = p > 0.715;
    const landed = new Array(7).fill(1);
    THINGS.forEach(([name, tx, ty, turn, scale, slot], n) => {
      const el = l[`pk_${name}`];
      const from = 0.1 + slot * 0.074;
      const t = ease(span(p, from, from + 0.15));
      let x0 = (el.offsetLeft + el.offsetWidth / 2) / k;
      let y0 = (el.offsetTop + el.offsetHeight / 2) / k;
      if (narrow) { x0 = 1292 + (x0 - 1292) * 0.8; y0 = y0 < 760 ? y0 - 250 : y0 - 40; }
      const bx = x0 + (x0 - 1300) * come * 1.25;
      const by = y0 + (y0 - 900) * come * 1.25 + Math.sin(p * 26 + n * 1.9) * 12 * (1 - t);
      const cx = lerp(bx, tx, 0.62);
      const cy = Math.min(by, ty) - 90;
      const u = 1 - t;
      const x = u * u * bx + 2 * u * t * cx + t * t * tx;
      const y = u * u * by + 2 * u * t * cy + t * t * ty;
      const own = [(el.offsetLeft + el.offsetWidth / 2) / k, (el.offsetTop + el.offsetHeight / 2) / k];
      const size = lerp(1 + come * 0.7, scale, t) * (narrow ? lerp(0.92, 1, t) : 1);
      el.style.transform = `translate(${(x - own[0]) * k}px,${(y - own[1]) * k}px) rotate(${turn * t + Math.sin(p * 21 + n) * 3 * u}deg) scale(${size})`;
      el.style.opacity = 1 - span(t, 0.88, 1);
      show(el, t < 1);
      landed[slot] = Math.min(landed[slot], t);
    });
    ['laptop', 'sweter', 'koszulki', 'buty', 'kosmetyczka', 'sluchawki', 'termos'].forEach((name, n) => {
      const el = l[`in_${name}`];
      el.style.opacity = span(landed[n], 0.84, 0.98);
      show(el, !done && landed[n] > 0.84);
      s.list[n].toggleAttribute('data-on', landed[n] > 0.9);
    });

    const angle = ease(span(p, 0.725, 0.9)) * 90;
    const shut = angle > 89.8;
    show(l.open, done && !shut);
    show(l.shut, shut);
    show(l.flapIn, done && angle < TURN);
    const out = done && !shut && angle >= TURN;
    show(l.flapOut, out);
    show(l.flapEdge, out);
    if (done && !shut) {
      if (out) {
        const c = Math.cos(angle * RAD);
        this.flap(l.flapOut, 'flapOut', angle, k, 0, 0);
        this.flap(l.flapEdge, 'flapOut', angle, k, 20 * c, -17 * c);
      } else this.flap(l.flapIn, 'flapIn', angle, k, 0, 0);
    }
    const close = span(p, 0.88, 0.93);
    this.camera(s, lerp(1.08, 1, 1 - come) + soft(span(p, 0.12, 0.64)) * 0.17 - soft(span(p, 0.7, 0.92)) * 0.13 + Math.sin(close * Math.PI) * 0.012);
  }

  flap(el, side, angle, k, dx, dy) {
    const { at, hinge } = FLAP[side];
    const c = Math.cos(angle * RAD);
    const n = Math.sin(angle * RAD);
    const free = [1, 0].map((i, j) => [0, 1].map((a) => hinge[i][a] + c * (FLAT[j][a] - hinge[i][a]) + n * (UP[j][a] - hinge[i][a])));
    const src = [...hinge, ...(side === 'flapOut' ? UP : FLAT)];
    const dst = [...hinge, [free[0][0] + dx, free[0][1] + dy], [free[1][0] + dx, free[1][1] + dy]];
    const own = ([x, y]) => [(x - at[0]) * k, (y - at[1]) * k];
    el.style.transform = quad(src.map(own), dst.map(own));
  }

  lap(s, p) {
    const k = s.set.offsetWidth / SET;
    const t = soft(span(p, 0.08, 0.82));
    const off = lerp(-165, 185, t) * k;
    s.l.lap.style.transform = `translate(${-0.432 * off}px,${0.902 * off}px)`;
    this.camera(s, lerp(1.42, 1, soft(span(p, -0.35, 0.85))) + span(p, 1, 1.6) * 0.05);
  }

  gate(s, p) {
    const k = s.set.offsetWidth / SET;
    const t = span(p, 0.02, 0.66);
    const fall = t < 1 ? ease(t) : 1;
    const settle = Math.sin(span(p, 0.62, 0.8) * Math.PI) * 7;
    const y = (lerp(-640, 0, fall) - settle * (t >= 1 ? 1 : 0)) * k;
    s.l.tbag.style.transform = `translateY(${y}px)`;
    s.l.tstrap.style.transform = `translateY(${y}px)`;
    this.camera(s, lerp(1.3, 1, soft(span(p, -0.3, 0.9))) + span(p, 1, 1.6) * 0.05);
  }

  seat(s, p) {
    const { l } = s;
    const t = soft(span(p, 0.2, 0.68));
    const size = lerp(1, 0.765, t);
    s.bag.style.transform = `scale(${size})`;
    l.bag.style.filter = `brightness(${lerp(1, 0.66, t)})`;
    const reach = 1 - soft(span(p, -0.25, 0.14));
    const push = lerp(1, 0.765, soft(span(p, 0.2, 0.68)) * 0.62);
    const leave = soft(span(p, 0.4, 0.66));
    const x = 52.5 * (1 - push) - (reach + leave) * 56;
    const y = 30.6 * (1 - push) + (reach + leave) * 7;
    s.hand.style.transformOrigin = '0 0';
    s.hand.style.transform = `translate(${x}%,${y}%) scale(${push})`;
    show(s.hand, reach < 1 && leave < 1);
    const under = span(1 - size, 0.012, 0.05);
    l.legs.style.opacity = under;
    l.curtain.style.opacity = under;
    l.curtain.style.clipPath = `inset(0 0 ${lerp(50, 0, span(1 - size, 0.012, 0.09))}% 0)`;
    this.camera(s, lerp(1.12, 1, soft(span(p, -0.3, 0.2))) + soft(span(p, 0.3, 0.95)) * 0.2);
  }
}
if (!customElements.get('s-pf-films')) customElements.define('s-pf-films', PfFilms);
