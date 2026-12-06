(function () {
  const THEME_STORAGE_KEY = "exam_trainer_theme_v1";
  const registeredExtraPacks = {
    literature: [],
    costume: []
  };

  function cloneArray(val) {
    return Array.isArray(val) ? val.slice() : [];
  }

  function mergePhotosMaps(...maps) {
    const merged = {};
    maps.forEach((mp) => {
      if (mp && typeof mp === "object") {
        Object.keys(mp).forEach((key) => {
          merged[key] = mp[key];
        });
      }
    });
    return merged;
  }

  function mergeTopicPackIntoDataset(targetDs, pack) {
    if (!pack || typeof pack !== "object") return;

    const existingTicketIds = new Set(
      (targetDs.tickets || []).map((t) => Number(t.id))
    );
    let nextId = 100;
    while (existingTicketIds.has(nextId)) {
      nextId += 1;
    }

    const ticketIdMap = new Map();
    const packTickets = Array.isArray(pack.tickets) ? pack.tickets : [];

    packTickets.forEach((t) => {
      const rawId = Number(t.id);
      let finalId = rawId;
      if (!Number.isFinite(rawId) || existingTicketIds.has(rawId)) {
        finalId = nextId++;
      }
      existingTicketIds.add(finalId);
      if (Number.isFinite(rawId)) {
        ticketIdMap.set(rawId, finalId);
      }
      targetDs.tickets.push({
        ...t,
        id: finalId,
        displayNumber: Number.isFinite(rawId) ? rawId : finalId
      });
    });

    const mapTicketRef = (refId) => {
      const num = Number(refId);
      if (ticketIdMap.has(num)) return ticketIdMap.get(num);
      return num;
    };

    const packQuestions = Array.isArray(pack.questions) ? pack.questions : [];
    packQuestions.forEach((q) => {
      targetDs.questions.push({
        ...q,
        ticket: mapTicketRef(q.ticket)
      });
    });

    const packCheatsheet = Array.isArray(pack.cheatsheet) ? pack.cheatsheet : [];
    packCheatsheet.forEach((card) => {
      targetDs.cheatsheet.push({
        ...card,
        ticket: mapTicketRef(card.ticket)
      });
    });
  }

  window.registerExamTopicPack = function registerExamTopicPack(subject, packData, packPhotos) {
    const subj = subject === "literature" ? "literature" : "costume";
    registeredExtraPacks[subj].push({
      data: packData || {},
      photos: packPhotos || {}
    });
  };

  if (typeof MEDIEVAL_DATA !== "undefined") {
    registeredExtraPacks.costume.push({
      data: MEDIEVAL_DATA,
      photos: typeof MEDIEVAL_PHOTOS !== "undefined" ? MEDIEVAL_PHOTOS : {}
    });
  }

  if (Array.isArray(window.EXTRA_EXAM_PACKS)) {
    window.EXTRA_EXAM_PACKS.forEach((entry) => {
      if (!entry || !entry.data) return;
      const subj = entry.subject === "literature" ? "literature" : "costume";
      registeredExtraPacks[subj].push({
        data: entry.data,
        photos: entry.photos || {}
      });
    });
  }

  const state = {
    subject: "literature",
    activeTab: "tickets",
    blitzCount: 5,
    resetConfirmArmed: false,
    progressBySubject: {
      literature: loadProgress("literature"),
      costume: loadProgress("costume")
    },
    quiz: {
      mode: "all",
      modeLabel: "",
      ticketId: null,
      questions: [],
      index: 0,
      answeredCurrent: false,
      sessionCorrect: 0,
      sessionAnswered: 0,
      streak: 0,
      finished: false
    }
  };

  function createEmptyProgress() {
    return {
      answered: {},
      mistakes: [],
      streak: 0
    };
  }

  function getProgressKey(subject) {
    return subject === "costume"
      ? "exam_trainer_costume_v1"
      : "exam_trainer_lit19_v1";
  }

  function loadProgress(subject) {
    try {
      const raw = localStorage.getItem(getProgressKey(subject));
      if (!raw) return createEmptyProgress();
      const parsed = JSON.parse(raw);
      return {
        answered: parsed && typeof parsed.answered === "object" && parsed.answered !== null ? parsed.answered : {},
        mistakes: parsed && Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
        streak: parsed && typeof parsed.streak === "number" ? parsed.streak : 0
      };
    } catch (err) {
      return createEmptyProgress();
    }
  }

  function saveProgress(subject, data) {
    try {
      localStorage.setItem(getProgressKey(subject), JSON.stringify(data));
    } catch (err) {}
  }

  function getDataset() {
    const base =
      state.subject === "costume" && typeof COSTUME_DATA !== "undefined"
        ? COSTUME_DATA
        : typeof LIT_DATA !== "undefined"
        ? LIT_DATA
        : { tickets: [], questions: [], cheatsheet: [] };

    const combined = {
      tickets: cloneArray(base.tickets).map((t) => ({
        ...t,
        displayNumber: t.id
      })),
      questions: cloneArray(base.questions),
      cheatsheet: cloneArray(base.cheatsheet)
    };

    const extraList = registeredExtraPacks[state.subject] || [];
    extraList.forEach((packEntry) => {
      mergeTopicPackIntoDataset(combined, packEntry.data);
    });

    return combined;
  }

  function getPhotosMap() {
    const basePhotos =
      typeof COSTUME_PHOTOS !== "undefined" && COSTUME_PHOTOS ? COSTUME_PHOTOS : {};
    const extraPhotosList = (registeredExtraPacks[state.subject] || []).map(
      (packEntry) => packEntry.photos
    );
    return mergePhotosMaps(basePhotos, ...extraPhotosList);
  }

  function getCurrentProgress() {
    return state.progressBySubject[state.subject];
  }

  function persistCurrentProgress() {
    saveProgress(state.subject, getCurrentProgress());
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function shuffleArray(items) {
    const arr = items.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function prepareShuffledQuestion(qItem) {
    const baseAns = typeof qItem.ans === "number" ? qItem.ans : 0;

    if (Array.isArray(qItem.imageOptions)) {
      const pairs = qItem.imageOptions.map((img, idx) => ({
        img,
        isCorrect: idx === baseAns
      }));
      const shuffled = shuffleArray(pairs);
      return {
        ...qItem,
        imageOptions: shuffled.map((p) => p.img),
        ans: shuffled.findIndex((p) => p.isCorrect)
      };
    }

    if (Array.isArray(qItem.options)) {
      const pairs = qItem.options.map((text, idx) => ({
        text,
        isCorrect: idx === baseAns
      }));
      const shuffled = shuffleArray(pairs);
      return {
        ...qItem,
        options: shuffled.map((p) => p.text),
        ans: shuffled.findIndex((p) => p.isCorrect)
      };
    }

    return { ...qItem, ans: baseAns };
  }

  function applyTheme(isDark) {
    document.body.classList.toggle("dark-theme", isDark);
    const btn = document.getElementById("theme-toggle-btn");
    if (btn) {
      btn.textContent = isDark ? "☀️" : "🌙";
    }
  }

  window.toggleTheme = function toggleTheme() {
    const nextDark = !document.body.classList.contains("dark-theme");
    applyTheme(nextDark);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextDark ? "dark" : "light");
    } catch (err) {}
  };

  function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem(THEME_STORAGE_KEY);
    } catch (err) {}
    applyTheme(saved === "dark");
  }

  function disarmResetConfirm() {
    state.resetConfirmArmed = false;
    const btn = document.getElementById("reset-btn");
    if (btn) {
      btn.classList.remove("confirm-state");
      btn.textContent = "Сбросить прогресс";
    }
  }

  window.handleResetClick = function handleResetClick() {
    const btn = document.getElementById("reset-btn");
    if (!state.resetConfirmArmed) {
      state.resetConfirmArmed = true;
      if (btn) {
        btn.classList.add("confirm-state");
        btn.textContent = "Нажмите ещё раз для сброса";
      }
      return;
    }

    state.progressBySubject[state.subject] = createEmptyProgress();
    persistCurrentProgress();
    disarmResetConfirm();
    updateStats();
    renderTickets();

    if (state.activeTab === "quiz") {
      restartSession();
    }
  };

  window.switchSubject = function switchSubject(subj) {
    if (subj !== "literature" && subj !== "costume") return;
    state.subject = subj;
    disarmResetConfirm();

    const litBtn = document.getElementById("subj-lit-btn");
    const costumeBtn = document.getElementById("subj-costume-btn");
    if (litBtn && costumeBtn) {
      litBtn.className = subj === "literature" ? "btn-primary" : "btn-secondary";
      costumeBtn.className = subj === "costume" ? "btn-primary" : "btn-secondary";
    }

    const titleEl = document.getElementById("app-title");
    const subEl = document.getElementById("app-subtitle");
    const secTitleEl = document.getElementById("tickets-section-title");
    const searchEl = document.getElementById("guide-search");

    if (subj === "costume") {
      if (titleEl) titleEl.textContent = "История костюма • Древний Египет, Рим и Средневековье";
      if (subEl) subEl.textContent = "Визуальные и текстовые вопросы, блиц-проверка, работа над ошибками и шпаргалка";
      if (secTitleEl) secTitleEl.textContent = "Темы по истории костюма";
      if (searchEl) searchEl.placeholder = "Поиск: схенти, калазирис, тога, эннен, пурпуэн...";
    } else {
      if (titleEl) titleEl.textContent = "История зарубежной литературы XVIII–XIX вв.";
      if (subEl) subEl.textContent = "Экзаменационные билеты, блиц-проверка, работа над ошибками и справочник-шпаргалка";
      if (secTitleEl) secTitleEl.textContent = "Экзаменационные билеты";
      if (searchEl) searchEl.placeholder = "Поиск по билетам, авторам, произведениям и терминам...";
    }

    state.quiz.questions = [];
    state.quiz.index = 0;
    state.quiz.finished = false;

    updateStats();
    renderTickets();
    renderGuide();
    window.switchTab("tickets");
  };

  window.switchTab = function switchTab(tabName) {
    const validTabs = ["tickets", "blitz", "guide", "quiz"];
    if (!validTabs.includes(tabName)) return;
    state.activeTab = tabName;

    const tabMap = {
      tickets: document.getElementById("tab-tickets"),
      blitz: document.getElementById("tab-blitz"),
      guide: document.getElementById("tab-guide")
    };

    Object.keys(tabMap).forEach((key) => {
      if (tabMap[key]) {
        tabMap[key].classList.toggle("active", key === tabName);
      }
    });

    const viewMap = {
      tickets: document.getElementById("view-tickets"),
      blitz: document.getElementById("view-blitz"),
      guide: document.getElementById("view-guide"),
      quiz: document.getElementById("view-quiz")
    };

    Object.keys(viewMap).forEach((key) => {
      if (viewMap[key]) {
        viewMap[key].classList.toggle("hidden", key !== tabName);
      }
    });

    if (tabName === "guide") {
      renderGuide();
    }
  };

  function updateStats() {
    const ds = getDataset();
    const prog = getCurrentProgress();
    const total = ds.questions.length;
    const answeredIds = Object.keys(prog.answered);
    const answeredCount = answeredIds.length;
    const correctCount = answeredIds.filter((id) => prog.answered[id] === true).length;
    const accuracy = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;
    const mistakesCount = prog.mistakes.length;

    const masteredEl = document.getElementById("stat-mastered");
    const accEl = document.getElementById("stat-accuracy");
    const streakEl = document.getElementById("stat-streak");
    const mistakesBtn = document.getElementById("mistakes-btn");

    if (masteredEl) masteredEl.textContent = `${correctCount}/${total}`;
    if (accEl) accEl.textContent = `${accuracy}%`;
    if (streakEl) streakEl.textContent = String(prog.streak || 0);
    if (mistakesBtn) {
      mistakesBtn.textContent = `Работа над ошибками (${mistakesCount})`;
      mistakesBtn.disabled = mistakesCount === 0;
    }
  }

  function renderTickets() {
    const ds = getDataset();
    const prog = getCurrentProgress();
    const listEl = document.getElementById("tickets-list");
    if (!listEl) return;

    listEl.innerHTML = "";
    ds.tickets.forEach((ticket, index) => {
      const tQuestions = ds.questions.filter((q) => q.ticket === ticket.id);
      const solved = tQuestions.filter((q) => prog.answered[q.id] === true).length;
      const isDone = tQuestions.length > 0 && solved === tQuestions.length;

      const guideEntry = Array.isArray(ds.cheatsheet)
        ? ds.cheatsheet.find((item) => item.ticket === ticket.id)
        : null;
      const subtitleText =
        ticket.epoch ||
        ticket.topic ||
        (guideEntry ? `${guideEntry.epoch} • ${guideEntry.authors}` : "");

      const badgeLabel = `Тема ${index + 1}`;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ticket-card";
      btn.onclick = function () {
        window.startTicketMode(ticket.id);
      };

      btn.innerHTML = `
        <div>
          <div class="ticket-meta">
            <span class="ticket-badge ${isDone ? "done" : ""}">${isDone ? "Освоено" : badgeLabel}</span>
            <span class="ticket-progress-text">${solved}/${tQuestions.length}</span>
          </div>
          <div class="ticket-name" style="margin-top:8px;">${escapeHtml(ticket.title)}</div>
          ${subtitleText ? `<div class="ticket-works" style="margin-top:4px;">${escapeHtml(subtitleText)}</div>` : ""}
        </div>
        <div class="ticket-cta">Пройти тест по теме →</div>
      `;

      listEl.appendChild(btn);
    });
  }

  window.selectBlitzCount = function selectBlitzCount(count) {
    state.blitzCount = count;
    document.querySelectorAll("#view-blitz .count-btn").forEach((btn) => {
      const btnCount = Number(btn.getAttribute("data-count"));
      btn.classList.toggle("active", btnCount === count);
    });
  };

  function launchSession(mode, modeLabel, questionList, ticketId) {
    if (!questionList.length) return;
    state.quiz = {
      mode,
      modeLabel,
      ticketId: ticketId ?? null,
      questions: shuffleArray(questionList).map(prepareShuffledQuestion),
      index: 0,
      answeredCurrent: false,
      sessionCorrect: 0,
      sessionAnswered: 0,
      streak: getCurrentProgress().streak || 0,
      finished: false
    };
    window.switchTab("quiz");
    renderQuizStage();
  }

  window.startTicketMode = function startTicketMode(ticketId) {
    const ds = getDataset();
    const ticket = ds.tickets.find((t) => t.id === ticketId);
    const list = ds.questions.filter((q) => q.ticket === ticketId);
    const label = ticket ? ticket.title : `Тема № ${ticketId}`;
    launchSession("ticket", label, list, ticketId);
  };

  window.startRandomTicket = function startRandomTicket() {
    const ds = getDataset();
    if (!ds.tickets.length) return;
    const randomTicket = ds.tickets[Math.floor(Math.random() * ds.tickets.length)];
    window.startTicketMode(randomTicket.id);
  };

  window.startAllQuestionsMode = function startAllQuestionsMode() {
    const ds = getDataset();
    launchSession("all", "Все темы", ds.questions, null);
  };

  window.startBlitzMode = function startBlitzMode() {
    const ds = getDataset();
    const count = Math.min(state.blitzCount, ds.questions.length);
    const picked = shuffleArray(ds.questions).slice(0, count);
    launchSession("blitz", `Блиц • ${count} вопросов`, picked, null);
  };

  window.startMistakesMode = function startMistakesMode() {
    const ds = getDataset();
    const prog = getCurrentProgress();
    const mistakeSet = new Set(prog.mistakes);
    const list = ds.questions.filter((q) => mistakeSet.has(q.id));
    launchSession("mistakes", "Работа над ошибками", list, null);
  };

  function restartSession() {
    const qz = state.quiz;
    if (qz.mode === "ticket" && qz.ticketId !== null) {
      window.startTicketMode(qz.ticketId);
    } else if (qz.mode === "blitz") {
      window.startBlitzMode();
    } else if (qz.mode === "mistakes") {
      window.startMistakesMode();
    } else {
      window.startAllQuestionsMode();
    }
  }

  function renderQuizStage() {
    const stage = document.getElementById("quiz-stage");
    const pill = document.getElementById("quiz-mode-pill");
    const counter = document.getElementById("quiz-counter");
    const fill = document.getElementById("quiz-progress-fill");
    const qz = state.quiz;

    if (!stage) return;
    if (pill) pill.textContent = qz.modeLabel || "Режим";

    const total = qz.questions.length;
    if (qz.finished || qz.index >= total) {
      qz.finished = true;
      if (counter) counter.textContent = `${total} / ${total}`;
      if (fill) fill.style.width = "100%";

      const pct = qz.sessionAnswered > 0
        ? Math.round((qz.sessionCorrect / qz.sessionAnswered) * 100)
        : 0;
      const emoji = pct >= 80 ? "🎯" : pct >= 50 ? "📘" : "💪";

      stage.innerHTML = `
        <div class="result-card">
          <div class="result-emoji">${emoji}</div>
          <h2 class="panel-title">Сессия завершена</h2>
          <p class="panel-desc">Прогресс сохранён в браузере.</p>
          <div class="result-score-box">
            <span class="result-score-num">${qz.sessionCorrect} / ${qz.sessionAnswered}</span>
            <span class="ticket-progress-text">(${pct}%)</span>
          </div>
          <div class="result-actions">
            <button class="btn-primary" type="button" id="retry-session-btn">Пройти ещё раз</button>
            <button class="btn-secondary" type="button" onclick="switchTab('tickets')">К списку тем</button>
            <button class="btn-secondary" type="button" onclick="switchTab('guide')">Открыть шпаргалку</button>
          </div>
        </div>
      `;

      const retryBtn = document.getElementById("retry-session-btn");
      if (retryBtn) retryBtn.onclick = restartSession;
      return;
    }

    qz.answeredCurrent = false;
    const item = qz.questions[qz.index];
    const letters = ["А", "Б", "В", "Г"];
    const photos = getPhotosMap();

    if (counter) counter.textContent = `${qz.index + 1} / ${total}`;
    if (fill) fill.style.width = `${Math.round((qz.index / total) * 100)}%`;

    let singleImgHtml = "";
    if (item.imageSingle) {
      const meta = photos[item.imageSingle];
      const src = meta ? meta.file : item.imageSingle;
      singleImgHtml = `
        <div style="margin-bottom:14px; text-align:center;">
          <img
            src="${escapeHtml(src)}"
            alt="${escapeHtml(meta ? meta.title : "")}"
            style="max-width:100%; max-height:360px; height:auto; border-radius:12px; border:1px solid var(--border-color); object-fit:contain; background:var(--bg-surface);"
            onerror="this.style.display='none'"
          />
        </div>
      `;
    }

    let optionsHtml = "";
    if (Array.isArray(item.imageOptions)) {
      const cards = item.imageOptions.map((imgKey, idx) => {
        const meta = photos[imgKey];
        const src = meta ? meta.file : imgKey;
        return `
          <button type="button" class="option-btn" data-opt-idx="${idx}">
            <span class="option-letter">${letters[idx] || idx + 1}</span>
            <span style="width:100%;">
              <img
                src="${escapeHtml(src)}"
                alt="${escapeHtml(meta ? meta.title : "")}"
                style="width:100%; height:160px; object-fit:contain; border-radius:8px; display:block; background:var(--bg-surface);"
                onerror="this.outerHTML='<div class=&quot;empty-state&quot;>Файл ${escapeHtml(src)} не найден</div>'"
              />
            </span>
          </button>
        `;
      }).join("");
      optionsHtml = `<div class="options-list">${cards}</div>`;
    } else {
      const rows = (item.options || []).map((optText, idx) => `
        <button type="button" class="option-btn" data-opt-idx="${idx}">
          <span class="option-letter">${letters[idx] || idx + 1}</span>
          <span>${escapeHtml(optText)}</span>
        </button>
      `).join("");
      optionsHtml = `<div class="options-list">${rows}</div>`;
    }

    stage.innerHTML = `
      <div class="question-card">
        <div class="question-tag">${escapeHtml(item.topic || `Тема № ${item.ticket}`)}</div>
        <h2 class="question-text">${escapeHtml(item.q)}</h2>
        ${singleImgHtml}
        ${optionsHtml}
        <div id="quiz-feedback" class="hidden"></div>
        <div id="quiz-next-wrap" class="hidden" style="margin-top:14px;">
          <button id="quiz-next-btn" class="btn-primary" style="width:100%;" type="button">
            ${qz.index + 1 < total ? "Следующий вопрос →" : "Завершить проверку"}
          </button>
        </div>
      </div>
    `;

    stage.querySelectorAll(".option-btn").forEach((btn) => {
      btn.addEventListener("click", function () {
        const chosenIdx = Number(btn.getAttribute("data-opt-idx"));
        handleAnswer(chosenIdx);
      });
    });

    const nextBtn = document.getElementById("quiz-next-btn");
    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        qz.index += 1;
        renderQuizStage();
      });
    }
  }

  function handleAnswer(chosenIdx) {
    const qz = state.quiz;
    if (qz.answeredCurrent) return;
    qz.answeredCurrent = true;

    const item = qz.questions[qz.index];
    if (!item) return;

    const isCorrect = chosenIdx === item.ans;
    const prog = getCurrentProgress();

    qz.sessionAnswered += 1;
    if (isCorrect) {
      qz.sessionCorrect += 1;
      prog.streak = (prog.streak || 0) + 1;
    } else {
      prog.streak = 0;
    }

    prog.answered[item.id] = isCorrect;
    if (isCorrect) {
      prog.mistakes = prog.mistakes.filter((id) => id !== item.id);
    } else if (!prog.mistakes.includes(item.id)) {
      prog.mistakes.push(item.id);
    }

    persistCurrentProgress();
    updateStats();
    renderTickets();

    document.querySelectorAll("#quiz-stage .option-btn").forEach((btn) => {
      const idx = Number(btn.getAttribute("data-opt-idx"));
      btn.disabled = true;
      if (idx === item.ans) {
        btn.classList.add("correct");
      } else if (idx === chosenIdx && !isCorrect) {
        btn.classList.add("wrong");
      } else {
        btn.classList.add("dimmed");
      }
    });

    const fb = document.getElementById("quiz-feedback");
    if (fb) {
      fb.className = "explanation-box";
      fb.innerHTML = `
        <div class="explanation-title ${isCorrect ? "ok" : "bad"}">
          ${isCorrect ? "Верно!" : "Есть ошибка"}
        </div>
        <div>${escapeHtml(item.exp || "")}</div>
      `;
    }

    const nextWrap = document.getElementById("quiz-next-wrap");
    if (nextWrap) nextWrap.classList.remove("hidden");
  }

  window.clearGuideSearch = function clearGuideSearch() {
    const input = document.getElementById("guide-search");
    if (input) input.value = "";
    window.renderGuide();
  };

  window.renderGuide = function renderGuide() {
    const ds = getDataset();
    const stackEl = document.getElementById("guide-stack");
    const input = document.getElementById("guide-search");
    if (!stackEl) return;

    const query = (input ? input.value : "").trim().toLowerCase();
    const photos = getPhotosMap();
    const items = Array.isArray(ds.cheatsheet) ? ds.cheatsheet : [];

    const filtered = items.filter((card) => {
      if (!query) return true;
      const haystack = [
        card.title,
        card.epoch,
        card.authors,
        card.traits,
        card.plot,
        card.analysis
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });

    if (!filtered.length) {
      stackEl.innerHTML = `<div class="empty-state">По запросу ничего не найдено. Попробуйте другое ключевое слово.</div>`;
      return;
    }

    stackEl.innerHTML = filtered
      .map((card) => {
        const photoKeys = Array.isArray(card.photoKeys)
          ? card.photoKeys
          : card.photoKey
          ? [card.photoKey]
          : [];

        const photoCards = photoKeys
          .map((key) => {
            const photoMeta = photos[key];
            if (!photoMeta) return "";
            return `
              <div class="work-card" style="margin-top:10px;">
                <div class="work-card-title">${escapeHtml(photoMeta.title)}</div>
                <img
                  src="${escapeHtml(photoMeta.file)}"
                  alt="${escapeHtml(photoMeta.title)}"
                  style="width:100%; max-height:240px; object-fit:contain; border-radius:8px; margin:8px 0; background:var(--bg-surface);"
                  onerror="this.style.display='none'"
                />
                <div class="work-card-row">${escapeHtml(photoMeta.notes || "")}</div>
              </div>
            `;
          })
          .filter(Boolean)
          .join("");

        const photoHtml = photoCards
          ? `<div class="work-cards-grid" style="margin-top:10px;">${photoCards}</div>`
          : "";

        return `
          <details class="guide-ticket" ${query ? "open" : ""}>
            <summary>
              <div>
                <div class="guide-ticket-kicker">Тема ${escapeHtml(card.ticket)} • ${escapeHtml(card.epoch || "")}</div>
                <h3 class="guide-ticket-heading">${escapeHtml(card.title)}</h3>
                <p class="guide-ticket-sub">${escapeHtml(card.authors || "")}</p>
              </div>
              <span class="guide-chevron">▼</span>
            </summary>
            <div class="guide-body">
              <div class="work-cards-grid">
                <div class="work-card">
                  <div class="work-card-title">Особенности и элементы</div>
                  <div class="work-card-row">${escapeHtml(card.traits || "")}</div>
                </div>
                <div class="work-card">
                  <div class="work-card-title">Сюжеты, мотивы и детали</div>
                  <div class="work-card-row">${escapeHtml(card.plot || "")}</div>
                </div>
                <div class="work-card">
                  <div class="work-card-title">Анализ и акценты</div>
                  <div class="work-card-row">${escapeHtml(card.analysis || "")}</div>
                </div>
              </div>
              ${photoHtml}
              <div class="guide-footer-action">
                <button class="btn-primary" type="button" onclick="startTicketMode(${Number(card.ticket)})">
                  Потренировать эту тему →
                </button>
              </div>
            </div>
          </details>
        `;
      })
      .join("");
  };

  initTheme();
  updateStats();
  renderTickets();
  renderGuide();
})();
