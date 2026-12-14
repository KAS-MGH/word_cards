(function () {
  'use strict';

  const KEY = 'wordcards.v1';
  const SETTINGS_KEY = 'wordcards.settings.v1';
  // data = { cards: [{id, word, translation, example?, box, due}], step: число }
  let data = load();
  const settings = loadSettings();   // { reverse: bool, activeTag: строка|null, lastLang: строка }
  const LANGS = [
    ['', 'Язык слова: не выбран', ''],
    ['en', 'English', 'en-US'],
    ['kk', 'Қазақша', 'kk-KZ'],
    ['ru', 'Русский', 'ru-RU'],
    ['de', 'Deutsch', 'de-DE'],
    ['fr', 'Français', 'fr-FR'],
    ['es', 'Español', 'es-ES'],
    ['tr', 'Türkçe', 'tr-TR']
  ];
  const POS = [
    ['', 'Часть речи: не выбрана'],
    ['noun', 'существительное'],
    ['verb', 'глагол'],
    ['adj', 'прилагательное'],
    ['adv', 'наречие'],
    ['pron', 'местоимение'],
    ['prep', 'предлог'],
    ['conj', 'союз'],
    ['interj', 'междометие'],
    ['phrase', 'фраза']
  ];
  let ttsTimer = null;
  const liveUtterances = [];
  let speakToken = 0;
  let ttsEl = null;
  let ttsHome = null;
  let ttsNext = null;
  let current = null;   // id карточки в тренировке
  let flipped = false;
  let editingId = null;
  let editForm = null;  // открытая форма изменения: переживает перерисовку списка вместе с набранным
  let confirmId = null; // карточка, ожидающая подтверждения удаления
  let query = '';

  // Находит элемент страницы по id.
  function $(id) { return document.getElementById(id); }

  // Tailwind-классы общих частей (старые имена оставлены: по ним скрипт и разметка ищут элементы)
  const CHIP = 'chip inline-block rounded-sm border border-outline-variant bg-secondary-container px-2 py-1 text-label-sm text-on-secondary-container';
  const SMALL = 'small text-label text-on-surface-variant';
  const ITEM = 'item flex min-w-0 flex-col gap-2 rounded-md border border-outline-variant bg-surface-container p-4 text-on-surface shadow-level1 wrap-anywhere';
  const ROW = 'row flex gap-2 *:flex-1';
  const FIELD = 'w-full min-h-11 rounded-sm border border-outline bg-surface-container-high px-4 py-2 text-body text-on-surface placeholder:text-on-surface-variant focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-strong';
  const AREA = 'w-full min-h-16 rounded-sm border border-outline bg-surface-container-high px-4 py-2 text-body text-on-surface placeholder:text-on-surface-variant focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-strong resize-y';
  const ERR = 'error m-0 rounded-sm bg-error-container px-4 py-2 font-semibold text-on-error-container';
  const BTN = 'min-h-11 cursor-pointer rounded-sm border px-4 py-2 text-body font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-strong disabled:cursor-not-allowed disabled:border-outline-variant disabled:bg-outline-variant disabled:text-on-surface-variant';
  const B_PRIMARY = 'border-primary bg-primary text-on-primary-button enabled:hover:bg-primary/85 enabled:hover:shadow-level1 enabled:active:bg-primary/70';
  const B_TERTIARY = 'border-tertiary-container bg-tertiary-container text-on-tertiary-container enabled:hover:bg-tertiary-container/85 enabled:hover:shadow-level1 enabled:active:bg-tertiary-container/70';
  const B_ERROR = 'border-delete bg-delete text-on-delete enabled:hover:bg-delete/85 enabled:hover:shadow-level1 enabled:active:bg-delete/70';
  const B_EDIT = 'border-edit bg-edit text-on-edit enabled:hover:bg-edit/85 enabled:hover:shadow-level1 enabled:active:bg-edit/70';
  const B_LIGHT = 'border-outline-variant bg-secondary-container text-on-secondary-container enabled:hover:bg-secondary-container/70 enabled:hover:shadow-level1 enabled:active:bg-outline-variant';
  const B_START = 'border-start bg-start text-on-start enabled:hover:bg-start/85 enabled:hover:shadow-level1 enabled:active:bg-start/70';
  const PANEL_LIMIT = 30;  // сколько слов показывать в панели подборки
  // Собирает классы кнопки; ширина: 'w-full' по умолчанию, 'w-auto' для тегов, подсказок и кнопки в заголовке слова
  function btnCls(color, width) { return BTN + ' ' + (width || 'w-full') + ' ' + color; }
  const LEGEND_ITEM = 'legend-item inline-flex items-center gap-2';

  // Добавляет ведущий ноль к числу меньше десяти: 5 -> '05'.
  function padTwo(number) {
    return (number < 10 ? '0' : '') + number;
  }

  // Возвращает день в формате ГГГГ-ММ-ДД, местное время.
  function today() {
    const now = new Date();
    return now.getFullYear() + '-' + padTwo(now.getMonth() + 1) + '-' + padTwo(now.getDate());
  }

  // Переводит значение в число; если это не число — возвращает 0.
  function toNumberOrZero(value) {
    const number = Number(value);
    return Number.isNaN(number) ? 0 : number;
  }

  // Дополняет старые карточки новыми полями (спецификация 004), ничего не удаляя.
  function normalizeCard(card) {
    const box = Number(card.box);
    card.box = Number.isFinite(box) ? Math.max(0, Math.min(5, Math.floor(box))) : 0;
    if (typeof card.nextReview !== 'string' || !card.nextReview) card.nextReview = today();
    if (!Array.isArray(card.history)) card.history = [];
    card.known = toNumberOrZero(card.known);
    card.unknown = toNumberOrZero(card.unknown);
  }

  // Проверяет, что запись из хранилища похожа на карточку.
  function isSavedCard(card) {
    return card && typeof card === 'object' &&
      typeof card.word === 'string' && typeof card.translation === 'string';
  }

  // Даёт карточке новый id, если его нет или он повреждён.
  function ensureCardId(card, index) {
    if (typeof card.id !== 'string' || !card.id) {
      card.id = Date.now().toString(36) + index + Math.random().toString(36).slice(2, 6);
    }
  }

  // Читает сохранённые данные; при пустом или повреждённом хранилище возвращает пустые.
  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      if (saved && Array.isArray(saved.cards)) {
        const cards = saved.cards.filter(isSavedCard);
        const decks = normalizeDecks(saved.decks);
        cards.forEach(function (card, index) {
          ensureCardId(card, index);
          normalizeCard(card);
          // нет подборки или такой подборки нет — первая подборка (спецификация 006)
          if (!decks.some(function (deck) { return deck.id === card.deck; })) card.deck = decks[0].id;
        });
        return { cards: cards, step: toNumberOrZero(saved.step), decks: decks };
      }
    } catch (error) { /* пусто или повреждено */ }
    return { cards: [], step: 0, decks: normalizeDecks(null) };
  }

  // Всегда оставляет хотя бы одну подборку; повреждённые записи отбрасываются.
  function normalizeDecks(savedDecks) {
    const result = [];
    if (Array.isArray(savedDecks)) {
      savedDecks.forEach(function (deck) {
        if (deck && typeof deck.id === 'string' && deck.id && typeof deck.name === 'string' && deck.name.trim() &&
            !result.some(function (added) { return added.id === deck.id; })) {
          result.push({ id: deck.id, name: deck.name });
        }
      });
    }
    if (!result.length) result.push({ id: 'main', name: 'Основная' });
    return result;
  }

  // Возвращает активную подборку: сохранённую или первую.
  function activeDeck() {
    const found = data.decks.find(function (deck) { return deck.id === settings.activeDeck; });
    return found || data.decks[0];
  }

  // Возвращает карточки активной подборки: всё остальное работает только с ними.
  function deckCards() {
    const deckId = activeDeck().id;
    return data.cards.filter(function (card) { return card.deck === deckId; });
  }

  // Показывает название выбранной подборки (вместо списка сверху).
  function renderDeckName() {
    $('deck-ind-name').textContent = activeDeck().name;
    renderTopProgress();
  }

  // Сбрасывает поиск, форму изменения и подтверждение удаления при смене подборки.
  function resetDeckView() {
    practiceAll = false;
    resetSession();
    query = '';
    $('search').value = '';
    editingId = null;
    confirmId = null;
  }

  // Перерисовывает ту вкладку, которая сейчас открыта.
  function renderCurrentView() {
    if (!$('view-train').hidden) renderTrain();
    else if (!$('view-decks').hidden) renderDecks();
    else renderList();
  }

  // Делает подборку активной и обновляет экран.
  function setActiveDeck(id) {
    if (id === activeDeck().id) return;
    settings.activeDeck = id;
    settings.activeTag = null;
    saveSettings();
    resetDeckView();
    renderDeckName();
    renderCurrentView();
  }

  // Сохраняет карточки и подборки в localStorage.
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (error) { /* ignore */ }
    renderTopProgress();
  }

  // Считает карточки подборки: всего, выучено (уровень 4–5) и к повторению сегодня.
  function countProgress(deckId) {
    const todayDate = today();
    const counts = { total: 0, learned: 0, due: 0 };
    data.cards.forEach(function (card) {
      if (card.deck !== deckId) return;
      counts.total++;
      if (card.box >= 4) counts.learned++;
      if (card.nextReview <= todayDate) counts.due++;
    });
    return counts;
  }

  // Создаёт полоску прогресса с заполнением в процентах.
  function createProgressBar(learned, total) {
    const bar = document.createElement('div');
    bar.className = 'bar h-2 overflow-hidden rounded-full bg-primary/20';
    const fill = document.createElement('div');
    fill.className = 'bar-fill h-full bg-primary';
    fill.style.width = Math.round(learned / total * 100) + '%';
    bar.appendChild(fill);
    return bar;
  }

  // Показывает «Выучено X из N · На сегодня: K» и полоску; считается из карточек при каждом показе.
  function fillProgress(box, deckId) {
    box.textContent = '';
    const counts = countProgress(deckId);
    const text = document.createElement('p');
    text.className = SMALL + ' mb-2 wrap-anywhere';
    if (counts.total === 0) { text.textContent = 'Пока пусто'; box.appendChild(text); return; }
    text.textContent = 'Выучено ' + counts.learned + ' из ' + counts.total + ' (уровень 4–5) · На сегодня: ' + counts.due;
    box.appendChild(text);
    box.appendChild(createProgressBar(counts.learned, counts.total));
  }

  // Обновляет прогресс активной подборки наверху страницы.
  function renderTopProgress() {
    const box = $('deck-top-progress');
    if (box && data.decks.length) fillProgress(box, activeDeck().id);
  }

  // Читает настройки из localStorage; при ошибке возвращает настройки по умолчанию.
  function loadSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY));
      if (saved && typeof saved === 'object') {
        return {
          reverse: saved.reverse === true,
          activeTag: typeof saved.activeTag === 'string' ? saved.activeTag : null,
          lastLang: typeof saved.lastLang === 'string' ? saved.lastLang : '',
          activeDeck: typeof saved.activeDeck === 'string' ? saved.activeDeck : null
        };
      }
    } catch (error) { /* ignore */ }
    return { reverse: false, activeTag: null, lastLang: '', activeDeck: null };
  }

  // Сохраняет настройки в localStorage.
  function saveSettings() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (error) { /* ignore */ }
  }

  // Находит карточку по id; если такой нет — null.
  function findCard(id) {
    const found = data.cards.find(function (card) { return card.id === id; });
    return found || null;
  }

  // Приводит текст к виду для сравнения: без лишних пробелов, строчными буквами.
  function normalizeText(text) {
    return String(text || '').replace(/\s+/g, ' ').trim().toLowerCase();
  }

  // Проверяет, есть ли в активной подборке такое же слово (кроме карточки exceptId).
  function isDuplicate(word, exceptId) {
    const normalizedWord = normalizeText(word);
    return deckCards().some(function (card) {
      return card.id !== exceptId && normalizeText(card.word) === normalizedWord;
    });
  }

  // Возвращает подпись списка по коду; если кода нет — пустую строку.
  function labelOf(list, code) {
    const item = list.find(function (entry) { return entry[0] === code; });
    return item ? item[1] : '';
  }

  // Заполняет выпадающий список вариантами и выбирает значение.
  function makeSelect(select, list, value) {
    select.textContent = '';
    list.forEach(function (entry) {
      const option = document.createElement('option');
      option.value = entry[0];
      option.textContent = entry[1];
      select.appendChild(option);
    });
    select.value = value || '';
  }

  // Разбирает строку тегов через запятую: без повторов, до 5 тегов по 20 символов.
  function parseTags(text) {
    const result = [];
    String(text || '').split(',').forEach(function (part) {
      const tag = normalizeText(part).slice(0, 20).trim();
      if (tag && result.indexOf(tag) < 0 && result.length < 5) result.push(tag);
    });
    return result;
  }

  // Возвращает теги карточки; если их нет — пустой список.
  function tagsOf(card) { return Array.isArray(card.tags) ? card.tags : []; }

  // Собирает отсортированный список тегов активной подборки без повторов.
  function allTags() {
    const result = [];
    deckCards().forEach(function (card) {
      tagsOf(card).forEach(function (tag) { if (result.indexOf(tag) < 0) result.push(tag); });
    });
    return result.sort();
  }

  // Если выбранного тега больше нет — сбрасывает на «Все».
  function ensureTag() {
    if (settings.activeTag !== null && allTags().indexOf(settings.activeTag) < 0) {
      settings.activeTag = null;
      saveSettings();
    }
  }

  // Проверяет, подходит ли карточка под выбранный тег.
  function inScope(card) {
    return settings.activeTag === null || tagsOf(card).indexOf(settings.activeTag) >= 0;
  }

  // Выбирает тег (null — «Все») и перерисовывает открытую вкладку.
  function selectTag(tag) {
    settings.activeTag = tag;
    saveSettings();
    resetSession();
    if (!$('view-train').hidden) renderTrain(); else renderList();
  }

  // Создаёт кнопку одного тега (или «Все» при null).
  function createTagButton(tag) {
    const isActive = settings.activeTag === tag;
    const classes = btnCls(isActive ? B_PRIMARY : B_LIGHT, 'w-auto') + ' min-w-11 max-w-full wrap-anywhere';
    const tagButton = button(tag === null ? 'Все' : tag, classes, function () { selectTag(tag); });
    tagButton.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    return tagButton;
  }

  // Рисует панели тегов на вкладках «Тренировка» и «Слова».
  function renderTagBars() {
    ensureTag();
    const tags = allTags();
    ['tag-bar-train', 'tag-bar-deck'].forEach(function (barId) {
      const bar = $(barId);
      bar.textContent = '';
      bar.hidden = tags.length === 0;
      if (!tags.length) return;
      [null].concat(tags).forEach(function (tag) { bar.appendChild(createTagButton(tag)); });
    });
  }

  // ---------- озвучка ----------
  const NO_VOICE_TEXT = 'Нет голоса для этого языка или слова';

  // Запоминает сообщение озвучки и его исходное место: список очищается и уносит сообщение с собой.
  function rememberTtsHome() {
    if (ttsEl) return;
    ttsEl = $('tts-msg');
    ttsHome = ttsEl.parentNode;
    ttsNext = ttsEl.nextSibling;
  }

  // Ставит сообщение первым в карточку, где нажали «Слушать», или возвращает его на исходное место.
  function placeTtsMessage(message, host) {
    if (host && host.isConnected) {
      host.insertBefore(message, host.firstChild);
    } else if (!message.isConnected || (host && !host.isConnected)) {
      ttsHome.insertBefore(message, ttsNext && ttsNext.parentNode === ttsHome ? ttsNext : null);
    }
  }

  // Показывает сообщение озвучки над словом на 3 секунды.
  function ttsMessage(text, host) {
    rememberTtsHome();
    const message = ttsEl;
    placeTtsMessage(message, host);
    message.textContent = text;
    message.hidden = false;
    clearTimeout(ttsTimer);
    ttsTimer = setTimeout(function () { message.hidden = true; }, 3000);
  }

  // Возвращает код языка для озвучки (например 'en-US') по коду языка карточки.
  function speechLangTag(code) {
    let langTag = '';
    LANGS.forEach(function (lang) { if (lang[0] === code) langTag = lang[2]; });
    return langTag;
  }

  // Ищет голос для языка; без кода языка или без подходящего голоса возвращает null.
  function findVoice(voices, code) {
    let found = null;
    if (!code) return null;
    voices.forEach(function (voice) {
      if (!found && String(voice.lang).toLowerCase().indexOf(code) === 0) found = voice;
    });
    return found;
  }

  // Создаёт объект речи для слова и держит на него ссылку до конца речи.
  function createUtterance(card, langTag, voice, onStart, onUnavailable) {
    const utterance = new window.SpeechSynthesisUtterance(card.word);
    if (langTag) utterance.lang = langTag;
    if (voice) utterance.voice = voice;
    utterance.onstart = onStart;
    const release = function () {
      const position = liveUtterances.indexOf(utterance);
      if (position >= 0) liveUtterances.splice(position, 1);
    };
    utterance.onend = release;
    utterance.onerror = function (errorEvent) {
      release();
      const reason = errorEvent && errorEvent.error;
      if (reason === 'language-unavailable' || reason === 'voice-unavailable') onUnavailable();
    };
    // ссылки держим до конца речи, иначе браузер может «потерять» объект и больше не говорить
    liveUtterances.push(utterance);
    return utterance;
  }

  // Запускает речь через delay мс, если её не заменила более новая (token).
  function startSpeech(synth, utterance, delay, token, onFail) {
    setTimeout(function () {
      if (token !== speakToken) return;
      try {
        synth.resume();
        synth.speak(utterance);
      } catch (error) { onFail(); }
    }, delay);
  }

  // Произносит слово карточки; если голоса нет — показывает сообщение над словом.
  function speak(card, host) {
    const showNoVoice = function () { ttsMessage(NO_VOICE_TEXT, host); };
    const synth = window.speechSynthesis;
    if (!synth || typeof window.SpeechSynthesisUtterance !== 'function') { showNoVoice(); return; }
    try {
      const code = card.lang || '';
      const langTag = speechLangTag(code);
      const voices = synth.getVoices ? synth.getVoices() : [];
      const voice = findVoice(voices, code);
      if (code && voices.length && !voice) { showNoVoice(); return; }
      const token = ++speakToken;
      let started = false;
      const attempt = function (retryCount) {
        const utterance = createUtterance(card, langTag, voice, function () { started = true; }, showNoVoice);
        const busy = synth.speaking || synth.pending;
        if (busy || retryCount > 0) synth.cancel();
        // после cancel() Chrome нужна пауза, иначе следующая речь молча пропадает
        const delay = (busy || retryCount > 0) ? 150 : 0;
        startSpeech(synth, utterance, delay, token, showNoVoice);
        // речь не началась — пробуем заново (до 2 повторов), потом сообщаем
        setTimeout(function () {
          if (token !== speakToken || started) return;
          if (retryCount < 2) attempt(retryCount + 1); else showNoVoice();
        }, delay + 1000);
      };
      attempt(0);
    } catch (error) { showNoVoice(); }
  }

  // ---------- подсказки транскрипции ----------
  const ACCENTS = [['us', 'US'], ['uk', 'UK'], ['au', 'AU']];

  // Возвращает подпись акцента по коду.
  function accentLabel(code) { return labelOf(ACCENTS, code || ''); }

  // Собирает варианты транскрипции из записи словаря: один, если акценты совпадают, иначе три.
  function suggestVariants(entry) {
    const spellings = [entry[0], entry[1], entry[2] || entry[1]];
    const same = spellings[0] === spellings[1] && spellings[1] === spellings[2];
    const count = same ? 1 : 3;
    const variants = [];
    for (let index = 0; index < count; index++) {
      variants.push({
        transcription: spellings[index],
        accent: same ? '' : ACCENTS[index][0],
        label: same ? spellings[0] : ACCENTS[index][1] + ' ' + spellings[index]
      });
    }
    return variants;
  }

  // Кнопки с вариантами из dict.js; onPick(транскрипция, акцент).
  function fillSuggest(box, word, lang, onPick) {
    box.textContent = '';
    const entry = lang === 'en' && window.WC_DICT ? window.WC_DICT[normalizeText(word)] : null;
    if (!entry || !Array.isArray(entry)) { box.hidden = true; return; }
    suggestVariants(entry).forEach(function (variant) {
      box.appendChild(button(variant.label, btnCls(B_LIGHT, 'w-auto'), function () {
        onPick(variant.transcription, variant.accent);
      }));
    });
    box.hidden = false;
  }

  let addAccent = '';

  // Обновляет подсказки транскрипции в форме добавления слова.
  function refreshAddHelpers() {
    fillSuggest($('in-sugg'), $('in-word').value, $('in-lang').value, function (transcription, accent) {
      $('in-tr').value = transcription;
      addAccent = accent;
    });
  }

  // Проверяет, что символ — буква или цифра.
  function isLetterChar(char) { return !!char && /[\p{L}\p{N}]/u.test(char); }

  // Ищет слово целиком (не внутри другого слова) в тексте нижнего регистра; возвращает позицию или -1.
  function findWholeWord(lowerText, lowerWord) {
    let from = 0;
    while (true) {
      const position = lowerText.indexOf(lowerWord, from);
      if (position < 0) return -1;
      const before = lowerText.charAt(position - 1);
      const after = lowerText.charAt(position + lowerWord.length);
      if (!isLetterChar(before) && !isLetterChar(after)) return position;
      from = position + 1;
    }
  }

  // Пример с выделением слова жирным (без innerHTML).
  function fillExample(container, example, word) {
    container.textContent = '';
    const lower = example.toLowerCase();
    const lowerWord = String(word || '').trim().toLowerCase();
    const canSearch = lowerWord && lower.length === example.length;
    const position = canSearch ? findWholeWord(lower, lowerWord) : -1;
    if (position < 0) {
      container.appendChild(document.createTextNode(example));
      return;
    }
    const bold = document.createElement('b');
    bold.textContent = example.slice(position, position + lowerWord.length);
    container.appendChild(document.createTextNode(example.slice(0, position)));
    container.appendChild(bold);
    container.appendChild(document.createTextNode(example.slice(position + lowerWord.length)));
  }

  // ---------- вкладки ----------
  // Показывает нужный блок страницы, заголовок и подсветку вкладки.
  function paintTabs(name) {
    const isTrain = name === 'train';
    const isMap = name === 'map';
    $('view-train').hidden = !isTrain;
    $('view-deck').hidden = name !== 'deck';
    $('view-decks').hidden = !isMap;
    document.querySelector('.app').classList.toggle('wide', isMap);
    $('deck-indicator').hidden = isMap;
    $('app-title').textContent = isMap ? 'Подборки' : (isTrain ? 'Тренировка' : 'Карточки слов');
    $('tab-train').classList.toggle('active', isTrain);
    $('tab-deck').classList.toggle('active', name === 'deck');
    $('tab-map').classList.toggle('active', isMap);
  }

  // Закрывает открытые формы и прячет старые красные сообщения при переходе между вкладками.
  function resetTabState() {
    editingId = null;
    confirmId = null;
    deckEditId = null;
    deckConfirmId = null;
    $('form-error').hidden = true;
    $('deck-error').hidden = true;
  }

  // Переключает вкладку и рисует её содержимое.
  function showTab(name) {
    paintTabs(name);
    resetTabState();
    if (name === 'train') { current = null; renderTrain(); }
    else if (name === 'map') { renderDecks(); }
    else { renderList(); }
  }

  // ---------- подборки (спецификация 006) ----------
  let deckEditId = null;     // подборка, которую переименовывают
  let deckConfirmId = null;  // подборка, ожидающая подтверждения удаления

  // Выбирает форму слова по числу: 1 карточка, 2 карточки, 5 карточек.
  function plural(count, one, few, many) {
    const mod10 = count % 10;
    const mod100 = count % 100;
    if (mod10 === 1 && mod100 !== 11) return one;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
    return many;
  }

  // Считает карточки в подборке.
  function deckCount(id) {
    return data.cards.filter(function (card) { return card.deck === id; }).length;
  }

  // Возвращает текст ошибки названия или '' (name уже без пробелов по краям).
  function deckNameError(name, exceptId) {
    if (!name) return 'Введите название';
    if (name.length > 30) return 'Не больше 30 символов';
    const normalizedName = normalizeText(name);
    const isDuplicate = data.decks.some(function (deck) {
      return deck.id !== exceptId && normalizeText(deck.name) === normalizedName;
    });
    return isDuplicate ? 'Такая подборка уже есть' : '';
  }

  // Заполняет легенду: маркеры уровней 0–5 и подпись.
  function fillLegend(container, caption) {
    container.textContent = '';
    [0, 1, 2, 3, 4, 5].forEach(function (level) {
      const item = document.createElement('span');
      item.className = LEGEND_ITEM;
      item.appendChild(makeMarker(level, 22));
      item.appendChild(document.createTextNode(String(level)));
      container.appendChild(item);
    });
    const note = document.createElement('span');
    note.className = SMALL;
    note.textContent = caption;
    container.appendChild(note);
  }

  // Рисует легенду уровней заучивания: в разделе подборок и в «Карточках».
  function renderLegend() {
    fillLegend($('legend'), 'Показатели уровня заучивания слов');
    fillLegend($('legend-deck'), 'Показатели уровня заучивания слов');
  }

  let panelOpen = false;     // панель выбранной подборки открыта (только в памяти)

  // Проверяет, что в подборке есть карточки и все выучены (уровень 4–5).
  function isDeckDone(deckId, count) {
    return count > 0 && data.cards.every(function (card) { return card.deck !== deckId || card.box >= 4; });
  }

  // Собирает классы региона подборки на «Карте».
  function deckItemClasses(isActive, isDone) {
    return ITEM.replace('bg-surface-container', isDone ? 'bg-primary-container' : 'bg-surface-container hover:bg-surface-container-high') +
      ' region cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-strong' +
      (isDone ? ' region-done' : '') +
      (isActive ? ' region-active outline-2 outline-offset-2 outline-primary-strong' : '');
  }

  // Создаёт шапку региона: название, метка «Активная» и число карточек.
  function createDeckHead(deck, isActive, count) {
    const head = document.createElement('div');
    head.className = 'item-top flex flex-wrap items-center gap-2';
    const name = document.createElement('b');
    name.className = 'text-title font-bold wrap-anywhere';
    name.textContent = deck.name;
    head.appendChild(name);
    if (isActive) {
      const activeChip = document.createElement('span');
      activeChip.className = CHIP;
      activeChip.textContent = 'Активная';
      head.appendChild(activeChip);
    }
    const countChip = document.createElement('span');
    countChip.className = CHIP;
    countChip.textContent = count + ' ' + plural(count, 'карточка', 'карточки', 'карточек');
    head.appendChild(countChip);
    return head;
  }

  // Создаёт ряд маркеров слов подборки.
  function createDeckMarkers(deckId) {
    const markers = document.createElement('div');
    markers.className = 'markers mt-2 flex flex-wrap gap-2';
    data.cards.forEach(function (card) {
      if (card.deck === deckId) markers.appendChild(makeMarker(card.box, 18, card.word));
    });
    return markers;
  }

  // Создаёт один регион подборки на «Карте».
  function createDeckItem(deck, activeId) {
    const item = document.createElement('li');
    const isActive = deck.id === activeId;
    const count = deckCount(deck.id);
    const isDone = isDeckDone(deck.id, count);
    item.className = deckItemClasses(isActive, isDone);
    item.tabIndex = 0;
    item.setAttribute('role', 'button');
    item.setAttribute('aria-label', 'Подборка ' + deck.name);
    item.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    item.appendChild(createDeckHead(deck, isActive, count));
    const progress = document.createElement('div');
    progress.className = 'deck-progress my-2';
    fillProgress(progress, deck.id);
    item.appendChild(progress);
    if (isDone) {
      const doneLabel = document.createElement('div');
      doneLabel.className = 'done-label self-start rounded-full bg-primary px-4 py-1 text-label font-semibold text-on-primary';
      doneLabel.textContent = '✓ Всё выучено';
      item.appendChild(doneLabel);
    }
    const markers = createDeckMarkers(deck.id);
    if (markers.childNodes.length) item.appendChild(markers);
    item.addEventListener('click', function () { selectRegion(deck.id); });
    item.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectRegion(deck.id); }
    });
    return item;
  }

  // Рисует «Карту»: регионы всех подборок и панель выбранной.
  function renderDecks() {
    const list = $('deck-list');
    list.textContent = '';
    const activeId = activeDeck().id;
    data.decks.forEach(function (deck) { list.appendChild(createDeckItem(deck, activeId)); });
    renderPanel();
  }

  // Нажатие на регион: подборка становится активной, открывается панель; тренировка не начинается.
  function selectRegion(id) {
    deckEditId = null;
    deckConfirmId = null;
    setActiveDeck(id);
    panelOpen = true;
    renderDecks();
  }

  // Закрывает панель подборки.
  function closePanel() {
    panelOpen = false;
    deckEditId = null;
    deckConfirmId = null;
    renderDecks();
  }

  // Создаёт шапку панели с названием и кнопкой ✕.
  function createPanelHead(deck) {
    const title = document.createElement('h2');
    title.className = 'panel-title min-w-0 flex-1 self-center text-title font-semibold';
    title.textContent = deck.name;
    const close = button('✕', 'panel-close min-h-11 min-w-11 flex-none cursor-pointer rounded-full text-title text-on-surface hover:bg-surface-container-high focus-visible:outline-2 focus-visible:outline-primary-strong', closePanel);
    close.setAttribute('aria-label', 'Закрыть');
    close.title = 'Закрыть';
    const head = document.createElement('div');
    // шапка с ✕ закреплена: остаётся на месте при прокрутке панели
    head.className = 'panel-head sticky -top-4 z-1 -mx-4 -mt-4 mb-2 flex items-start gap-2 bg-surface-container px-4 pt-4 pb-2';
    head.appendChild(title);
    head.appendChild(close);
    return head;
  }

  // Создаёт список слов подборки (не больше PANEL_LIMIT).
  function createPanelWords(deckId) {
    const words = document.createElement('ul');
    words.className = 'panel-words my-2 mb-4 grid grid-cols-2 gap-2 max-md:[@media(max-height:500px)]:order-1';
    data.cards.filter(function (card) { return card.deck === deckId; }).slice(0, PANEL_LIMIT).forEach(function (card) {
      const item = document.createElement('li');
      item.className = 'flex min-w-0 items-center gap-2';
      item.appendChild(makeMarker(card.box, 24, card.word));
      const word = document.createElement('b');
      word.className = 'min-w-0';
      word.textContent = card.word;
      item.appendChild(word);
      words.appendChild(item);
    });
    return words;
  }

  // Создаёт строку «и ещё N слов» для слов, не поместившихся в панель.
  function createPanelMore(rest) {
    const more = document.createElement('p');
    more.className = 'panel-more mb-4 max-md:[@media(max-height:500px)]:order-2 ' + SMALL;
    more.textContent = 'и ещё ' + rest + ' ' + plural(rest, 'слово', 'слова', 'слов');
    return more;
  }

  // Сохраняет новое название подборки; при ошибке показывает её под полем.
  function saveDeckName(deck, input, errorBox) {
    const name = input.value.trim();
    const message = deckNameError(name, deck.id);
    if (message) { errorBox.textContent = message; errorBox.hidden = false; return; }
    // пока форма была открыта, данные могла обновить другая вкладка — берём свежую запись
    data.decks.filter(function (item) { return item.id === deck.id; })[0].name = name;
    deckEditId = null;
    save();
    renderDeckName();
    renderDecks();
  }

  // Добавляет в блок действий форму переименования подборки.
  function fillRenameActions(box, deck) {
    const input = document.createElement('input');
    input.className = FIELD;
    input.value = deck.name;
    const errorBox = document.createElement('p');
    errorBox.className = ERR;
    errorBox.hidden = true;
    const submit = function () { saveDeckName(deck, input, errorBox); };
    input.addEventListener('keydown', function (event) { if (event.key === 'Enter') submit(); });
    const row = document.createElement('div');
    row.className = ROW;
    row.appendChild(button('Сохранить', btnCls(B_PRIMARY), submit));
    row.appendChild(button('Отмена', btnCls(B_LIGHT), function () { deckEditId = null; renderDecks(); }));
    box.appendChild(input);
    addLabel(input, 'edit-deck-name', 'Название подборки');
    box.appendChild(errorBox);
    box.appendChild(row);
  }

  // Добавляет в блок действий вопрос об удалении подборки.
  function fillConfirmActions(box, deck, count) {
    const question = document.createElement('p');
    question.className = 'deck-q m-0 font-semibold wrap-anywhere';
    question.textContent = 'Удалить подборку и ' + count + ' ' + plural(count, 'карточку', 'карточки', 'карточек') + '?';
    const row = document.createElement('div');
    row.className = ROW;
    row.appendChild(button('Да, удалить', btnCls(B_ERROR), function () { deleteDeck(deck.id); }));
    row.appendChild(button('Отмена', btnCls(B_LIGHT), function () { deckConfirmId = null; renderDecks(); }));
    box.appendChild(question);
    box.appendChild(row);
  }

  // Добавляет в блок действий обычные кнопки панели.
  function fillDefaultActions(box, deck) {
    // низкий экран (телефон боком): кнопки в два ряда
    box.className += ' max-md:[@media(max-height:500px)]:grid max-md:[@media(max-height:500px)]:grid-cols-2';
    box.appendChild(button('Добавить слово', btnCls(B_TERTIARY), function () {
      showTab('deck');
      $('in-word').focus();
    }));
    box.appendChild(button('Начать тренировку', btnCls(B_START), function () { showTab('train'); }));
    box.appendChild(button('Редактировать подборку', btnCls(B_EDIT), function () {
      deckEditId = deck.id;
      deckConfirmId = null;
      renderDecks();
    }));
    if (data.decks.length > 1) {
      box.appendChild(button('Удалить', btnCls(B_ERROR), function () {
        deckConfirmId = deck.id;
        deckEditId = null;
        renderDecks();
      }));
    } else {
      const lastNote = document.createElement('p');
      lastNote.className = SMALL;
      lastNote.textContent = 'Нужна хотя бы одна подборка';
      box.appendChild(lastNote);
    }
  }

  // Создаёт блок действий панели: переименование, удаление или обычные кнопки.
  function createPanelActions(deck, count) {
    const box = document.createElement('div');
    box.className = 'panel-actions flex flex-col gap-2';
    if (deckEditId === deck.id) fillRenameActions(box, deck);
    else if (deckConfirmId === deck.id) fillConfirmActions(box, deck, count);
    else fillDefaultActions(box, deck);
    return box;
  }

  // Панель выбранной подборки: справа на десктопе, снизу на телефоне.
  function renderPanel() {
    const panel = $('deck-panel');
    panel.textContent = '';
    $('view-decks').classList.toggle('panel-open', panelOpen);
    panel.hidden = !panelOpen;
    if (!panelOpen) return;
    const deck = activeDeck();
    const count = deckCount(deck.id);
    panel.appendChild(createPanelHead(deck));
    const progress = document.createElement('div');
    progress.className = 'deck-progress my-2';
    fillProgress(progress, deck.id);
    panel.appendChild(progress);
    const words = createPanelWords(deck.id);
    if (words.childNodes.length) panel.appendChild(words);
    const rest = count - PANEL_LIMIT;
    if (rest > 0) panel.appendChild(createPanelMore(rest));
    panel.appendChild(createPanelActions(deck, count));
  }

  // Удаляет подборку вместе с её карточками (последнюю подборку удалить нельзя).
  function deleteDeck(id) {
    if (data.decks.length < 2) return;
    data.decks = data.decks.filter(function (deck) { return deck.id !== id; });
    data.cards = data.cards.filter(function (card) { return card.deck !== id; });
    if (settings.activeDeck === id) { settings.activeDeck = data.decks[0].id; saveSettings(); }
    deckConfirmId = null;
    deckEditId = null;
    panelOpen = false;
    resetSession();
    save();
    renderDeckName();
    renderDecks();
  }

  // Создаёт уникальный id новой подборки.
  function makeDeckId() {
    return 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  // Создаёт подборку из формы; при ошибке названия показывает её.
  function createDeck(submitEvent) {
    submitEvent.preventDefault();
    const name = $('deck-in').value.trim();
    const message = deckNameError(name, null);
    const errorBox = $('deck-error');
    if (message) { errorBox.textContent = message; errorBox.hidden = false; return; }
    errorBox.hidden = true;
    data.decks.push({ id: makeDeckId(), name: name });
    $('deck-in').value = '';
    save();
    renderDeckName();
    renderDecks();
  }

  // ---------- тренировка ----------
  const INTERVALS = [0, 1, 3, 7, 14, 30];  // дней до повторения по уровням
  const MINI_SIZE = 20;  // сторона маркера на мини-карте, px
  const MINI_GAP = 8;    // промежуток между маркерами на мини-карте, px
  let sessionQueue = null;   // очередь сессии: id карточек (только в памяти); null — собрать заново
  let failedIds = {};        // id карточек, на которые в этой сессии уже ответили «Не знаю»
  let practiceAll = false;   // «Тренировать всё равно»
  let repeatMode = false;    // «Повтор сложных»: уровни и даты не меняются
  let stats = { total: 0, known: 0, unknown: 0, first: {}, firstOk: 0 };  // счётчики для итога (только в памяти)

  // Возвращает дату через указанное число дней в формате ГГГГ-ММ-ДД.
  function addDays(days) {
    const now = new Date();
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
    return date.getFullYear() + '-' + padTwo(date.getMonth() + 1) + '-' + padTwo(date.getDate());
  }

  // Сравнивает карточки: раньше дата — раньше показ, при равенстве — меньший уровень.
  function compareByReview(first, second) {
    if (first.nextReview !== second.nextReview) return first.nextReview < second.nextReview ? -1 : 1;
    return first.box - second.box;
  }

  // Собирает очередь: нужные на сегодня (или все, если «Тренировать всё равно»).
  function dueCards() {
    const day = today();
    return deckCards()
      .filter(function (card) { return inScope(card) && (practiceAll || card.nextReview <= day); })
      .sort(compareByReview);
  }

  // Создаёт пустые счётчики итога на указанное число карточек.
  function newStats(total) {
    return { total: total, known: 0, unknown: 0, first: {}, firstOk: 0 };
  }

  // Считает слова подборки на низких (до 3) и высоких (4–5) уровнях.
  function countLevels() {
    let low = 0;
    let high = 0;
    deckCards().forEach(function (card) {
      if (card.box >= 4) high += 1; else low += 1;
    });
    return { low: low, high: high };
  }

  // Заполняет список сложных слов итога.
  function fillHardList(list, hardCards) {
    list.textContent = '';
    hardCards.forEach(function (card) {
      const item = document.createElement('li');
      item.className = 'py-1 wrap-anywhere';
      const word = document.createElement('b');
      word.textContent = card.word;
      item.appendChild(word);
      item.appendChild(document.createTextNode(' — ' + card.translation));
      list.appendChild(item);
    });
  }

  // Возвращает процент слов, угаданных с первого раза (0, если слов нет).
  function firstTryPercent() {
    return stats.total ? Math.round(stats.firstOk * 100 / stats.total) : 0;
  }

  // Показывает итог сессии: числа, прогресс подборки и сложные слова.
  function renderSummary() {
    $('sum-total').textContent = stats.total;
    $('sum-answers').textContent = (stats.known + stats.unknown) + ' (Знаю ' + stats.known + ', Не знаю ' + stats.unknown + ')';
    $('sum-deck-name').textContent = activeDeck().name;
    fillProgress($('sum-deck-progress'), activeDeck().id);
    const levels = countLevels();
    $('sum-lo').textContent = levels.low + ' ' + plural(levels.low, 'слово', 'слова', 'слов');
    $('sum-hi').textContent = levels.high + ' ' + plural(levels.high, 'слово', 'слова', 'слов');
    $('sum-first').textContent = stats.firstOk + ' из ' + stats.total + ' (' + firstTryPercent() + '%)';
    const hardCards = Object.keys(failedIds).map(function (id) { return findCard(id); }).filter(Boolean);
    $('sum-hardcount').textContent = hardCards.length;
    fillHardList($('sum-hard'), hardCards);
    $('sum-hard-box').hidden = hardCards.length === 0;
    $('btn-repeat').hidden = hardCards.length === 0;
  }

  // Начинает отдельную сессию только из сложных слов прошлой сессии.
  function startRepeat() {
    const ids = Object.keys(failedIds).filter(function (id) { return Boolean(findCard(id)); });
    if (!ids.length) return;
    repeatMode = true;
    sessionQueue = ids;
    failedIds = {};
    stats = newStats(ids.length);
    current = null;
    flipped = false;
    renderTrain();
  }

  // Сбрасывает сессию: очередь, счётчики и сложные слова.
  function resetSession() {
    repeatMode = false;
    sessionQueue = null;
    stats = newStats(0);
    failedIds = {};
    current = null;
    flipped = false;
  }

  // мини-карта выбранной подборки: один ряд маркеров, текущее слово — в кольце
  let miniCur = null;   // для перерисовки при смене ширины
  let miniWidth = 0;

  // Переводит значение вида «16px» в число; если не число — 0.
  function pxToNumber(value) {
    const number = Number(String(value).replace('px', ''));
    return Number.isNaN(number) ? 0 : number;
  }

  // Возвращает ширину блока без внутренних отступов.
  function innerWidthOf(box) {
    const style = getComputedStyle(box);
    return box.clientWidth - pxToNumber(style.paddingLeft) - pxToNumber(style.paddingRight);
  }

  // Добавляет в блок подпись «ещё N» (справа) и возвращает её.
  function appendMoreLabel(box, total) {
    const more = document.createElement('span');
    more.className = 'mini-more ml-auto flex-none whitespace-nowrap text-label leading-5 text-on-surface-variant';
    more.textContent = 'ещё ' + total;
    box.appendChild(more);
    return more;
  }

  // Считает, сколько маркеров помещается в свободную ширину (не меньше одного).
  function markersFit(freeWidth) {
    return Math.max(1, Math.floor(freeWidth / (MINI_SIZE + MINI_GAP)));
  }

  // Находит, с какого слова показывать ряд, чтобы текущее слово было видно.
  function firstVisibleIndex(cards, currentId, fit) {
    const index = cards.findIndex(function (card) { return card.id === currentId; });
    if (index < 0) return 0;
    return Math.max(0, Math.min(index - index % fit, cards.length - fit));
  }

  // Рисует маркеры карточек в ряд; текущую выделяет кольцом.
  function appendMiniMarkers(box, cards, currentId, more) {
    cards.forEach(function (card) {
      const marker = makeMarker(card.box, MINI_SIZE);
      if (card.id === currentId) marker.classList.add('marker-current', 'rounded-full', 'ring-2', 'ring-primary-strong', 'ring-offset-2', 'ring-offset-surface-container');
      box.insertBefore(marker, more);
    });
  }

  // Рисует мини-карту подборки; currentId — карточка в кольце.
  function renderMiniMap(currentId) {
    const box = $('mini-map');
    box.textContent = '';
    miniCur = currentId;
    const cards = deckCards();
    box.hidden = !cards.length;
    if (!cards.length) return;
    miniWidth = box.clientWidth;
    const inner = innerWidthOf(box);
    let fit = markersFit(inner + MINI_GAP);
    let more = null;
    if (cards.length > fit) {
      // не все слова помещаются: оставляем место под подпись «ещё N»
      more = appendMoreLabel(box, cards.length);
      fit = markersFit(inner - more.offsetWidth);
      more.textContent = 'ещё ' + (cards.length - fit);
    }
    // ряд листается порциями так, чтобы текущее слово было видно
    const start = firstVisibleIndex(cards, currentId, fit);
    appendMiniMarkers(box, cards.slice(start, start + fit), currentId, more);
  }

  // Прячет все блоки тренировки (в подборке нет слов).
  function hideTrainBlocks() {
    $('mini-map').hidden = true;
    $('train-box').hidden = true;
    $('train-done').hidden = true;
    $('train-summary').hidden = true;
  }

  // Собирает очередь новой сессии, если её ещё нет.
  function ensureSession() {
    if (sessionQueue) return;
    sessionQueue = dueCards().map(function (card) { return card.id; });
    failedIds = {};
    stats = newStats(sessionQueue.length);
  }

  // Убирает из очереди удалённые и выпавшие из выбранной области карточки.
  function pruneQueue() {
    const dropped = {};
    sessionQueue = sessionQueue.filter(function (id) {
      const card = findCard(id);
      const keep = Boolean(card) && card.deck === activeDeck().id && inScope(card);
      if (!keep && !stats.first.hasOwnProperty(id)) dropped[id] = true;
      return keep;
    });
    // ещё не отвеченные убранные карточки не считаем в итоге
    stats.total -= Object.keys(dropped).length;
  }

  // Завершает сессию: показывает итог или сбрасывает пустую очередь.
  function finishSession(hasSummary) {
    current = null;
    flipped = false;
    practiceAll = false;   // «Тренировать всё равно» действует только до конца этой тренировки
    if (hasSummary) {
      renderSummary();   // сессия остаётся «пустой» в памяти до нажатия «Новая сессия»
    } else {
      sessionQueue = null;
    }
  }

  // Показывает лицевую или обратную сторону карточки: подпись и текст.
  function renderCardFace(card) {
    const front = settings.reverse ? card.translation : card.word;
    const back = settings.reverse ? card.word : card.translation;
    const frontLabel = settings.reverse ? 'Перевод' : 'Слово';
    const backLabel = settings.reverse ? 'Слово' : 'Перевод';
    $('card').classList.toggle('back', flipped);
    $('card-label').textContent = flipped ? backLabel : frontLabel;
    $('card-text').textContent = flipped ? back : front;
  }

  // Показывает пример к слову, только если видно само слово.
  function renderCardExample(card, wordVisible) {
    const example = card.example || '';
    const show = wordVisible && example !== '';
    $('card-ex-box').hidden = !show;
    if (show) fillExample($('card-ex'), example, card.word);
  }

  // Показывает транскрипцию, часть речи и маркер уровня (только рядом со словом).
  function renderCardMeta(card, wordVisible) {
    const transcription = card.transcription || '';
    const pos = card.pos ? labelOf(POS, card.pos) : '';
    $('card-tr').textContent = wordVisible ? (card.accent ? accentLabel(card.accent) + ' ' : '') + transcription : '';
    $('card-pos').textContent = wordVisible ? pos : '';
    $('card-tr').hidden = !(wordVisible && transcription);
    $('card-pos').hidden = !(wordVisible && pos);
    const marker = $('card-marker');
    marker.textContent = '';
    marker.appendChild(makeMarker(card.box, 32));
    marker.hidden = !wordVisible;
    $('card-meta').hidden = !wordVisible;
  }

  // Показывает заметку к слову и кнопку озвучки (только рядом со словом).
  function renderCardNote(card, wordVisible) {
    const note = card.note || '';
    $('card-note-box').hidden = !(wordVisible && note);
    $('card-note').textContent = wordVisible ? note : '';
    $('btn-speak').hidden = !wordVisible;
  }

  // Показывает текущую карточку тренировки и нужные кнопки.
  function showCard(card) {
    if (current !== card.id) flipped = false;
    current = card.id;
    // слово видно: на лицевой стороне обычного режима и на обороте перевёрнутого
    const wordVisible = settings.reverse ? flipped : !flipped;
    renderCardFace(card);
    renderCardExample(card, wordVisible);
    renderCardMeta(card, wordVisible);
    renderCardNote(card, wordVisible);
    $('btn-show').hidden = flipped;
    $('answer-btns').hidden = !flipped;
  }

  // Перерисовывает вкладку «Тренировка»: карточку, итог или пустое состояние.
  function renderTrain() {
    if (animating) return;
    $('btn-dir').textContent = settings.reverse ? 'Перевод → слово' : 'Слово → перевод';
    renderTagBars();
    const empty = deckCards().length === 0;
    $('train-empty').hidden = !empty;
    if (empty) {
      $('repeat-label').hidden = true;
      hideTrainBlocks();
      return;
    }
    ensureSession();
    pruneQueue();
    // из повтора убрали все слова, ни на одно не ответив: выключаем повтор и собираем обычную тренировку
    if (repeatMode && !sessionQueue.length && !stats.total) {
      resetSession();
      ensureSession();
    }
    $('repeat-label').hidden = !repeatMode;
    const card = sessionQueue.length ? findCard(sessionQueue[0]) : null;
    const done = !card;
    const hasSummary = done && stats.total > 0;
    $('train-done').hidden = !done || hasSummary;
    $('train-summary').hidden = !hasSummary;
    $('train-box').hidden = done;
    renderMiniMap(card ? card.id : null);
    if (done) {
      finishSession(hasSummary);
      return;
    }
    showCard(card);
  }

  // Переворачивает текущую карточку.
  function flip() {
    if (!current || animating) return;
    flipped = !flipped;
    renderTrain();
  }

  // Запоминает ответ в счётчиках итога (первый ответ по карточке считается отдельно).
  function recordAnswer(card, known) {
    if (!stats.first.hasOwnProperty(card.id)) {
      stats.first[card.id] = known;
      if (known) stats.firstOk += 1;
    }
    if (known) stats.known += 1; else stats.unknown += 1;
  }

  // Возвращает карточку в очередь примерно через 3 карточки (если очередь короче — в конец).
  function requeueCard(card) {
    sessionQueue.splice(Math.min(3, sessionQueue.length), 0, card.id);
  }

  // Ответ в режиме повтора: уровни, даты и счётчики не трогаем.
  function applyRepeatAnswer(card, known) {
    if (known) return;
    failedIds[card.id] = true;
    requeueCard(card);
  }

  // Ответ «Знаю»: поднимает уровень; на повторе в той же сессии — уровень 1 и «завтра».
  function applyKnownAnswer(card) {
    card.box = failedIds[card.id] ? 1 : Math.min(toNumberOrZero(card.box) + 1, 5);
    card.nextReview = addDays(INTERVALS[card.box]);
    card.known = toNumberOrZero(card.known) + 1;
  }

  // Ответ «Не знаю»: уровень 0, повтор сегодня, карточка вернётся в очередь.
  function applyUnknownAnswer(card) {
    card.box = 0;
    card.nextReview = today();
    card.unknown = toNumberOrZero(card.unknown) + 1;
    failedIds[card.id] = true;
    requeueCard(card);
  }

  // Дописывает ответ в историю карточки (не больше 50 записей).
  function addHistory(card, known) {
    const entry = { d: today(), ok: known };
    if (repeatMode) entry.r = true;
    card.history.push(entry);
    if (card.history.length > 50) card.history = card.history.slice(-50);
  }

  // Переходит к следующей карточке.
  function goToNextCard() {
    flipped = false;
    current = null;
    renderTrain();
  }

  // Показывает на маркере анимацию смены уровня, затем переходит к следующей карточке.
  function playLevelAnimation(oldBox, newBox) {
    animating = true;
    const marker = $('card-marker');
    marker.textContent = '';
    const bigMarker = makeMarker(oldBox, 32);
    marker.appendChild(bigMarker);
    marker.hidden = false;
    animateMarker(bigMarker, oldBox, newBox);
    setTimeout(function () {
      animating = false;
      goToNextCard();
    }, 1000);
  }

  // Принимает ответ «Знаю» или «Не знаю» на текущую карточку.
  function answer(known) {
    const card = findCard(current);
    if (!card || !flipped || animating) return;
    const oldBox = toNumberOrZero(card.box);
    sessionQueue.shift();
    recordAnswer(card, known);
    if (repeatMode) {
      applyRepeatAnswer(card, known);
    } else if (known) {
      applyKnownAnswer(card);
    } else {
      applyUnknownAnswer(card);
    }
    addHistory(card, known);
    save();
    renderMiniMap(card.id);
    const newBox = toNumberOrZero(card.box);
    if (newBox !== oldBox && !reducedMotion()) {
      playLevelAnimation(oldBox, newBox);
      return;
    }
    goToNextCard();
  }

  // Меняет направление карточки: слово → перевод или наоборот.
  function toggleDirection() {
    settings.reverse = !settings.reverse;
    saveSettings();
    flipped = false;
    renderTrain();
  }

  // ---------- подборка ----------
  // Добавляет скрытую подпись label перед полем; поле уже должно стоять внутри своего блока.
  function addLabel(field, id, text) {
    const label = document.createElement('label');
    field.id = id;
    label.htmlFor = id;
    label.className = 'sr-only';
    label.textContent = text;
    field.parentNode.insertBefore(label, field);
  }

  // Проверяет, подходит ли карточка под поисковый запрос (пустой запрос подходит всем).
  function matches(card, searchText) {
    if (!searchText) return true;
    const haystack = card.word + '\n' + card.translation + '\n' + (card.example || '') + '\n' +
      (card.note || '') + '\n' + tagsOf(card).join('\n');
    return haystack.toLowerCase().includes(searchText);
  }

  // Показывает сообщение об ошибке под формой.
  function showFormError(errorBox, message) {
    errorBox.textContent = message;
    errorBox.hidden = false;
  }

  // Создаёт текстовое поле с ограничением длины, значением и подсказкой.
  function createTextField(maxLength, value, placeholder) {
    const field = document.createElement('input');
    field.className = FIELD;
    field.maxLength = maxLength;
    field.value = value;
    if (placeholder) field.placeholder = placeholder;
    return field;
  }

  // Создаёт выпадающий список из LANGS или POS с выбранным значением.
  function createSelectField(list, value) {
    const select = document.createElement('select');
    select.className = FIELD;
    makeSelect(select, list, value);
    return select;
  }

  // Создаёт поле заметки.
  function createNoteField(value) {
    const note = document.createElement('textarea');
    note.className = AREA;
    note.maxLength = 1000;
    note.rows = 2;
    note.value = value;
    note.placeholder = 'Моя заметка (необязательно)';
    return note;
  }

  // Создаёт все поля формы изменения карточки.
  function createEditFields(card) {
    return {
      word: Object.assign(createTextField(100, card.word), { className: FIELD + ' f-word' }),
      translation: createTextField(200, card.translation),
      example: createTextField(300, card.example || '', 'Пример (необязательно)'),
      lang: createSelectField(LANGS, card.lang),
      transcription: createTextField(100, card.transcription || '', 'Транскрипция'),
      pos: createSelectField(POS, card.pos),
      note: createNoteField(card.note || ''),
      tags: createTextField(200, tagsOf(card).join(', '), 'Тематики через запятую (необязательно)'),
      accent: card.accent || ''
    };
  }

  // Записывает значения из формы в карточку и сохраняет.
  function applyEditFields(card, fields) {
    card.word = fields.word.value.trim();
    card.translation = fields.translation.value.trim();
    card.example = fields.example.value.trim();
    card.lang = fields.lang.value;
    card.transcription = fields.transcription.value.trim();
    card.accent = card.transcription ? fields.accent : '';
    card.pos = fields.pos.value;
    card.note = fields.note.value.trim();
    card.tags = parseTags(fields.tags.value);
    save();
  }

  // Проверяет форму изменения и сохраняет карточку; при ошибке показывает сообщение.
  function saveEditedCard(cardId, fields, errorBox) {
    const word = fields.word.value.trim();
    const translation = fields.translation.value.trim();
    if (!word || !translation) {
      showFormError(errorBox, 'Заполните слово и перевод');
      return;
    }
    if (isDuplicate(word, cardId)) {
      showFormError(errorBox, 'Такая карточка уже есть');
      return;
    }
    // пока форма была открыта, данные могла обновить другая вкладка — берём свежую запись
    applyEditFields(findCard(cardId), fields);
    editingId = null;
    renderList();
  }

  // Закрывает форму изменения без сохранения.
  function cancelEdit() {
    editingId = null;
    renderList();
  }

  // Создаёт ряд кнопок формы изменения.
  function createEditActions(cardId, fields, errorBox) {
    const row = document.createElement('div');
    row.className = ROW;
    row.appendChild(button('Сохранить', btnCls(B_PRIMARY), function () {
      saveEditedCard(cardId, fields, errorBox);
    }));
    row.appendChild(button('Отмена', btnCls(B_LIGHT), cancelEdit));
    return row;
  }

  // Создаёт блок подсказок транскрипции и подключает его к полям слова и языка.
  function createEditSuggest(fields) {
    const suggest = document.createElement('div');
    suggest.className = 'sugg flex flex-wrap gap-2';
    const refresh = function () {
      fillSuggest(suggest, fields.word.value, fields.lang.value, function (transcription, accent) {
        fields.transcription.value = transcription;
        fields.accent = accent;
      });
    };
    fields.word.addEventListener('input', refresh);
    fields.lang.addEventListener('change', refresh);
    fields.transcription.addEventListener('input', function () { fields.accent = ''; });
    refresh();
    return suggest;
  }

  // Создаёт блок с контейнером и дочерними элементами.
  function createBlock(className, children) {
    const block = document.createElement('div');
    block.className = className;
    children.forEach(function (child) { block.appendChild(child); });
    return block;
  }

  // Расставляет поля формы изменения по рядам.
  function layoutEditFields(item, fields, suggest, errorBox, actions) {
    const transcriptionColumn = createBlock('f-tr flex min-w-0 flex-col gap-2', [fields.transcription, suggest]);
    const topRow = createBlock('frow top flex flex-col gap-2',
      [fields.word, fields.lang, transcriptionColumn, fields.pos]);
    const rightColumn = createBlock('fcol flex flex-col gap-2', [fields.example, fields.note]);
    const middleRow = createBlock('frow mid flex flex-col gap-2', [fields.translation, rightColumn]);
    [topRow, middleRow, fields.tags, errorBox, actions].forEach(function (part) { item.appendChild(part); });
  }

  // Подписывает все поля формы изменения.
  function labelEditFields(fields) {
    addLabel(fields.word, 'edit-word', 'Слово');
    addLabel(fields.lang, 'edit-lang', 'Язык слова');
    addLabel(fields.transcription, 'edit-tr', 'Транскрипция');
    addLabel(fields.pos, 'edit-pos', 'Часть речи');
    addLabel(fields.translation, 'edit-trans', 'Перевод');
    addLabel(fields.example, 'edit-example', 'Пример');
    addLabel(fields.note, 'edit-note', 'Моя заметка');
    addLabel(fields.tags, 'edit-tags', 'Теги');
  }

  // Заполняет элемент списка формой изменения карточки.
  function fillEditItem(item, card) {
    const fields = createEditFields(card);
    const errorBox = document.createElement('p');
    errorBox.className = ERR;
    errorBox.hidden = true;
    const actions = createEditActions(card.id, fields, errorBox);
    const suggest = createEditSuggest(fields);
    layoutEditFields(item, fields, suggest, errorBox, actions);
    labelEditFields(fields);
  }

  // Создаёт span с текстом и классами.
  function createSpan(className, text) {
    const span = document.createElement('span');
    span.className = className;
    span.textContent = text;
    return span;
  }

  // Создаёт заголовок слова: маркер, слово, язык, транскрипция, часть речи, кнопка озвучки.
  function createWordHead(card, item) {
    const word = document.createElement('b');
    word.className = 'text-title font-bold wrap-anywhere';
    word.textContent = card.word;
    const head = document.createElement('div');
    head.className = 'item-top flex flex-wrap items-center gap-2';
    head.appendChild(makeMarker(card.box, 28));
    head.appendChild(word);
    const langLabel = card.lang ? labelOf(LANGS, card.lang) : '';
    if (langLabel) head.appendChild(createSpan(CHIP, langLabel));
    if (card.transcription) {
      const transcription = (card.accent ? accentLabel(card.accent) + ' ' : '') + card.transcription;
      head.appendChild(createSpan('item-tr text-on-surface-variant wrap-anywhere', transcription));
    }
    const posLabel = card.pos ? labelOf(POS, card.pos) : '';
    if (posLabel) head.appendChild(createSpan(CHIP, posLabel));
    head.appendChild(button('🔊 Слушать', btnCls(B_LIGHT, 'w-auto') + ' ml-auto', function () { speak(card, item); }));
    return head;
  }

  // Создаёт правый столбец: пример и заметка (может остаться пустым).
  function createExtraColumn(card) {
    const right = document.createElement('div');
    right.className = 'item-right flex flex-col gap-2';
    if (card.example) {
      const example = createSpan('item-ex block border-l-4 border-primary pl-2 text-label text-on-surface-variant wrap-anywhere [&_b]:text-on-surface', '');
      fillExample(example, card.example, card.word);
      right.appendChild(example);
    }
    if (card.note) {
      right.appendChild(createSpan('item-note block border-l-4 border-outline pl-2 text-label whitespace-pre-wrap text-on-surface-variant wrap-anywhere', 'Заметка: ' + card.note));
    }
    return right;
  }

  // Создаёт средний блок: перевод, пример и заметка.
  function createWordMiddle(card) {
    const middle = document.createElement('div');
    middle.className = 'item-mid grid grid-cols-1 items-start gap-4 sm:grid-cols-2 md:grid-cols-1';
    middle.appendChild(createSpan('item-tl wrap-anywhere', card.translation));
    const right = createExtraColumn(card);
    if (right.childNodes.length) middle.appendChild(right);
    return middle;
  }

  // Создаёт ряд тегов карточки.
  function createTagList(card) {
    const tagList = document.createElement('div');
    tagList.className = 'item-tags flex flex-wrap gap-2';
    tagsOf(card).forEach(function (tag) { tagList.appendChild(createSpan(CHIP, tag)); });
    return tagList;
  }

  // Удаляет карточку и перерисовывает список.
  function deleteCard(cardId) {
    data.cards = data.cards.filter(function (card) { return card.id !== cardId; });
    if (current === cardId) current = null;
    confirmId = null;
    save();
    renderList();
  }

  // Снимает запрос на удаление.
  function cancelDelete() {
    confirmId = null;
    renderList();
  }

  // Открывает форму изменения карточки.
  function startEdit(cardId) {
    editingId = cardId;
    editForm = null;  // новое изменение начинается с сохранённых значений
    confirmId = null;
    renderList();
  }

  // Просит подтвердить удаление карточки.
  function askDelete(cardId) {
    confirmId = cardId;
    renderList();
  }

  // Создаёт кнопки карточки: изменить и удалить или подтверждение удаления.
  function createWordActions(card) {
    const row = document.createElement('div');
    row.className = ROW;
    if (card.id === confirmId) {
      row.appendChild(button('Удалить?', btnCls(B_ERROR), function () { deleteCard(card.id); }));
      row.appendChild(button('Отмена', btnCls(B_LIGHT), cancelDelete));
    } else {
      row.appendChild(button('Изменить', btnCls(B_EDIT), function () { startEdit(card.id); }));
      row.appendChild(button('Удалить', btnCls(B_ERROR), function () { askDelete(card.id); }));
    }
    return row;
  }

  // Заполняет элемент списка обычным видом карточки.
  function fillWordItem(item, card) {
    const text = document.createElement('div');
    text.className = 'item-text flex flex-col gap-2 wrap-anywhere';
    text.appendChild(createWordHead(card, item));
    text.appendChild(createWordMiddle(card));
    if (tagsOf(card).length) text.appendChild(createTagList(card));
    item.appendChild(text);
    item.appendChild(createWordActions(card));
  }

  // Создаёт элемент списка для карточки: форму изменения или обычный вид.
  function createCardItem(card) {
    const item = document.createElement('li');
    item.className = ITEM;
    if (card.id === editingId) {
      editForm = item;
      fillEditItem(item, card);
    } else {
      fillWordItem(item, card);
    }
    return item;
  }

  // Перерисовывает список слов выбранной подборки.
  function renderList() {
    renderLegend();
    const list = $('list');
    list.textContent = '';
    renderTagBars();
    refreshAddHelpers();
    const searchText = query.trim().toLowerCase();
    const deckWords = deckCards();
    const shown = deckWords.filter(function (card) { return inScope(card) && matches(card, searchText); });

    $('deck-empty').hidden = deckWords.length > 0;
    $('search-empty').hidden = !(deckWords.length > 0 && shown.length === 0);

    shown.forEach(function (card) {
      if (card.id === editingId && editForm) {
        list.appendChild(editForm);
        return;
      }
      list.appendChild(createCardItem(card));
    });
    updateHiddenNote();
  }

  // ---------- маркер уровня из 5 частей ----------
  const SVGNS = 'http://www.w3.org/2000/svg';
  let animating = false;

  // Проверяет, просит ли система убрать анимацию.
  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  // Строит контур одной из пяти частей маркера (SVG-путь).
  function partPath(partIndex) {
    const startAngle = (-90 + partIndex * 72 + 2) * Math.PI / 180;
    const endAngle = (-90 + (partIndex + 1) * 72 - 2) * Math.PI / 180;
    const radius = 19;
    const center = 20;
    const startX = center + radius * Math.cos(startAngle);
    const startY = center + radius * Math.sin(startAngle);
    const endX = center + radius * Math.cos(endAngle);
    const endY = center + radius * Math.sin(endAngle);
    return 'M' + center + ',' + center + ' L' + startX.toFixed(2) + ',' + startY.toFixed(2) +
      ' A' + radius + ',' + radius + ' 0 0 1 ' + endX.toFixed(2) + ',' + endY.toFixed(2) + ' Z';
  }

  // Закрашивает столько частей маркера, каков уровень.
  function paintMarker(marker, level) {
    const parts = marker.querySelectorAll('path');
    for (let index = 0; index < parts.length; index++) {
      const isOn = index < level;
      parts[index].setAttribute('class', (isOn ? 'fill-primary stroke-primary' : 'fill-surface-container stroke-outline') + ' transition-colors duration-200');
    }
  }

  // Создаёт SVG маркера с пятью частями.
  function createMarkerSvg() {
    const svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('viewBox', '0 0 40 40');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', 'block h-full w-full');
    for (let index = 0; index < 5; index++) {
      const path = document.createElementNS(SVGNS, 'path');
      path.setAttribute('d', partPath(index));
      path.setAttribute('stroke-width', '1');
      path.setAttribute('stroke-linejoin', 'round');
      svg.appendChild(path);
    }
    return svg;
  }

  // Создаёт маркер уровня; size — сторона в px; word — слово для подсказки на карте (необязательно).
  function makeMarker(box, size, word) {
    const level = Math.max(0, Math.min(5, toNumberOrZero(box)));
    const wrap = document.createElement('span');
    wrap.className = 'marker inline-block flex-none leading-none motion-reduce:animate-none';
    wrap.style.width = size + 'px';
    wrap.style.height = size + 'px';
    let label = 'Уровень ' + level + ' из 5';
    if (word) label = word + ': ' + label;
    wrap.title = label;
    wrap.setAttribute('role', 'img');
    wrap.setAttribute('aria-label', label);
    wrap.appendChild(createMarkerSvg());
    paintMarker(wrap, level);
    return wrap;
  }

  // Увеличивает маркер, меняет заливку и возвращает назад; всего ~0,5 с.
  function animateMarker(marker, fromLevel, toLevel) {
    paintMarker(marker, fromLevel);
    marker.classList.remove('marker-pop', 'animate-marker-pop');
    void marker.offsetWidth;
    marker.classList.add('marker-pop', 'animate-marker-pop');
    setTimeout(function () {
      paintMarker(marker, toLevel);
      marker.title = 'Уровень ' + toLevel + ' из 5';
      marker.setAttribute('aria-label', marker.title);
    }, 200);
  }

  // Создаёт кнопку с подписью, классами и обработчиком нажатия.
  function button(label, className, onClick) {
    const element = document.createElement('button');
    element.type = 'button';
    element.className = className;
    element.textContent = label;
    element.addEventListener('click', onClick);
    return element;
  }

  // Читает значения полей формы добавления слова.
  function readAddForm() {
    return {
      word: $('in-word').value.trim(),
      translation: $('in-trans').value.trim(),
      example: $('in-example').value.trim(),
      lang: $('in-lang').value,
      transcription: $('in-tr').value.trim(),
      pos: $('in-pos').value,
      note: $('in-note').value.trim(),
      tags: parseTags($('in-tags').value)
    };
  }

  // Создаёт новый id карточки.
  function makeCardId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  // Собирает новую карточку из значений формы.
  function createCardRecord(fields) {
    return {
      id: makeCardId(),
      word: fields.word,
      translation: fields.translation,
      example: fields.example,
      lang: fields.lang,
      transcription: fields.transcription,
      accent: fields.transcription ? addAccent : '',
      pos: fields.pos,
      note: fields.note,
      tags: fields.tags,
      box: 0,
      due: data.step,
      nextReview: today(),
      history: [],
      known: 0,
      unknown: 0,
      deck: activeDeck().id
    };
  }

  // Очищает форму добавления слова (язык остаётся) и ставит курсор в поле слова.
  function clearAddForm() {
    ['in-word', 'in-trans', 'in-example', 'in-tr', 'in-pos', 'in-note', 'in-tags'].forEach(function (id) {
      $(id).value = '';
    });
    addAccent = '';
    $('in-word').focus();
  }

  let hiddenCardId = null;   // новое слово, о котором сейчас говорит подсказка

  // Запоминает новое слово и показывает подсказку, если его не видно.
  function showHiddenNote(card) {
    hiddenCardId = card.id;
    updateHiddenNote();
  }

  // Говорит, что нажать, если новое слово скрыли тема, поиск или оба сразу; когда слово видно — убирает подсказку.
  function updateHiddenNote() {
    const card = findCard(hiddenCardId);
    const isHere = Boolean(card) && card.deck === activeDeck().id;
    const isOffTag = isHere && !inScope(card);
    const isOffSearch = isHere && !matches(card, query.trim().toLowerCase());
    if (!isOffTag && !isOffSearch) {
      hiddenCardId = null;
      $('form-note').hidden = true;
      return;
    }
    let message = 'Добавлено, но скрыто поиском — нажмите «Сбросить», чтобы увидеть';
    if (isOffTag && isOffSearch) {
      message = 'Добавлено вне выбранной темы и поиска — нажмите «Все» и «Сбросить», чтобы увидеть';
    } else if (isOffTag) {
      message = 'Добавлено вне выбранной темы — нажмите «Все», чтобы увидеть';
    }
    $('form-note').textContent = message;
    $('form-note').hidden = false;
  }

  // Проверяет форму и добавляет новую карточку в выбранную подборку.
  function addCard(submitEvent) {
    submitEvent.preventDefault();
    const fields = readAddForm();
    const errorBox = $('form-error');
    if (!fields.word || !fields.translation) {
      showFormError(errorBox, 'Заполните слово и перевод');
      return;
    }
    if (isDuplicate(fields.word, null)) {
      showFormError(errorBox, 'Такая карточка уже есть');
      return;
    }
    errorBox.hidden = true;
    $('form-note').hidden = true;
    const card = createCardRecord(fields);
    data.cards.push(card);
    settings.lastLang = fields.lang;
    saveSettings();
    save();
    takeIntoSession(card);
    clearAddForm();
    renderList();
    showHiddenNote(card);
    refreshAddHelpers();
  }

  // Новая карточка попадает в тренировку: в идущую сессию — в конец очереди (кроме повтора сложных),
  // после итога (в том числе итога повтора) — новая сессия.
  function takeIntoSession(card) {
    if (!sessionQueue) return;
    if (!sessionQueue.length) {
      resetSession();
    } else if (!repeatMode && inScope(card)) {
      sessionQueue.push(card.id);
      stats.total++;
    }
  }

  // ---------- другая вкладка ----------
  // Перерисовывает открытую вкладку после обновления данных.
  function refreshAfterReload() {
    // открытую форму изменения не перерисовываем, иначе пропадёт набранный текст
    if (!$('view-train').hidden) {
      renderTrain();
    } else if (!$('view-decks').hidden) {
      if (!data.decks.some(function (deck) { return deck.id === deckEditId; })) renderDecks();
    } else if (!findCard(editingId)) {
      renderList();
    }
  }

  // Слова или подборки изменили в другой вкладке: берём свежие, чтобы не затереть их при сохранении.
  function reloadData(storageEvent) {
    if (storageEvent.key !== KEY && storageEvent.key !== null) return;
    const knownIds = {};
    data.cards.forEach(function (card) { knownIds[card.id] = true; });
    data = load();
    // слова, добавленные в другой вкладке в выбранную здесь подборку
    deckCards().forEach(function (card) { if (!knownIds[card.id]) takeIntoSession(card); });
    renderDeckName();
    refreshAfterReload();
  }

  // ---------- запуск ----------
  // Перерисовывает мини-карту, если ширина блока изменилась.
  function onMiniMapResize() {
    const width = $('mini-map').clientWidth;
    if (width && width !== miniWidth) renderMiniMap(miniCur);
  }

  // Озвучивает карточку, которая сейчас в тренировке.
  function speakCurrentCard() {
    const card = findCard(current);
    if (card) speak(card, $('train-box'));
  }

  // Начинает новую тренировку: по всем словам или только по тем, что пора повторить.
  function restartTraining(isPracticeAll) {
    practiceAll = isPracticeAll;
    resetSession();
    renderTrain();
  }

  // Меняет текст поиска и перерисовывает список.
  function setSearchQuery(text) {
    query = text;
    renderList();
  }

  // Проверяет имя: возвращает текст ошибки или пустую строку, если имя правильное.
  function validateFeedbackName(value) {
    if (value === '') return 'Введите имя';
    if (value.length > 100) return 'Не больше 100 символов, сейчас ' + value.length;
    if (!/^[\p{L} -]+$/u.test(value)) return 'Только буквы, пробел, дефис';
    if (!/^\p{L}+([ -]\p{L}+)*$/u.test(value)) return 'Пробел и дефис — только между буквами';
    if (value.replace(/[ -]/g, '').length < 2) return 'Имя — минимум 2 буквы';
    return '';
  }

  // Говорит, есть ли в тексте кириллица или другие нелатинские знаки.
  function hasNonLatin(text) {
    return /[^\x00-\x7F]/.test(text);
  }

  // Проверяет e-mail: возвращает текст ошибки или пустую строку, если адрес правильный.
  function validateFeedbackEmail(value) {
    const checkText = 'Проверьте e-mail, пример: anna@mail.ru';
    if (value === '') return 'Введите e-mail';
    if (hasNonLatin(value)) return 'E-mail — только латиницей, например anna@mail.ru';
    if (!value.includes('@')) return 'В e-mail нужен знак @';
    const parts = value.split('@');
    if (parts.length !== 2) return checkText;
    const localPart = parts[0];
    const domain = parts[1];
    if (!domain.includes('.')) return 'После @ нужен домен, например mail.ru';
    if (localPart.length > 64) return 'До @ — не больше 64 символов';
    if (value.length > 100) return checkText;
    if (!/^[A-Za-z0-9_+-]+(\.[A-Za-z0-9_+-]+)*$/.test(localPart)) return checkText;
    if (!/^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/.test(domain)) return checkText;
    return '';
  }

  // Проверяет номер телефона: возвращает текст ошибки или пустую строку, если номер правильный.
  function validateFeedbackPhone(value) {
    const digits = value.replace(/\D/g, '');
    if (digits === '') return 'Введите номер телефона';
    if (digits[0] === '7') {
      if (digits.length !== 11) return 'Номер неполный: нужно 10 цифр после +7';
    } else if (digits.length < 8 || digits.length > 15) {
      return 'Номер с кодом страны: от 8 до 15 цифр';
    }
    return '';
  }

  // Проверяет сообщение: возвращает текст ошибки или пустую строку, если длина от 10 до 300 символов.
  function validateFeedbackMessage(value) {
    if (value === '') return 'Напишите сообщение';
    if (value.length < 10) return 'Минимум 10 символов, сейчас ' + value.length;
    if (value.length > 300) return 'Не больше 300 символов, сейчас ' + value.length;
    return '';
  }

  // Раскладывает 10 цифр после +7 по шаблону +7 (XXX) XXX XX XX (сколько цифр уже введено).
  function formatKazakhPhone(rest) {
    let text = '+7';
    if (rest.length > 0) text += ' (' + rest.slice(0, 3);
    if (rest.length > 3) text += ') ' + rest.slice(3, 6);
    if (rest.length > 6) text += ' ' + rest.slice(6, 8);
    if (rest.length > 8) text += ' ' + rest.slice(8, 10);
    return text;
  }

  // Раскладывает цифры международного номера: + и группы 2, 2, 4, 4, 3 через пробел.
  function formatInternationalPhone(digits) {
    const groupSizes = [2, 2, 4, 4, 3];
    const groups = [];
    let start = 0;
    groupSizes.forEach(function (size) {
      if (start < digits.length) groups.push(digits.slice(start, start + size));
      start += size;
    });
    return '+' + groups.join(' ');
  }

  // Дописывает 7 к номеру, набранному без 8 и +7: начало 70 или 747 — это уже код оператора.
  function addCountryCode(digits) {
    const startsWithOperatorCode = /^(70|747)/.test(digits);
    return startsWithOperatorCode ? '7' + digits : digits;
  }

  // Превращает введённый текст в номер по маске: 7 или 8 в начале — +7 (XXX) XXX XX XX, иначе + и до 15 цифр.
  function formatPhone(raw, isDeleting) {
    const hasPlus = raw.trim().startsWith('+');
    const typed = raw.replace(/\D/g, '');
    const digits = isDeleting ? typed : addCountryCode(typed);
    if (digits === '') return hasPlus ? '+' : '';
    const isKazakh = digits[0] === '7' || (digits[0] === '8' && !hasPlus);
    if (isKazakh) return formatKazakhPhone(digits.slice(1, 11));
    return formatInternationalPhone(digits.slice(0, 15));
  }

  // Находит место в тексте сразу после заданного числа цифр (для курсора после маски).
  function positionAfterDigits(text, digitCount) {
    if (digitCount === 0) return text.startsWith('+') ? 1 : 0;
    let seen = 0;
    for (let i = 0; i < text.length; i++) {
      if (/\d/.test(text[i])) seen++;
      if (seen === digitCount) return i + 1;
    }
    return text.length;
  }

  // Во время набора в поле «Номер телефона» применяет маску и оставляет курсор после той же цифры.
  function applyPhoneMask(event) {
    const field = event.target;
    const raw = field.value;
    const caret = field.selectionStart === null ? raw.length : field.selectionStart;
    const digitsBeforeCaret = raw.slice(0, caret).replace(/\D/g, '').length;
    const isDeleting = String(event.inputType).startsWith('delete');
    const masked = formatPhone(raw, isDeleting);
    if (masked === raw) return;
    const addedDigits = Math.max(0, masked.replace(/\D/g, '').length - raw.replace(/\D/g, '').length);
    field.value = masked;
    if (document.activeElement === field) {
      const position = positionAfterDigits(masked, digitsBeforeCaret + addedDigits);
      field.setSelectionRange(position, position);
    }
  }

  // Правила проверки полей формы обратной связи: id поля → функция проверки, по порядку полей на странице.
  const FEEDBACK_RULES = {
    'feedback-name': validateFeedbackName,
    'feedback-contact': validateFeedbackEmail,
    'feedback-phone': validateFeedbackPhone,
    'feedback-message': validateFeedbackMessage
  };

  // Возвращает текст ошибки для поля формы обратной связи (пустая строка — ошибки нет).
  function getFeedbackError(field) {
    const validate = FEEDBACK_RULES[field.id];
    if (!validate) return '';
    return validate(field.value.trim());
  }

  // Показывает текст ошибки под полем и делает рамку поля красной.
  function showFieldError(field, text) {
    const errorBox = $(field.id + '-error');
    errorBox.textContent = text;
    errorBox.hidden = false;
    field.setAttribute('aria-invalid', 'true');
  }

  // Убирает текст ошибки под полем и красную рамку.
  function hideFieldError(field) {
    const errorBox = $(field.id + '-error');
    errorBox.textContent = '';
    errorBox.hidden = true;
    field.removeAttribute('aria-invalid');
  }

  // Проверяет все поля формы обратной связи, показывает ошибки и возвращает первое поле с ошибкой (или null).
  function validateFeedbackForm() {
    let firstInvalid = null;
    Object.keys(FEEDBACK_RULES).forEach(function (id) {
      const field = $(id);
      const text = getFeedbackError(field);
      if (text === '') {
        hideFieldError(field);
      } else {
        showFieldError(field, text);
        if (firstInvalid === null) firstInvalid = field;
      }
    });
    return firstInvalid;
  }

  // Во время набора: обновляет или убирает ошибку под полем; кириллицу в e-mail показывает сразу.
  function recheckFeedbackField(event) {
    const field = event.target;
    if (!FEEDBACK_RULES[field.id]) return;
    const isWrongLayout = field.id === 'feedback-contact' && hasNonLatin(field.value.trim());
    if (!isWrongLayout && !field.hasAttribute('aria-invalid')) return;
    const text = getFeedbackError(field);
    if (text === '') {
      hideFieldError(field);
    } else {
      showFieldError(field, text);
    }
  }

  // Начали новое сообщение: убирает прежнее «Спасибо».
  function hideFeedbackNote() {
    $('feedback-note').hidden = true;
  }

  // ---------- окно «Обратная связь» и фото (спецификация 014) ----------
  const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
  let feedbackPhoto = null; // выбранное фото; никуда не отправляется и не сохраняется

  // Показывает или прячет окно «Обратная связь», введённое не трогает.
  function setFeedbackOpen(isOpen) {
    $('feedback').hidden = !isOpen;
    $('feedback-toggle').setAttribute('aria-expanded', String(isOpen));
  }

  // Круглая кнопка: открывает свёрнутое окно и сворачивает открытое.
  function toggleFeedback() {
    setFeedbackOpen($('feedback').hidden);
  }

  // Кнопка «_»: прячет окно, поля и фото остаются.
  function minimizeFeedback() {
    setFeedbackOpen(false);
    $('feedback-toggle').focus();
  }

  // Кнопка «Х»: очищает форму и прячет окно.
  function closeFeedback() {
    clearFeedbackForm();
    $('feedback-note').hidden = true;
    minimizeFeedback();
  }

  // Очищает поля, ошибки под ними и фото.
  function clearFeedbackForm() {
    $('feedback-form').reset();
    Object.keys(FEEDBACK_RULES).forEach(function (id) { hideFieldError($(id)); });
    removeFeedbackPhoto();
  }

  // Проверяет файл: возвращает текст ошибки или пустую строку, если это фото jpg или png до 5 МБ.
  function validateFeedbackPhoto(file) {
    const isPhotoName = /\.(jpe?g|png)$/i.test(file.name);
    const isPhotoType = file.type === '' || file.type === 'image/jpeg' || file.type === 'image/png';
    if (!isPhotoName || !isPhotoType) return 'Только фото jpg или png';
    if (file.size > MAX_PHOTO_BYTES) return 'Фото не больше 5 МБ';
    return '';
  }

  // Показывает имя выбранного фото и кнопку «Убрать» или прячет их.
  function renderFeedbackPhoto() {
    const hasPhoto = feedbackPhoto !== null;
    $('feedback-photo-name').textContent = hasPhoto ? feedbackPhoto.name : '';
    $('feedback-photo-name').hidden = !hasPhoto;
    $('feedback-photo-remove').hidden = !hasPhoto;
  }

  // Показывает под кнопкой ошибку фото; пустой текст прячет её.
  function showPhotoError(text) {
    $('feedback-photo-error').textContent = text;
    $('feedback-photo-error').hidden = text === '';
  }

  // Убирает прикреплённое фото и его ошибку.
  function removeFeedbackPhoto() {
    feedbackPhoto = null;
    $('feedback-photo').value = '';
    showPhotoError('');
    renderFeedbackPhoto();
  }

  // Принимает выбранный файл: подходящий заменяет прежнее фото, неподходящий даёт ошибку.
  function pickFeedbackPhoto() {
    const input = $('feedback-photo');
    const file = input.files[0];
    if (!file) return;
    const errorText = validateFeedbackPhoto(file);
    if (errorText === '') feedbackPhoto = file;
    input.value = ''; // чтобы тот же файл можно было выбрать ещё раз
    showPhotoError(errorText);
    renderFeedbackPhoto();
  }

  // Принимает форму обратной связи: при ошибках показывает их, иначе — «Спасибо» и очищает поля, никуда не отправляет.
  function sendFeedback(event) {
    event.preventDefault();
    const firstInvalid = validateFeedbackForm();
    if (firstInvalid !== null) {
      $('feedback-note').hidden = true;
      firstInvalid.focus();
    } else {
      clearFeedbackForm();
      $('feedback-note').hidden = false;
      $('feedback-note').scrollIntoView({ block: 'nearest' });
    }
  }

  window.addEventListener('storage', reloadData);
  // повернули телефон или изменили окно: пересчитываем, сколько маркеров входит в ряд
  new ResizeObserver(onMiniMapResize).observe($('mini-map'));
  $('tab-train').addEventListener('click', function () { showTab('train'); });
  $('tab-deck').addEventListener('click', function () { showTab('deck'); });
  $('tab-map').addEventListener('click', function () { showTab('map'); });
  $('deck-form').addEventListener('submit', createDeck);
  $('feedback-form').addEventListener('submit', sendFeedback);
  $('feedback-phone').addEventListener('input', applyPhoneMask);
  $('feedback-form').addEventListener('input', recheckFeedbackField);
  $('feedback-form').addEventListener('input', hideFeedbackNote);
  $('feedback-toggle').addEventListener('click', toggleFeedback);
  $('feedback-minimize').addEventListener('click', minimizeFeedback);
  $('feedback-close').addEventListener('click', closeFeedback);
  $('feedback-photo').addEventListener('change', pickFeedbackPhoto);
  $('feedback-photo-remove').addEventListener('click', function () {
    removeFeedbackPhoto();
    $('feedback-photo').focus();
  });
  makeSelect($('in-lang'), LANGS, settings.lastLang);
  makeSelect($('in-pos'), POS, '');
  $('in-word').addEventListener('input', refreshAddHelpers);
  $('in-lang').addEventListener('change', refreshAddHelpers);
  $('in-tr').addEventListener('input', function () { addAccent = ''; });
  refreshAddHelpers();
  $('btn-speak').addEventListener('click', speakCurrentCard);
  $('card').addEventListener('click', flip);
  $('btn-show').addEventListener('click', flip);
  $('btn-known').addEventListener('click', function () { answer(true); });
  $('btn-unknown').addEventListener('click', function () { answer(false); });
  $('btn-dir').addEventListener('click', toggleDirection);
  $('btn-practice').addEventListener('click', function () { restartTraining(true); });
  $('btn-repeat').addEventListener('click', startRepeat);
  $('btn-new').addEventListener('click', function () { restartTraining(false); });
  $('add-form').addEventListener('submit', addCard);
  $('search').addEventListener('input', function () { setSearchQuery($('search').value); });
  $('btn-reset').addEventListener('click', function () {
    $('search').value = '';
    setSearchQuery('');
  });

  renderDeckName();
  showTab('map');
})();
