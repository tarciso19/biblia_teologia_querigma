document.addEventListener("DOMContentLoaded", () => {
  const searchInput = document.querySelector("#global-search-input");
  const clearButton = document.querySelector("#global-search-clear");
  const resultsContainer = document.querySelector("#global-search-results");

  if (!searchInput || !resultsContainer) return;

  const catalog = window.casaDaPalavraCatalogo ?? { articles: [], videos: [], pdfs: [], books: [] };
  const articleContentCache = new Map();
  let allArticlesLoaded = false;

  function normalizeText(text) {
    return (text ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("pt-BR");
  }

  // Preload all article bodies in the background so search is instant and robust
  async function preloadArticles() {
    if (allArticlesLoaded) return;
    const promises = (catalog.articles ?? []).map(async (article) => {
      if (!article.htmlFile) return;
      const filePath = article.htmlFile.replace(/\\/g, "/");
      if (articleContentCache.has(filePath)) return;
      try {
        const response = await fetch(filePath);
        if (!response.ok) return;
        const html = await response.text();
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, "text/html");
        const contentEl = doc.querySelector("article") || doc.querySelector("main") || doc.body;
        const text = contentEl ? contentEl.textContent || "" : "";
        articleContentCache.set(filePath, text);
        articleContentCache.set(article.htmlFile, text); // cache both
      } catch (err) {
        // Ignore fetch errors during preload
      }
    });
    await Promise.all(promises);
    allArticlesLoaded = true;
  }

  // Start preloading immediately
  preloadArticles();

  function extractSnippet(fullText, q, maxLength = 160) {
    const normalizedFull = normalizeText(fullText);
    const index = normalizedFull.indexOf(q);
    if (index === -1) return "";
    
    const start = Math.max(0, index - 60);
    const end = Math.min(fullText.length, start + maxLength);
    let snippet = fullText.substring(start, end).replace(/\s+/g, " ").trim();
    if (start > 0) snippet = "..." + snippet;
    if (end < fullText.length) snippet = snippet + "...";
    return snippet;
  }

  async function performSearch(query) {
    const q = normalizeText(query.trim());
    if (!q) {
      resultsContainer.replaceChildren();
      if (clearButton) clearButton.style.display = "none";
      return;
    }

    // Ensure articles are loaded if user searches immediately
    if (!allArticlesLoaded) {
      await preloadArticles();
    }

    if (clearButton) clearButton.style.display = "block";
    const matches = [];

    // 1. Search Articles (Metadata + Body Text)
    for (const article of catalog.articles ?? []) {
      const metaText = [article.title, article.category, article.subcategory, article.excerpt].filter(Boolean).join(" ");
      const normalizedMeta = normalizeText(metaText);
      const filePath = article.htmlFile ? article.htmlFile.replace(/\\/g, "/") : "";
      const bodyText = articleContentCache.get(filePath) || articleContentCache.get(article.htmlFile) || "";
      const normalizedBody = normalizeText(bodyText);

      if (normalizedMeta.includes(q)) {
        matches.push({
          type: "Artigo",
          title: article.title,
          description: article.excerpt || article.category,
          url: article.htmlFile ? article.htmlFile : "artigos/index.html",
          score: 2
        });
      } else if (normalizedBody.includes(q)) {
        const bodySnippet = extractSnippet(bodyText, q);
        matches.push({
          type: "Artigo (Menção no texto)",
          title: article.title,
          description: bodySnippet || article.excerpt || article.category,
          url: article.htmlFile ? article.htmlFile : "artigos/index.html",
          score: 1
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
          url: url,
          score: 2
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
          url: fileUrl,
          score: 2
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
          url: book.amazonUrl || "livros/index.html",
          score: 2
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
