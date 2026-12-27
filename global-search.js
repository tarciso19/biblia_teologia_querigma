document.addEventListener("DOMContentLoaded", () => {
  const searchInput = document.querySelector("#global-search-input");
  const clearButton = document.querySelector("#global-search-clear");
  const resultsContainer = document.querySelector("#global-search-results");

  if (!searchInput || !resultsContainer) return;

  const catalog = window.casaDaPalavraCatalogo ?? { articles: [], videos: [], pdfs: [], books: [] };

  function normalizeText(text) {
    return (text ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("pt-BR");
  }

  function performSearch(query) {
    const q = normalizeText(query.trim());
    if (!q) {
      resultsContainer.replaceChildren();
      if (clearButton) clearButton.style.display = "none";
      return;
    }

    if (clearButton) clearButton.style.display = "block";
    const matches = [];

    // 1. Search Articles
    for (const article of catalog.articles ?? []) {
      const text = [article.title, article.category, article.subcategory, article.excerpt].filter(Boolean).join(" ");
      if (normalizeText(text).includes(q)) {
        matches.push({
          type: "Artigo",
          title: article.title,
          description: article.excerpt || article.category,
          url: article.htmlFile ? article.htmlFile : "artigos/index.html"
        });
      }
    }

    // 2. Search Videos & Transcriptions
    for (const video of catalog.videos ?? []) {
      const text = [video.title, video.category, video.author, video.transcription].filter(Boolean).join(" ");
      if (normalizeText(text).includes(q)) {
        let url = "videos/index.html";
        if (video.id) url = `videos/index.html#video-${video.id}`;
        matches.push({
          type: "Vídeo",
          title: video.title,
          description: [video.category, video.author].filter(Boolean).join(" · "),
          url: url
        });
      }
    }

    // 3. Search Materials / PDFs & Summaries
    for (const pdf of catalog.pdfs ?? []) {
      const text = [pdf.title, pdf.author, pdf.category, pdf.description].filter(Boolean).join(" ");
      if (normalizeText(text).includes(q)) {
        let fileUrl = pdf.file || pdf.url || "materiais/index.html";
        matches.push({
          type: "Material / PDF",
          title: pdf.title,
          description: [pdf.author, pdf.category].filter(Boolean).join(" · "),
          url: fileUrl
        });
      }
    }

    // 4. Search Books
    for (const book of catalog.books ?? []) {
      const text = [book.title, book.author, book.category, book.description].filter(Boolean).join(" ");
      if (normalizeText(text).includes(q)) {
        matches.push({
          type: "Livro de Estudo",
          title: book.title,
          description: [book.author, book.category].filter(Boolean).join(" · "),
          url: book.amazonUrl || "livros/index.html"
        });
      }
    }

    resultsContainer.replaceChildren();

    if (matches.length === 0) {
      const emptyMsg = document.createElement("div");
      emptyMsg.className = "global-search-info";
      emptyMsg.textContent = "Nenhum resultado encontrado para \"" + query + "\". Tente outros termos como Amós, Ezequias, conversão, dízimo...";
      resultsContainer.append(emptyMsg);
      return;
    }

    const countHeader = document.createElement("div");
    countHeader.className = "global-search-info";
    countHeader.textContent = `Encontrado(s) ${matches.length} resultado(s) para "${query}":`;
    resultsContainer.append(countHeader);

    // Limit display to top 25 results for performance
    for (const item of matches.slice(0, 25)) {
      const a = document.createElement("a");
      a.className = "global-search-result-item";
      a.href = item.url;
      if (item.type.includes("Material") || item.type.includes("Livro")) {
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      }

      const typeSpan = document.createElement("span");
      typeSpan.className = "global-search-result-type";
      typeSpan.textContent = item.type;

      const h3 = document.createElement("h3");
      h3.textContent = item.title;

      const p = document.createElement("p");
      p.textContent = item.description;

      a.append(typeSpan, h3, p);
      resultsContainer.append(a);
    }
  }

  searchInput.addEventListener("input", (e) => {
    performSearch(e.target.value);
  });

  clearButton?.addEventListener("click", () => {
    searchInput.value = "";
    resultsContainer.replaceChildren();
    clearButton.style.display = "none";
    searchInput.focus();
  });
});
