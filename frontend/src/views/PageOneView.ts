import template from './templates/page-one.html?raw'

export class PageOneView extends HTMLElement {
  connectedCallback() {
    this.innerHTML = template
  }
}
customElements.define("page-one-view", PageOneView)
