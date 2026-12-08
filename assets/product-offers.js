import { StandardEvents } from '@shopify/events';

class ProductOffers extends HTMLElement {
  connectedCallback() {
    this.section = this.closest('.shopify-section');
    this.section?.addEventListener(StandardEvents.productSelect, this.handleProductSelect);
    this.addEventListener('click', this.handleCopyClick);
  }

  disconnectedCallback() {
    this.section?.removeEventListener(StandardEvents.productSelect, this.handleProductSelect);
    this.removeEventListener('click', this.handleCopyClick);
  }

  handleProductSelect = (event) => {
    if (!event.promise) return;
    event.promise
      .then(({ detail }) => {
        const updatedOffers = detail?.html?.querySelector(
          `product-offers[data-block-id="${this.dataset.blockId}"]`
        );
        if (!updatedOffers) return;

        ['ten', 'fifteen'].forEach((offer) => {
          const currentPrice = this.querySelector(`[data-offer-price="${offer}"]`);
          const newPrice = updatedOffers.querySelector(`[data-offer-price="${offer}"]`);
          if (currentPrice && newPrice) currentPrice.textContent = newPrice.textContent;
        });
      })
      .catch((error) => {
        if (error?.name !== 'AbortError') console.warn('[product-offers] Variant update failed:', error);
      });
  };

  handleCopyClick = async (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest('[data-copy-code]');
    if (!button || !this.contains(button)) return;

    const code = button.dataset.copyCode;
    const status = this.querySelector('[data-copy-status]');

    try {
      await navigator.clipboard.writeText(code);
      if (status) status.textContent = `${code} copied`;
      button.setAttribute('aria-label', `${code} copied`);
      window.setTimeout(() => button.setAttribute('aria-label', `Copy code ${code}`), 1800);
    } catch {
      const input = document.createElement('textarea');
      input.value = code;
      input.setAttribute('readonly', '');
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.append(input);
      input.select();
      const copied = document.execCommand('copy');
      input.remove();
      if (status) status.textContent = copied ? `${code} copied` : `Could not copy ${code}. Please copy it manually.`;
    }
  };
}

if (!customElements.get('product-offers')) {
  customElements.define('product-offers', ProductOffers);
}
