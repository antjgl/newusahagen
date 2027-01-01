/**
 * Usaha GEN Z — Theme-Aware Custom Dropdown Select
 * Matches Emerald / Sage Light & Dark Mode tokens with smooth animations.
 * Keeps native <select> elements synced (ID, value, disabled state, change events).
 */
(function (global) {
  'use strict';

  const registry = new Map();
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
      const btn = activeWrap.querySelector('.gz-select-trigger');
      if (btn) btn.setAttribute('aria-expanded', 'false');
      activeWrap = null;
    }
  }

  function positionPopover(triggerEl, popEl) {
    if (!triggerEl || typeof triggerEl.getBoundingClientRect !== 'function') return;
    const rect = triggerEl.getBoundingClientRect();
    const vw = global.innerWidth || 1024;
    const vh = global.innerHeight || 768;
    const minW = Math.max(rect.width, 168);
    const maxW = Math.min(vw - 20, 340);
    popEl.style.minWidth = `${Math.min(minW, maxW)}px`;
    popEl.style.maxWidth = `${maxW}px`;

    const popRect = popEl.getBoundingClientRect();
    const popW = popRect.width || minW;
    const popH = popRect.height || 240;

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

  function syncSelect(selectEl) {
    if (!selectEl) return;
    const entry = registry.get(selectEl);
    if (!entry) return;
    const options = Array.from(selectEl.options || []);
    const selected = options.find(o => o.value === selectEl.value) || options[0];
    entry.label.textContent = selected ? selected.textContent : 'Pilih...';
    entry.trigger.disabled = Boolean(selectEl.disabled);
  }

  function openPopover(selectEl) {
    const entry = registry.get(selectEl);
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

    global.requestAnimationFrame(() => {
      pop.classList.add('is-open');
    });
  }

  function enhanceSelect(selectEl) {
    if (!selectEl || selectEl.tagName !== 'SELECT') return;
    if (registry.has(selectEl)) {
      syncSelect(selectEl);
      return;
    }

    const wrap = document.createElement('div');
    wrap.className = 'gz-select-wrap' + (selectEl.id === 'monthFilter' ? ' is-header-select' : '');
    if (selectEl.parentNode) {
      selectEl.parentNode.insertBefore(wrap, selectEl);
    }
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
      openPopover(selectEl);
    });

    selectEl.addEventListener('change', () => syncSelect(selectEl));

    registry.set(selectEl, { wrap, trigger, label });
    syncSelect(selectEl);
  }

  function enhanceAll() {
    if (!document || typeof document.querySelectorAll !== 'function') return;
    document.querySelectorAll('select.field').forEach(enhanceSelect);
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
    syncSelect,
    closeActive
  });
})(window);
