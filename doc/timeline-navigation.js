function initPatientDetails() {
  const anchor = document.querySelector('.patient-details-anchor');
  const trigger = anchor.querySelector('.patient-details-trigger');
  const panel = document.getElementById('patientDetailPanel');
  const summary = document.querySelector('.patient-cancer-summary');
  const cohortSummary = document.querySelector('.patient-cohort-summary');
  const cohort = panel.querySelector('.patient-cohort-description').textContent.trim();
  cohortSummary.textContent = cohort.split('：')[0];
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

function initBaseDateNavigation(timepoints, renderColumns) {
  const select = document.getElementById('baseDateSelect');
  const scroll = document.getElementById('tlScroll');
  const table = document.getElementById('tlTable');
  const head = document.getElementById('tlHead');
  const lane = head.querySelector('.col-label');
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
      select.add(new Option(`${timepoint.baseDate}　${timepoint.date}`, timepoint.id));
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
    target?.setAttribute('aria-current', 'location');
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
