import template from "./templates/shorts.html?raw";

interface ShortsData {
  rawText: string;
  youtubeLink: string;
  titles: { shorts: string[]; tiktoks: string[]; reels: string[] };
  numbers: { shorts: number; tiktoks: number; reels: number };
  descriptions: { shorts: string[]; tiktoks: string[]; reels: string[] };
  hashtags: { popular: string[]; niche: string[]; brand: string[] };
  pinnedComments: { shorts: string[]; tiktoks: string[]; reels: string[] };
}

const defaultData: ShortsData = {
  rawText: "",
  youtubeLink: "",
  titles: { shorts: [], tiktoks: [], reels: [] },
  numbers: { shorts: 1, tiktoks: 1, reels: 1 },
  descriptions: { shorts: [], tiktoks: [], reels: [] },
  hashtags: { popular: [], niche: [], brand: [] },
  pinnedComments: { shorts: [], tiktoks: [], reels: [] },
};

function loadData(): ShortsData {
  const data = localStorage.getItem("shortsData");
  const parsed = data ? JSON.parse(data) : {};
  return {
    ...defaultData,
    ...parsed,
    titles: { ...defaultData.titles, ...(parsed.titles || {}) },
    numbers: { ...defaultData.numbers, ...(parsed.numbers || {}) },
    descriptions: {
      ...defaultData.descriptions,
      ...(parsed.descriptions || {}),
    },
    hashtags: { ...defaultData.hashtags, ...(parsed.hashtags || {}) },
    pinnedComments: {
      ...defaultData.pinnedComments,
      ...(parsed.pinnedComments || {}),
    },
  };
}

function saveData(data: ShortsData) {
  localStorage.setItem("shortsData", JSON.stringify(data));
}

function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9\s]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");
}

function formatNumber(num: number): string {
  return num.toString().padStart(5, "0");
}

function parseInputContent(content: string) {
  const pattern = /(📺|🎵|📱)[\s\S]*?Texto superior:\s*"(.*?)"/g;
  const titles = {
    shorts: [] as string[],
    tiktoks: [] as string[],
    reels: [] as string[],
  };
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(content)) !== null) {
    const symbol = match[1];
    const text = match[2].trim();
    if (symbol === "📺") titles.shorts.push(text);
    else if (symbol === "🎵") titles.tiktoks.push(text);
    else if (symbol === "📱") titles.reels.push(text);
  }
  return titles;
}

function createTitleField(
  value: string,
  index: number,
  baseNumber: number,
  isFirst: boolean,
  onNumberChange: (newBase: number) => void
): HTMLDivElement {
  const container = document.createElement("div");
  container.className =
    "grid grid-cols-[1fr_auto_auto_auto] items-center gap-3 p-3 rounded-lg bg-base-200 shadow";

  const titleSpan = document.createElement("span");
  titleSpan.textContent = value;
  titleSpan.className = "p-2 bg-base-100 rounded border text-sm font-medium";

  let numDisplay: HTMLElement;
  if (isFirst) {
    const numInput = document.createElement("input");
    numInput.type = "number";
    numInput.value = baseNumber.toString();
    numInput.className = "input input-bordered w-20 text-center";
    numInput.addEventListener("change", () => {
      onNumberChange(parseInt(numInput.value));
    });
    numDisplay = numInput;
  } else {
    const numSpan = document.createElement("span");
    numSpan.textContent = (baseNumber + index).toString();
    numSpan.className = "w-20 text-center font-semibold";
    numDisplay = numSpan;
  }

  const copyPlainBtn = document.createElement("button");
  copyPlainBtn.innerHTML = "📋";
  copyPlainBtn.title = "Copiar título";
  copyPlainBtn.className = "btn btn-ghost btn-sm text-lg";
  copyPlainBtn.addEventListener("click", () => {
    navigator.clipboard.writeText(value);
    copyPlainBtn.innerHTML = "✔";
    setTimeout(() => (copyPlainBtn.innerHTML = "📋"), 1000);
  });

  const copySlugBtn = document.createElement("button");
  copySlugBtn.innerHTML = "⬇";
  copySlugBtn.title = "Copiar como slug";
  copySlugBtn.className = "btn btn-ghost btn-sm text-lg";
  copySlugBtn.addEventListener("click", () => {
    const slug = `${formatNumber(baseNumber + index)}_${slugify(value)}`;
    navigator.clipboard.writeText(slug);
    copySlugBtn.innerHTML = "✔";
    setTimeout(() => (copySlugBtn.innerHTML = "⬇"), 1000);
  });

  container.appendChild(titleSpan);
  container.appendChild(numDisplay);
  container.appendChild(copyPlainBtn);
  container.appendChild(copySlugBtn);
  return container;
}

function renderTitles(data: ShortsData) {
  const containers = {
    shorts: document.querySelector<HTMLDivElement>("#titles-shorts-container")!,
    tiktoks: document.querySelector<HTMLDivElement>(
      "#titles-tiktoks-container"
    )!,
    reels: document.querySelector<HTMLDivElement>("#titles-reels-container")!,
  };

  (Object.keys(containers) as (keyof typeof containers)[]).forEach(
    (platform) => {
      const container = containers[platform];
      container.innerHTML = "";
      data.titles[platform].forEach((title, index) => {
        const isFirst = index === 0;
        container.appendChild(
          createTitleField(
            title,
            index,
            data.numbers[platform],
            isFirst,
            (newBase) => {
              data.numbers[platform] = newBase;
              if (platform === "shorts") {
                data.numbers.tiktoks = newBase;
                data.numbers.reels = newBase;
              }
              renderTitles(data);
            }
          )
        );
      });
    }
  );
}

function createInputField(value = "", placeholder = ""): HTMLDivElement {
  const container = document.createElement("div");
  container.className =
    "inline-flex items-center gap-1 bg-base-200 p-2 rounded-lg shadow-md hover:bg-base-300 transition";

  const input = document.createElement("input");
  input.type = "text";
  input.value = value;
  input.placeholder = placeholder;
  input.className = "bg-transparent outline-none text-sm";

  const mirror = document.createElement("span");
  mirror.className = "absolute pointer-events-none whitespace-pre text-sm";
  mirror.style.position = "absolute";
  mirror.style.left = "-9999px";
  mirror.style.top = "-9999px";
  mirror.style.whiteSpace = "pre";
  mirror.style.visibility = "hidden";
  document.body.appendChild(mirror);

  function adjustWidth() {
    mirror.style.font = window.getComputedStyle(input).font;
    mirror.textContent = input.value || input.placeholder || "";
    input.style.width = `${mirror.offsetWidth + 10}px`;
  }
  input.addEventListener("input", adjustWidth);
  adjustWidth();

  const copyBtn = document.createElement("button");
  copyBtn.innerHTML = "📋";
  copyBtn.className =
    "btn btn-xs rounded-full hover:bg-primary hover:text-white hover:scale-110 transition";
  copyBtn.title = "Copiar";
  copyBtn.addEventListener("click", () => {
    navigator.clipboard.writeText(input.value);
    copyBtn.innerHTML = "✔";
    setTimeout(() => (copyBtn.innerHTML = "📋"), 1000);
  });

  const removeBtn = document.createElement("button");
  removeBtn.textContent = "✖";
  removeBtn.className =
    "btn btn-xs rounded-full hover:bg-error hover:text-white hover:scale-110 transition";
  removeBtn.title = "Eliminar";
  removeBtn.addEventListener("click", () => container.remove());

  container.appendChild(input);
  container.appendChild(copyBtn);
  container.appendChild(removeBtn);
  return container;
}

function formatHashtags(tags: string[]): string[] {
  return tags.map((tag) => (tag.startsWith("#") ? tag : `#${tag}`));
}

function generateHashtags(
  popular: string[],
  niche: string[],
  brand: string[]
): string {
  const pop = [...popular].sort(() => 0.5 - Math.random()).slice(0, 3);
  const nicheTags = [...niche].sort(() => 0.5 - Math.random()).slice(0, 2);
  const combined = [...pop, ...nicheTags];
  const formatted = [...formatHashtags(combined), ...formatHashtags(brand)];
  return formatted.join(" ");
}

function injectLinkAndFormat(text: string, link: string): string {
  const withLink = text.replace(/\[link\]/g, link);
  return withLink.replace(/\\n/g, "\n");
}

function generatePlatformBlocks(
  platform: string,
  data: ShortsData,
  asHtml = false
): string {
  const descriptions = [
    ...data.descriptions[platform as keyof ShortsData["descriptions"]],
  ].sort(() => 0.5 - Math.random());
  const pinnedComments = [
    ...data.pinnedComments[platform as keyof ShortsData["pinnedComments"]],
  ].sort(() => 0.5 - Math.random());
  let output = asHtml
    ? `<h3 class="font-bold mt-4">${platform.toUpperCase()}</h3>`
    : `${platform.toUpperCase()}\n`;

  data.titles[platform as keyof ShortsData["titles"]].forEach((title, i) => {
    const desc = injectLinkAndFormat(descriptions[i % descriptions.length] || "", data.youtubeLink);
    const pinned = injectLinkAndFormat(pinnedComments[i % pinnedComments.length] || "", data.youtubeLink);
    const hashtags = generateHashtags(
      data.hashtags.popular,
      data.hashtags.niche,
      data.hashtags.brand
    );

    if (platform === "shorts") {
      const block1 = `${title} #Shorts #proyectotheurus`;
      const block2 = `${desc}\n${hashtags}`;
      const block3 = `${pinned}`;

      if (asHtml) {
        output += `
          <div class="p-2 border rounded bg-base-100 mt-2">
            ${[block1, block2, block3]
              .map(
                (block) => `
              <div class="flex justify-between items-center mt-2">
                <pre class="whitespace-pre-wrap text-sm">${block}</pre>
                <button class="btn btn-xs btn-outline copy-block" data-text="${encodeURIComponent(
                  block
                )}">📋</button>
              </div>
            `
              )
              .join("")}
          </div>`;
      } else {
        output += `${block1}\n${block2}\n${block3}\n\n`;
      }
    } else {
      const block1 = `${title}\n${desc}\n${hashtags}`;
      const block2 = `${pinned}`;

      if (asHtml) {
        output += `
          <div class="p-2 border rounded bg-base-100 mt-2">
            ${[block1, block2]
              .map(
                (block) => `
              <div class="flex justify-between items-center mt-2">
                <pre class="whitespace-pre-wrap text-sm">${block}</pre>
                <button class="btn btn-xs btn-outline copy-block" data-text="${encodeURIComponent(
                  block
                )}">📋</button>
              </div>
            `
              )
              .join("")}
          </div>`;
      } else {
        output += `${block1}\n${block2}\n\n`;
      }
    }
  });
  return output;
}

function generatePreview(data: ShortsData): string {
  return (["shorts", "tiktoks", "reels"] as const)
    .map((platform) => generatePlatformBlocks(platform, data, true))
    .join("");
}

function generatePlainText(data: ShortsData): string {
  return (["shorts", "tiktoks", "reels"] as const)
    .map((platform) => generatePlatformBlocks(platform, data, false))
    .join("\n")
    .trim();
}

export class ShortsView extends HTMLElement {
  connectedCallback() {
    this.innerHTML = template;
    this.initEvents();
  }

  initEvents() {
    let data = loadData();

    // ELEMENTOS
    const rawInput = this.querySelector<HTMLTextAreaElement>("#raw-input")!;
    const youtubeLinkInput =
      this.querySelector<HTMLInputElement>("#youtube-link")!;
    const processBtn = this.querySelector<HTMLButtonElement>("#process-input")!;
    const clearInputBtn =
      this.querySelector<HTMLButtonElement>("#clear-input")!;
    const saveBtn = this.querySelector<HTMLButtonElement>("#save-data")!;
    const clearDataBtn = this.querySelector<HTMLButtonElement>("#clear-data")!;
    const modal = this.querySelector<HTMLDivElement>("#clear-modal")!;
    const confirmClearBtn =
      this.querySelector<HTMLButtonElement>("#confirm-clear")!;
    const cancelClearBtn =
      this.querySelector<HTMLButtonElement>("#cancel-clear")!;
    const previewDiv = this.querySelector<HTMLDivElement>("#preview")!;

    const descContainers = {
      shorts: this.querySelector<HTMLDivElement>(
        "#descriptions-shorts-container"
      )!,
      tiktoks: this.querySelector<HTMLDivElement>(
        "#descriptions-tiktoks-container"
      )!,
      reels: this.querySelector<HTMLDivElement>(
        "#descriptions-reels-container"
      )!,
    };
    const hashtagsPopContainer = this.querySelector<HTMLDivElement>(
      "#hashtags-popular-container"
    )!;
    const hashtagsNicheContainer = this.querySelector<HTMLDivElement>(
      "#hashtags-niche-container"
    )!;
    const hashtagsBrandContainer = this.querySelector<HTMLDivElement>(
      "#hashtags-brand-container"
    )!;
    const descPinnedComments = {
      shorts: this.querySelector<HTMLDivElement>("#pinned-shorts-container")!,
      tiktoks: this.querySelector<HTMLDivElement>("#pinned-tiktoks-container")!,
      reels: this.querySelector<HTMLDivElement>("#pinned-reels-container")!,
    };

    // AUX
    function loadDynamic(
      container: HTMLDivElement,
      values: string[],
      placeholder: string
    ) {
      const addBtn = container.querySelector("button");
      container.innerHTML = "";
      values.forEach((v) =>
        container.appendChild(createInputField(v, placeholder))
      );
      if (addBtn) {
        container.appendChild(addBtn);
        addBtn.addEventListener("click", () => {
          const newField = createInputField("", placeholder);
          container.insertBefore(newField, addBtn);
        });
      }
    }

    function markUnsaved() {
      saveBtn.textContent = "Guardar Datos";
    }

    function addField(container: HTMLDivElement, placeholder: string) {
      const addBtn = container.querySelector("button");
      container.insertBefore(createInputField("", placeholder), addBtn);
    }

    // CARGA INICIAL
    rawInput.value = data.rawText || "";
    youtubeLinkInput.value = data.youtubeLink || "";
    renderTitles(data);
    (Object.keys(descContainers) as (keyof typeof descContainers)[]).forEach(
      (key) => {
        loadDynamic(
          descContainers[key],
          data.descriptions[key],
          `Descripción ${key}`
        );
      }
    );
    loadDynamic(hashtagsPopContainer, data.hashtags.popular, "Hashtag popular");
    loadDynamic(hashtagsNicheContainer, data.hashtags.niche, "Hashtag nicho");
    loadDynamic(hashtagsBrandContainer, data.hashtags.brand, "Hashtag marca");
    (
      Object.keys(descPinnedComments) as (keyof typeof descPinnedComments)[]
    ).forEach((key) => {
      loadDynamic(
        descPinnedComments[key],
        data.pinnedComments[key],
        `Comentario ${key}`
      );
    });

    // BOTONES PRINCIPALES
    rawInput.addEventListener("input", () => {
      processBtn.textContent = "Procesar contenido";
      markUnsaved();
    });

    youtubeLinkInput.addEventListener("input", () => {
      data.youtubeLink = youtubeLinkInput.value.trim();
      markUnsaved();
    });

    youtubeLinkInput.addEventListener("change", () => {
      data.youtubeLink = youtubeLinkInput.value.trim();
      saveData(data);
    });

    processBtn.addEventListener("click", () => {
      data.rawText = rawInput.value;
      data.titles = parseInputContent(rawInput.value);
      saveData(data);
      renderTitles(data);
      processBtn.textContent = "Contenido procesado";
    });

    clearInputBtn.addEventListener("click", () => {
      rawInput.value = "";
      youtubeLinkInput.value = "";
      data.rawText = "";
      data.youtubeLink = "";
      data.titles = { shorts: [], tiktoks: [], reels: [] };
      saveData(data);
      renderTitles(data);
      processBtn.textContent = "Procesar contenido";
    });

    // MODAL LIMPIAR
    clearDataBtn.addEventListener("click", () => {
      modal.classList.remove("hidden");
      modal.classList.add("modal-open");
    });

    cancelClearBtn.addEventListener("click", () => {
      modal.classList.remove("modal-open");
      modal.classList.add("hidden");
    });

    confirmClearBtn.addEventListener("click", () => {
      localStorage.removeItem("shortsData");
      data = { ...defaultData };
      renderTitles(data);

      (Object.keys(descContainers) as (keyof typeof descContainers)[]).forEach(
        (key) => loadDynamic(descContainers[key], [], `Descripción ${key}`)
      );
      loadDynamic(hashtagsPopContainer, [], "Hashtag popular");
      loadDynamic(hashtagsNicheContainer, [], "Hashtag nicho");
      loadDynamic(hashtagsBrandContainer, [], "Hashtag marca");
      (
        Object.keys(descPinnedComments) as (keyof typeof descPinnedComments)[]
      ).forEach((key) =>
        loadDynamic(descPinnedComments[key], [], `Comentario ${key}`)
      );
      saveBtn.textContent = "Guardar Datos";

      modal.classList.remove("modal-open");
      modal.classList.add("hidden");
    });

    // AGREGAR NUEVOS CAMPOS
    (Object.keys(descContainers) as (keyof typeof descContainers)[]).forEach(
      (key) => {
        this.querySelector<HTMLButtonElement>(
          `#add-description-${key}`
        )!.addEventListener("click", () =>
          addField(descContainers[key], `Descripción ${key}`)
        );
      }
    );
    this.querySelector("#add-hashtag-popular")!.addEventListener("click", () =>
      addField(hashtagsPopContainer, "Hashtag popular")
    );
    this.querySelector("#add-hashtag-niche")!.addEventListener("click", () =>
      addField(hashtagsNicheContainer, "Hashtag nicho")
    );
    this.querySelector("#add-hashtag-brand")!.addEventListener("click", () =>
      addField(hashtagsBrandContainer, "Hashtag marca")
    );
    (
      Object.keys(descPinnedComments) as (keyof typeof descPinnedComments)[]
    ).forEach((key) => {
      this.querySelector<HTMLButtonElement>(
        `#add-pinned-${key}`
      )!.addEventListener("click", () =>
        addField(descPinnedComments[key], `Comentario ${key}`)
      );
    });

    // GUARDAR
    saveBtn.addEventListener("click", () => {
      (Object.keys(descContainers) as (keyof typeof descContainers)[]).forEach(
        (key) => {
          data.descriptions[key] = Array.from(
            descContainers[key].querySelectorAll("input")
          )
            .map((i) => i.value.trim())
            .filter(Boolean);
        }
      );
      data.youtubeLink = youtubeLinkInput.value.trim();
      data.hashtags.popular = Array.from(
        hashtagsPopContainer.querySelectorAll("input")
      )
        .map((i) => i.value.trim())
        .filter(Boolean);
      data.hashtags.niche = Array.from(
        hashtagsNicheContainer.querySelectorAll("input")
      )
        .map((i) => i.value.trim())
        .filter(Boolean);
      data.hashtags.brand = Array.from(
        hashtagsBrandContainer.querySelectorAll("input")
      )
        .map((i) => i.value.trim())
        .filter(Boolean);
      (
        Object.keys(descPinnedComments) as (keyof typeof descPinnedComments)[]
      ).forEach((key) => {
        data.pinnedComments[key] = Array.from(
          descPinnedComments[key].querySelectorAll("input")
        )
          .map((i) => i.value.trim())
          .filter(Boolean);
      });
      saveData(data);
      saveBtn.textContent = "Datos guardados";
    });

    // MARCAR COMO NO GUARDADO
    (Object.keys(descContainers) as (keyof typeof descContainers)[]).forEach(
      (key) => {
        descContainers[key].addEventListener("input", markUnsaved);
      }
    );
    hashtagsPopContainer.addEventListener("input", markUnsaved);
    hashtagsNicheContainer.addEventListener("input", markUnsaved);
    hashtagsBrandContainer.addEventListener("input", markUnsaved);
    (
      Object.keys(descPinnedComments) as (keyof typeof descPinnedComments)[]
    ).forEach((key) => {
      descPinnedComments[key].addEventListener("input", markUnsaved);
    });

    // VISTA PREVIA
    this.querySelector("#generate-output")!.addEventListener("click", () => {
      previewDiv.innerHTML = generatePreview(data);
      previewDiv
        .querySelectorAll<HTMLButtonElement>(".copy-block")
        .forEach((btn) => {
          btn.addEventListener("click", () => {
            const text = decodeURIComponent(btn.dataset.text || "");
            navigator.clipboard.writeText(text);
            btn.textContent = "✔";
            setTimeout(() => (btn.textContent = "📋"), 1000);
          });
        });
    });

    // DESCARGAS
    this.querySelector("#download-json")!.addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "shortsData.json";
      a.click();
    });

    this.querySelector("#download-txt")!.addEventListener("click", () => {
      const blob = new Blob([generatePlainText(data)], { type: "text/plain" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "output.txt";
      a.click();
    });
  }
}

customElements.define("shorts-view", ShortsView);
