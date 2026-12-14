/* ============================================================
   planner-actions.js — Этап 4 «Единый каталог действий питомца»
   window.PlannerActions: реестр действий для планировщика.
   Описание + правила выполнения (ТЗ §6, §19.2). Новые действия
   добавляются через register() — без переписывания календаря.
   run() вызывает СУЩЕСТВУЮЩИЕ обработчики игры (не параллельную логику).
   ============================================================ */
(function () {
  const H = () => window.TamaHooks;

  /* ---------- категории (ТЗ §6.1) ---------- */
  const CATS = [
    { id: 'food', name: 'Питание', icon: '🍽' },
    { id: 'care', name: 'Уход', icon: '🫧' },
    { id: 'rest', name: 'Отдых', icon: '🌙' },
    { id: 'edu', name: 'Образование', icon: '📚' },
    { id: 'grow', name: 'Развитие', icon: '🧩' },
    { id: 'sport', name: 'Физическая активность', icon: '💪' },
    { id: 'social', name: 'Социальная жизнь', icon: '👥' },
    { id: 'work', name: 'Работа и быт', icon: '💼' },
    { id: 'leisure', name: 'Досуг', icon: '🎬' },
  ];

  /* ---------- мягкие действия (без готового обработчика) ----------
     Разные эффекты (ТЗ §13): без одинаковых бонусов, без наказаний. */
  function soft(id) {
    const S = {
      water:  () => { st('hunger', 3); st('clean', 2); say('выпил(а) воды 💧'); },
      rest:   () => { st('energy', 8); st('mood', 3); say('отдохнул(а) на диване 🛋'); },
      bath:   () => { st('clean', 12); st('mood', 6); st('energy', 4); say('расслабился(ась) в ванне 🛁'); },
      art:    () => { skill('creativity', 2); st('mood', 5); say('занялся(ась) творчеством 🎨'); },
      errands:() => { st('energy', -4); skill('focus', 1.5); xp(3); say('выполнил(а) поручения 📮'); },
      film:   () => { st('mood', 6); st('energy', 3); say('посмотрел(а) фильм 🎬'); },
      music:  () => { st('mood', 5); skill('creativity', 1); say('послушал(а) музыку 🎵'); },
      fairytale: () => { skill('memory', 1.5); skill('empathy', 1); st('mood', 4); say('почитал(а) сказку 📖'); },
    };
    return S[id] ? (S[id](), { ok: true }) : { ok: false, why: 'нет обработчика' };
  }
  function st(k, v) { const h = H(); if (h && h.addStat) h.addStat(k, v); }
  function skill(k, v) { const h = H(); const p = h && h.getPet && h.getPet(); if (p && window.Skills) Skills.addSkill(p, k, v); }
  function xp(v) { const h = H(); if (h && h.addXp) h.addXp(v); }
  function say(t) { const h = H(); if (h && h.logSay) h.logSay(t); if (h && h.save) h.save(true); }

  function act(name) {
    const h = H();
    return h && h.actions && h.actions[name] ? h.actions[name] : null;
  }

  /* ---------- параметры действий (ТЗ §6.3) ---------- */
  const P = {
    dish:    { id: 'dish', label: 'Блюдо', type: 'select', options: ['Каша', 'Суп', 'Салат', 'Десерт', 'Фрукты'] },
    book:    { id: 'book', label: 'Книга', type: 'text' },
    pages:   { id: 'pages', label: 'Страниц', type: 'number' },
    subject: { id: 'subject', label: 'Предмет', type: 'select', options: ['Математика', 'Чтение', 'Письмо', 'Мир вокруг', 'Английский', 'Труд'] },
    goal:    { id: 'goal', label: 'Цель', type: 'text' },
    opponent:{ id: 'opponent', label: 'Соперник', type: 'select', options: ['Компьютер', 'Друг'] },
    mode:    { id: 'mode', label: 'Режим', type: 'select', options: ['Быстрая', 'Задачи', 'Турнир'] },
    program: { id: 'program', label: 'Программа', type: 'select', options: ['Зарядка', 'Кардио', 'Силовая', 'Растяжка'] },
    wake:    { id: 'wake', label: 'Проснуться в', type: 'time' },
    room:    { id: 'room', label: 'Помещение', type: 'select', options: ['Комната', 'Кухня', 'Ванная', 'Гостиная'] },
    who:     { id: 'who', label: 'Кто', type: 'select', options: ['Друг', 'Семья', 'Ребёнок', 'Партнёр'] },
  };

  /* ---------- каталог действий ----------
     def = длительность по умолчанию, min/max, quick; kind = id слота v1 для синхронизации */
  const ACTS = [
    // Питание
    { id: 'feed',    name: 'Покормить',        icon: '🍽', cat: 'food',  def: 5,  min: 5, max: 60,  kind: 'breakfast', params: [P.dish],  run: () => { const f = act('feed'); return f ? (f(), { ok: true }) : { ok: false }; } },
    { id: 'cook',    name: 'Приготовить еду',  icon: '🍳', cat: 'food',  def: 20, min: 5, max: 120, kind: 'cook',      run: () => (window.Food ? (Food.openCook(), { ok: true }) : { ok: false }) },
    { id: 'snack',   name: 'Перекусить',       icon: '🥪', cat: 'food',  def: 5,  min: 5, max: 30,  kind: 'free',      run: () => { const f = act('snack'); return f ? (f(), { ok: true }) : { ok: false }; } },
    { id: 'water',   name: 'Выпить воды',      icon: '💧', cat: 'food',  def: 5,  min: 5, max: 15,  kind: 'free',      run: () => soft('water') },
    // Уход
    { id: 'pet',     name: 'Погладить',        icon: '🫶', cat: 'care',  def: 5,  min: 5, max: 30,  kind: 'free',      run: () => { const f = act('pet'); return f ? (f(), { ok: true }) : { ok: false }; } },
    { id: 'wash',    name: 'Искупаться',       icon: '🫧', cat: 'care',  def: 15, min: 5, max: 60,  kind: 'wash',      run: () => { const f = act('clean'); return f ? (f(), { ok: true }) : { ok: false }; } },
    { id: 'cleanup', name: 'Убрать комнату',   icon: '🧹', cat: 'care',  def: 15, min: 5, max: 90,  kind: 'clean',     params: [P.room], run: () => (window.House ? (House.open(), { ok: true }) : { ok: false }) },
    { id: 'groom',   name: 'Привести себя в порядок', icon: '💄', cat: 'care', def: 10, min: 5, max: 45, kind: 'free',  run: () => { const f = act('dresser') || act('mirror'); return f ? (f(), { ok: true }) : { ok: false }; } },
    // Отдых
    { id: 'sleep',   name: 'Лечь спать',       icon: '🌙', cat: 'rest',  def: 480, min: 30, max: 720, kind: 'sleep',    params: [P.wake], run: () => { const f = act('sleepPrompt') || act('sleepToggle'); return f ? (f(), { ok: true }) : { ok: false }; } },
    { id: 'wake',    name: 'Проснуться',       icon: '⏰', cat: 'rest',  def: 5,  min: 5, max: 30,  kind: 'free',      run: () => { const f = act('sleepToggle'); return f ? (f(), { ok: true }) : { ok: false }; } },
    { id: 'rest',    name: 'Отдохнуть',        icon: '🛋', cat: 'rest',  def: 30, min: 5, max: 180, kind: 'free',      run: () => soft('rest') },
    { id: 'bath',    name: 'Расслабляющая ванна', icon: '🛁', cat: 'rest', def: 30, min: 10, max: 90, kind: 'free',     requires: [{ item: 'jacuzzi', label: 'Джакузи' }], run: () => soft('bath') },
    // Образование
    { id: 'school',  name: 'Пойти в школу',    icon: '🎒', cat: 'edu',   def: 60, min: 15, max: 240, kind: 'school',   params: [P.subject], run: () => (window.School ? (School.open(), { ok: true }) : { ok: false }) },
    { id: 'study',   name: 'Заниматься',       icon: '📖', cat: 'edu',   def: 30, min: 10, max: 120, kind: 'free',     run: () => (window.Skills ? (Skills.startGame('riddle'), { ok: true }) : { ok: false }) },
    { id: 'read',    name: 'Читать книгу',     icon: '📕', cat: 'edu',   def: 30, min: 5, max: 180, kind: 'free',     params: [P.book, P.pages], run: () => soft('fairytale') },
    { id: 'words',   name: 'Учить новые слова', icon: '🔤', cat: 'edu',  def: 15, min: 5, max: 60,  kind: 'free',     run: () => (window.Skills ? (Skills.startGame('word'), { ok: true }) : { ok: false }) },
    { id: 'homework',name: 'Учебное задание',  icon: '✏️', cat: 'edu',   def: 30, min: 10, max: 120, kind: 'school',   params: [P.subject], run: () => (window.School ? (School.open(), { ok: true }) : { ok: false }) },
    // Развитие
    { id: 'play',    name: 'Играть',           icon: '🎮', cat: 'grow',  def: 30, min: 5, max: 120, kind: 'play',     run: () => { const f = act('play'); return f ? (f(), { ok: true }) : { ok: false }; } },
    { id: 'logic',   name: 'Логические задачи', icon: '🧩', cat: 'grow', def: 20, min: 5, max: 90,  kind: 'free',     run: () => (window.Skills ? (Skills.startGame('riddle'), { ok: true }) : { ok: false }) },
    { id: 'chess',   name: 'Играть в шахматы', icon: '♟️', cat: 'grow',  def: 30, min: 10, max: 120, kind: 'free',     params: [P.opponent, P.mode], run: () => (window.PixelModules ? (PixelModules.open('chess'), { ok: true }) : { ok: false }) },
    { id: 'checkers',name: 'Играть в шашки',   icon: '⚫', cat: 'grow',  def: 30, min: 10, max: 120, kind: 'free',     params: [P.opponent], run: () => (window.PixelModules ? (PixelModules.open('checkers'), { ok: true }) : { ok: false }) },
    { id: 'art',     name: 'Творчество',       icon: '🎨', cat: 'grow',  def: 30, min: 5, max: 120, kind: 'free',     run: () => soft('art') },
    { id: 'memory',  name: 'Развивать память', icon: '🧠', cat: 'grow',  def: 15, min: 5, max: 60,  kind: 'free',     run: () => (window.Skills ? (Skills.startGame('memory'), { ok: true }) : { ok: false }) },
    // Физическая активность
    { id: 'fitness', name: 'Зарядка',          icon: '💪', cat: 'sport', def: 15, min: 5, max: 90,  kind: 'fitness',  params: [P.program], run: () => (window.Fitness ? (Fitness.open(), { ok: true }) : { ok: false }) },
    { id: 'yoga',    name: 'Йога',             icon: '🧘', cat: 'sport', def: 20, min: 5, max: 90,  kind: 'yoga',     run: () => (window.Fitness ? (Fitness.openYoga(), { ok: true }) : { ok: false }) },
    { id: 'meditate',name: 'Медитация',        icon: '🧘', cat: 'sport', def: 10, min: 5, max: 60,  kind: 'meditate', run: () => { const f = act('meditate'); return f ? (f(), { ok: true }) : { ok: false }; } },
    { id: 'walk',    name: 'Прогулка',         icon: '🌳', cat: 'sport', def: 30, min: 5, max: 180, kind: 'walk',     params: [P.goal], run: () => { const f = act('walk'); return f ? (f(), { ok: true }) : { ok: false }; } },
    { id: 'train',   name: 'Спортивная тренировка', icon: '🏋', cat: 'sport', def: 45, min: 10, max: 120, kind: 'fitness', params: [P.program], run: () => (window.Fitness ? (Fitness.open(), { ok: true }) : { ok: false }) },
    // Социальная жизнь
    { id: 'meet',    name: 'Пообщаться с другом', icon: '👋', cat: 'social', def: 30, min: 5, max: 120, kind: 'friend', params: [P.who], run: () => (window.Friend ? (Friend.meet(), { ok: true }) : { ok: false }) },
    { id: 'family',  name: 'Встретиться с семьёй', icon: '👪', cat: 'social', def: 30, min: 10, max: 180, kind: 'family', params: [P.who], run: () => (window.Family ? (Family.open(), { ok: true }) : { ok: false }) },
    { id: 'child',   name: 'Поиграть с ребёнком', icon: '👶', cat: 'social', def: 20, min: 5, max: 90, kind: 'family',  params: [P.who], run: () => (window.Family ? (Family.open(), { ok: true }) : { ok: false }) },
    { id: 'partner', name: 'Время с партнёром', icon: '💞', cat: 'social', def: 30, min: 10, max: 180, kind: 'family', params: [P.who], run: () => (window.Family ? (Family.open(), { ok: true }) : { ok: false }) },
    { id: 'famtime', name: 'Семейное занятие',  icon: '🏠', cat: 'social', def: 40, min: 10, max: 180, kind: 'family', params: [P.who], run: () => (window.Family ? (Family.open(), { ok: true }) : { ok: false }) },
    // Работа и быт
    { id: 'work',    name: 'Работать',         icon: '💼', cat: 'work',  def: 60, min: 15, max: 240, kind: 'work',    run: () => (window.Career ? (Career.startWork(), { ok: true }) : { ok: false }) },
    { id: 'chores',  name: 'Домашние дела',    icon: '🧺', cat: 'work',  def: 20, min: 5, max: 90,  kind: 'clean',   params: [P.room], run: () => (window.House ? (House.open(), { ok: true }) : { ok: false }) },
    { id: 'errands', name: 'Поручения',        icon: '📮', cat: 'work',  def: 15, min: 5, max: 60,  kind: 'free',    run: () => soft('errands') },
    { id: 'project', name: 'Заниматься проектом', icon: '💻', cat: 'work', def: 45, min: 10, max: 180, kind: 'net',   run: () => (window.NetJob ? (NetJob.open(), { ok: true }) : { ok: false }) },
    // Досуг
    { id: 'film',    name: 'Посмотреть фильм', icon: '🎬', cat: 'leisure', def: 60, min: 15, max: 180, kind: 'free', requires: [{ item: 'tv', label: 'Телевизор' }], run: () => soft('film') },
    { id: 'music',   name: 'Послушать музыку', icon: '🎵', cat: 'leisure', def: 20, min: 5, max: 90,  kind: 'free', requires: [{ item: 'stereo', label: 'Музыкальный центр' }], run: () => soft('music') },
    { id: 'library', name: 'Посетить библиотеку', icon: '🏛', cat: 'leisure', def: 30, min: 10, max: 120, kind: 'free', run: () => (window.Textbook && Textbook.open ? (Textbook.open(), { ok: true }) : soft('fairytale')) },
    { id: 'fairytale', name: 'Почитать сказку', icon: '🧚', cat: 'leisure', def: 15, min: 5, max: 60, kind: 'free',  run: () => soft('fairytale') },
    { id: 'minigame',name: 'Поиграть в мини-игру', icon: '🕹', cat: 'leisure', def: 15, min: 5, max: 60, kind: 'play', run: () => (window.Skills ? (Skills.startGame('odd'), { ok: true }) : { ok: false }) },
  ];

  /* ---------- API ---------- */
  const byId = {};
  ACTS.forEach(a => { byId[a.id] = a; });

  function register(def) {
    if (!def || !def.id || byId[def.id]) return false;
    byId[def.id] = def;
    ACTS.push(def);
    return true;
  }

  function get(id) { return byId[id] || null; }

  function list(cat) {
    return cat ? ACTS.filter(a => a.cat === cat) : ACTS.slice();
  }

  /** запустить действие сейчас (параметры — объект из формы) */
  function run(id, params) {
    const a = byId[id];
    if (!a) return { ok: false, why: 'нет действия ' + id };
    if (a.run) {
      try { return a.run(params || {}) || { ok: true }; }
      catch (e) { return { ok: false, why: String(e) }; }
    }
    return { ok: false, why: 'у действия нет run()' };
  }

  /** требуемые предметы: вернуть отсутствующие */
  function missingRequires(id) {
    const a = byId[id];
    if (!a || !a.requires) return [];
    const h = H();
    const pet = h && h.getPet && h.getPet();
    const owned = (pet && pet.owned) || [];
    return a.requires.filter(r => owned.indexOf(r.item) < 0);
  }

  window.PlannerActions = { CATS, ACTS, register, get, list, run, missingRequires };
})();
