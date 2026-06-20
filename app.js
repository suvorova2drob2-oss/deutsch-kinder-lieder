(function () {
  const hub = document.getElementById("hub");
  const unterrichtMenu = document.getElementById("unterricht-menu");
  const liederHub = document.getElementById("lieder-hub");
  const liederMenu = document.getElementById("lieder-menu");
  const lieder2Menu = document.getElementById("lieder2-menu");
  const presentation = document.getElementById("presentation");
  const contentView = document.getElementById("content-view");
  const slideArea = document.getElementById("slide-area");
  const slideCounter = document.getElementById("slide-counter");
  const progressBar = document.getElementById("progress-bar");
  const lessonGrid = document.getElementById("lesson-grid");
  const liederGrid = document.getElementById("lieder-grid");
  const lieder2Grid = document.getElementById("lieder2-grid");
  const tabNav = document.getElementById("tab-nav");
  const tabContent = document.getElementById("tab-content");
  const contentHeader = document.getElementById("content-header");

  const SONG_TABS = [
    { id: "menu", label: "Menü" },
    { id: "woerter", label: "Wörter" },
    { id: "woerter2", label: "Wörter 2" },
    { id: "minilektion", label: "Minilektion" },
    { id: "lied", label: "Lied" },
    { id: "spiel", label: "Spiel" },
  ];

  const SONG_COLLECTIONS = {
    lieder: { list: LIEDER, label: "Lieder", menu: "liederMenu" },
    lieder2: { list: LIEDER2, label: "Lieder 2", menu: "lieder2Menu" },
  };

  let flatSlides = [];
  let currentIndex = 0;
  let currentView = "hub";
  let songState = { level: "lieder", number: null, activeTab: "lied", activePhrase: 0, bookPage: 0 };
  let bookFlipLock = false;

  function hideAll() {
    [hub, unterrichtMenu, liederHub, liederMenu, lieder2Menu, presentation, contentView].forEach(
      (el) => el.classList.add("hidden")
    );
    document.body.classList.remove("content-mode", "presentation-mode");
    document.body.classList.add("menu-scroll");
  }

  function showView(name) {
    hideAll();
    currentView = name;

    const map = {
      hub,
      unterrichtMenu,
      liederHub,
      liederMenu,
      lieder2Menu,
      presentation,
      contentView,
    };
    map[name].classList.remove("hidden");

    if (name === "presentation") {
      document.body.classList.add("presentation-mode");
      document.body.classList.remove("menu-scroll");
    } else if (name === "contentView") {
      document.body.classList.add("content-mode");
      document.body.classList.remove("menu-scroll");
    }
  }

  function getSongCollection() {
    return SONG_COLLECTIONS[songState.level];
  }

  function getCurrentSong() {
    return getSongCollection().list.find((s) => s.number === songState.number);
  }

  function mediaSrc(path) {
    if (!path) return null;
    return path.split("/").map((part) => encodeURIComponent(part)).join("/");
  }

  function reactionIcon(reaction) {
    if (reaction === "like") return "❤️";
    return null;
  }

  function createReactionBadge(reaction) {
    const icon = reactionIcon(reaction);
    if (!icon) return null;
    const badge = document.createElement("span");
    badge.className = `woerter-reaction woerter-reaction--${reaction}`;
    badge.textContent = icon;
    badge.setAttribute("aria-hidden", "true");
    return badge;
  }

  function buildFlatSlides() {
    flatSlides = [];
    LESSONS.forEach((lesson) => {
      lesson.parts.forEach((part, i) => {
        flatSlides.push({
          lessonNumber: lesson.number,
          lessonTitle: lesson.title,
          partIndex: i,
          partLabel: part.label,
          image: part.image,
          subtitle: part.subtitle || null,
        });
      });
    });
  }

  function renderLessonGrid() {
    lessonGrid.innerHTML = "";
    LESSONS.forEach((lesson) => {
      const card = document.createElement("div");
      card.className = "lesson-card";

      const title = document.createElement("h3");
      title.textContent = lesson.title;
      card.appendChild(title);

      const parts = document.createElement("div");
      parts.className = "part-buttons";

      lesson.parts.forEach((part, i) => {
        const btn = document.createElement("button");
        btn.className = "part-btn";
        if (part.label === "Unterricht") btn.classList.add("part-btn-unterricht");
        if (part.image) btn.classList.add("has-image");
        else btn.classList.add("missing");

        btn.textContent = part.label;
        btn.addEventListener("click", () => {
          const idx = flatSlides.findIndex(
            (s) => s.lessonNumber === lesson.number && s.partIndex === i
          );
          openPresentation(idx);
        });
        parts.appendChild(btn);
      });

      card.appendChild(parts);
      lessonGrid.appendChild(card);
    });
  }

  function renderSongGrid(grid, songs, level) {
    grid.innerHTML = "";
    songs.forEach((song) => {
      const card = document.createElement("button");
      card.className = "lied-card";
      if (song.audio) card.classList.add("has-audio");
      if (song.sections?.minilektion?.video) card.classList.add("has-video");
      card.innerHTML = `
        <div class="lied-num">Lied ${song.number}</div>
        <div class="lied-title">${song.title}</div>
      `;
      card.addEventListener("click", () => openSong(level, song.number));
      grid.appendChild(card);
    });
  }

  function openPresentation(index) {
    currentIndex = index;
    showView("presentation");
    renderSlide();
    showHint("← → или пробел — слайд · Esc — меню · F — полный экран");
  }

  function closePresentation() {
    showView("unterrichtMenu");
    if (document.fullscreenElement) document.exitFullscreen();
  }

  function renderSlide() {
    const slide = flatSlides[currentIndex];
    slideArea.innerHTML = "";

    if (slide.image) {
      const img = document.createElement("img");
      img.className = "slide-image";
      img.src = slide.image;
      img.alt = `${slide.lessonTitle} – ${slide.partLabel}`;
      img.draggable = false;
      slideArea.appendChild(img);
    } else {
      const ph = document.createElement("div");
      ph.className = "slide-placeholder";
      ph.innerHTML = `
        <div class="lesson-label">${slide.lessonTitle}</div>
        <div class="part-label">${slide.partLabel}${slide.subtitle ? " – " + slide.subtitle : ""}</div>
        <div class="coming-soon">Bild folgt bald…</div>
      `;
      slideArea.appendChild(ph);
    }

    const left = document.createElement("div");
    left.className = "click-zone left";
    left.addEventListener("click", prevSlide);
    const right = document.createElement("div");
    right.className = "click-zone right";
    right.addEventListener("click", nextSlide);
    slideArea.appendChild(left);
    slideArea.appendChild(right);

    slideCounter.textContent = `${slide.lessonTitle} · ${slide.partLabel} (${currentIndex + 1} / ${flatSlides.length})`;
    progressBar.style.width = ((currentIndex + 1) / flatSlides.length) * 100 + "%";
  }

  function prevSlide() {
    if (currentIndex > 0) {
      currentIndex--;
      renderSlide();
    }
  }

  function nextSlide() {
    if (currentIndex < flatSlides.length - 1) {
      currentIndex++;
      renderSlide();
    }
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen();
    }
  }

  function openSong(level, songNumber, tab) {
    songState.level = level;
    songState.number = songNumber;
    const song = (level === "lieder2" ? LIEDER2 : LIEDER).find((s) => s.number === songNumber);
    songState.activeTab = tab || (song?.sections?.woerter?.interactive ? "woerter" : "lied");
    songState.activePhrase = 0;
    songState.bookPage = 0;
    showView("contentView");
    renderSongContent();
  }

  function renderSongTabs() {
    tabNav.innerHTML = "";
    SONG_TABS.forEach((tab) => {
      const btn = document.createElement("button");
      btn.className = "tab-pill";
      if (tab.id === songState.activeTab) btn.classList.add("active");
      btn.textContent = tab.label;
      btn.addEventListener("click", () => {
        if (tab.id === "menu") {
          showView(getSongCollection().menu);
          return;
        }
        songState.activeTab = tab.id;
        renderSongContent();
      });
      tabNav.appendChild(btn);
    });
  }

  function renderSongContent() {
    const song = getCurrentSong();
    const collection = getSongCollection();
    renderSongTabs();
    contentHeader.textContent = `${collection.label} · Lied ${song.number}: ${song.title}`;
    tabContent.innerHTML = "";

    if (songState.activeTab === "lied") {
      renderLiedTab(song);
      return;
    }

    if (songState.activeTab === "minilektion") {
      renderMinilektionTab(song);
      return;
    }

    if (songState.activeTab === "woerter" && song.sections?.woerter?.interactive) {
      renderWoerterTab(song);
      return;
    }

    if (songState.activeTab === "woerter2" && song.sections?.woerter2?.grid) {
      renderWoerter2Tab(song);
      return;
    }

    renderGenericSection(song, songState.activeTab);
  }

  function renderWoerterTab(song) {
    const section = song.sections.woerter;
    const phrases = section.phrases;
    const panel = document.createElement("div");
    panel.className = "section-panel section-panel--woerter";

    const wrap = document.createElement("div");
    wrap.className = "woerter-interactive";

    const list = document.createElement("div");
    list.className = "woerter-phrase-list";
    if (phrases.length > 5) list.classList.add("woerter-phrase-list--compact");

    phrases.forEach((phrase, i) => {
      const btn = document.createElement("button");
      btn.className = "woerter-phrase-btn";
      if (i === songState.activePhrase) btn.classList.add("active");

      const text = document.createElement("span");
      text.className = "woerter-phrase-text";
      text.textContent = phrase.text;
      btn.appendChild(text);

      const reaction = createReactionBadge(phrase.reaction);
      if (reaction) btn.appendChild(reaction);

      btn.addEventListener("click", () => {
        songState.activePhrase = i;
        renderSongContent();
      });
      list.appendChild(btn);
    });

    const imgArea = document.createElement("div");
    imgArea.className = "woerter-image-area";
    const active = phrases[songState.activePhrase];
    const img = document.createElement("img");
    img.className = "woerter-phrase-image";
    img.src = active.image;
    img.alt = active.text;
    imgArea.appendChild(img);

    wrap.appendChild(list);
    wrap.appendChild(imgArea);
    panel.appendChild(wrap);
    tabContent.appendChild(panel);
  }

  function renderWoerter2Tab(song) {
    const items = song.sections.woerter2.items;
    const panel = document.createElement("div");
    panel.className = "section-panel section-panel--woerter2";

    const grid = document.createElement("div");
    const cols = song.sections.woerter2.cols || 2;
    grid.className = `woerter2-grid woerter2-grid--${cols}col`;
    grid.style.gridTemplateRows = `repeat(${Math.ceil(items.length / cols)}, 1fr)`;

    items.forEach((item) => {
      const cell = document.createElement("div");
      cell.className = "woerter2-item";

      const img = document.createElement("img");
      img.src = item.image;
      img.alt = item.text;
      img.className = "woerter2-image";

      const label = document.createElement("div");
      label.className = "woerter2-label";

      const labelText = document.createElement("span");
      labelText.textContent = item.text;
      label.appendChild(labelText);

      const reaction = createReactionBadge(item.reaction);
      if (reaction) label.appendChild(reaction);

      cell.appendChild(img);
      cell.appendChild(label);
      grid.appendChild(cell);
    });

    panel.appendChild(grid);
    tabContent.appendChild(panel);
  }

  function renderLiedTab(song) {
    const lied = song.sections?.lied;
    const pages = lied?.pages;
    const hasPages = pages && pages.length > 0;
    const hasImage = lied?.image || hasPages;
    const panel = document.createElement("div");
    panel.className = hasImage ? "section-panel section-panel--lied" : "section-panel";
    const wrap = document.createElement("div");
    wrap.className = hasImage ? "lied-with-image" : "lied-player-only";

    const player = document.createElement("div");
    player.className = "lied-player";
    player.innerHTML = `<h3>🎵 ${song.title}</h3>`;

    if (song.audio) {
      const audio = document.createElement("audio");
      audio.controls = true;
      audio.src = mediaSrc(song.audio);
      player.appendChild(audio);
    } else {
      player.innerHTML += `<p class="lied-note">Audio folgt bald…</p>`;
    }

    wrap.appendChild(player);

    if (hasPages) {
      const book = document.createElement("div");
      book.className = "lied-book";
      wrap.classList.add("lied-with-image--book");

      const scene = document.createElement("div");
      scene.className = "book-scene";

      const under = document.createElement("img");
      under.className = "book-page-under";
      under.alt = "";
      under.setAttribute("aria-hidden", "true");

      const flipper = document.createElement("div");
      flipper.className = "book-page-flipper";
      flipper.id = "book-page-flipper";

      const img = document.createElement("img");
      img.className = "lied-book-image";
      img.id = "book-page-img";
      img.src = pages[songState.bookPage];
      img.alt = `${song.title} – Seite ${songState.bookPage + 1}`;

      flipper.appendChild(img);
      scene.appendChild(under);
      scene.appendChild(flipper);

      const pageArea = document.createElement("div");
      pageArea.className = "lied-book-page";
      pageArea.appendChild(scene);

      const leftZone = document.createElement("div");
      leftZone.className = "book-click-zone left";
      leftZone.addEventListener("click", () => flipBookPage(-1));

      const rightZone = document.createElement("div");
      rightZone.className = "book-click-zone right";
      rightZone.addEventListener("click", () => flipBookPage(1));

      pageArea.appendChild(leftZone);
      pageArea.appendChild(rightZone);

      const nav = document.createElement("div");
      nav.className = "lied-book-nav";
      nav.innerHTML = `
        <button class="book-flip-btn" id="book-prev">‹ Zurück</button>
        <span class="book-page-counter" id="book-page-counter">Seite ${songState.bookPage + 1} / ${pages.length}</span>
        <button class="book-flip-btn" id="book-next">Weiter ›</button>
      `;

      book.appendChild(pageArea);
      book.appendChild(nav);
      wrap.appendChild(book);

      updateBookNav(pages);
      nav.querySelector("#book-prev").addEventListener("click", () => flipBookPage(-1));
      nav.querySelector("#book-next").addEventListener("click", () => flipBookPage(1));
    } else if (lied?.image) {
      const hasOverlay = lied.lines && lied.lines.length > 0;
      const imgWrap = document.createElement("div");
      imgWrap.className = hasOverlay ? "lied-text-image lied-text-image--book" : "lied-text-image";
      const img = document.createElement("img");
      img.className = "section-image";
      img.src = lied.image;
      img.alt = `${song.title} – Text`;
      imgWrap.appendChild(img);
      if (hasOverlay) {
        const frame = document.createElement("div");
        frame.className = "lied-book-frame";
        frame.setAttribute("aria-label", lied.lines.join(" "));
        lied.lines.forEach((line) => {
          const p = document.createElement("p");
          p.className = "lied-book-line";
          p.textContent = line;
          frame.appendChild(p);
        });
        imgWrap.appendChild(frame);
      }
      wrap.appendChild(imgWrap);
    }

    panel.appendChild(wrap);
    tabContent.appendChild(panel);
  }

  function updateBookNav(pages) {
    const prev = document.getElementById("book-prev");
    const next = document.getElementById("book-next");
    const counter = document.getElementById("book-page-counter");
    if (counter) counter.textContent = `Seite ${songState.bookPage + 1} / ${pages.length}`;
    if (prev) prev.disabled = songState.bookPage === 0;
    if (next) next.disabled = songState.bookPage >= pages.length - 1;
  }

  function flipBookPage(delta) {
    if (bookFlipLock) return;
    const song = getCurrentSong();
    const pages = song.sections?.lied?.pages;
    if (!pages) return;
    const next = songState.bookPage + delta;
    if (next < 0 || next >= pages.length) return;

    const flipper = document.getElementById("book-page-flipper");
    const img = document.getElementById("book-page-img");
    const under = document.querySelector(".book-page-under");
    if (!flipper || !img) {
      songState.bookPage = next;
      renderSongContent();
      return;
    }

    bookFlipLock = true;
    if (under) under.src = pages[next];

    if (delta > 0) {
      flipper.style.transform = "";
      flipper.classList.add("turn-forward");
    } else {
      flipper.style.transform = "rotateY(180deg)";
      flipper.classList.add("turn-backward");
    }

    const onEnd = () => {
      flipper.removeEventListener("animationend", onEnd);
      flipper.classList.remove("turn-forward", "turn-backward");
      flipper.style.transform = "";
      songState.bookPage = next;
      img.src = pages[next];
      img.alt = `${song.title} – Seite ${next + 1}`;
      if (under) under.removeAttribute("src");
      updateBookNav(pages);
      bookFlipLock = false;
    };

    flipper.addEventListener("animationend", onEnd);
  }

  function renderMinilektionTab(song) {
    const section = song.sections?.minilektion;
    const panel = document.createElement("div");
    panel.className = "section-panel";
    const title = `${song.title} · Minilektion`;

    if (section?.video) {
      const wrap = document.createElement("div");
      wrap.className = "video-player";
      wrap.innerHTML = `<h3>🎬 ${song.title}</h3>`;
      const video = document.createElement("video");
      video.controls = true;
      video.className = "section-video";
      video.src = mediaSrc(section.video);
      wrap.appendChild(video);
      panel.appendChild(wrap);
    } else if (section?.image) {
      const img = document.createElement("img");
      img.className = "section-image";
      img.src = section.image;
      img.alt = title;
      panel.appendChild(img);
    } else if (section?.content) {
      const div = document.createElement("div");
      div.className = "section-placeholder";
      div.innerHTML = section.content;
      panel.appendChild(div);
    } else {
      panel.innerHTML = `
        <div class="section-placeholder">
          <h3>${title}</h3>
          <p>Video / Inhalt folgt bald…</p>
        </div>
      `;
    }

    tabContent.appendChild(panel);
  }

  function renderGenericSection(song, tabId) {
    const section = song.sections?.[tabId];
    const panel = document.createElement("div");
    panel.className = "section-panel";
    const title = `${song.title} · ${tabLabel(tabId)}`;

    if (section?.image) {
      const img = document.createElement("img");
      img.className = "section-image";
      img.src = section.image;
      img.alt = title;
      panel.appendChild(img);
    } else if (section?.content) {
      const div = document.createElement("div");
      div.className = "section-placeholder";
      div.innerHTML = section.content;
      panel.appendChild(div);
    } else {
      panel.innerHTML = `
        <div class="section-placeholder">
          <h3>${title}</h3>
          <p>Kommt bald…</p>
        </div>
      `;
    }
    tabContent.appendChild(panel);
  }

  function tabLabel(id) {
    return (
      { woerter: "Wörter", woerter2: "Wörter 2", minilektion: "Minilektion", lied: "Lied", spiel: "Spiel" }[id] || id
    );
  }

  function showHint(text) {
    const existing = document.querySelector(".hint");
    if (existing) existing.remove();
    const hint = document.createElement("div");
    hint.className = "hint";
    hint.textContent = text;
    document.body.appendChild(hint);
    setTimeout(() => hint.remove(), 4500);
  }

  document.getElementById("hub-unterricht").addEventListener("click", () => showView("unterrichtMenu"));
  document.getElementById("hub-lieder").addEventListener("click", () => showView("liederHub"));
  document.getElementById("lieder-level-1").addEventListener("click", () => showView("liederMenu"));
  document.getElementById("lieder-level-2").addEventListener("click", () => showView("lieder2Menu"));

  document.querySelectorAll(".back-btn").forEach((btn) => {
    btn.addEventListener("click", () => showView(btn.dataset.back));
  });

  document.getElementById("start-all").addEventListener("click", () => openPresentation(0));
  document.getElementById("btn-prev").addEventListener("click", prevSlide);
  document.getElementById("btn-next").addEventListener("click", nextSlide);
  document.getElementById("btn-menu").addEventListener("click", closePresentation);
  document.getElementById("btn-fullscreen").addEventListener("click", toggleFullscreen);

  document.addEventListener("keydown", (e) => {
    if (currentView === "presentation") {
      switch (e.key) {
        case "ArrowRight":
        case " ":
        case "PageDown":
          e.preventDefault();
          nextSlide();
          break;
        case "ArrowLeft":
        case "PageUp":
          e.preventDefault();
          prevSlide();
          break;
        case "Escape":
          closePresentation();
          break;
        case "f":
        case "F":
          toggleFullscreen();
          break;
        case "Home":
          currentIndex = 0;
          renderSlide();
          break;
        case "End":
          currentIndex = flatSlides.length - 1;
          renderSlide();
          break;
      }
    } else if (currentView === "contentView") {
      if (e.key === "Escape") {
        showView(getSongCollection().menu);
        return;
      }
      if (songState.activeTab === "lied") {
        const pages = getCurrentSong()?.sections?.lied?.pages;
        if (pages?.length > 1) {
          if (e.key === "ArrowRight" || e.key === "PageDown") {
            e.preventDefault();
            flipBookPage(1);
          } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
            e.preventDefault();
            flipBookPage(-1);
          }
        }
      }
    }
  });

  buildFlatSlides();
  renderLessonGrid();
  renderSongGrid(liederGrid, LIEDER, "lieder");
  renderSongGrid(lieder2Grid, LIEDER2, "lieder2");
})();
