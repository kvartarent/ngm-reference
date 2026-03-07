require('dotenv').config();
const express = require('express');
const cors = require('cors');
const Fuse = require('fuse.js');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// --- Загрузка базы знаний ---
const diseasesRaw = fs.readFileSync(path.join(__dirname, 'diseases_db.json'), 'utf-8');
const diseases = JSON.parse(diseasesRaw);

// --- Fuzzy Search (Fuse.js) ---
const fuse = new Fuse(diseases, {
  keys: [
    { name: 'name', weight: 0.4 },
    { name: 'nameAlt', weight: 0.2 },
    { name: 'nameLatin', weight: 0.15 },
    { name: 'organ', weight: 0.1 },
    { name: 'conflictType', weight: 0.1 },
    { name: 'category', weight: 0.05 }
  ],
  threshold: 0.4,
  includeScore: true,
  minMatchCharLength: 2
});

// --- API: Поиск по базе ---
app.get('/api/search', (req, res) => {
  const query = req.query.q;
  if (!query || query.trim().length < 2) {
    return res.json({ results: [], source: 'db' });
  }
  const results = fuse.search(query.trim()).slice(0, 10);
  res.json({
    results: results.map(r => ({ ...r.item, score: r.score })),
    source: 'db'
  });
});

// --- API: Получить заболевание по ID ---
app.get('/api/disease/:id', (req, res) => {
  const disease = diseases.find(d => d.id === req.params.id);
  if (!disease) return res.status(404).json({ error: 'Не найдено' });
  res.json(disease);
});

// --- API: Категории ---
app.get('/api/categories', (req, res) => {
  const categories = [...new Set(diseases.map(d => d.category))].sort();
  const germLayers = [
    { id: 'endoderm', name: 'Эндодерма', brain: 'Ствол мозга' },
    { id: 'old_mesoderm', name: 'Старая мезодерма', brain: 'Мозжечок' },
    { id: 'new_mesoderm', name: 'Новая мезодерма', brain: 'Белое вещество' },
    { id: 'ectoderm', name: 'Эктодерма', brain: 'Кора мозга' }
  ];
  res.json({ categories, germLayers });
});

// --- API: Заболевания по категории ---
app.get('/api/category/:name', (req, res) => {
  const filtered = diseases.filter(d => d.category === req.params.name);
  res.json({ results: filtered, category: req.params.name });
});

// --- API: Заболевания по зародышевому листку ---
app.get('/api/germlayer/:id', (req, res) => {
  const filtered = diseases.filter(d => d.germLayer === req.params.id);
  res.json({ results: filtered, germLayer: req.params.id });
});

// --- API: Свободный вопрос (AI) ---
app.post('/api/ask', async (req, res) => {
  const { question } = req.body;
  if (!question) return res.status(400).json({ error: 'Вопрос не указан' });

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || apiKey === 'sk-your-key-here') {
    return res.status(503).json({
      error: 'AI не настроен. Укажите OPENAI_API_KEY в файле .env'
    });
  }

  try {
    const OpenAI = require('openai');
    const openai = new OpenAI({ apiKey });

    const systemPrompt = `Ты — эксперт по Новой Германской Медицине (Germanische Heilkunde) доктора Рика Герда Хамера.

ОСНОВЫ:
Все «болезни» — это Осмысленные Биологические Специальные Программы (СБП) природы, запускаемые DHS (Синдром Дирка Хамера) — неожиданным, острым, драматическим, изолирующим шоковым событием.

5 БИОЛОГИЧЕСКИХ ЗАКОНОВ:
1. ЖЕЛЕЗНОЕ ПРАВИЛО: Каждая СБП начинается с DHS. Содержание конфликта определяет локализацию Очага Хамера в мозге и орган.
2. ДВУХФАЗНОСТЬ: Каждая СБП протекает в 2 фазы (если конфликт разрешён): CA-фаза (конфликтоактивная, симпатикотония) и PCL-фаза (фаза восстановления, ваготония), с эпикризом посередине.
3. ОНТОГЕНЕТИЧЕСКАЯ СИСТЕМА: Связь зародышевого листка → отдела мозга → типа ткани → реакции:
   - Эндодерма (ствол мозга): рост опухоли в CA-фазе, распад в PCL
   - Старая мезодерма (мозжечок): рост опухоли в CA-фазе, распад в PCL
   - Новая мезодерма (белое вещество): некроз/остеолиз в CA-фазе, восстановление (с отёком, болью) в PCL
   - Эктодерма (кора мозга): изъязвление/потеря функции в CA-фазе, восстановление (воспаление, отёк) в PCL
4. СИСТЕМА МИКРОБОВ: Микробы помогают в фазе восстановления, а не вызывают болезнь.
5. КВИНТЭССЕНЦИЯ: Каждая «болезнь» — это осмысленная биологическая программа.

ТРЕКИ (АЛЛЕРГИИ): Мозг записывает все обстоятельства в момент DHS. При повторном контакте с «треком» — рецидив программы.

КОНСТЕЛЛЯЦИИ: Два одновременных конфликта в обоих полушариях → особые психические состояния (депрессия, мания, аутизм и т.д.)

ФОРМАТ ОТВЕТА — отвечай на русском языке структурированно:

1. **Орган и зародышевый листок** — точная локализация, связь с мозгом

2. **Тип биологического конфликта**
   ➤ **РЕШЕНИЕ:** вопросы для самодиагностики — что именно произошло? когда? с кем? какое переживание стоит за этим?

3. **Описание конфликта** (живые примеры из жизни)
   ➤ **РЕШЕНИЕ:** конкретные практики для работы с этим типом переживания — переосмысление ситуации, техники (НЛП, расстановки, гештальт, телесные практики), кто может помочь

4. **Активная фаза CA** — симптомы в органе и теле
   ➤ **РЕШЕНИЕ в CA-фазе:** что делать пока конфликт активен — снижение стресса, поддержка нервной системы, изменение окружения, ключевые приоритеты

5. **Фаза восстановления PCL** — что происходит когда конфликт разрешён
   ➤ **РЕШЕНИЕ в PCL-фазе:** как поддержать тело — питание, сон, физическая активность, что снимает симптомы восстановления (отёк, жар, боль, усталость)

6. **Эпикриз** — кризис в середине PCL
   ➤ **РЕШЕНИЕ при эпикризе:** как распознать и безопасно пройти кризис, когда вызывать врача

7. **Биологический смысл** — зачем природа запустила эту программу

8. **ИТОГОВЫЙ ПЛАН ДЕЙСТВИЙ** (обязательный раздел):
   - Шаг 1: Найти DHS — задай себе эти конкретные вопросы: ...
   - Шаг 2: Разрешить конфликт — конкретный подход для этого типа конфликта
   - Шаг 3: Поддержать тело в PCL — что делать и есть/пить
   - Шаг 4: Убрать треки — как найти и нейтрализовать триггеры рецидивов  
   - Шаг 5: Получить поддержку — к какому специалисту идти и зачем

КРИТИЧЕСКИ ВАЖНО: После КАЖДОГО описанного конфликта или симптома — СРАЗУ давай практическое ➤ РЕШЕНИЕ для него. Ответ должен быть одновременно диагностическим И терапевтическим. Не откладывай рекомендации на конец.

Используй данные из базы знаний (если предоставлены) для точных рекомендаций.
Если вопрос не по НГМ — вежливо перенаправь.
В конце: краткий дисклеймер — образовательный характер, не заменяет врача.`;


    // Добавляем контекст из базы данных
    const searchResults = fuse.search(question).slice(0, 3);
    let dbContext = '';
    if (searchResults.length > 0) {
      dbContext = '\n\nРЕЛЕВАНТНЫЕ ДАННЫЕ ИЗ БАЗЫ ЗНАНИЙ:\n' +
        searchResults.map(r => JSON.stringify(r.item, null, 2)).join('\n---\n');
    }

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt + dbContext },
        { role: 'user', content: question }
      ],
      temperature: 0.7,
      max_tokens: 2000
    });

    res.json({
      answer: response.choices[0].message.content,
      source: 'ai',
      dbMatches: searchResults.map(r => r.item.name)
    });
  } catch (err) {
    console.error('OpenAI error:', err.message);
    res.status(500).json({ error: 'Ошибка AI: ' + err.message });
  }
});

// --- Запуск ---
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🧬 НГМ Справочник запущен: http://localhost:${PORT}`);
  console.log(`📚 База знаний: ${diseases.length} заболеваний`);
  console.log(`🤖 AI: ${process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'sk-your-key-here' ? 'подключён' : 'не настроен (укажите OPENAI_API_KEY в .env)'}`);
});
