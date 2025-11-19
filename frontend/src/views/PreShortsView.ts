import template from "./templates/pre-shorts.html?raw";

export class PreShortsView extends HTMLElement {
  connectedCallback() {
    this.innerHTML = template;
    this.initEvents();
  }
  initEvents() {

  }
}

customElements.define("pre-shorts-view", PreShortsView);
