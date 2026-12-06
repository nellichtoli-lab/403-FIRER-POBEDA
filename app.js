function createEmptyProgress() {
      return { answered: {}, mistakes: [] };
    }

    function loadProgress(subject) {
      const key = subject === "costume" ? "exam_trainer_costume_v1" : "exam_trainer_lit19_v1";
      try {
        const raw = localStorage.getItem(key);
        if (!raw) return createEmptyProgress();
        const parsed = JSON.parse(raw);
        return {
          answered: parsed.answered && typeof parsed.answered === "object" ? parsed.answered : {},
          mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : []
        };
      } catch (e) {
        return createEmptyProgress();
      }
    }

    function saveProgress(subject, data) {
      const key = subject === "costume" ? "exam_trainer_costume_v1" : "exam_trainer_lit19_v1";
      try {
        localStorage.setItem(key, JSON.stringify(data));
      } catch (e) {}
    }

    const appState = {
      subject: "literature",
      activeTab: "tickets",
      progressBySubject: {
        literature: loadProgress("literature"),
        costume: loadProgress("costume")
      },
      quiz: {
        mode: "all",
        ticketId: null,
        queue: [],
        index: 0,
        sessionCorrect: 0,
        sessionAnswered: 0,
        finished: false
      }
    };

    function getCurrentDataset() {
      return appState.subject === "costume" ? COSTUME_DATA : LIT_DATA;
    }

    function getCurrentProgress() {
      return appState.progressBySubject[appState.subject];
    }

    function persistCurrentProgress() {
      saveProgress(appState.subject, getCurrentProgress());
    }

    function escapeHtml(str) {
      return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    }

    function switchSubject(subj) {
      if (subj !== "literature" && subj !== "costume") return;
      appState.subject = subj;

      document.getElementById("subj-literature").classList.toggle("active", subj === "literature");
      document.getElementById("subj-costume").classList.toggle("active", subj === "costume");

      if (subj === "costume") {
        document.getElementById("main-title").textContent = "История костюма • Древний Египет";
        document.getElementById("main-subtitle").textContent =
          "Единая тема «Древний Египет»: визуальные и текстовые вопросы без подсказок и шпаргалка с фотографиями";
        document.getElementById("tickets-heading").textContent = "Тема: Древний Египет";
        document.getElementById("tickets-desc").textContent =
          "Запустите тест по всей теме, блиц-проверку или работу над ошибками";
        document.getElementById("cheat-heading").textContent = "Шпаргалка по теме «Древний Египет»";
        document.getElementById("cheat-desc").textContent =
          "Разборы по конспекту и фотографиям памятников (нажмите на фото для увеличения)";
        document.getElementById("cheat-search").placeholder = "Поиск: схенти, калазирис, плиссировка, фараон...";
      } else {
        document.getElementById("main-title").textContent = "Зарубежная литература XIX века";
        document.getElementById("main-subtitle").textContent =
          "Интерактивный тренажёр: 14 билетов, 42 вопроса, режимы тренировки, блиц, работа над ошибками и шпаргалка";
        document.getElementById("tickets-heading").textContent = "Экзаменационные билеты";
        document.getElementById("tickets-desc").textContent =
          "Выберите билет для прицельной тренировки или запустите общий режим";
        document.getElementById("cheat-heading").textContent = "Шпаргалка по 14 билетам";
        document.getElementById("cheat-desc").textContent =
          "Быстрый поиск по авторам, произведениям, направлениям и анализу";
        document.getElementById("cheat-search").placeholder = "Поиск по автору, произведению, билету или термину...";
      }

      appState.quiz.queue = [];
      appState.quiz.index = 0;
      appState.quiz.finished = false;

      populateCheatFilter();
      updateStats();
      renderTickets();
      renderCheatsheet();
      showTab("tickets");
    }

    function showTab(tabName) {
      appState.activeTab = tabName;
      document.getElementById("tab-tickets").classList.toggle("active", tabName === "tickets");
      document.getElementById("tab-quiz").classList.toggle("active", tabName === "quiz");
      document.getElementById("tab-cheatsheet").classList.toggle("active", tabName === "cheatsheet");

      document.getElementById("view-tickets").classList.toggle("hidden", tabName !== "tickets");
      document.getElementById("view-quiz").classList.toggle("hidden", tabName !== "quiz");
      document.getElementById("view-cheatsheet").classList.toggle("hidden", tabName !== "cheatsheet");

      if (tabName === "quiz" && appState.quiz.queue.length === 0) {
        startAllQuestionsQuiz(false);
      }
      if (tabName === "cheatsheet") {
        renderCheatsheet();
      }
    }

    function updateStats() {
      const ds = getCurrentDataset();
      const prog = getCurrentProgress();
      const total = ds.questions.length;
      const answeredIds = Object.keys(prog.answered);
      const answeredCount = answeredIds.length;
      const correctCount = answeredIds.filter((id) => prog.answered[id] === true).length;
      const accuracy = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;
      const mistakesCount = prog.mistakes.length;

      document.getElementById("stat-answered").textContent = answeredCount;
      document.getElementById("stat-total").textContent = total;
      document.getElementById("stat-correct").textContent = correctCount;
      document.getElementById("stat-accuracy").textContent = accuracy + "%";
      document.getElementById("stat-mistakes").textContent = mistakesCount;
      document.getElementById("btn-mistakes-mode").textContent = `Работа над ошибками (${mistakesCount})`;
    }

    function renderTickets() {
      const ds = getCurrentDataset();
      const prog = getCurrentProgress();
      const grid = document.getElementById("tickets-grid");
      grid.innerHTML = "";

      ds.tickets.forEach((ticket) => {
        const tQuestions = ds.questions.filter((q) => q.ticket === ticket.id);
        const solved = tQuestions.filter((q) => prog.answered[q.id] !== undefined).length;
        const pct = tQuestions.length ? Math.round((solved / tQuestions.length) * 100) : 0;

        const card = document.createElement("div");
        card.className = "ticket-card";
        card.innerHTML = `
          <div>
            <div class="ticket-num">${escapeHtml(ticket.epoch)}</div>
            <div class="ticket-title">${escapeHtml(ticket.title)}</div>
            <div class="ticket-meta">Вопросов: ${tQuestions.length} • Пройдено: ${solved} (${pct}%)</div>
            <div class="progress-mini"><div style="width:${pct}%"></div></div>
          </div>
          <div>
            <button class="btn btn-primary" style="width:100%" type="button" onclick="startTicketQuiz(${ticket.id})">
              Пройти тему
            </button>
          </div>
        `;
        grid.appendChild(card);
      });
    }

    function shuffleArray(arr) {
      const copy = arr.slice();
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    }

    function prepareQuestionWithShuffledOptions(qItem) {
      if (Array.isArray(qItem.imageOptions)) {
        const paired = qItem.imageOptions.map((img, idx) => ({ img, isCorrect: idx === qItem.ans }));
        const shuffled = shuffleArray(paired);
        return {
          ...qItem,
          imageOptions: shuffled.map((entry) => entry.img),
          ans: shuffled.findIndex((entry) => entry.isCorrect)
        };
      }
      if (Array.isArray(qItem.options)) {
        const paired = qItem.options.map((text, idx) => ({ text, isCorrect: idx === qItem.ans }));
        const shuffled = shuffleArray(paired);
        return {
          ...qItem,
          options: shuffled.map((entry) => entry.text),
          ans: shuffled.findIndex((entry) => entry.isCorrect)
        };
      }
      return { ...qItem };
    }

    function beginQuiz(mode, questionsList, ticketId = null, switchToQuizTab = true) {
      if (!questionsList.length) {
        alert(
          mode === "mistakes"
            ? "Список ошибок пока пуст — вы ответили на все пройденные вопросы без ошибок!"
            : "Вопросы по выбранному разделу не найдены."
        );
        return;
      }

      appState.quiz = {
        mode,
        ticketId,
        queue: shuffleArray(questionsList).map(prepareQuestionWithShuffledOptions),
        index: 0,
        sessionCorrect: 0,
        sessionAnswered: 0,
        finished: false
      };

      if (switchToQuizTab) {
        showTab("quiz");
      }
      renderQuizQuestion();
    }

    function startTicketQuiz(ticketId) {
      const ds = getCurrentDataset();
      const list = ds.questions.filter((q) => q.ticket === ticketId);
      beginQuiz("ticket", list, ticketId, true);
    }

    function startRandomTicket() {
      const ds = getCurrentDataset();
      const randomTicket = ds.tickets[Math.floor(Math.random() * ds.tickets.length)];
      if (randomTicket) {
        startTicketQuiz(randomTicket.id);
      }
    }

    function startAllQuestionsQuiz(switchToQuizTab = true) {
      const ds = getCurrentDataset();
      beginQuiz("all", ds.questions, null, switchToQuizTab);
    }

    function startBlitzQuiz() {
      const ds = getCurrentDataset();
      const list = shuffleArray(ds.questions).slice(0, Math.min(10, ds.questions.length));
      beginQuiz("blitz", list, null, true);
    }

    function startMistakesQuiz() {
      const ds = getCurrentDataset();
      const prog = getCurrentProgress();
      const mistakeSet = new Set(prog.mistakes);
      const list = ds.questions.filter((q) => mistakeSet.has(q.id));
      beginQuiz("mistakes", list, null, true);
    }

    function renderQuizQuestion() {
      const container = document.getElementById("quiz-container");
      const qState = appState.quiz;

      if (qState.finished || qState.index >= qState.queue.length) {
        qState.finished = true;
        const pct = qState.sessionAnswered > 0
          ? Math.round((qState.sessionCorrect / qState.sessionAnswered) * 100)
          : 0;
        container.innerHTML = `
          <div class="summary-box">
            <div class="ticket-num">Сессия завершена</div>
            <div class="summary-score">${qState.sessionCorrect} / ${qState.sessionAnswered} (${pct}%)</div>
            <p class="subtitle" style="margin-bottom:18px;">
              Результат сохранён. Вы можете пройти серию заново или вернуться к выбору тем.
            </p>
            <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
              <button class="btn btn-primary" type="button" onclick="restartCurrentSession()">Пройти ещё раз</button>
              <button class="btn" type="button" onclick="showTab('tickets')">К списку тем</button>
              <button class="btn btn-warm" type="button" onclick="showTab('cheatsheet')">Открыть шпаргалку</button>
            </div>
          </div>
        `;
        return;
      }

      const item = qState.queue[qState.index];
      const letters = ["А", "Б", "В", "Г"];
      let mediaHtml = "";
      let optionsHtml = "";

      if (item.imageSingle) {
        const photoMeta = COSTUME_PHOTOS[item.imageSingle];
        const src = photoMeta ? photoMeta.file : item.imageSingle;
        mediaHtml = `
          <img
            class="single-q-photo"
            src="${escapeHtml(src)}"
            alt=""
            onerror="this.style.display='none'"
          />
        `;
      }

      if (Array.isArray(item.imageOptions)) {
        const cards = item.imageOptions.map((imgKey, idx) => {
          const photoMeta = COSTUME_PHOTOS[imgKey];
          const src = photoMeta ? photoMeta.file : imgKey;
          return `
            <button id="img-opt-${idx}" class="image-option-card" type="button" onclick="submitAnswer(${idx})">
              <div class="image-option-head">
                <span>Вариант ${letters[idx] || idx + 1}</span>
              </div>
              <img
                class="option-photo"
                src="${escapeHtml(src)}"
                alt=""
                onerror="this.outerHTML='<div class=&quot;photo-fallback&quot;>Файл ${escapeHtml(src)} не найден в репозитории</div>'"
              />
            </button>
          `;
        }).join("");
        optionsHtml = `<div class="image-options-grid">${cards}</div>`;
      } else {
        const rows = item.options.map((optText, idx) => `
          <button id="opt-${idx}" class="option-btn" type="button" onclick="submitAnswer(${idx})">
            <span class="option-key">${letters[idx] || idx + 1}</span>
            <span>${escapeHtml(optText)}</span>
          </button>
        `).join("");
        optionsHtml = `<div class="options-list">${rows}</div>`;
      }

      container.innerHTML = `
        <div class="quiz-top">
          <span class="q-counter">Вопрос ${qState.index + 1} из ${qState.queue.length}</span>
          <span class="q-counter">Верно в сессии: ${qState.sessionCorrect} / ${qState.sessionAnswered}</span>
        </div>
        <div class="q-topic">${escapeHtml(item.topic)}</div>
        <h3 class="q-text">${escapeHtml(item.q)}</h3>
        ${mediaHtml}
        ${optionsHtml}
        <div id="answer-feedback" class="hidden"></div>
        <div class="quiz-footer">
          <span class="subtitle">Выберите один вариант ответа</span>
          <button id="next-q-btn" class="btn btn-primary hidden" type="button" onclick="nextQuestion()">
            ${qState.index + 1 < qState.queue.length ? "Следующий вопрос →" : "Завершить сессию"}
          </button>
        </div>
      `;
    }

    function submitAnswer(chosenIdx) {
      const qState = appState.quiz;
      const item = qState.queue[qState.index];
      if (!item) return;

      const prog = getCurrentProgress();
      const isCorrect = chosenIdx === item.ans;

      qState.sessionAnswered += 1;
      if (isCorrect) {
        qState.sessionCorrect += 1;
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

      if (Array.isArray(item.imageOptions)) {
        item.imageOptions.forEach((_, idx) => {
          const card = document.getElementById(`img-opt-${idx}`);
          if (!card) return;
          card.disabled = true;
          if (idx === item.ans) card.classList.add("correct");
          if (idx === chosenIdx && !isCorrect) card.classList.add("wrong");
        });
      } else {
        item.options.forEach((_, idx) => {
          const btn = document.getElementById(`opt-${idx}`);
          if (!btn) return;
          btn.disabled = true;
          if (idx === item.ans) btn.classList.add("correct");
          if (idx === chosenIdx && !isCorrect) btn.classList.add("wrong");
        });
      }

      const fb = document.getElementById("answer-feedback");
      fb.className = `feedback-box ${isCorrect ? "ok" : "bad"}`;
      fb.innerHTML = `
        <div class="feedback-title">${isCorrect ? "Верно!" : "Есть ошибка"}</div>
        <div>${escapeHtml(item.exp)}</div>
      `;
      fb.classList.remove("hidden");

      document.getElementById("next-q-btn").classList.remove("hidden");
    }

    function nextQuestion() {
      appState.quiz.index += 1;
      renderQuizQuestion();
    }

    function restartCurrentSession() {
      const qState = appState.quiz;
      if (qState.mode === "ticket" && qState.ticketId !== null) {
        startTicketQuiz(qState.ticketId);
      } else if (qState.mode === "blitz") {
        startBlitzQuiz();
      } else if (qState.mode === "mistakes") {
        startMistakesQuiz();
      } else {
        startAllQuestionsQuiz(true);
      }
    }

    function populateCheatFilter() {
      const ds = getCurrentDataset();
      const select = document.getElementById("cheat-filter");
      select.innerHTML = `<option value="ALL">Все разделы</option>`;

      ds.tickets.forEach((t) => {
        const opt = document.createElement("option");
        opt.value = String(t.id);
        opt.textContent = t.title;
        select.appendChild(opt);
      });
    }

    function renderCheatsheet() {
      const ds = getCurrentDataset();
      const listEl = document.getElementById("cheatsheet-list");
      const query = (document.getElementById("cheat-search").value || "").trim().toLowerCase();
      const filterVal = document.getElementById("cheat-filter").value;

      const filtered = ds.cheatsheet.filter((card) => {
        const matchTicket = filterVal === "ALL" || String(card.ticket) === filterVal;
        if (!matchTicket) return false;
        if (!query) return true;
        const blob = `${card.title} ${card.epoch} ${card.authors} ${card.traits} ${card.plot} ${card.analysis}`.toLowerCase();
        return blob.includes(query);
      });

      if (!filtered.length) {
        listEl.innerHTML = `<p class="subtitle">По вашему запросу ничего не найдено. Попробуйте изменить слово или фильтр.</p>`;
        return;
      }

      listEl.innerHTML = filtered.map((card) => {
        let mediaBlock = "";
        if (card.photoKey && COSTUME_PHOTOS[card.photoKey]) {
          const p = COSTUME_PHOTOS[card.photoKey];
          mediaBlock = `
            <div class="costume-media-card">
              <div class="costume-photo-wrap" onclick="openPhotoModal('${escapeHtml(p.file)}')">
                <img
                  class="costume-photo"
                  src="${escapeHtml(p.file)}"
                  alt="${escapeHtml(p.title)}"
                  onerror="this.parentElement.innerHTML='<div class=&quot;photo-fallback&quot;>Не удалось загрузить <strong>${escapeHtml(p.file)}</strong>. Убедитесь, что файл загружен в корень репозитория.</div>'"
                />
                <div class="costume-caption">Нажмите, чтобы увеличить (${escapeHtml(p.file)})</div>
              </div>
              <div>
                <div style="font-weight:700; margin-bottom:6px;">${escapeHtml(p.title)}</div>
                <div style="font-size:13.5px; color:var(--text);">${escapeHtml(p.notes)}</div>
              </div>
            </div>
          `;
        }

        return `
          <article class="cheat-card">
            <div class="cheat-head">
              <h3 class="cheat-title">${escapeHtml(card.title)}</h3>
              <span class="cheat-badge">${escapeHtml(card.epoch)}</span>
            </div>
            <div class="subtitle"><strong>Ключевые имена / источник:</strong> ${escapeHtml(card.authors)}</div>
            <div class="cheat-grid">
              <div class="cheat-box">
                <strong>Особенности и элементы</strong>
                ${escapeHtml(card.traits)}
              </div>
              <div class="cheat-box">
                <strong>Сюжеты, мотивы и детали</strong>
                ${escapeHtml(card.plot)}
              </div>
              <div class="cheat-box">
                <strong>Анализ и акценты</strong>
                ${escapeHtml(card.analysis)}
              </div>
            </div>
            ${mediaBlock}
          </article>
        `;
      }).join("");
    }

    function openPhotoModal(photoKey) {
      const p = COSTUME_PHOTOS[photoKey];
      if (!p) return;
      document.getElementById("modal-photo-title").textContent = p.title;
      document.getElementById("modal-photo-img").src = p.file;
      document.getElementById("modal-photo-img").alt = p.title;
      document.getElementById("modal-photo-desc").textContent = p.notes;
      document.getElementById("photo-modal").classList.remove("hidden");
    }

    function closePhotoModal(event) {
      if (event && event.target !== event.currentTarget) return;
      document.getElementById("photo-modal").classList.add("hidden");
    }

    function resetProgress() {
      const subjLabel = appState.subject === "costume"
        ? "«История костюма • Древний Египет»"
        : "«Зарубежная литература XIX века»";
      if (!confirm(`Сбросить сохранённый прогресс и список ошибок для раздела ${subjLabel}?`)) return;
      appState.progressBySubject[appState.subject] = createEmptyProgress();
      persistCurrentProgress();
      updateStats();
      renderTickets();
      if (appState.activeTab === "quiz") {
        restartCurrentSession();
      }
    }

    populateCheatFilter();
    updateStats();
    renderTickets();
    renderCheatsheet();
