import template from "./templates/pre-prompt.html?raw";

export class PrePromptView extends HTMLElement {
  connectedCallback() {
    this.innerHTML = template;
    this.initEvents();
  }
  initEvents() {

  }
}

customElements.define("pre-prompt-view", PrePromptView);
