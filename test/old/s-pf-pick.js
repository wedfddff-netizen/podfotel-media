class PfPick extends HTMLElement {
  connectedCallback() {
    this.inputs = [...this.querySelectorAll('input[type=radio]')];
    this.bags = [...this.querySelectorAll('[data-i]')];
    this.addEventListener('change', () => this.sync());
    this.addEventListener('click', (event) => {
      const bag = event.target.closest('[data-i]');
      if (!bag) return;
      this.inputs[Number(bag.dataset.i)].checked = true;
      this.sync();
    });
    this.sync();
  }
  sync() {
    const count = this.inputs.length;
    const active = Math.max(0, this.inputs.findIndex((input) => input.checked));
    this.bags.forEach((bag, i) => {
      let d = (i - active + count) % count;
      if (d > count / 2) d -= count;
      bag.toggleAttribute('data-jump', Math.abs(d - (bag.d ?? d)) > 2);
      bag.d = d;
      bag.style.setProperty('--d', d);
      bag.style.setProperty('--n', Math.abs(d));
    });
    this.querySelectorAll('.pick__bg').forEach((el, i) => el.toggleAttribute('data-on', i === active));
    this.querySelector('[data-name]').textContent = this.inputs[active].value;
    const button = this.querySelector('.pf-btn');
    button.href = this.inputs[active].dataset.url;
    button.textContent = this.dataset.see.replace('%', this.inputs[active].value.toLowerCase());
  }
}
if (!customElements.get('s-pf-pick')) customElements.define('s-pf-pick', PfPick);