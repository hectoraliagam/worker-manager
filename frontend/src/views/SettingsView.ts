import template from './templates/settings.html?raw'

export class SettingsView extends HTMLElement {
  connectedCallback() {
    this.innerHTML = template
  }
}
customElements.define("settings-view", SettingsView)
