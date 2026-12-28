document.addEventListener("DOMContentLoaded", () => {
  const searchInput = document.querySelector("#global-search-input");
  const clearButton = document.querySelector("#global-search-clear");
  const resultsContainer = document.querySelector("#global-search-results");

  if (!searchInput || !resultsContainer) return;

  const catalog = window.casaDaPalavraCatalogo ?? { articles: [], videos: [], pdfs: [], books: [] };
  const articleContentCache = new Map();
  let allArticlesLoaded = false;

  // Dicionário de mapeamento de livros bíblicos e suas variações (abreviações e nomes completos)
  const bibleBookSynonyms = [
    { canonical: "gênesis", synonyms: ["gn", "gen", "gênesis", "genesis"] },
    { canonical: "êxodo", synonyms: ["ex", "exodo", "êxodo"] },
    { canonical: "levítico", synonyms: ["lv", "levitico", "levítico"] },
    { canonical: "números", synonyms: ["nm", "numeros", "números"] },
    { canonical: "deuteronômio", synonyms: ["dt", "deuteronomio", "deuteronômio"] },
    { canonical: "josué", synonyms: ["js", "josue", "josué"] },
    { canonical: "juízes", synonyms: ["jz", "juizes", "juízes"] },
    { canonical: "rute", synonyms: ["rt", "rute"] },
    { canonical: "1 samuel", synonyms: ["1sm", "1 sm", "1 samuel", "1 sam"] },
    { canonical: "2 samuel", synonyms: ["2sm", "2 sm", "2 samuel", "2 sam"] },
    { canonical: "1 reis", synonyms: ["1rs", "1 rs", "1 reis"] },
    { canonical: "2 reis", synonyms: ["2rs", "2 rs", "2 reis"] },
    { canonical: "1 crônicas", synonyms: ["1cr", "1 cr", "1 cronicas", "1 crônicas"] },
    { canonical: "2 crônicas", synonyms: ["2cr", "2 cr", "2 cronicas", "2 crônicas"] },
    { canonical: "esdras", synonyms: ["ed", "esdras"] },
    { canonical: "neemias", synonyms: ["ne", "neemias"] },
    { canonical: "tobias", synonyms: ["tb", "tobias"] },
    { canonical: "judite", synonyms: ["jz", "jdt", "judite"] },
    { canonical: "ester", synonyms: ["et", "ester"] },
    { canonical: "1 macabeus", synonyms: ["1mc", "1 mc", "1 macabeus"] },
    { canonical: "2 macabeus", synonyms: ["2mc", "2 mc", "2 macabeus"] },
    { canonical: "jô", synonyms: ["job", "jo", "jó"] },
    { canonical: "salmos", synonyms: ["sl", "slm", "salmo", "salmos"] },
    { canonical: "provérbios", synonyms: ["pv", "proverbios", "provérbios"] },
    { canonical: "eclesiastes", synonyms: ["ec", "eclesiastes", "qo"] },
    { canonical: "cântico dos cânticos", synonyms: ["ct", "cantico", "cântico", "cânticos"] },
    { canonical: "sabedoria", synonyms: ["sb", "sabedoria"] },
    { canonical: "eclesiástico", synonyms: ["eclesiaste", "eclesiástico", "eclesiastico", "eclo"] },
    { canonical: "isaías", synonyms: ["is", "isaias", "isaías"] },
    { canonical: "jeremias", synonyms: ["jr", "jeremias"] },
    { canonical: "lamentações", synonyms: ["lm", "lamentacoes", "lamentações"] },
    { canonical: "baruc", synonyms: ["br", "baruc"] },
    { canonical: "ezequiel", synonyms: ["ez", "ezequiel"] },
    { canonical: "daniel", synonyms: ["dn", "daniel"] },
    { canonical: "oseias", synonyms: ["os", "oseias", "oséias"] },
    { canonical: "joel", synonyms: ["jl", "joel"] },
    { canonical: "amós", synonyms: ["am", "amos", "amós"] },
    { canonical: "obadias", synonyms: ["ob", "obadias"] },
    { canonical: "jonas", synonyms: ["jn", "jonas"] },
    { canonical: "miqueias", synonyms: ["mq", "miqueias", "miquéias"] },
    { canonical: "naum", synonyms: ["na", "naum"] },
    { canonical: "habacuc", synonyms: ["hc", "habacuc"] },
    { canonical: "sofonias", synonyms: ["sf", "sofonias"] },
    { canonical: "ageu", ags: ["ag", "ageu"], synonyms: ["ag", "ageu"] },
    { canonical: "zacarias", synonyms: ["zc", "zacarias"] },
    { canonical: "malaquias", synonyms: ["ml", "malaquias"] },
    { canonical: "mateus", synonyms: ["mt", "mateus"] },
    { canonical: "marcos", synonyms: ["mc", "marcos"] },
    { canonical: "lucas", synonyms: ["lc", "lucas"] },
    { canonical: "joão", synonyms: ["jo", "joão", "joao"] },
    { canonical: "atos", synonyms: ["at", "atos"] },
    { canonical: "romanos", synonyms: ["rm", "rom", "romanos"] },
    { canonical: "1 coríntios", synonyms: ["1cor", "1 cor", "1 corintios", "1 coríntios"] },
    { canonical: "2 coríntios", synonyms: ["2cor", "2 cor", "2 corintios", "2 coríntios"] },
    { canonical: "gálatas", synonyms: ["gl", "galatas", "gálatas"] },
    { canonical: "efésios", synonyms: ["ef", "efesios", "efésios"] },
    { canonical: "filipenses", synonyms: ["fp", "filipenses"] },
    { canonical: "colossenses", synonyms: ["cl", "colossenses"] },
    { canonical: "1 tessalonicenses", synonyms: ["1ts", "1 ts", "1 tessalonicenses"] },
    { canonical: "2 tessalonicenses", synonyms: ["2ts", "2 ts", "2 tessalonicenses"] },
    { canonical: "1 timóteo", synonyms: ["1tm", "1 tm", "1 timoteo", "1 timóteo"] },
    { canonical: "2 timóteo", synonyms: ["2tm", "2 tm", "2 timoteo", "2 timóteo"] },
    { canonical: "tito", synonyms: ["tt", "tito"] },
    { canonical: "filemom", synonyms: ["fm", "flm", "filemom"] },
    { canonical: "hebreus", synonyms: ["hb", "hebreus"] },
    { canonical: "tiago", synonyms: ["tg", "tiago"] },
    { canonical: "1 pedro", synonyms: ["1pe", "1 pe", "1 pedro"] },
    { canonical: "2 pedro", synonyms: ["2pe", "2 pe", "2 pedro"] },
    { canonical: "1 joão", synonyms: ["1jo", "1 jo", "1 joao", "1 joão"] },
    { canonical: "2 joão", synonyms: ["2jo", "2 jo", "2 joao", "2 joão"] },
    { canonical: "3 joão", synonyms: ["3jo", "3 jo", "3 joao", "3 joão"] },
    { canonical: "judas", synonyms: ["jd", "judas"] },
    { canonical: "apocalipse", synonyms: ["ap", "apocalipse"] }
  ];

  function normalizeText(text) {
    return (text ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("pt-BR");
  }

  // Analisa e expande referências bíblicas incluindo livros, capítulos e versículos (ex: "Mc 2,3", "Mc 2, 3", "Lc 14,16")
  function expandQueryWithBibleSynonyms(rawQuery) {
    const norm = normalizeText(rawQuery);
    const searchTerms = [norm];

    let matchedBook = null;
    let chapter = null;
    let verse = null;

    for (const item of bibleBookSynonyms) {
      for (const syn of item.synonyms) {
        const pattern = new RegExp(`^\\b${syn}\\b\\.?\\s*(\\d+)(?:[\\s,.:]+(\\d+))?`, "i");
        const match = norm.match(pattern);
        if (match) {
          matchedBook = item;
          chapter = match[1];
          verse = match[2] || null;
          break;
        }
      }
      if (matchedBook) break;
    }

    if (matchedBook) {
      for (const syn of matchedBook.synonyms) {
        if (chapter) {
          if (verse) {
            searchTerms.push(`${syn} ${chapter},${verse}`);
            searchTerms.push(`${syn} ${chapter}.${verse}`);
            searchTerms.push(`${syn} ${chapter}:${verse}`);
            searchTerms.push(`${syn}${chapter},${verse}`);
            searchTerms.push(`${syn}${chapter}.${verse}`);
          } else {
            searchTerms.push(`${syn} ${chapter}`);
            searchTerms.push(`${syn}${chapter}`);
            searchTerms.push(`${syn}. ${chapter}`);
          }
        }
        if (!searchTerms.includes(syn)) {
          searchTerms.push(syn);
        }
      }
    } else {
      for (const item of bibleBookSynonyms) {
        const matched = item.synonyms.some(syn => {
          const regex = new RegExp(`\\b${syn}\\b`, "i");
          return regex.test(norm);
        });

        if (matched) {
          for (const syn of item.synonyms) {
            if (!searchTerms.includes(syn)) {
              searchTerms.push(syn);
            }
          }
        }
      }
    }

    return { searchTerms, book: matchedBook, chapter, verse };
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
    const rawQuery = query.trim();
    const q = normalizeText(rawQuery);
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

    const { searchTerms, book, chapter, verse } = expandQueryWithBibleSynonyms(rawQuery);

    function getMatchScore(text) {
      const normText = normalizeText(text);
      
      // Se tiver livro, capítulo e versículo específicos, verifica se há menção associada ao livro e capítulo/versículo
      if (book && chapter && verse) {
        for (const syn of book.synonyms) {
          const patterns = [
            `${syn} ${chapter},${verse}`,
            `${syn} ${chapter}.${verse}`,
            `${syn} ${chapter}:${verse}`,
            `${syn}${chapter},${verse}`,
            `${syn}${chapter}.${verse}`
          ];
          if (patterns.some(pat => normText.includes(pat))) {
            return 4; // Pontuação máxima para menção exata ao livro, capítulo e versículo
          }
        }
      }

      // Se tiver livro e capítulo específicos
      if (book && chapter) {
        for (const syn of book.synonyms) {
          const patterns = [
            `${syn} ${chapter}`,
            `${syn}${chapter}`,
            `${syn}. ${chapter}`
          ];
          if (patterns.some(pat => normText.includes(pat))) {
            return 3; // Pontuação alta para menção ao livro e capítulo
          }
        }
      }

      // Se o usuário buscou por um livro ou termo específico (sem capítulo solto genérico)
      for (const term of searchTerms) {
        if (normText.includes(term)) {
          return 2;
        }
      }

      return 0;
    }

    function matchesAnyTerm(text) {
      return getMatchScore(text) > 0;
    }

    function getBestSnippet(text) {
      // Tenta achar snippet com o versículo ou capítulo específico primeiro
      if (book && chapter) {
        const specificTerm = verse ? `${chapter},${verse}` : `${chapter}`;
        const snippet = extractSnippet(text, specificTerm);
        if (snippet) return snippet;
      }
      for (const term of searchTerms) {
        const snippet = extractSnippet(text, term);
        if (snippet) return snippet;
      }
      return "";
    }

    // 1. Search Articles (Metadata + Body Text)
    for (const article of catalog.articles ?? []) {
      const metaText = [article.title, article.category, article.subcategory, article.excerpt].filter(Boolean).join(" ");
      const filePath = article.htmlFile ? article.htmlFile.replace(/\\/g, "/") : "";
      const bodyText = articleContentCache.get(filePath) || articleContentCache.get(article.htmlFile) || "";

      const metaScore = getMatchScore(metaText);
      const bodyScore = getMatchScore(bodyText);

      if (metaScore > 0) {
        matches.push({
          type: "Artigo",
          title: article.title,
          description: article.excerpt || article.category,
          url: article.htmlFile ? article.htmlFile : "artigos/index.html",
          score: metaScore + 2
        });
      } else if (bodyScore > 0) {
        const bodySnippet = getBestSnippet(bodyText);
        matches.push({
          type: "Artigo (Menção no texto)",
          title: article.title,
          description: bodySnippet || article.excerpt || article.category,
          url: article.htmlFile ? article.htmlFile : "artigos/index.html",
          score: bodyScore
        });
      }
    }

    // 2. Search Videos & Transcriptions
    for (const video of catalog.videos ?? []) {
      const text = [video.title, video.category, video.author, video.transcription].filter(Boolean).join(" ");
      const score = getMatchScore(text);
      if (score > 0) {
        let url = "videos/index.html";
        if (video.id) url = `videos/index.html#video-${video.id}`;
        matches.push({
          type: "Vídeo",
          title: video.title,
          description: [video.category, video.author].filter(Boolean).join(" · "),
          url: url,
          score: score
        });
      }
    }

    // 3. Search Materials / PDFs & Summaries
    for (const pdf of catalog.pdfs ?? []) {
      const text = [pdf.title, pdf.author, pdf.category, pdf.description].filter(Boolean).join(" ");
      const score = getMatchScore(text);
      if (score > 0) {
        let fileUrl = pdf.file || pdf.url || "materiais/index.html";
        matches.push({
          type: "Material / PDF",
          title: pdf.title,
          description: [pdf.author, pdf.category].filter(Boolean).join(" · "),
          url: fileUrl,
          score: score
        });
      }
    }

    // 4. Search Books
    for (const book of catalog.books ?? []) {
      const text = [book.title, book.author, book.category, book.description].filter(Boolean).join(" ");
      const score = getMatchScore(text);
      if (score > 0) {
        matches.push({
          type: "Livro de Estudo",
          title: book.title,
          description: [book.author, book.category].filter(Boolean).join(" · "),
          url: book.amazonUrl || "livros/index.html",
          score: score
        });
      }
    }

    // Ordena por pontuação (score decrescente)
    matches.sort((a, b) => b.score - a.score);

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
