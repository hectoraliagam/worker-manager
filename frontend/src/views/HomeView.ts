import template from './templates/home.html?raw'

export class HomeView extends HTMLElement {
  connectedCallback() {
    this.innerHTML = template
  }
}
customElements.define("home-view", HomeView)
