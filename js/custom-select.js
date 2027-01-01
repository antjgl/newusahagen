/**
 * Usaha GEN Z — Theme-Aware Custom Controls (Dropdown Selects + Calendar Date Pickers)
 * Matches Emerald / Sage Light & Dark Mode tokens with smooth animations.
 * Keeps native <select> and <input type="date"> synced (ID, value, disabled state, events).
 */
(function (global) {
  'use strict';

  const MONTHS_ID = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  const MONTHS_SHORT_ID = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
  ];
  const WEEKDAYS_ID = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

  const selectRegistry = new Map();
  const dateRegistry = new Map();
  let activePop = null;
  let activeWrap = null;

  function closeActive() {
    if (activePop) {
      activePop.classList.remove('is-open');
      const pop = activePop;
      global.setTimeout(() => {
        if (!pop.classList.contains('is-open') && pop.parentNode) {
          pop.parentNode.removeChild(pop);
        }
      }, 170);
      activePop = null;
    }
    if (activeWrap) {
      activeWrap.classList.remove('is-open');
      const btn = activeWrap.querySelector('button');
      if (btn) btn.setAttribute('aria-expanded', 'false');
      activeWrap = null;
    }
  }

  function positionPopover(triggerEl, popEl, fixedMinW) {
    if (!triggerEl || typeof triggerEl.getBoundingClientRect !== 'function') return;
    const rect = triggerEl.getBoundingClientRect();
    const vw = global.innerWidth || 1024;
    const vh = global.innerHeight || 768;
    const minW = fixedMinW || Math.max(rect.width, 168);
    const maxW = Math.min(vw - 20, 340);
    popEl.style.minWidth = `${Math.min(minW, maxW)}px`;
    popEl.style.maxWidth = `${maxW}px`;

    const popRect = popEl.getBoundingClientRect();
    const popW = popRect.width || minW;
    const popH = popRect.height || 260;

    let left = rect.left;
    if (left + popW > vw - 10) left = Math.max(10, vw - popW - 10);
    if (left < 10) left = 10;

    const spaceBelow = vh - rect.bottom - 10;
    const spaceAbove = rect.top - 10;
    let top = rect.bottom + 6;
    if (spaceBelow < popH && spaceAbove > spaceBelow) {
      top = Math.max(10, rect.top - popH - 6);
    }

    popEl.style.left = `${Math.round(left)}px`;
    popEl.style.top = `${Math.round(top)}px`;
  }

  /* -------------------- CUSTOM DROPDOWN SELECT -------------------- */
  function syncSelect(selectEl) {
    if (!selectEl) return;
    const entry = selectRegistry.get(selectEl);
    if (!entry) return;
    const options = Array.from(selectEl.options || []);
    const selected = options.find(o => o.value === selectEl.value) || options[0];
    entry.label.textContent = selected ? selected.textContent : 'Pilih...';
    entry.trigger.disabled = Boolean(selectEl.disabled);
  }

  function openSelectPopover(selectEl) {
    const entry = selectRegistry.get(selectEl);
    if (!entry || selectEl.disabled) return;
    if (activeWrap === entry.wrap) {
      closeActive();
      return;
    }
    closeActive();

    const pop = document.createElement('div');
    pop.className = 'gz-select-popover';
    pop.setAttribute('role', 'listbox');

    const options = Array.from(selectEl.options || []);
    if (!options.length) {
      const empty = document.createElement('div');
      empty.className = 'gz-select-empty';
      empty.textContent = 'Tidak ada pilihan';
      pop.appendChild(empty);
    } else {
      options.forEach(opt => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'gz-select-option' + (opt.value === selectEl.value ? ' is-selected' : '');
        item.setAttribute('role', 'option');
        item.setAttribute('aria-selected', opt.value === selectEl.value ? 'true' : 'false');
        item.disabled = Boolean(opt.disabled);

        const textSpan = document.createElement('span');
        textSpan.className = 'gz-select-opt-text';
        textSpan.textContent = opt.textContent;
        item.appendChild(textSpan);

        if (opt.value === selectEl.value) {
          const check = document.createElement('span');
          check.className = 'gz-select-check';
          check.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
          item.appendChild(check);
        }

        item.addEventListener('click', (e) => {
          e.stopPropagation();
          if (opt.disabled) return;
          const changed = selectEl.value !== opt.value;
          selectEl.value = opt.value;
          syncSelect(selectEl);
          closeActive();
          if (changed) {
            selectEl.dispatchEvent(new Event('change', { bubbles: true }));
          }
          entry.trigger.focus();
        });
        pop.appendChild(item);
      });
    }

    document.body.appendChild(pop);
    positionPopover(entry.trigger, pop);
    activePop = pop;
    activeWrap = entry.wrap;
    entry.wrap.classList.add('is-open');
    entry.trigger.setAttribute('aria-expanded', 'true');
    global.requestAnimationFrame(() => pop.classList.add('is-open'));
  }

  function enhanceSelect(selectEl) {
    if (!selectEl || selectEl.tagName !== 'SELECT') return;
    if (selectRegistry.has(selectEl)) {
      syncSelect(selectEl);
      return;
    }

    const wrap = document.createElement('div');
    wrap.className = 'gz-select-wrap' + (selectEl.id === 'monthFilter' ? ' is-header-select' : '');
    if (selectEl.parentNode) selectEl.parentNode.insertBefore(wrap, selectEl);
    wrap.appendChild(selectEl);
    selectEl.classList.add('gz-native-select-hidden');
    selectEl.setAttribute('tabindex', '-1');
    selectEl.setAttribute('aria-hidden', 'true');

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'gz-select-trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');

    const label = document.createElement('span');
    label.className = 'gz-select-label';
    trigger.appendChild(label);

    const chev = document.createElement('span');
    chev.className = 'gz-select-chevron';
    chev.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>';
    trigger.appendChild(chev);

    wrap.appendChild(trigger);
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      openSelectPopover(selectEl);
    });
    selectEl.addEventListener('change', () => syncSelect(selectEl));

    selectRegistry.set(selectEl, { wrap, trigger, label });
    syncSelect(selectEl);
  }

  /* -------------------- CUSTOM CALENDAR DATE PICKER -------------------- */
  function parseIsoDate(str) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str || '').trim());
    if (!m) return null;
    const y = Number(m[1]);
    const mo = Number(m[2]) - 1;
    const d = Number(m[3]);
    if (mo < 0 || mo > 11 || d < 1 || d > 31) return null;
    return { y, mo, d };
  }

  function formatIsoDate(y, mo, d) {
    return `${String(y).padStart(4, '0')}-${String(mo + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }

  function formatDisplayDate(str) {
    const p = parseIsoDate(str);
    if (!p) return 'Pilih tanggal...';
    return `${String(p.d).padStart(2, '0')} ${MONTHS_SHORT_ID[p.mo]} ${p.y}`;
  }

  function syncDate(inputEl) {
    if (!inputEl) return;
    const entry = dateRegistry.get(inputEl);
    if (!entry) return;
    const hasVal = Boolean(parseIsoDate(inputEl.value));
    entry.label.textContent = formatDisplayDate(inputEl.value);
    entry.trigger.classList.toggle('is-placeholder', !hasVal);
    entry.trigger.disabled = Boolean(inputEl.disabled);
  }

  function openDatePopover(inputEl) {
    const entry = dateRegistry.get(inputEl);
    if (!entry || inputEl.disabled) return;
    if (activeWrap === entry.wrap) {
      closeActive();
      return;
    }
    closeActive();

    const now = new Date();
    const selected = parseIsoDate(inputEl.value);
    let viewYear = selected ? selected.y : now.getFullYear();
    let viewMonth = selected ? selected.mo : now.getMonth();

    const pop = document.createElement('div');
    pop.className = 'gz-select-popover gz-cal-popover';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', 'Pilih Tanggal');

    const setValueAndClose = (isoVal) => {
      const changed = inputEl.value !== isoVal;
      inputEl.value = isoVal;
      syncDate(inputEl);
      closeActive();
      if (changed) {
        inputEl.dispatchEvent(new Event('input', { bubbles: true }));
        inputEl.dispatchEvent(new Event('change', { bubbles: true }));
      }
      entry.trigger.focus();
    };

    const renderCalendar = () => {
      pop.innerHTML = '';

      const head = document.createElement('div');
      head.className = 'gz-cal-head';

      const title = document.createElement('div');
      title.className = 'gz-cal-title';
      title.textContent = `${MONTHS_ID[viewMonth]} ${viewYear}`;
      head.appendChild(title);

      const nav = document.createElement('div');
      nav.className = 'gz-cal-nav';

      const prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'gz-cal-nav-btn';
      prevBtn.setAttribute('aria-label', 'Bulan sebelumnya');
      prevBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>';
      prevBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        viewMonth -= 1;
        if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; }
        renderCalendar();
      });

      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'gz-cal-nav-btn';
      nextBtn.setAttribute('aria-label', 'Bulan berikutnya');
      nextBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>';
      nextBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        viewMonth += 1;
        if (viewMonth > 11) { viewMonth = 0; viewYear += 1; }
        renderCalendar();
      });

      nav.appendChild(prevBtn);
      nav.appendChild(nextBtn);
      head.appendChild(nav);
      pop.appendChild(head);

      const wdRow = document.createElement('div');
      wdRow.className = 'gz-cal-weekdays';
      WEEKDAYS_ID.forEach(w => {
        const el = document.createElement('span');
        el.textContent = w;
        wdRow.appendChild(el);
      });
      pop.appendChild(wdRow);

      const grid = document.createElement('div');
      grid.className = 'gz-cal-grid';

      const firstDay = new Date(viewYear, viewMonth, 1).getDay(); // 0=Sun..6=Sat
      const startOffset = (firstDay + 6) % 7; // Mon=0..Sun=6
      const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
      const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

      const todayIso = formatIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
      const curSelectedIso = parseIsoDate(inputEl.value) ? inputEl.value : '';

      for (let i = startOffset - 1; i >= 0; i--) {
        const d = prevMonthDays - i;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'gz-cal-day is-muted';
        btn.textContent = String(d);
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          let pm = viewMonth - 1;
          let py = viewYear;
          if (pm < 0) { pm = 11; py -= 1; }
          setValueAndClose(formatIsoDate(py, pm, d));
        });
        grid.appendChild(btn);
      }

      for (let d = 1; d <= daysInMonth; d++) {
        const iso = formatIsoDate(viewYear, viewMonth, d);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'gz-cal-day' + (iso === todayIso ? ' is-today' : '') + (iso === curSelectedIso ? ' is-selected' : '');
        btn.textContent = String(d);
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          setValueAndClose(iso);
        });
        grid.appendChild(btn);
      }

      const filled = startOffset + daysInMonth;
      const trailing = (7 - (filled % 7)) % 7;
      for (let d = 1; d <= trailing; d++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'gz-cal-day is-muted';
        btn.textContent = String(d);
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          let nm = viewMonth + 1;
          let ny = viewYear;
          if (nm > 11) { nm = 0; ny += 1; }
          setValueAndClose(formatIsoDate(ny, nm, d));
        });
        grid.appendChild(btn);
      }

      pop.appendChild(grid);

      const foot = document.createElement('div');
      foot.className = 'gz-cal-foot';

      const clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.className = 'gz-cal-foot-btn is-muted';
      clearBtn.textContent = 'Hapus';
      clearBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        setValueAndClose('');
      });

      const todayBtn = document.createElement('button');
      todayBtn.type = 'button';
      todayBtn.className = 'gz-cal-foot-btn is-accent';
      todayBtn.textContent = 'Hari ini';
      todayBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        setValueAndClose(todayIso);
      });

      foot.appendChild(clearBtn);
      foot.appendChild(todayBtn);
      pop.appendChild(foot);
    };

    renderCalendar();
    document.body.appendChild(pop);
    positionPopover(entry.trigger, pop, 286);
    activePop = pop;
    activeWrap = entry.wrap;
    entry.wrap.classList.add('is-open');
    entry.trigger.setAttribute('aria-expanded', 'true');
    global.requestAnimationFrame(() => pop.classList.add('is-open'));
  }

  function enhanceDate(inputEl) {
    if (!inputEl || inputEl.tagName !== 'INPUT' || inputEl.type !== 'date') return;
    if (dateRegistry.has(inputEl)) {
      syncDate(inputEl);
      return;
    }

    const wrap = document.createElement('div');
    wrap.className = 'gz-select-wrap gz-date-wrap';
    if (inputEl.parentNode) inputEl.parentNode.insertBefore(wrap, inputEl);
    wrap.appendChild(inputEl);
    inputEl.classList.add('gz-native-select-hidden');
    inputEl.setAttribute('tabindex', '-1');
    inputEl.setAttribute('aria-hidden', 'true');

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'gz-select-trigger gz-date-trigger';
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-expanded', 'false');

    const label = document.createElement('span');
    label.className = 'gz-select-label';
    trigger.appendChild(label);

    const ico = document.createElement('span');
    ico.className = 'gz-select-chevron';
    ico.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="3"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>';
    trigger.appendChild(ico);

    wrap.appendChild(trigger);
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      openDatePopover(inputEl);
    });
    inputEl.addEventListener('change', () => syncDate(inputEl));
    inputEl.addEventListener('input', () => syncDate(inputEl));

    dateRegistry.set(inputEl, { wrap, trigger, label });
    syncDate(inputEl);
  }

  function enhanceAll() {
    if (!document || typeof document.querySelectorAll !== 'function') return;
    document.querySelectorAll('select.field').forEach(enhanceSelect);
    document.querySelectorAll('input[type="date"].field').forEach(enhanceDate);
  }

  if (document && typeof document.addEventListener === 'function') {
    document.addEventListener('click', (e) => {
      if (activePop && activeWrap && !activePop.contains(e.target) && !activeWrap.contains(e.target)) {
        closeActive();
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && activePop) closeActive();
    });
  }
  if (global && typeof global.addEventListener === 'function') {
    global.addEventListener('resize', closeActive);
    global.addEventListener('scroll', (e) => {
      if (activePop && e.target && !activePop.contains(e.target)) {
        closeActive();
      }
    }, true);
  }

  global.GZCustomSelect = Object.freeze({
    enhanceAll,
    enhanceSelect,
    enhanceDate,
    syncSelect,
    syncDate,
    closeActive
  });
})(window);
