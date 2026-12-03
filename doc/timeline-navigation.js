function initPatientDetails() {
  const anchor = document.querySelector('.patient-details-anchor');
  const trigger = anchor.querySelector('.patient-details-trigger');
  const panel = document.getElementById('patientDetailPanel');
  const summary = document.querySelector('.patient-cancer-summary');
  const cohortSummary = document.querySelector('.patient-cohort-summary');
  const cohort = panel.querySelector('.patient-cohort-description').textContent.trim();
  cohortSummary.textContent = cohort.split('：')[0].replace(/^コホート/, 'Cohort ');
  cohortSummary.title = cohort;
  const cancerTypes = Array.from(panel.querySelectorAll('.patient-cancer-types li'), item => item.textContent.trim());
  const additionalTypes = cancerTypes.length > 2 ? ` ほか${cancerTypes.length - 2}件` : '';
  summary.textContent = (cancerTypes.slice(0, 2).join('・') || '—') + additionalTypes;

  function setOpen(open) {
    panel.hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
  }

  trigger.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') setOpen(true);
  });
  anchor.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse' && !anchor.querySelector(':focus-visible')) setOpen(false);
  });
  trigger.addEventListener('click', event => setOpen(event.pointerType === 'mouse' || panel.hidden));
  anchor.addEventListener('focusout', event => {
    if (!anchor.contains(event.relatedTarget)) setOpen(false);
  });
  document.addEventListener('pointerdown', event => {
    if (!panel.hidden && !anchor.contains(event.target)) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || panel.hidden) return;
    if (panel.contains(document.activeElement)) trigger.focus();
    setOpen(false);
  });
}

initPatientDetails();

const timepointDateFormat = new Intl.DateTimeFormat('ja-JP', { timeZone: 'UTC' });

function formatTimepointDate(date, offset = 0) {
  const day = new Date(date);
  day.setUTCDate(day.getUTCDate() + offset);
  return timepointDateFormat.format(day);
}

function renderTimepointHeaders(timepoints) {
  const row = document.getElementById('tlHead').rows[0];
  row.closest('table').style.setProperty('--timepoint-count', timepoints.length);
  while (row.cells.length > 1) row.deleteCell(1);
  const columns = timepoints.map(tp =>
    `<th id="th-${tp.id}" data-tp-id="${tp.id}" scope="col" tabindex="0"><div class="tp-header">
      <span class="tp-name"><span class="tp-clip">${tp.name}</span></span>
      <span class="tp-window"><span class="tp-clip">[${formatTimepointDate(tp.date, -14)} ~ ${formatTimepointDate(tp.date, 14)}]</span></span>
      <time class="tp-date" datetime="${tp.date}"><span class="tp-clip">${formatTimepointDate(tp.date)}</span></time>
    </div></th>`);
  row.insertAdjacentHTML('beforeend', columns.join(''));
}

function initTimepointTooltip(head, scroll) {
  const tooltip = document.createElement('div');
  tooltip.className = 'timepoint-tooltip';
  tooltip.setAttribute('aria-hidden', 'true');
  tooltip.hidden = true;
  document.body.append(tooltip);

  function show(event) {
    const column = event.target.closest('th[data-tp-id]');
    if (!column || column.contains(event.relatedTarget)) return;
    const fields = Array.from(column.querySelectorAll('.tp-clip'));
    if (!fields.some(field => field.scrollWidth > field.clientWidth)) return;

    tooltip.textContent = fields.map(field => field.textContent).join('\n');
    tooltip.hidden = false;
    const bounds = column.getBoundingClientRect();
    const rightLimit = document.documentElement.clientWidth - tooltip.offsetWidth - 8;
    tooltip.style.left = `${Math.max(8, Math.min(bounds.left, rightLimit))}px`;
    tooltip.style.top = `${Math.min(bounds.bottom + 5, window.innerHeight - tooltip.offsetHeight - 8)}px`;
  }

  function hide() { tooltip.hidden = true; }
  head.addEventListener('pointerover', show);
  head.addEventListener('pointerout', event => {
    const column = event.target.closest('th[data-tp-id]');
    if (column && !column.contains(event.relatedTarget)) hide();
  });
  head.addEventListener('focusin', show);
  head.addEventListener('focusout', hide);
  head.addEventListener('keydown', event => { if (event.key === 'Escape') hide(); });
  scroll.addEventListener('scroll', hide);
  window.addEventListener('resize', hide);
  return hide;
}

function initBaseDateNavigation(timepoints, renderColumns) {
  const select = document.getElementById('baseDateSelect');
  const scroll = document.getElementById('tlScroll');
  const table = document.getElementById('tlTable');
  const head = document.getElementById('tlHead');
  const hideTimepointTooltip = initTimepointTooltip(head, scroll);
  const lane = head.querySelector('.col-label');
  lane.insertAdjacentHTML('afterbegin', `<div class="tp-header tp-labels">
    <span>Timepoint</span>
    <span>計画区間</span>
    <span>実際の日付</span>
  </div>`);
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.id = 'timelineHistoryToggle';
  toggle.className = 'timeline-history-toggle';
  toggle.setAttribute('aria-controls', table.id);
  const tooltip = document.createElement('span');
  tooltip.className = 'timeline-history-tooltip';
  tooltip.setAttribute('aria-hidden', 'true');
  toggle.append(tooltip);
  lane.append(toggle);
  const highlight = document.createElement('div');
  highlight.className = 'base-date-column';
  highlight.setAttribute('aria-hidden', 'true');
  scroll.append(highlight);

  let target = null;
  let selectedIndex = -1;
  let expanded = false;
  for (const timepoint of timepoints) {
    if (timepoint.baseDate) {
      const label = `${formatTimepointDate(timepoint.date)} (${timepoint.baseDate})`;
      select.add(new Option(label, timepoint.id));
    }
  }

  function alignHighlight() {
    if (!target) return;
    const columnBounds = target.getBoundingClientRect();
    const tableBounds = table.getBoundingClientRect();
    const columnLeft = columnBounds.left - tableBounds.left;
    highlight.style.left = `${columnLeft}px`;
    highlight.style.width = `${columnBounds.width}px`;
    highlight.style.height = `${tableBounds.height}px`;
  }
  const resizeObserver = new ResizeObserver(alignHighlight);

  function render() {
    hideTimepointTooltip();
    const selected = timepoints[selectedIndex];
    toggle.hidden = selectedIndex <= 0;
    toggle.setAttribute('aria-expanded', String(expanded));
    const label = expanded ? '折りたたむ' : 'すべて表示';
    toggle.setAttribute('aria-label', label);
    tooltip.textContent = label;

    resizeObserver.disconnect();
    scroll.scrollLeft = 0;
    renderColumns(expanded ? 0 : Math.max(0, selectedIndex));
    target = selected ? document.getElementById(`th-${selected.id}`) : null;
    highlight.hidden = !target;
    if (target) {
      target.setAttribute('aria-current', 'location');
      target.querySelector('.tp-name').insertAdjacentHTML('afterbegin', '<span role="img" aria-label="基準日">⭐</span>');
    }
    alignHighlight();
    resizeObserver.observe(table);
    for (const column of head.rows[0].cells) resizeObserver.observe(column);
  }

  select.addEventListener('change', () => {
    selectedIndex = timepoints.findIndex(tp => tp.id === select.value);
    expanded = false;
    render();
  });
  toggle.addEventListener('click', () => {
    expanded = !expanded;
    render();
  });
  select.value = '';
  render();
  document.fonts?.ready.then(alignHighlight);
}
