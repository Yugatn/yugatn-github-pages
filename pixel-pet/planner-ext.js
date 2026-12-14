/* =========================================================
   PLANNER EXT — шаблоны и анализ выполнения (ТЗ §7.4, Этап 8)
   window.PlannerExt
   - пресеты шаблонов дня (утро/учёба/работа/отдых/спорт/вечер/полный);
   - пользовательские шаблоны (сохранить текущий день);
   - применение к дню или ко всей неделе;
   - анализ выполнения за 7 дней (проценты, серия, лучший день) — без наказаний.
   ========================================================= */
(function () {
  'use strict';
  const TPL_KEY = 'tama_planner_templates_v1';
  const P = () => window.Planner;

  /* ---------- пресеты шаблонов дня (час → дело из KINDS) ---------- */
  const PRESETS = {
    morning: { name: '🌅 Утро', items: { 7: 'free', 8: 'breakfast', 9: 'fitness' } },
    school: {
      name: '🎒 Учёба', items: {
        8: 'breakfast', 9: 'fitness', 10: 'school', 12: 'lunch', 13: 'internet',
        15: 'walk', 17: 'play', 18: 'dinner', 20: 'meditate', 22: 'sleep',
      },
    },
    work: {
      name: '💼 Работа', items: {
        8: 'breakfast', 9: 'work', 12: 'lunch', 13: 'work', 16: 'clean',
        18: 'dinner', 19: 'family', 21: 'wash', 22: 'sleep',
      },
    },
    rest: {
      name: '🏖 Отдых', items: {
        9: 'breakfast', 10: 'play', 12: 'lunch', 13: 'walk', 15: 'friend',
        18: 'dinner', 19: 'family', 20: 'meditate', 22: 'sleep',
      },
    },
    sport: {
      name: '💪 Спорт', items: {
        8: 'breakfast', 9: 'fitness', 10: 'yoga', 12: 'lunch', 15: 'walk',
        17: 'fitness', 18: 'dinner', 21: 'wash', 22: 'sleep',
      },
    },
    evening: { name: '🌙 Вечер', items: { 18: 'dinner', 19: 'family', 20: 'meditate', 21: 'wash', 22: 'sleep' } },
    full: { name: '🗓 Полный день', items: null }, // = Planner.template
  };

  function presetItems(id) {
    if (id === 'full') {
      const out = {};
      (P().template || []).forEach(t => { out[t.h] = t.kind; });
      return out;
    }
    return PRESETS[id] ? PRESETS[id].items : null;
  }

  /* ---------- пользовательские шаблоны ---------- */
  function userTemplates() {
    try {
      const raw = JSON.parse(localStorage.getItem(TPL_KEY) || '{}');
      return raw.user || [];
    } catch (e) { return []; }
  }
  function saveUserTemplates(list) {
    try { localStorage.setItem(TPL_KEY, JSON.stringify({ user: list })); } catch (e) { /* noop */ }
  }

  /* ---------- применение шаблона ---------- */
  function applyItems(offset, items) {
    const pl = P();
    if (!pl) return;
    // очистка дня
    pl.itemsFor(offset).forEach(it => pl.setItem(offset, it.hour, null));
    Object.entries(items).forEach(([h, kind]) => {
      if (pl.kinds[kind]) pl.setItem(offset, +h, kind);
    });
  }
  function applyPreset(id, toWeek) {
    const items = presetItems(id);
    if (!items) return;
    const n = toWeek ? 7 : 1;
    for (let i = 0; i < n; i++) applyItems(i, items);
    if (P()) P().render();
  }
  function saveCustomFromDay(name, offset) {
    const pl = P();
    if (!pl) return;
    const items = {};
    pl.itemsFor(offset || 0).forEach(it => { items[it.hour] = it.kind; });
    if (!Object.keys(items).length) return false;
    const list = userTemplates();
    list.push({ id: 'u-' + Date.now(), name: name || ('Мой шаблон ' + (list.length + 1)), items });
    saveUserTemplates(list);
    return true;
  }
  function deleteCustom(id) {
    saveUserTemplates(userTemplates().filter(t => t.id !== id));
  }

  /* ---------- анализ выполнения ---------- */
  function analysis() {
    const pl = P();
    const days = [];
    let total = 0, done = 0;
    const dayNames = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
    for (let off = -6; off <= 0; off++) {
      const c = pl.completion(off);
      const d = new Date();
      d.setHours(12, 0, 0, 0);
      d.setDate(d.getDate() + off);
      days.push({ off, name: dayNames[d.getDay()], date: d.getDate(), ...c });
      total += c.total;
      done += c.done;
    }
    const pct = total ? Math.round(done / total * 100) : 0;
    const best = days.reduce((a, b) => (b.pct > (a ? a.pct : -1) ? b : a), null);
    // серия дней с ≥60% (сегодня назад)
    let streak = 0;
    for (let i = days.length - 1; i >= 0; i--) {
      if (days[i].pct >= 60) streak++;
      else break;
    }
    return { days, total, done, pct, best, streak };
  }

  /* ---------- диалоги ---------- */
  function dialogShell(id, title) {
    let dlg = document.getElementById(id);
    if (dlg) return dlg;
    dlg = document.createElement('div');
    dlg.id = id;
    dlg.className = 'cg-dialog';
    dlg.innerHTML = `
      <div class="cg-dlg-inner">
        <div class="cook-head">${title} <button class="fit-close" data-close>✕</button></div>
        <div class="dlg-body"></div>
      </div>`;
    document.body.appendChild(dlg);
    dlg.querySelector('[data-close]').onclick = () => dlg.classList.remove('on');
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.classList.remove('on'); });
    return dlg;
  }

  function openTemplates() {
    const dlg = dialogShell('tplDialog', '🧩 Шаблоны дня');
    const body = dlg.querySelector('.dlg-body');
    const toWeek = { v: false };

    function renderList() {
      const presets = Object.entries(PRESETS)
        .map(([id, p]) => `<button class="chip tpl-preset" data-id="${id}">${p.name}</button>`).join('');
      const user = userTemplates()
        .map(t => `<button class="chip tpl-user" data-id="${t.id}">${escapeHtml(t.name)}</button>
                   <button class="chip tpl-del" data-del="${t.id}" title="Удалить">🗑</button>`).join('');
      body.innerHTML = `
        <div class="muted small">Шаблон заполняет день распорядком. Ничего не наказывается — просто план.</div>
        <label class="cg-lbl">Готовые шаблоны</label>
        <div class="tpl-row">${presets}</div>
        <label class="cg-lbl">Мои шаблоны</label>
        <div class="tpl-row">${user || '<span class="muted small">пока нет</span>'}</div>
        <label class="cg-check"><input type="checkbox" id="tplWeek"> 🗓 Применить ко всей неделе (7 дней)</label>
        <label class="cg-lbl">Сохранить текущий день как шаблон</label>
        <div class="tpl-row">
          <input id="tplName" class="cg-input" style="flex:1" maxlength="30" placeholder="Название шаблона">
          <button class="btn-main" id="tplSave">💾</button>
        </div>
        <div class="muted small" id="tplStatus"></div>`;

      body.querySelector('#tplWeek').checked = toWeek.v;
      body.querySelector('#tplWeek').onchange = (e) => { toWeek.v = e.target.checked; };
      body.querySelectorAll('.tpl-preset').forEach(b => {
        b.onclick = () => {
          applyPreset(b.dataset.id, toWeek.v);
          body.querySelector('#tplStatus').textContent =
            '✅ Шаблон «' + PRESETS[b.dataset.id].name + '» применён' + (toWeek.v ? ' ко всей неделе' : '');
        };
      });
      body.querySelectorAll('.tpl-user').forEach(b => {
        b.onclick = () => {
          const t = userTemplates().find(x => x.id === b.dataset.id);
          if (!t) return;
          const n = toWeek.v ? 7 : 1;
          for (let i = 0; i < n; i++) applyItems(i, t.items);
          P().render();
          body.querySelector('#tplStatus').textContent = '✅ Шаблон «' + t.name + '» применён';
        };
      });
      body.querySelectorAll('.tpl-del').forEach(b => {
        b.onclick = () => {
          deleteCustom(b.dataset.del);
          renderList();
        };
      });
      body.querySelector('#tplSave').onclick = () => {
        const name = body.querySelector('#tplName').value.trim();
        if (saveCustomFromDay(name, 0)) {
          renderList();
          body.querySelector('#tplStatus').textContent = '✅ Шаблон сохранён';
        } else {
          body.querySelector('#tplStatus').textContent = '⚠ День пуст — нечего сохранять';
        }
      };
    }
    renderList();
    dlg.classList.add('on');
  }

  function openAnalysis() {
    const dlg = dialogShell('anDialog', '📊 Анализ выполнения');
    const body = dlg.querySelector('.dlg-body');
    const a = analysis();
    const rows = a.days.map(d => `
      <div class="an-row">
        <span>${d.name} ${d.date}</span>
        <span class="an-bar"><b style="width:${d.pct}%"></b></span>
        <span>${d.done}/${d.total} · ${d.pct}%</span>
      </div>`).join('');
    const mood = a.pct >= 80 ? '🔥 Великолепная неделя!'
      : a.pct >= 60 ? '👍 Хороший темп, так держать!'
      : a.pct >= 30 ? '🌱 Есть куда расти — маленькие шаги тоже считаются.'
      : '💡 Начните с одного дела в день — и план оживёт.';
    body.innerHTML = `
      <div class="muted small">Последние 7 дней. Невыполненные дела не наказываются — их можно перенести.</div>
      <label class="cg-lbl">По дням</label>
      ${rows}
      <label class="cg-lbl">Итог</label>
      <div class="an-row"><span>Выполнено</span><span></span><span>${a.done}/${a.total} · ${a.pct}%</span></div>
      <div class="an-row"><span>Серия ≥60%</span><span></span><span>${a.streak} дн.</span></div>
      <div class="an-row"><span>Лучший день</span><span></span><span>${a.best ? a.best.name + ' ' + a.best.date + ' (' + a.best.pct + '%)' : '—'}</span></div>
      <div class="muted small" style="margin-top:8px">${mood}</div>`;
    dlg.classList.add('on');
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  window.PlannerExt = {
    PRESETS, presetItems, applyPreset, applyItems,
    userTemplates, saveCustomFromDay, deleteCustom,
    analysis, openTemplates, openAnalysis,
  };
})();
