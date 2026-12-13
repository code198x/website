export abstract class Investigation extends HTMLElement {
  abstract refresh(): void;

  connectedCallback() {
    this.oninput = () => this.refresh();
    this.refresh();
  }

  protected controls() {
    const field = (name: string) =>
      this.querySelector<HTMLInputElement | HTMLSelectElement>(
        '[name="' + name + '"]',
      )!;
    return {
      value: (name: string) => field(name).value,
      checked: (name: string) => field(name).matches(':checked'),
      write: (name: string, message: string) => {
        const node = this.querySelector<HTMLElement>('[data-' + name + ']')!;
        if (node.textContent !== message) node.textContent = message;
      },
    };
  }
}
