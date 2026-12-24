const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const out = (t) => 1 - (1 - t) ** 3;
const DEEP = 0.765; // size of the backpack once it is under the seat
const SWING = 23; // how far it slides, in percent of the picture width
const FITS = 3.2; // how far off the middle still goes in
const SLOW = 3.7; // seconds for one full swing at the start

class PfGame extends HTMLElement {
  connectedCallback() {
    if (this.bag) return;
    const layer = (n) => this.querySelector(`[data-l=${n}]`);
    this.bag = this.querySelector('.gm__bag');
    this.layers = { dusk: layer('dusk'), legs: layer('legs'), curtain: layer('curtain') };
    this.head = this.querySelector('.gm__score');
    this.text = this.querySelector('p');
    this.push = this.querySelector('.gm__push');
    this.name = this.head.textContent;
    this.first = this.text.textContent;
    this.calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
    this.angle = -Math.PI / 2;
    this.level = 0;
    this.row = 0;
    this.state = this.calm ? 'wait' : 'swing';
    this.x = this.calm ? -SWING : 0;
    this.draw(1);
    // The position counts from the moment the finger lands, not from when it lifts.
    this.addEventListener('pointerdown', () => { this.held = { x: this.x, to: this.toward() }; });
    this.addEventListener('click', (e) => {
      if (e.target.closest('a')) return;
      const key = e.detail === 0;
      const held = key ? null : this.held;
      this.held = null;
      this.press(held, !!e.target.closest('.gm__push'));
    });
    // On the launch page the game stays put while the next scene slides over it, so it rests as soon as the page moves on.
    this.stage = this.closest('.lch__stage');
    this.away = () => !!this.stage && this.stage.getBoundingClientRect().top < innerHeight * -0.3;
    this.back = () => { if (this.seen && !this.away()) this.wake(); };
    addEventListener('scroll', this.back, { passive: true });
    this.watch = new IntersectionObserver(([e]) => {
      this.seen = e.isIntersecting;
      if (this.seen) this.wake();
    }, { threshold: 0.25 });
    this.watch.observe(this);
  }

  disconnectedCallback() {
    this.watch?.disconnect();
    removeEventListener('scroll', this.back);
    this.seen = false;
  }

  wake() {
    if (this.busy) return;
    this.busy = true;
    this.last = performance.now();
    requestAnimationFrame((t) => this.frame(t));
  }

  frame(now) {
    if (!this.seen || !this.isConnected || this.away()) { this.busy = false; return; }
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    if (this.state === 'swing') {
      const time = Math.max(1.7, SLOW * 0.87 ** this.level) * (this.calm ? 1.5 : 1);
      this.angle += (dt * 2 * Math.PI) / time;
      this.x = SWING * Math.sin(this.angle);
      this.draw(1);
    } else if (this.state === 'in') {
      this.t = clamp(this.t + dt / 0.46);
      this.draw(lerp(1, DEEP, out(this.t)));
      if (this.t === 1) this.state = 'won';
    } else if (this.state === 'bump') {
      this.t += dt;
      const go = clamp(this.t / 0.14);
      const back = clamp((this.t - 0.14) / 0.4);
      const shake = this.calm ? 0 : Math.sin(this.t * 46) * 0.9 * (1 - back);
      this.draw(lerp(lerp(1, 0.95, go), 1, out(back)), shake);
      if (this.t > 1.05) this.state = 'swing';
    }
    if (this.state === 'won' || this.state === 'wait') { this.busy = false; return; }
    requestAnimationFrame((t) => this.frame(t));
  }

  // Is the backpack still on its way to the middle?
  toward() {
    return Math.sin(this.angle) * Math.cos(this.angle) < 0;
  }

  draw(size, shake = 0) {
    // The outline lights up while a press would count.
    const near = this.state === 'swing' && Math.abs(this.x) <= FITS;
    if (near !== this.near) { this.near = near; this.toggleAttribute('data-near', near); }
    const deep = (1 - size) / (1 - DEEP);
    this.bag.style.transform = `translate3d(${(this.x * size + shake).toFixed(3)}%,0,0) scale(${size.toFixed(4)})`;
    const under = this.state === 'in' || this.state === 'won' ? clamp((1 - size - 0.012) / 0.038) : 0;
    this.layers.dusk.style.opacity = (0.34 * clamp(deep)).toFixed(3);
    this.layers.legs.style.opacity = under;
    this.layers.curtain.style.opacity = under;
    this.layers.curtain.style.clipPath = `inset(0 0 ${lerp(50, 0, clamp((1 - size - 0.012) / 0.078))}% 0)`;
  }

  press(held, button) {
    if (this.state === 'won') {
      if (button) this.again();
      return;
    }
    if (this.state === 'wait') { this.start(); return; }
    if (this.state !== 'swing') return;
    const to = held ? held.to : this.toward();
    if (held) this.x = held.x;
    const off = Math.abs(this.x);
    this.t = 0;
    if (off <= FITS) this.win(Math.round(100 - (off / FITS) * 10));
    else this.miss(Math.min(89, Math.round(89 * (1 - (off - FITS) / (SWING - FITS)))), to);
  }

  win(score) {
    this.row += 1;
    this.level += 1;
    this.state = 'in';
    this.toggleAttribute('data-win', true);
    this.head.textContent = `${score}%`;
    const row = this.row > 1 ? ` ${this.dataset.row.replace('%', this.row)}` : '';
    this.text.textContent = this.dataset.hit + row;
    this.push.textContent = this.dataset.again;
    navigator.vibrate?.(35);
    this.wake();
  }

  miss(score, early) {
    this.row = 0;
    this.level = Math.max(0, this.level - 1);
    this.state = 'bump';
    this.text.textContent = this.dataset[early ? 'early' : 'late'].replace('%', `${score}%`);
    navigator.vibrate?.([18, 40, 18]);
  }

  again() {
    this.toggleAttribute('data-win', false);
    this.head.textContent = this.name;
    this.text.textContent = this.first;
    this.push.textContent = this.dataset.go;
    this.start();
  }

  start() {
    this.angle = -Math.PI / 2;
    this.x = -SWING;
    this.state = 'swing';
    this.draw(1);
    this.wake();
  }
}
if (!customElements.get('s-pf-game')) customElements.define('s-pf-game', PfGame);
