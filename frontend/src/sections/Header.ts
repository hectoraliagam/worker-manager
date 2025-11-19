import template from './templates/header.html?raw'

export class Header extends HTMLElement {
  connectedCallback() {
    this.innerHTML = template
  }
}
customElements.define("app-header", Header)
