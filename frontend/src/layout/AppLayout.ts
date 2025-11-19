import template from "./layout.html?raw";

function adjustMainPadding() {
  const header = document.getElementById('main-header');
  const main = document.getElementById('app-content');
  if (header && main) {
    const height = header.offsetHeight;
    main.style.paddingTop = `${height}px`;
  }
}

window.addEventListener('load', adjustMainPadding);
window.addEventListener('resize', adjustMainPadding);

export class AppLayout extends HTMLElement {
  connectedCallback() {
    this.innerHTML = template;
  }

  setContent(content: string) {
    const main = this.querySelector<HTMLDivElement>("#app-content")!;
    main.innerHTML = content;
  }
}
customElements.define("app-layout", AppLayout);
