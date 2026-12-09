import { StandardEvents } from '@shopify/events';

class ProductOffers extends HTMLElement {
  copyFeedbackTimeouts = new WeakMap();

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

        this.querySelectorAll('[data-offer-price]').forEach((currentPrice) => {
          const offer = currentPrice.dataset.offerPrice;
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

    let copied = false;

    try {
      await navigator.clipboard.writeText(code);
      copied = true;
    } catch {
      const input = document.createElement('textarea');
      input.value = code;
      input.setAttribute('readonly', '');
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.append(input);
      input.select();
      copied = document.execCommand('copy');
      input.remove();
    }

    const message = copied ? `${code} copied` : `Could not copy ${code}. Please copy it manually.`;
    if (status) status.textContent = message;
    button.classList.toggle('is-copied', copied);
    button.classList.toggle('is-copy-error', !copied);
    button.setAttribute('aria-label', message);

    window.clearTimeout(this.copyFeedbackTimeouts.get(button));
    this.copyFeedbackTimeouts.set(
      button,
      window.setTimeout(() => {
        button.classList.remove('is-copied', 'is-copy-error');
        button.setAttribute('aria-label', `Copy code ${code}`);
        if (status) status.textContent = '';
      }, 2000)
    );
  };
}

if (!customElements.get('product-offers')) {
  customElements.define('product-offers', ProductOffers);
}
