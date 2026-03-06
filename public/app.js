// === НГМ Справочник — Frontend Logic ===

const API = '';

// --- Навигация ---
const navBtns = document.querySelectorAll('.nav-btn');
const views = document.querySelectorAll('.view');

navBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.view;
    navBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    views.forEach(v => v.classList.remove('active'));
    document.getElementById('view-' + target).classList.add('active');
    if (target === 'categories') loadCategories();
    if (target === 'quiz') initQuiz();
  });
});

// --- Поиск ---
const searchInput = document.getElementById('search-input');
const searchClear = document.getElementById('search-clear');
const suggestionsEl = document.getElementById('search-suggestions');
const resultsEl = document.getElementById('results-container');

let debounceTimer;
searchInput.addEventListener('input', () => {
  const q = searchInput.value.trim();
  searchClear.classList.toggle('visible', q.length > 0);
  clearTimeout(debounceTimer);
  if (q.length < 2) {
    suggestionsEl.classList.remove('visible');
    suggestionsEl.innerHTML = '';
    return;
  }
  debounceTimer = setTimeout(() => doSearch(q), 250);
});

searchClear.addEventListener('click', () => {
  searchInput.value = '';
  searchClear.classList.remove('visible');
  suggestionsEl.classList.remove('visible');
  suggestionsEl.innerHTML = '';
  resultsEl.innerHTML = '';
  searchInput.focus();
});

async function doSearch(q) {
  try {
    const res = await fetch(`${API}/api/search?q=${encodeURIComponent(q)}`);
    const data = await res.json();
    if (data.results.length === 0) {
      suggestionsEl.innerHTML = '<div class="suggestion-item"><span style="color:var(--text-muted)">Ничего не найдено. Попробуйте AI-вопрос →</span></div>';
      suggestionsEl.classList.add('visible');
      return;
    }
    renderSuggestions(data.results);
    renderResults(data.results);
  } catch (e) {
    console.error('Search error:', e);
  }
}

function renderSuggestions(items) {
  suggestionsEl.innerHTML = items.slice(0, 6).map(d => `
    <div class="suggestion-item" data-id="${d.id}">
      <span class="suggestion-layer ${d.germLayer}">${getLayerShort(d.germLayer)}</span>
      <div>
        <div class="suggestion-name">${d.name}</div>
        <div class="suggestion-conflict">${d.conflictType}</div>
      </div>
    </div>
  `).join('');
  suggestionsEl.classList.add('visible');

  suggestionsEl.querySelectorAll('.suggestion-item').forEach(el => {
    el.addEventListener('click', () => {
      const id = el.dataset.id;
      if (id) openModal(id);
      suggestionsEl.classList.remove('visible');
    });
  });
}

function renderResults(items) {
  resultsEl.innerHTML = items.map((d, i) => `
    <div class="disease-card" data-id="${d.id}" style="animation-delay: ${i * 0.05}s">
      <div class="card-header">
        <div>
          <div class="card-title">${d.name}</div>
          <div class="card-organ">${d.organ}</div>
        </div>
        <div class="card-badges">
          <span class="card-badge suggestion-layer ${d.germLayer}">${d.germLayerName}</span>
        </div>
      </div>
      <div class="card-conflict"><strong>${d.conflictType}:</strong> ${truncate(d.conflictDescription, 150)}</div>
      <span class="card-more">Подробнее →</span>
    </div>
  `).join('');

  resultsEl.querySelectorAll('.disease-card').forEach(el => {
    el.addEventListener('click', () => openModal(el.dataset.id));
  });
}

// --- Модальное окно ---
const overlay = document.getElementById('modal-overlay');
const modalContent = document.getElementById('modal-content');
const modalClose = document.getElementById('modal-close');

modalClose.addEventListener('click', closeModal);
overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

async function openModal(id) {
  try {
    const res = await fetch(`${API}/api/disease/${id}`);
    const d = await res.json();
    modalContent.innerHTML = `
      <div class="modal-title">${d.name}</div>
      <div class="modal-latin">${d.nameLatin}${d.nameAlt && d.nameAlt !== '~' ? ' • ' + d.nameAlt : ''}</div>

      <div class="modal-meta">
        <div class="modal-meta-item">
          <span class="modal-meta-label">Орган:</span>
          <span class="modal-meta-value">${d.organ}</span>
        </div>
        <div class="modal-meta-item">
          <span class="modal-meta-label">Листок:</span>
          <span class="modal-meta-value suggestion-layer ${d.germLayer}">${d.germLayerName}</span>
        </div>
        <div class="modal-meta-item">
          <span class="modal-meta-label">Мозг:</span>
          <span class="modal-meta-value">${d.brainRelay}</span>
        </div>
        <div class="modal-meta-item">
          <span class="modal-meta-label">Категория:</span>
          <span class="modal-meta-value">${d.category}</span>
        </div>
      </div>

      <div class="modal-section">
        <div class="modal-section-title">⚡ Тип конфликта</div>
        <p><strong>${d.conflictType}</strong></p>
      </div>

      <div class="modal-section">
        <div class="modal-section-title">💬 Описание конфликта</div>
        <p>${d.conflictDescription}</p>
      </div>

      <div class="modal-section">
        <div class="modal-section-title">🔴 Активная фаза (CA)</div>
        <p>${d.activePhase}</p>
      </div>

      <div class="modal-section">
        <div class="modal-section-title">🟢 Фаза восстановления (PCL)</div>
        <p>${d.healingPhase}</p>
      </div>

      <div class="modal-section">
        <div class="modal-section-title">⚠️ Эпикриз</div>
        <p>${d.epicrisis}</p>
      </div>

      <div class="modal-section">
        <div class="modal-section-title">🧬 Биологический смысл</div>
        <p>${d.biologicalSense}</p>
      </div>
    `;
    overlay.classList.add('visible');
    document.body.style.overflow = 'hidden';
  } catch (e) {
    console.error('Modal error:', e);
  }
}

function closeModal() {
  overlay.classList.remove('visible');
  document.body.style.overflow = '';
}

// --- AI Вопрос ---
const askInput = document.getElementById('ask-input');
const askBtn = document.getElementById('ask-btn');
const aiResponse = document.getElementById('ai-response');

askBtn.addEventListener('click', doAsk);
askInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); doAsk(); }
});

async function doAsk() {
  const question = askInput.value.trim();
  if (!question) return;

  askBtn.disabled = true;
  aiResponse.innerHTML = `
    <div class="ai-loading">
      <div class="spinner"></div>
      <p>Анализирую с точки зрения НГМ...</p>
    </div>
  `;

  try {
    const res = await fetch(`${API}/api/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question })
    });
    const data = await res.json();

    if (data.error) {
      aiResponse.innerHTML = `<div class="ai-response-card" style="border-color: var(--danger);">
        <p style="color: var(--danger);">❌ ${data.error}</p>
      </div>`;
      return;
    }

    const html = markdownToHtml(data.answer);
    aiResponse.innerHTML = `
      <div class="ai-response-card">${html}</div>
      ${data.dbMatches && data.dbMatches.length > 0 ?
        `<div class="ai-source">📚 Совпадения в базе: ${data.dbMatches.join(', ')}</div>` : ''}
    `;
  } catch (e) {
    aiResponse.innerHTML = `<div class="ai-response-card" style="border-color: var(--danger);">
      <p style="color: var(--danger);">❌ Ошибка: ${e.message}</p>
    </div>`;
  } finally {
    askBtn.disabled = false;
  }
}

// --- Категории ---
let categoriesLoaded = false;

async function loadCategories() {
  if (categoriesLoaded) return;
  try {
    const res = await fetch(`${API}/api/categories`);
    const data = await res.json();

    // Germ layers
    const glGrid = document.getElementById('germ-layers-grid');
    const glColors = { endoderm: 'var(--endoderm)', old_mesoderm: 'var(--old-mesoderm)', new_mesoderm: 'var(--new-mesoderm)', ectoderm: 'var(--ectoderm)' };
    glGrid.innerHTML = data.germLayers.map(gl => `
      <div class="gl-card" data-gl="${gl.id}" style="border-left: 3px solid ${glColors[gl.id]}">
        <div class="gl-card-name">${gl.name}</div>
        <div class="gl-card-brain">${gl.brain}</div>
      </div>
    `).join('');

    glGrid.querySelectorAll('.gl-card').forEach(el => {
      el.addEventListener('click', () => loadGermLayerDiseases(el.dataset.gl, el));
    });

    // Categories
    const catGrid = document.getElementById('categories-grid');
    catGrid.innerHTML = data.categories.map(c => `
      <div class="cat-card" data-cat="${c}">
        <div class="cat-card-name">${c}</div>
      </div>
    `).join('');

    catGrid.querySelectorAll('.cat-card').forEach(el => {
      el.addEventListener('click', () => loadCategoryDiseases(el.dataset.cat, el));
    });

    categoriesLoaded = true;
  } catch (e) {
    console.error('Categories error:', e);
  }
}

async function loadGermLayerDiseases(id, el) {
  document.querySelectorAll('.gl-card').forEach(c => c.classList.remove('active'));
  document.querySelectorAll('.cat-card').forEach(c => c.classList.remove('active'));
  el.classList.add('active');
  try {
    const res = await fetch(`${API}/api/germlayer/${id}`);
    const data = await res.json();
    renderCategoryResults(data.results);
  } catch (e) { console.error(e); }
}

async function loadCategoryDiseases(name, el) {
  document.querySelectorAll('.gl-card').forEach(c => c.classList.remove('active'));
  document.querySelectorAll('.cat-card').forEach(c => c.classList.remove('active'));
  el.classList.add('active');
  try {
    const res = await fetch(`${API}/api/category/${encodeURIComponent(name)}`);
    const data = await res.json();
    renderCategoryResults(data.results);
  } catch (e) { console.error(e); }
}

function renderCategoryResults(items) {
  const container = document.getElementById('category-results');
  if (items.length === 0) {
    container.innerHTML = '<p style="color:var(--text-muted);text-align:center;padding:24px">Нет заболеваний</p>';
    return;
  }
  container.innerHTML = items.map((d, i) => `
    <div class="disease-card" data-id="${d.id}" style="animation-delay: ${i * 0.05}s">
      <div class="card-header">
        <div>
          <div class="card-title">${d.name}</div>
          <div class="card-organ">${d.organ}</div>
        </div>
        <div class="card-badges">
          <span class="card-badge suggestion-layer ${d.germLayer}">${d.germLayerName}</span>
        </div>
      </div>
      <div class="card-conflict"><strong>${d.conflictType}:</strong> ${truncate(d.conflictDescription, 120)}</div>
      <span class="card-more">Подробнее →</span>
    </div>
  `).join('');

  container.querySelectorAll('.disease-card').forEach(el => {
    el.addEventListener('click', () => openModal(el.dataset.id));
  });
}

// --- Утилиты ---
function getLayerShort(layer) {
  const map = { endoderm: 'ЭНДО', old_mesoderm: 'СТ.МЕЗО', new_mesoderm: 'Н.МЕЗО', ectoderm: 'ЭКТО' };
  return map[layer] || layer;
}

function truncate(str, len) {
  if (!str || str.length <= len) return str;
  return str.substring(0, len) + '...';
}

function markdownToHtml(md) {
  if (!md) return '';
  return md
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(/^\- (.+)$/gm, '<li>$1</li>')
    .replace(/^\d+\. (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br>')
    .replace(/^/, '<p>')
    .replace(/$/, '</p>');
}

// --- Клик мимо подсказок скрывает их ---
document.addEventListener('click', (e) => {
  if (!e.target.closest('#search-box') && !e.target.closest('#search-suggestions')) {
    suggestionsEl.classList.remove('visible');
  }
});

// ============================================================
// === QUIZ MODULE ===
// ============================================================

const QUIZ_QUESTIONS = [
  {
    id: 'symptom', type: 'textarea',
    question: 'Опишите свой симптом или заболевание',
    hint: 'Укажите, что именно вас беспокоит: название болезни, орган, симптом',
    placeholder: 'Например: хронический кашель, боль в спине, псориаз на руках, гастрит...'
  },
  {
    id: 'onset', type: 'choice',
    question: 'Когда появился этот симптом?',
    hint: 'Выберите наиболее точное описание',
    choices: [
      'Внезапно — могу назвать конкретный день',
      'Постепенно, в течение нескольких недель',
      'Давно, точно не помню когда',
      'Периодически — то появляется, то исчезает'
    ]
  },
  {
    id: 'event', type: 'textarea',
    question: 'Что происходило в вашей жизни незадолго до появления симптома?',
    hint: 'Вспомните событие за несколько недель или месяцев до начала. Может быть стресс, конфликт, потеря, испуг, неожиданная новость',
    placeholder: 'Например: развод, потеря работы, болезнь близкого, конфликт с начальником, переезд, испуг...'
  },
  {
    id: 'emotion', type: 'multi',
    question: 'Какие переживания были самыми сильными в тот период?',
    hint: 'Можно выбрать несколько',
    choices: [
      'Страх, паника, ощущение угрозы',
      'Злость, несправедливость, обида',
      'Беспомощность, бессилие',
      'Страх потери близкого человека',
      'Самообесценивание ("я всё сделал неправильно")',
      'Разлука с кем-то важным',
      'Ощущение "не могу это переварить"',
      'Страх за будущее, за выживание'
    ]
  },
  {
    id: 'phase', type: 'choice',
    question: 'Как вы себя чувствуете прямо сейчас?',
    hint: 'Выберите наиболее подходящее',
    choices: [
      'Стресс продолжается — ситуация не разрешена',
      'Ситуация улучшилась — стало легче',
      'Всё нормализовалось, но симптом остался',
      'Не понимаю, связан ли симптом со стрессом'
    ]
  },
  {
    id: 'location', type: 'textarea',
    question: 'Где именно в теле находится симптом?',
    hint: 'Укажите орган, часть тела, сторону (левая/правая) — это важно для анализа',
    placeholder: 'Например: правое лёгкое, левое плечо, шея, кожа на руках, желудок...'
  },
  {
    id: 'context', type: 'textarea',
    question: 'Есть ли что-то ещё важное, что вы хотите добавить?',
    hint: 'Доп. детали: леворукость/праворукость, пол, семейное положение, особенности',
    placeholder: 'Например: я левша, женщина 35 лет, в разводе, симптом усиливается после...',
    optional: true
  }
];

let quizStep = 0;
let quizAnswers = {};
let quizInitialized = false;

function initQuiz() {
  if (quizInitialized) return;
  quizInitialized = true;
  quizStep = 0;
  quizAnswers = {};
  renderQuizStep();
  document.getElementById('quiz-back').addEventListener('click', quizBack);
  document.getElementById('quiz-next').addEventListener('click', quizNext);
}

function renderQuizStep() {
  const q = QUIZ_QUESTIONS[quizStep];
  const total = QUIZ_QUESTIONS.length;
  const pct = Math.round((quizStep / total) * 100);

  document.getElementById('quiz-progress-fill').style.width = pct + '%';
  document.getElementById('quiz-progress-label').textContent = `Шаг ${quizStep + 1} из ${total}`;
  document.getElementById('quiz-back').disabled = quizStep === 0;

  const isLast = quizStep === total - 1;
  const nextBtn = document.getElementById('quiz-next');
  nextBtn.textContent = isLast ? '✨ Получить анализ НГМ' : 'Далее →';

  const card = document.getElementById('quiz-card');
  card.style.animation = 'none';
  card.offsetHeight;
  card.style.animation = '';
  card.innerHTML = buildQuestionHTML(q);

  const saved = quizAnswers[q.id];
  if (saved !== undefined) {
    if (q.type === 'textarea') {
      card.querySelector('.quiz-textarea').value = saved;
    } else if (q.type === 'choice') {
      const els = card.querySelectorAll('.quiz-choice');
      if (els[saved]) els[saved].classList.add('selected');
    } else if (q.type === 'multi') {
      const els = card.querySelectorAll('.quiz-choice');
      (saved || []).forEach(i => { if (els[i]) els[i].classList.add('selected'); });
    }
  }

  card.querySelectorAll('.quiz-choice').forEach((el, i) => {
    el.addEventListener('click', () => {
      if (q.type === 'multi') {
        el.classList.toggle('selected');
      } else {
        card.querySelectorAll('.quiz-choice').forEach(c => c.classList.remove('selected'));
        el.classList.add('selected');
      }
    });
  });
}

function buildQuestionHTML(q) {
  const letters = 'АБВГДЕЖЗ';
  let inner = '';
  if (q.type === 'textarea') {
    inner = `<textarea class="quiz-textarea" rows="4" placeholder="${q.placeholder || ''}"></textarea>`;
  } else if (q.type === 'choice') {
    inner = `<div class="quiz-choices">${q.choices.map((c, i) =>
      `<button class="quiz-choice" type="button"><span class="quiz-choice-letter">${letters[i]}</span><span>${c}</span></button>`
    ).join('')}</div>`;
  } else if (q.type === 'multi') {
    inner = `<div class="quiz-multiselect-hint">Можно выбрать несколько вариантов</div>
    <div class="quiz-choices">${q.choices.map((c, i) =>
      `<button class="quiz-choice" type="button"><span class="quiz-choice-letter">${letters[i]}</span><span>${c}</span></button>`
    ).join('')}</div>`;
  }
  return `
    <div class="quiz-question-num">Вопрос ${quizStep + 1}</div>
    <div class="quiz-question-text">${q.question}</div>
    ${q.hint ? `<div class="quiz-question-hint">${q.hint}</div>` : ''}
    ${inner}`;
}

function collectCurrentAnswer() {
  const q = QUIZ_QUESTIONS[quizStep];
  const card = document.getElementById('quiz-card');
  if (q.type === 'textarea') {
    quizAnswers[q.id] = card.querySelector('.quiz-textarea').value.trim();
  } else if (q.type === 'choice') {
    const sel = card.querySelector('.quiz-choice.selected');
    if (sel) quizAnswers[q.id] = [...card.querySelectorAll('.quiz-choice')].indexOf(sel);
  } else if (q.type === 'multi') {
    const idxs = [];
    card.querySelectorAll('.quiz-choice.selected').forEach(el =>
      idxs.push([...card.querySelectorAll('.quiz-choice')].indexOf(el)));
    quizAnswers[q.id] = idxs;
  }
}

function isCurrentAnswered() {
  const q = QUIZ_QUESTIONS[quizStep];
  if (q.optional) return true;
  const card = document.getElementById('quiz-card');
  if (q.type === 'textarea') return card.querySelector('.quiz-textarea').value.trim().length > 2;
  if (q.type === 'choice') return !!card.querySelector('.quiz-choice.selected');
  if (q.type === 'multi') return card.querySelectorAll('.quiz-choice.selected').length > 0;
  return false;
}

function quizNext() {
  if (!isCurrentAnswered()) {
    const card = document.getElementById('quiz-card');
    card.style.boxShadow = '0 0 0 2px var(--danger), var(--shadow)';
    setTimeout(() => { card.style.boxShadow = ''; }, 1200);
    return;
  }
  collectCurrentAnswer();
  if (quizStep < QUIZ_QUESTIONS.length - 1) { quizStep++; renderQuizStep(); }
  else { submitQuiz(); }
}

function quizBack() {
  collectCurrentAnswer();
  if (quizStep > 0) { quizStep--; renderQuizStep(); }
}

async function submitQuiz() {
  document.getElementById('quiz-progress').style.display = 'none';
  document.getElementById('quiz-card').innerHTML = '';
  document.getElementById('quiz-nav').style.display = 'none';

  const resultEl = document.getElementById('quiz-result');
  resultEl.innerHTML = `<div class="ai-loading"><div class="spinner"></div><p>Анализирую ваши ответы с точки зрения НГМ...</p></div>`;

  const a = quizAnswers;
  const getChoice = (id, idx) => { const q = QUIZ_QUESTIONS.find(x => x.id === id); return q && q.choices ? q.choices[idx] : idx; };
  const getMulti = (id, idxs) => { const q = QUIZ_QUESTIONS.find(x => x.id === id); if (!q || !q.choices) return ''; return (idxs || []).map(i => q.choices[i]).join('; '); };

  const prompt = `Пользователь прошёл диагностический опрос по НГМ:

1. СИМПТОМ/ЗАБОЛЕВАНИЕ: ${a.symptom || '(не указано)'}
2. КОГДА ПОЯВИЛСЯ: ${a.onset !== undefined ? getChoice('onset', a.onset) : '(не указано)'}
3. СОБЫТИЯ ДО СИМПТОМА: ${a.event || '(не указано)'}
4. СИЛЬНЫЕ ПЕРЕЖИВАНИЯ: ${getMulti('emotion', a.emotion) || '(не указано)'}
5. ТЕКУЩЕЕ СОСТОЯНИЕ: ${a.phase !== undefined ? getChoice('phase', a.phase) : '(не указано)'}
6. ЛОКАЛИЗАЦИЯ: ${a.location || '(не указано)'}
7. ДОППРИНЯТАЛИ: ${a.context || 'не указано'}

Проведи глубокий анализ с точки зрения НГМ:
1. **Вероятный биологический конфликт** — тип и описание DHS исходя из событий и переживаний
2. **Зародышевый листок и орган** — обоснование через симптом и локализацию
3. **Фаза СБП** (CA или PCL) — обоснование через текущее состояние
4. **Интерпретация симптома** — что происходит в органе с точки зрения НГМ
5. **Биологический смысл** программы
6. **Рекомендации** — на что обратить внимание для разрешения конфликта

Добавь дисклеймер в конце.`;

  try {
    const res = await fetch(`${API}/api/ask`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: prompt })
    });
    const data = await res.json();

    if (data.error) {
      resultEl.innerHTML = `<div class="quiz-result-card" style="border-color:var(--danger)">
        <p style="color:var(--danger)">❌ ${data.error}</p>
        <div class="quiz-result-actions"><button class="quiz-restart-btn" onclick="restartQuiz()">↩ Пройти заново</button></div>
      </div>`; return;
    }

    const chips = [];
    if (a.symptom) chips.push(a.symptom.substring(0, 40));
    if (a.location) chips.push(a.location.substring(0, 30));
    const emoQ = QUIZ_QUESTIONS.find(x => x.id === 'emotion');
    if (a.emotion && a.emotion.length && emoQ) chips.push(emoQ.choices[a.emotion[0]].substring(0, 35));

    resultEl.innerHTML = `
      <div class="quiz-summary-chips">${chips.map(c => `<span class="quiz-summary-chip">📌 ${c}</span>`).join('')}</div>
      <div class="quiz-result-card">${markdownToHtml(data.answer)}</div>
      <div class="quiz-result-actions">
        <button class="quiz-restart-btn" onclick="restartQuiz()">↩ Пройти заново</button>
        <button class="quiz-ask-ai-btn" onclick="sendToAI()">🤖 Задать уточняющий вопрос</button>
      </div>`;
  } catch (e) {
    resultEl.innerHTML = `<div class="quiz-result-card" style="border-color:var(--danger)">
      <p style="color:var(--danger)">❌ Ошибка: ${e.message}</p>
      <div class="quiz-result-actions"><button class="quiz-restart-btn" onclick="restartQuiz()">↩ Пройти заново</button></div>
    </div>`;
  }
}

function restartQuiz() {
  quizStep = 0; quizAnswers = {};
  document.getElementById('quiz-result').innerHTML = '';
  document.getElementById('quiz-progress').style.display = 'flex';
  document.getElementById('quiz-nav').style.display = 'flex';
  renderQuizStep();
}

function sendToAI() {
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.querySelector('[data-view="ask"]').classList.add('active');
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.getElementById('view-ask').classList.add('active');
  document.getElementById('ask-input').focus();
}

