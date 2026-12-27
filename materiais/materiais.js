const catalog = window.casaDaPalavraCatalogo ?? { pdfs: [] };
const materials = catalog.pdfs ?? [];
const materialList = document.querySelector("#material-list");
const materialCount = document.querySelector("#material-count");
const materialCountLabel = document.querySelector("#material-count-label");
const materialSearch = document.querySelector("#material-search");
const materialCategoryFilter = document.querySelector("#material-category-filter");
const siteRoot = new URL("../", window.location.href);

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function getMaterialCategory(material) {
  return material.category?.trim() || "Sem categoria";
}

function isExternalFile(file) {
  return /^https?:\/\//i.test(file ?? "");
}

function getMaterialUrl(material) {
  const file = material.file || material.url;
  return isExternalFile(file) ? file : new URL(file, siteRoot).href;
}

function populateCategoryFilter() {
  const categories = [...new Set(materials.map(getMaterialCategory))]
    .sort((first, second) => first.localeCompare(second, "pt-BR"));
  for (const category of categories) {
    const option = createElement("option", "", category);
    option.value = category;
    materialCategoryFilter.append(option);
  }
}

function buildCover(material, external) {
  const cover = createElement("a", "material-cover");
  cover.href = getMaterialUrl(material);
  cover.setAttribute("aria-label", `Abrir material: ${material.title}`);
  if (external) {
    cover.target = "_blank";
    cover.rel = "noopener noreferrer";
  }
  if (material.coverImage) {
    const image = createElement("img", "material-cover-image");
    image.src = material.coverImage;
    image.alt = `Capa de ${material.title}`;
    image.loading = "lazy";
    image.decoding = "async";
    cover.classList.add("has-image");
    image.addEventListener("error", () => {
      cover.classList.remove("has-image");
      image.remove();
      cover.append(
        createElement("span", "material-cover-title", material.title),
        createElement("small", "material-cover-category", getMaterialCategory(material)),
        createElement("i", "material-cover-mark", "✝"),
      );
    }, { once: true });
    cover.append(image);
  } else {
    cover.append(
      createElement("span", "material-cover-title", material.title),
      createElement("small", "material-cover-category", getMaterialCategory(material)),
      createElement("i", "material-cover-mark", "✝"),
    );
  }
  cover.append(createElement("span", "material-cover-badge", external ? "SLIDES" : "PDF"));
  return cover;
}

function renderMaterials() {
  const query = materialSearch.value.trim().toLocaleLowerCase("pt-BR");
  const category = materialCategoryFilter.value;
  const visible = materials.filter((material) => {
    const searchableText = [material.title, material.author, getMaterialCategory(material)]
      .filter(Boolean)
      .join(" ")
      .toLocaleLowerCase("pt-BR");
    return searchableText.includes(query) && (!category || getMaterialCategory(material) === category);
  });

  materialList.replaceChildren();
  materialCount.textContent = String(materials.length);
  materialCountLabel.textContent = materials.length === 1 ? "publicação" : "publicações";

  if (visible.length === 0) {
    const message = materials.length
      ? "Nenhum material corresponde à busca."
      : "Novos materiais de estudo estarão disponíveis em breve.";
    materialList.append(createElement("p", "pdf-empty", message));
    return;
  }

  for (const material of visible) {
    const external = isExternalFile(material.file);
    const card = createElement("article", "material-card");
    const info = createElement("div", "material-info");
    const action = createElement("a", "material-download", external ? "Abrir material ↗" : "Baixar PDF ↓");
    action.href = getMaterialUrl(material);
    action.setAttribute("aria-label", `${external ? "Abrir material" : "Baixar PDF"}: ${material.title}`);
    if (external) {
      action.target = "_blank";
      action.rel = "noopener noreferrer";
    } else {
      action.setAttribute("download", "");
    }
    info.append(
      createElement("h3", "", material.title),
      createElement("p", "", [material.author, getMaterialCategory(material)].filter(Boolean).join(" · ")),
      action,
    );
    card.append(buildCover(material, external), info);
    materialList.append(card);
  }
}

materialSearch.addEventListener("input", renderMaterials);
materialCategoryFilter.addEventListener("change", renderMaterials);
populateCategoryFilter();
renderMaterials();
