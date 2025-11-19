import template from "./templates/footer.html?raw";

export class Footer extends HTMLElement {
  connectedCallback() {
    this.innerHTML = template;
    const year = this.querySelector("#year") as HTMLSpanElement
    year.textContent = `${new Date().getFullYear()}`
  }
}
customElements.define("app-footer", Footer);
