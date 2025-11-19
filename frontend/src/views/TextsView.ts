import template from "./templates/texts.html?raw";

export class TextsView extends HTMLElement {
  connectedCallback() {
    this.innerHTML = template;
    this.initEvents();
  }

  initEvents() {
    const volumeInput = this.querySelector<HTMLInputElement>("#volumeInput")!;
    const storyInput = this.querySelector<HTMLInputElement>("#storyInput")!;
    const pathInput = this.querySelector<HTMLInputElement>("#pathInput")!;
    const textStats = this.querySelector<HTMLSpanElement>("#textStats")!;
    const textArea = this.querySelector<HTMLTextAreaElement>("#textContent")!;
    const copyBtn = this.querySelector<HTMLButtonElement>("#copyBtn")!;
    const pasteBtn = this.querySelector<HTMLButtonElement>("#pasteBtn")!;
    const clearBtn = this.querySelector<HTMLButtonElement>("#clearBtn")!;
    const saveBtn = this.querySelector<HTMLButtonElement>("#saveBtn")!;
    const titleCopyBtn = this.querySelector<HTMLButtonElement>("#copyTitleBtn")!;

    const filePathInput = this.querySelector<HTMLInputElement>("#filePathInput")!;
    const fileContent = this.querySelector<HTMLTextAreaElement>("#fileContent")!;
    const fileSaveBtn = this.querySelector<HTMLButtonElement>("#fileSaveBtn")!;
    const fileCopyBtn = this.querySelector<HTMLButtonElement>("#fileCopyBtn")!;
    const previewContent = this.querySelector<HTMLElement>("#previewContent")!;

    const modalCheckbox = this.querySelector<HTMLInputElement>("#unsavedModal")!;
    const confirmModal = this.querySelector<HTMLLabelElement>("#confirmModal")!;
    const cancelModal = this.querySelector<HTMLLabelElement>("#cancelModal")!;
    const segmentedCopyBtn = this.querySelector<HTMLButtonElement>("#segmentedCopyBtn")!;
    const segmentedModal = this.querySelector<HTMLDialogElement>("#segmentedModal")!;
    const segmentedModalBody = this.querySelector<HTMLDivElement>("#segmentedModalBody")!;

    let unsavedChangesMain = false;
    let unsavedChangesPrompt = false;
    let pendingAction: (() => void) | null = null;

    let lastVolume = volumeInput.value;
    let lastStory = storyInput.value;
    let lastPath = pathInput.value;
    let lastFilePath = filePathInput.value;

    const savedVolume = localStorage.getItem("volume");
    const savedStory = localStorage.getItem("story");
    const savedPath = localStorage.getItem("path");
    const savedPromptPath = localStorage.getItem("promptPath");
    if (savedVolume) volumeInput.value = lastVolume = savedVolume;
    if (savedStory) storyInput.value = lastStory = savedStory;
    if (savedPath) pathInput.value = lastPath = savedPath;
    if (savedPromptPath) filePathInput.value = lastFilePath = savedPromptPath;

    const saveLocal = () => {
      localStorage.setItem("volume", volumeInput.value);
      localStorage.setItem("story", storyInput.value);
      localStorage.setItem("path", pathInput.value);
      localStorage.setItem("promptPath", filePathInput.value);
    };

    function updateStats() {
      const content = textArea.value;
      const pos = textArea.selectionStart;
      const lines = content.slice(0, pos).split("\n");
      const ln = lines.length;
      const col = lines[lines.length - 1].length + 1;
      const totalChars = content.length;
      textStats.textContent = `Ln ${ln}, Col ${col} | ${totalChars} caracteres`;
    }

    textArea.addEventListener("input", updateStats);
    textArea.addEventListener("click", updateStats);
    textArea.addEventListener("keyup", updateStats);

    const updateSaveButtonState = () => {
      saveBtn.textContent = unsavedChangesMain ? "Guardar" : "Guardado";
    };
    const updatePromptSaveButtonState = () => {
      fileSaveBtn.textContent = unsavedChangesPrompt ? "Guardar" : "Guardado";
    };
    const updateClearButtonState = () => {
      clearBtn.textContent = textArea.value.trim() ? "Limpiar" : "Limpiado";
    };

    const updatePreview = () => {
      const vol = volumeInput.value || "1";
      const hist = storyInput.value || "1";
      const line = `\n\nVOLUMEN ${vol} - HISTORIA ${hist}:\n\n`;
      previewContent.textContent = `${fileContent.value}${line}${textArea.value}`;
    };

    const saveFile = async () => {
      const vol = volumeInput.value || "1";
      const hist = storyInput.value || "1";
      const base = pathInput.value || ".";

      const formData = new FormData();
      formData.append("volume", vol);
      formData.append("story", hist);
      formData.append("path", base);
      formData.append("content", textArea.value);

      await fetch("http://127.0.0.1:8000/save-text/", {
        method: "POST",
        body: formData,
      });

      unsavedChangesMain = false;
      updateSaveButtonState();
      updatePreview();
    };

    titleCopyBtn.addEventListener("click", async () => {
      const content = textArea.value || "";
      const match = content.match(/^TÍTULO:\s*(.+)$/m);
      if (match && match[1]) {
        const title = match[1].trim();
        await navigator.clipboard.writeText(title);
      }
    });

    segmentedCopyBtn.addEventListener("click", () => {
      let text = textArea.value || "";
      const lines = text.split("\n");
      let startIndex = 0;
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line.startsWith("TÍTULO:")) {
          startIndex = i + 1;
          while (
            startIndex < lines.length &&
            (lines[startIndex].trim() === "" || /^[-]{3,}$/.test(lines[startIndex].trim()))
          ) {
            startIndex++;
          }
          break;
        }
      }
      text = lines.slice(startIndex).join("\n").trim();
      const maxLen = 7000;
      const segments: string[] = [];
      let start = 0;
      while (start < text.length) {
        let end = Math.min(start + maxLen, text.length);
        if (end < text.length) {
          const lastPeriod = text.lastIndexOf(".", end);
          if (lastPeriod > start + 100) {
            end = lastPeriod + 1;
          }
        }
        segments.push(text.slice(start, end).trim());
        start = end;
      }
      segmentedModalBody.innerHTML = "";
      segments.forEach((segment, i) => {
        const btn = document.createElement("button");
        btn.textContent = `Copiar P. ${i + 1}`;
        btn.className = "btn btn-outline btn-sm";
        btn.addEventListener("click", async () => {
          await navigator.clipboard.writeText(segment);
        });
        segmentedModalBody.appendChild(btn);
      });
      segmentedModal.showModal();
    });

    const loadFile = async () => {
      const vol = volumeInput.value || "1";
      const hist = storyInput.value || "1";
      const base = pathInput.value || ".";

      const formData = new FormData();
      formData.append("volume", vol);
      formData.append("story", hist);
      formData.append("path", base);

      const res = await fetch("http://127.0.0.1:8000/load-text/", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      textArea.value = data.exists ? data.content : "";
      unsavedChangesMain = false;
      updateStats();
      updateSaveButtonState();
      updateClearButtonState();
      updatePreview();
    };

    const savePromptFile = async () => {
      const path = filePathInput.value || ".";
      const formData = new FormData();
      formData.append("filePath", path);
      formData.append("content", fileContent.value);

      await fetch("http://127.0.0.1:8000/save-prompt/", {
        method: "POST",
        body: formData,
      });

      unsavedChangesPrompt = false;
      updatePromptSaveButtonState();
      updatePreview();
    };

    const loadPromptFile = async () => {
      const path = filePathInput.value || ".";
      const formData = new FormData();
      formData.append("filePath", path);

      const res = await fetch("http://127.0.0.1:8000/load-prompt/", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      fileContent.value = data.exists ? data.content : "";
      unsavedChangesPrompt = false;
      updatePromptSaveButtonState();
      updatePreview();
    };

    confirmModal.addEventListener("click", () => {
      if (pendingAction) {
        pendingAction();
        pendingAction = null;
      }
    });

    cancelModal.addEventListener("click", () => {
      volumeInput.value = lastVolume;
      storyInput.value = lastStory;
      pathInput.value = lastPath;
      filePathInput.value = lastFilePath;
      pendingAction = null;
    });

    const safeChange = (action: () => void, hasUnsaved: boolean) => {
      if (hasUnsaved) {
        pendingAction = action;
        modalCheckbox.checked = true;
      } else {
        action();
      }
    };

    copyBtn.addEventListener("click", async () => {
      const content = textArea.value || "";
      const lines = content.split("\n");
      let startIndex = 0;
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line.startsWith("TÍTULO:")) {
          startIndex = i + 1;
          while (
            startIndex < lines.length &&
            (lines[startIndex].trim() === "" || /^[-]{3,}$/.test(lines[startIndex].trim()))
          ) {
            startIndex++;
          }
          break;
        }
      }
      const storyText = lines.slice(startIndex).join("\n").trim();
      if (storyText) {
        await navigator.clipboard.writeText(storyText);
      }
    });

    pasteBtn.addEventListener("click", async () => {
      const text = await navigator.clipboard.readText();
      textArea.value += text;
      unsavedChangesMain = true;
      updateStats();
      updateSaveButtonState();
      updateClearButtonState();
      updatePreview();
    });

    clearBtn.addEventListener("click", () => {
      textArea.value = "";
      unsavedChangesMain = true;
      updateStats();
      updateSaveButtonState();
      updateClearButtonState();
      updatePreview();
    });

    saveBtn.addEventListener("click", () => {
      saveLocal();
      saveFile();
    });

    textArea.addEventListener("input", () => {
      unsavedChangesMain = true;
      updateSaveButtonState();
      updateClearButtonState();
      updatePreview();
    });

    volumeInput.addEventListener("change", () => {
      const action = () => {
        lastVolume = volumeInput.value;
        saveLocal();
        loadFile();
      };
      safeChange(action, unsavedChangesMain || unsavedChangesPrompt);
    });

    storyInput.addEventListener("change", () => {
      const action = () => {
        lastStory = storyInput.value;
        saveLocal();
        loadFile();
      };
      safeChange(action, unsavedChangesMain || unsavedChangesPrompt);
    });

    pathInput.addEventListener("change", () => {
      const action = () => {
        lastPath = pathInput.value;
        saveLocal();
        loadFile();
      };
      safeChange(action, unsavedChangesMain || unsavedChangesPrompt);
    });

    fileSaveBtn.addEventListener("click", () => {
      saveLocal();
      savePromptFile();
    });

    fileCopyBtn.addEventListener("click", async () => {
      await navigator.clipboard.writeText(previewContent.textContent || "");
    });

    fileContent.addEventListener("input", () => {
      unsavedChangesPrompt = true;
      updatePromptSaveButtonState();
      updatePreview();
    });

    filePathInput.addEventListener("change", () => {
      const action = () => {
        lastFilePath = filePathInput.value;
        saveLocal();
        loadPromptFile();
      };
      safeChange(action, unsavedChangesMain || unsavedChangesPrompt);
    });
    
    loadFile();
    updateStats();
    loadPromptFile();
    updateSaveButtonState();
    updatePromptSaveButtonState();
    updateClearButtonState();
    updatePreview();
  }
}

customElements.define("texts-view", TextsView);
