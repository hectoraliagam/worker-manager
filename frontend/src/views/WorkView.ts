import template from "./templates/work.html?raw";

export class WorkView extends HTMLElement {
  private volumeInput!: HTMLInputElement;
  private pathInput!: HTMLInputElement;
  private textAreaEl!: HTMLTextAreaElement;
  private copyBtn!: HTMLButtonElement;
  private pasteBtn!: HTMLButtonElement;
  private textStats!: HTMLSpanElement;
  private autosaveTimer: number | null = null;
  private currentVolume: number = 1;
  private introVideoInput!: HTMLInputElement;
  private bgAudioInput!: HTMLInputElement;
  private separatorAudioInput!: HTMLInputElement;
  private buildBtn!: HTMLButtonElement;

  connectedCallback() {
    this.innerHTML = template;
    this.initRefs();
    this.initEvents();

    const savedPath = localStorage.getItem("workview:path");
    if (savedPath) this.pathInput.value = savedPath;

    const savedActiveVol = Number(localStorage.getItem("workview:activeVolume") ?? 1);
    this.currentVolume = Number.isNaN(savedActiveVol) || savedActiveVol < 1 ? 1 : savedActiveVol;
    this.volumeInput.value = this.currentVolume.toString();

    this.restoreFileSelection("intro", this.introVideoInput);
    this.restoreFileSelection("bg", this.bgAudioInput);
    this.restoreFileSelection("separator", this.separatorAudioInput);

    this.loadText(this.currentVolume);
  }

  initRefs() {
    this.volumeInput = this.querySelector("#volumeInput") as HTMLInputElement;
    this.pathInput = this.querySelector("#pathInput") as HTMLInputElement;
    this.textAreaEl = this.querySelector("#textContent") as HTMLTextAreaElement;
    this.copyBtn = this.querySelector("#copyBtn") as HTMLButtonElement;
    this.pasteBtn = this.querySelector("#pasteBtn") as HTMLButtonElement;
    this.textStats = this.querySelector("#textStats") as HTMLSpanElement;
    this.introVideoInput = this.querySelector("#introFile") as HTMLInputElement;
    this.bgAudioInput = this.querySelector("#backgroundFile") as HTMLInputElement;
    this.separatorAudioInput = this.querySelector("#separatorFile") as HTMLInputElement;
    this.buildBtn = this.querySelector("#buildBtn") as HTMLButtonElement;
  }

  initEvents() {
    this.volumeInput.addEventListener("change", async () => {
      const newVolume = Number(this.volumeInput.value);
      if (!Number.isFinite(newVolume) || newVolume < 1) {
        this.volumeInput.value = this.currentVolume.toString();
        return;
      }
      localStorage.setItem("workview:activeVolume", newVolume.toString());
      await this.saveText(this.currentVolume);
      await this.loadText(newVolume);
    });

    this.pathInput.addEventListener("input", () => {
      localStorage.setItem("workview:path", this.pathInput.value.trim());
    });

    this.textAreaEl.addEventListener("input", () => {
      this.updateStats();
      this.scheduleAutosave();
    });

    this.copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(this.textAreaEl.value);
        this.tempBtnText(this.copyBtn, "Copiado", "Copiar");
      } catch (e) {
        console.error("Clipboard write failed:", e);
      }
    });

    this.pasteBtn.addEventListener("click", async () => {
      try {
        const t = await navigator.clipboard.readText();
        this.textAreaEl.value += (this.textAreaEl.value.endsWith("\n") ? "\n" : "\n\n") + t;
        this.updateStats();
        this.scheduleAutosave();
        this.tempBtnText(this.pasteBtn, "Pegado", "Pegar");
      } catch (e) {
        console.error("Clipboard read failed:", e);
      }
    });

    this.introVideoInput.addEventListener("change", () =>
      this.handleFileSelection("intro", this.introVideoInput)
    );
    this.bgAudioInput.addEventListener("change", () =>
      this.handleFileSelection("bg", this.bgAudioInput)
    );
    this.separatorAudioInput.addEventListener("change", () =>
      this.handleFileSelection("separator", this.separatorAudioInput)
    );

    this.buildBtn.addEventListener("click", () => this.buildVideo());
  }

  private updateStats() {
    const lines = this.textAreaEl.value.split("\n");
    const lineNum = lines.length;
    const colNum = (lines[lines.length - 1] ?? "").length + 1;
    const chars = this.textAreaEl.value.length;
    this.textStats.textContent = `Ln ${lineNum}, Col ${colNum} | ${chars} caracteres`;
  }

  private scheduleAutosave() {
    if (this.autosaveTimer) window.clearTimeout(this.autosaveTimer);
    this.autosaveTimer = window.setTimeout(() => this.saveText(this.currentVolume), 3000);
  }

  private async saveText(volume?: number) {
    const vol = volume ?? this.currentVolume;
    const path = this.pathInput.value.trim();
    const content = this.textAreaEl.value;
    if (!path || !content.trim()) return;

    const formData = new FormData();
    formData.append("volume", vol.toString());
    formData.append("path", path);
    formData.append("content", content);

    try {
      const res = await fetch("http://localhost:8000/save-text-work/", {
        method: "POST",
        body: formData,
      });
      await res.json().catch(() => null);
      localStorage.setItem("workview:volume", vol.toString());
    } catch (err) {
      console.error("Error al guardar en backend:", err);
    }
  }

  private async loadText(volume: number) {
    const path = this.pathInput.value.trim();
    if (!path) return;

    const formData = new FormData();
    formData.append("volume", volume.toString());
    formData.append("path", path);

    try {
      const res = await fetch("http://localhost:8000/load-text-work/", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      this.textAreaEl.value = data.content ?? "";
      this.currentVolume = volume;
      this.volumeInput.value = this.currentVolume.toString();
      this.updateStats();
    } catch (err) {
      console.error("Error en loadText:", err);
    }
  }

  private tempBtnText(btn: HTMLButtonElement, temp: string, original: string) {
    const old = btn.textContent;
    btn.textContent = temp;
    setTimeout(() => {
      btn.textContent = old ?? original;
    }, 1000);
  }

  private handleFileSelection(key: "intro" | "bg" | "separator", input: HTMLInputElement) {
    if (!input.files || input.files.length === 0) return;
    const file = input.files[0];
    localStorage.setItem(`workview:file:${key}`, file.name);
  }

  private restoreFileSelection(key: "intro" | "bg" | "separator", input: HTMLInputElement) {
    const saved = localStorage.getItem(`workview:file:${key}`);
    if (saved) input.setAttribute("data-saved", saved);
  }

  private async buildVideo() {
    const path = this.pathInput.value.trim();
    const volume = this.currentVolume;

    if (!path) {
      alert("Debes definir una ruta de guardado.");
      return;
    }

    const introFile = this.introVideoInput.files?.[0];
    const separatorFile = this.separatorAudioInput.files?.[0];
    const bgFile = this.bgAudioInput.files?.[0];

    const formData = new FormData();
    formData.append("volume", volume.toString());
    formData.append("path", path);

    if (introFile) formData.append("introFile", introFile);
    if (separatorFile) formData.append("separatorFile", separatorFile);
    if (bgFile) formData.append("backgroundFile", bgFile);

    this.buildBtn.textContent = "Construyendo...";
    this.buildBtn.disabled = true;

    try {
      const res = await fetch("http://localhost:8000/build-video/", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.ok) {
        alert(`Video construido en: ${data.output}`);
      } else {
        alert(`Error: ${data.error ?? "No se pudo construir el video"}`);
      }
    } catch (err) {
      console.error("Error al construir video:", err);
      alert("Error inesperado al construir video");
    } finally {
      this.buildBtn.textContent = "Construir";
      this.buildBtn.disabled = false;
    }
  }
}

customElements.define("work-view", WorkView);
