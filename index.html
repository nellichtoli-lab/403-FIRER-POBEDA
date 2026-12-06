<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Экзаменационный тренажёр</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <div class="app-shell">
    <header class="top-header">
      <div>
        <div id="app-eyebrow" class="eyebrow">АВТОНОМНЫЙ ТРЕНАЖЁР • БЕЗ ВНЕШНИХ ЗАВИСИМОСТЕЙ</div>
        <h1 id="app-title" class="app-title">История зарубежной литературы XVIII–XIX вв.</h1>
        <p id="app-subtitle" class="app-subtitle">
          Экзаменационные билеты, блиц-проверка, работа над ошибками и справочник-шпаргалка
        </p>
        <div id="subject-bar" class="action-row" style="margin-top:10px;">
          <button id="subj-lit-btn" class="btn-primary" type="button" onclick="switchSubject('literature')">
            Литература
          </button>
          <button id="subj-costume-btn" class="btn-secondary" type="button" onclick="switchSubject('costume')">
            История костюма • Древний Египет
          </button>
        </div>
      </div>
      <button id="theme-toggle-btn" class="theme-btn" type="button" title="Переключить тему" onclick="toggleTheme()">
        🌙
      </button>
    </header>

    <section class="stats-card" aria-label="Статистика прогресса">
      <div class="stats-grid">
        <div class="stat-item">
          <div id="stat-mastered" class="stat-value accent">0/0</div>
          <div class="stat-label">Освоено вопросов</div>
        </div>
        <div class="stat-item">
          <div id="stat-accuracy" class="stat-value success">0%</div>
          <div class="stat-label">Точность ответов</div>
        </div>
        <div class="stat-item">
          <div id="stat-streak" class="stat-value">0</div>
          <div class="stat-label">Текущая серия</div>
        </div>
      </div>

      <div class="stats-footer">
        <button id="mistakes-btn" class="mistakes-btn" type="button" onclick="startMistakesMode()">
          Работа над ошибками (0)
        </button>
        <button id="reset-btn" class="reset-btn" type="button" onclick="handleResetClick()">
          Сбросить прогресс
        </button>
      </div>
      <div class="storage-note">Прогресс сохраняется локально в браузере (localStorage)</div>
    </section>

    <nav class="tabs-bar" aria-label="Разделы тренажёра">
      <button id="tab-tickets" class="tab-btn active" type="button" onclick="switchTab('tickets')">
        Билеты
      </button>
      <button id="tab-blitz" class="tab-btn" type="button" onclick="switchTab('blitz')">
        Блиц-тест
      </button>
      <button id="tab-guide" class="tab-btn" type="button" onclick="switchTab('guide')">
        Шпаргалка и поиск
      </button>
    </nav>

    <main id="view-tickets">
      <div class="section-head">
        <h2 id="tickets-section-title" class="section-title">Экзаменационные билеты</h2>
        <div class="action-row">
          <button class="btn-secondary" type="button" onclick="startRandomTicket()">Случайный билет</button>
          <button class="btn-primary" type="button" onclick="startAllQuestionsMode()">Тест по всем билетам</button>
        </div>
      </div>
      <div id="tickets-list" class="tickets-list"></div>
    </main>

    <section id="view-blitz" class="hidden">
      <div class="panel-card">
        <h2 class="panel-title">Блиц-проверка</h2>
        <p class="panel-desc">Выберите количество случайных вопросов для быстрой самопроверки.</p>
        <div class="count-grid">
          <button class="count-btn active" data-count="5" type="button" onclick="selectBlitzCount(5)">5 вопросов</button>
          <button class="count-btn" data-count="10" type="button" onclick="selectBlitzCount(10)">10 вопросов</button>
          <button class="count-btn" data-count="15" type="button" onclick="selectBlitzCount(15)">15 вопросов</button>
        </div>
        <button class="btn-primary" style="width:100%;" type="button" onclick="startBlitzMode()">
          Начать блиц-тест
        </button>
      </div>
    </section>

    <section id="view-guide" class="hidden">
      <div class="search-box">
        <input
          id="guide-search"
          class="search-input"
          type="text"
          placeholder="Поиск по билетам, авторам, произведениям и терминам..."
          oninput="renderGuide()"
        />
        <button class="clear-search-btn" type="button" title="Очистить поиск" onclick="clearGuideSearch()">✕</button>
      </div>
      <div id="guide-stack" class="guide-stack"></div>
    </section>

    <section id="view-quiz" class="hidden">
      <div class="quiz-topbar">
        <button class="back-link-btn" type="button" onclick="switchTab('tickets')">← Назад</button>
        <span id="quiz-mode-pill" class="quiz-mode-pill">Режим</span>
        <span id="quiz-counter" class="quiz-counter">1 / 1</span>
      </div>
      <div class="progress-track">
        <div id="quiz-progress-fill" class="progress-fill"></div>
      </div>
      <div id="quiz-stage"></div>
    </section>
  </div>

  <script src="data.js"></script>
  <script src="app.js"></script>
</body>
</html>
