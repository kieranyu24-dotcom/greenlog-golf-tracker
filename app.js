(() => {
  const STORAGE_KEY = 'greenlog_rounds_v1';
  const PAR = 72;

  const SAMPLE_ROUNDS = [
    {
      id: 'sample-5',
      date: '2026-12-19',
      course: '남서울 CC',
      score: 81,
      putts: 29,
      fir: 71,
      memo: '올해 베스트 스코어 달성! 18홀 3퍼트 없이 안정적인 매니지먼트 플레이.'
    },
    {
      id: 'sample-4',
      date: '2026-12-12',
      course: '파주 CC',
      score: 84,
      putts: 30,
      fir: 64,
      memo: '드라이버 리듬이 아주 좋았고 후반 9홀 41타로 마무리. 컨디션 최상!'
    },
    {
      id: 'sample-3',
      date: '2026-12-01',
      course: '레이크사이드 동코스',
      score: 86,
      putts: 31,
      fir: 57,
      memo: '어프로치 거리감이 안정되며 보기 플레이 이상 유지. 파 세이브 6회 성공.'
    },
    {
      id: 'sample-2',
      date: '2026-11-22',
      course: '스카이72 바다코스',
      score: 89,
      putts: 33,
      fir: 50,
      memo: '티샷 방향은 나아졌지만 그린 스피드 적응이 느려 3퍼트가 3번 나옴.'
    },
    {
      id: 'sample-1',
      date: '2026-11-08',
      course: '베어즈베스트 청라',
      score: 92,
      putts: 34,
      fir: 43,
      memo: '해저드 실수 2회로 타수를 잃음. 바람이 강해 아이언 클럽 선택이 까다로웠음.'
    }
  ];

  // App State
  let rounds = loadRounds();
  let activeView = 'home';
  let activeMetric = 'score'; // 'score' | 'putts' | 'fir'
  let selectedChartIndex = null;
  let sortMode = 'date-desc';
  let searchQuery = '';
  let detailRoundId = null;
  let toastTimer = null;

  // DOM References
  const totalRoundsBadge = document.getElementById('total-rounds-badge');
  const kpiAvgScore = document.getElementById('kpi-avg-score');
  const kpiScorePar = document.getElementById('kpi-score-par');
  const kpiTrendPill = document.getElementById('kpi-trend-pill');
  const kpiTrendText = document.getElementById('kpi-trend-text');
  const kpiBestScore = document.getElementById('kpi-best-score');
  const kpiAvgPutts = document.getElementById('kpi-avg-putts');
  const kpiAvgFir = document.getElementById('kpi-avg-fir');

  const chartSvg = document.getElementById('trend-chart');
  const chartSubtitle = document.getElementById('chart-subtitle');
  const tooltipCourse = document.getElementById('tooltip-course');
  const tooltipDate = document.getElementById('tooltip-date');
  const tooltipValue = document.getElementById('tooltip-value');
  const tooltipExtra = document.getElementById('tooltip-extra');

  const homeRoundsList = document.getElementById('home-rounds-list');
  const allRoundsList = document.getElementById('all-rounds-list');
  const recordsFilteredCount = document.getElementById('records-filtered-count');
  const searchInput = document.getElementById('search-input');
  const btnClearSearch = document.getElementById('btn-clear-search');

  const viewHome = document.getElementById('view-home');
  const viewRecords = document.getElementById('view-records');
  const navHome = document.getElementById('nav-home');
  const navRecords = document.getElementById('nav-records');

  const formOverlay = document.getElementById('form-sheet-overlay');
  const formTitle = document.getElementById('form-sheet-title');
  const roundForm = document.getElementById('round-form');
  const inputId = document.getElementById('input-id');
  const inputDate = document.getElementById('input-date');
  const inputCourse = document.getElementById('input-course');
  const inputScore = document.getElementById('input-score');
  const inputPutts = document.getElementById('input-putts');
  const inputFir = document.getElementById('input-fir');
  const inputFirRange = document.getElementById('input-fir-range');
  const firHoleHint = document.getElementById('fir-hole-hint');
  const inputMemo = document.getElementById('input-memo');
  const formError = document.getElementById('form-error');
  const btnSubmitRound = document.getElementById('btn-submit-round');
  const courseQuickChips = document.getElementById('course-quick-chips');

  const detailOverlay = document.getElementById('detail-sheet-overlay');
  const detailDate = document.getElementById('detail-date');
  const detailCourseTitle = document.getElementById('detail-course-title');
  const detailScore = document.getElementById('detail-score');
  const detailPar = document.getElementById('detail-par');
  const detailPutts = document.getElementById('detail-putts');
  const detailPuttsHint = document.getElementById('detail-putts-hint');
  const detailFir = document.getElementById('detail-fir');
  const detailFirHint = document.getElementById('detail-fir-hint');
  const detailMemo = document.getElementById('detail-memo');

  const toastEl = document.getElementById('toast');

  // Persistence
  function loadRounds() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(SAMPLE_ROUNDS));
        return SAMPLE_ROUNDS.map((r) => ({ ...r }));
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : SAMPLE_ROUNDS.map((r) => ({ ...r }));
    } catch {
      return SAMPLE_ROUNDS.map((r) => ({ ...r }));
    }
  }

  function saveRounds() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(rounds));
    } catch {
      showToast('저장 공간이 부족해 저장에 실패했습니다.');
    }
  }

  // Formatting Helpers
  const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

  function parseLocalDate(isoDate) {
    const [y, m, d] = isoDate.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function formatShortDate(isoDate) {
    const dt = parseLocalDate(isoDate);
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${m}.${d}`;
  }

  function formatCardDate(isoDate) {
    const dt = parseLocalDate(isoDate);
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    const w = WEEKDAYS[dt.getDay()];
    return `${dt.getFullYear()}.${m}.${d} (${w})`;
  }

  function formatFullDate(isoDate) {
    const dt = parseLocalDate(isoDate);
    const w = WEEKDAYS[dt.getDay()];
    return `${dt.getFullYear()}년 ${dt.getMonth() + 1}월 ${dt.getDate()}일 (${w})`;
  }

  function formatParDelta(score) {
    const diff = score - PAR;
    if (diff === 0) return 'E';
    return diff > 0 ? `+${diff}` : `${diff}`;
  }

  function shortenCourse(name) {
    const cleaned = name
      .replace(/베어즈베스트/g, '베어즈')
      .replace(/레이크사이드/g, '레이크')
      .replace(/\s*(CC|GC|코스|컨트리클럽|동코스|서코스|남코스|북코스|바다코스|하늘코스)$/g, '')
      .replace(/\s+\S*코스$/, '')
      .trim();
    const base = cleaned || name;
    return base.length > 4 ? `${base.slice(0, 4)}…` : base;
  }

  function todayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getSortedByDateDesc(list) {
    return [...list].sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return b.id.localeCompare(a.id);
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add('hidden');
    }, 2400);
  }

  function updateFirHint(val) {
    const pct = Math.max(0, Math.min(100, Number(val) || 0));
    const holes = Math.round((pct / 100) * 14);
    firHoleHint.textContent = `(약 ${holes}/14홀)`;
    const pctStr = `${pct}%`;
    inputFirRange.style.background = `linear-gradient(to right, #2C6E52 0%, #2C6E52 ${pctStr}, #E3EFE8 ${pctStr}, #E3EFE8 100%)`;
  }

  // Rendering: KPIs
  function renderKPIs() {
    totalRoundsBadge.textContent = `${rounds.length} 라운드`;

    if (rounds.length === 0) {
      kpiAvgScore.textContent = '—';
      kpiScorePar.textContent = '기록 없음';
      kpiTrendText.textContent = '첫 라운드를 추가하세요';
      kpiTrendPill.className = 'hero-trend-pill neutral';
      kpiBestScore.innerHTML = '—';
      kpiAvgPutts.innerHTML = '—';
      kpiAvgFir.innerHTML = '—';
      return;
    }

    const avgScore = rounds.reduce((s, r) => s + r.score, 0) / rounds.length;
    const avgPutts = rounds.reduce((s, r) => s + r.putts, 0) / rounds.length;
    const avgFir = rounds.reduce((s, r) => s + r.fir, 0) / rounds.length;
    const best = Math.min(...rounds.map((r) => r.score));

    kpiAvgScore.textContent = avgScore.toFixed(1);
    const parDiff = avgScore - PAR;
    kpiScorePar.textContent = parDiff > 0 ? `+${parDiff.toFixed(1)}` : parDiff === 0 ? 'E' : parDiff.toFixed(1);
    kpiBestScore.innerHTML = `${best}<small>타</small>`;
    kpiAvgPutts.innerHTML = `${avgPutts.toFixed(1)}<small>개</small>`;
    kpiAvgFir.innerHTML = `${Math.round(avgFir)}<small>%</small>`;

    const recent5 = getSortedByDateDesc(rounds).slice(0, 5).reverse();
    if (recent5.length >= 2) {
      const diff = recent5[recent5.length - 1].score - recent5[0].score;
      if (diff < 0) {
        kpiTrendText.textContent = `▼ ${Math.abs(diff)}타 개선`;
        kpiTrendPill.className = 'hero-trend-pill';
      } else if (diff > 0) {
        kpiTrendText.textContent = `▲ ${diff}타 상승`;
        kpiTrendPill.className = 'hero-trend-pill warn';
      } else {
        kpiTrendText.textContent = '─ 타수 유지';
        kpiTrendPill.className = 'hero-trend-pill neutral';
      }
    } else {
      kpiTrendText.textContent = '추이 분석 준비중';
      kpiTrendPill.className = 'hero-trend-pill neutral';
    }
  }

  // Rendering: Interactive SVG Trend Chart (Recent 5 Rounds)
  function renderTrendChart() {
    const recent5 = getSortedByDateDesc(rounds).slice(0, 5).reverse();
    const W = 340;
    const H = 192;
    const padL = 26;
    const padR = 26;
    const padT = 32;
    const padB = 46;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    if (recent5.length === 0) {
      chartSvg.innerHTML = `<text class="chart-empty" x="${W / 2}" y="${H / 2}">표시할 라운드 기록이 없습니다</text>`;
      tooltipCourse.textContent = '기록 없음';
      tooltipDate.textContent = '';
      tooltipValue.textContent = '—';
      tooltipExtra.textContent = '';
      chartSubtitle.textContent = '라운드를 입력하면 그래프가 그려집니다';
      return;
    }

    if (selectedChartIndex === null || selectedChartIndex >= recent5.length) {
      selectedChartIndex = recent5.length - 1;
    }

    const metricMeta = {
      score: { label: '타수', unit: '타', fmt: (v) => `${v}`, avgFmt: (v) => `${v.toFixed(1)}타` },
      putts: { label: '퍼트', unit: '개', fmt: (v) => `${v}`, avgFmt: (v) => `${v.toFixed(1)}개` },
      fir: { label: '안착률', unit: '%', fmt: (v) => `${v}%`, avgFmt: (v) => `${Math.round(v)}%` }
    }[activeMetric];

    const values = recent5.map((r) => r[activeMetric]);
    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    const minVal = Math.min(...values, avg);
    const maxVal = Math.max(...values, avg);
    const spread = Math.max(maxVal - minVal, activeMetric === 'fir' ? 16 : 4);
    const yMin = minVal - spread * 0.34;
    const yMax = maxVal + spread * 0.32;

    chartSubtitle.textContent = `점선: 최근 ${recent5.length}경기 평균 ${metricMeta.avgFmt(avg)}`;

    const xOf = (i) => {
      if (recent5.length === 1) return padL + plotW / 2;
      return padL + (i / (recent5.length - 1)) * plotW;
    };
    const yOf = (val) => padT + ((yMax - val) / (yMax - yMin)) * plotH;

    const pts = recent5.map((r, i) => ({
      x: xOf(i),
      y: yOf(r[activeMetric]),
      val: r[activeMetric],
      round: r
    }));

    // Build smooth cubic bezier line path
    let linePath = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const cx = ((p0.x + p1.x) / 2).toFixed(1);
      linePath += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
    }

    const baseLineY = padT + plotH;
    const areaPath =
      pts.length > 1
        ? `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${baseLineY.toFixed(1)} L ${pts[0].x.toFixed(1)} ${baseLineY.toFixed(1)} Z`
        : '';

    const avgY = yOf(avg);
    const gridYs = [padT, padT + plotH * 0.5, baseLineY];

    // Update tooltip bar with selected round
    const sel = pts[selectedChartIndex].round;
    tooltipCourse.textContent = sel.course;
    tooltipDate.textContent = formatShortDate(sel.date);
    tooltipValue.textContent = `${metricMeta.fmt(sel[activeMetric])}${activeMetric === 'fir' ? '' : metricMeta.unit}`;
    if (activeMetric === 'score') {
      tooltipExtra.textContent = `퍼트 ${sel.putts} · FIR ${sel.fir}%`;
    } else if (activeMetric === 'putts') {
      tooltipExtra.textContent = `${sel.score}타 · FIR ${sel.fir}%`;
    } else {
      tooltipExtra.textContent = `${sel.score}타 · 퍼트 ${sel.putts}`;
    }

    const gridHtml = gridYs
      .map(
        (gy) =>
          `<line class="chart-grid-line" x1="${padL - 8}" y1="${gy.toFixed(1)}" x2="${W - padR + 8}" y2="${gy.toFixed(1)}" />`
      )
      .join('');

    const avgLabelText = `평균 ${metricMeta.avgFmt(avg).replace(/타|개$/, '')}`;
    const avgLineHtml = `
      <line class="chart-avg-line" x1="${padL - 8}" y1="${avgY.toFixed(1)}" x2="${W - padR + 8}" y2="${avgY.toFixed(1)}" />
      <rect x="${W - padR - 48}" y="${(avgY - 15).toFixed(1)}" width="56" height="14" rx="4" fill="#FFFFFF" fill-opacity="0.95" />
      <text class="chart-avg-label" x="${W - padR + 5}" y="${(avgY - 5).toFixed(1)}" text-anchor="end">${avgLabelText}</text>
    `;

    const nodesHtml = pts
      .map((p, idx) => {
        const isSel = idx === selectedChartIndex;
        const placeBelow = p.val < avg && p.y < baseLineY - 14;
        const labelY = placeBelow
          ? Math.min(baseLineY + 12, p.y + (isSel ? 21 : 18))
          : Math.max(15, p.y - (isSel ? 15 : 12));
        return `
          <g class="chart-node-hit" data-chart-idx="${idx}" role="button" tabindex="0" aria-label="${escapeHtml(p.round.course)} ${p.round.date} ${metricMeta.fmt(p.val)}${activeMetric === 'fir' ? '' : metricMeta.unit}">
            ${isSel ? `<circle class="chart-node-ring" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="12" />` : ''}
            <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="20" fill="transparent" />
            <circle class="chart-node-dot ${isSel ? 'selected' : ''}" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${isSel ? 5.8 : 4.6}" />
            <text class="chart-point-label ${isSel ? 'selected' : ''}" x="${p.x.toFixed(1)}" y="${labelY.toFixed(1)}" text-anchor="middle">${metricMeta.fmt(p.val)}</text>
            <text class="chart-axis-date" x="${p.x.toFixed(1)}" y="${(H - 22).toFixed(1)}" text-anchor="middle">${formatShortDate(p.round.date)}</text>
            <text class="chart-axis-course" x="${p.x.toFixed(1)}" y="${(H - 8).toFixed(1)}" text-anchor="middle">${escapeHtml(shortenCourse(p.round.course))}</text>
          </g>
        `;
      })
      .join('');

    chartSvg.innerHTML = `
      <defs>
        <linearGradient id="chartAreaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#2C6E52" stop-opacity="0.22" />
          <stop offset="100%" stop-color="#2C6E52" stop-opacity="0.01" />
        </linearGradient>
      </defs>
      ${gridHtml}
      ${areaPath ? `<path d="${areaPath}" fill="url(#chartAreaGrad)" />` : ''}
      ${avgLineHtml}
      ${pts.length > 1 ? `<path class="chart-line-path" d="${linePath}" />` : ''}
      ${nodesHtml}
    `;

    chartSvg.querySelectorAll('.chart-node-hit').forEach((node) => {
      const selectNode = () => {
        selectedChartIndex = Number(node.dataset.chartIdx);
        renderTrendChart();
      };
      node.addEventListener('click', selectNode);
      node.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectNode();
        }
      });
    });
  }

  // Rendering: Round Card HTML
  function createRoundCardHTML(round, bestScore) {
    const isBest = rounds.length >= 2 && round.score === bestScore;
    const parStr = formatParDelta(round.score);
    const isHighScore = round.score - PAR > 18;
    const memoText = round.memo ? escapeHtml(round.memo) : '메모 없음';

    return `
      <button type="button" class="round-card" data-round-id="${escapeHtml(round.id)}" aria-label="${escapeHtml(round.course)} ${round.score}타 상세보기">
        <div class="rc-top">
          <div class="rc-course-wrap">
            <div class="rc-date-row">
              <span class="rc-date">${formatCardDate(round.date)}</span>
              ${isBest ? '<span class="rc-best-tag">베스트</span>' : ''}
            </div>
            <span class="rc-course">${escapeHtml(round.course)}</span>
          </div>
          <div class="rc-score-wrap">
            <span class="rc-score">${round.score}</span>
            <span class="rc-score-par ${isHighScore ? 'high' : ''}">${parStr}</span>
          </div>
        </div>
        <div class="rc-stats-row">
          <span class="stat-pill">퍼트 <strong>${round.putts}</strong></span>
          <span class="stat-pill">페어웨이 안착 <strong>${round.fir}%</strong></span>
        </div>
        <p class="rc-memo ${round.memo ? '' : 'empty'}">${memoText}</p>
      </button>
    `;
  }

  function bindRoundCardClicks(container) {
    container.querySelectorAll('.round-card').forEach((btn) => {
      btn.addEventListener('click', () => openDetailSheet(btn.dataset.roundId));
    });
  }

  function renderHomeList() {
    if (rounds.length === 0) {
      homeRoundsList.innerHTML = `
        <div class="empty-state">
          <h3>아직 라운드 기록이 없어요</h3>
          <p>아래 <strong>기록하기</strong> 버튼을 눌러 첫 라운드를 남겨보세요.</p>
        </div>
      `;
      return;
    }
    const best = Math.min(...rounds.map((r) => r.score));
    const recent = getSortedByDateDesc(rounds).slice(0, 5);
    homeRoundsList.innerHTML = recent.map((r) => createRoundCardHTML(r, best)).join('');
    bindRoundCardClicks(homeRoundsList);
  }

  function renderAllRecordsList() {
    const q = searchQuery.trim().toLowerCase();
    let list = [...rounds];

    if (q) {
      list = list.filter(
        (r) => r.course.toLowerCase().includes(q) || (r.memo || '').toLowerCase().includes(q)
      );
    }

    if (sortMode === 'date-desc') {
      list = getSortedByDateDesc(list);
    } else if (sortMode === 'score-asc') {
      list.sort((a, b) => a.score - b.score || b.date.localeCompare(a.date));
    } else if (sortMode === 'fir-desc') {
      list.sort((a, b) => b.fir - a.fir || b.date.localeCompare(a.date));
    }

    recordsFilteredCount.textContent = `총 ${list.length}건`;

    if (list.length === 0) {
      allRoundsList.innerHTML = `
        <div class="empty-state">
          <h3>${q ? '검색 결과가 없습니다' : '저장된 기록이 없습니다'}</h3>
          <p>${q ? '다른 골프장명이나 메모 키워드로 검색해보세요.' : '새 라운드를 추가하거나 샘플 기록을 다시 불러올 수 있습니다.'}</p>
        </div>
      `;
      return;
    }

    const best = Math.min(...rounds.map((r) => r.score));
    allRoundsList.innerHTML = list.map((r) => createRoundCardHTML(r, best)).join('');
    bindRoundCardClicks(allRoundsList);
  }

  function renderAll() {
    renderKPIs();
    renderTrendChart();
    renderHomeList();
    renderAllRecordsList();
  }

  // View Switching
  function switchView(viewName) {
    activeView = viewName;
    const isHome = viewName === 'home';
    viewHome.classList.toggle('active', isHome);
    viewRecords.classList.toggle('active', !isHome);

    navHome.classList.toggle('active', isHome);
    navRecords.classList.toggle('active', !isHome);

    navHome.setAttribute('aria-current', isHome ? 'page' : 'false');
    navRecords.setAttribute('aria-current', !isHome ? 'page' : 'false');

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Course Quick Chips inside Add Form
  function renderCourseQuickChips() {
    const uniqueCourses = [];
    for (const r of getSortedByDateDesc(rounds)) {
      if (!uniqueCourses.includes(r.course)) {
        uniqueCourses.push(r.course);
      }
      if (uniqueCourses.length >= 4) break;
    }

    if (uniqueCourses.length === 0) {
      courseQuickChips.innerHTML = '';
      return;
    }

    courseQuickChips.innerHTML = uniqueCourses
      .map((c) => `<button type="button" class="quick-chip" data-course="${escapeHtml(c)}">${escapeHtml(c)}</button>`)
      .join('');

    courseQuickChips.querySelectorAll('.quick-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        inputCourse.value = chip.dataset.course;
        inputCourse.focus();
      });
    });
  }

  // Add / Edit Form Sheet
  function openFormSheet(editingRound = null) {
    formError.classList.add('hidden');
    formError.textContent = '';
    renderCourseQuickChips();

    if (editingRound) {
      formTitle.textContent = '라운드 기록 수정';
      btnSubmitRound.textContent = '수정 완료';
      inputId.value = editingRound.id;
      inputDate.value = editingRound.date;
      inputCourse.value = editingRound.course;
      inputScore.value = editingRound.score;
      inputPutts.value = editingRound.putts;
      inputFir.value = editingRound.fir;
      inputFirRange.value = editingRound.fir;
      inputMemo.value = editingRound.memo || '';
    } else {
      formTitle.textContent = '새 라운드 기록';
      btnSubmitRound.textContent = '라운드 저장';
      inputId.value = '';
      inputDate.value = todayISO();
      inputCourse.value = '';
      inputScore.value = 84;
      inputPutts.value = 30;
      inputFir.value = 64;
      inputFirRange.value = 64;
      inputMemo.value = '';
    }

    updateFirHint(inputFir.value);
    formOverlay.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeFormSheet() {
    formOverlay.classList.add('hidden');
    document.body.style.overflow = '';
  }

  // Detail Sheet
  function openDetailSheet(roundId) {
    const round = rounds.find((r) => r.id === roundId);
    if (!round) return;
    detailRoundId = round.id;

    detailDate.textContent = formatFullDate(round.date);
    detailCourseTitle.textContent = round.course;
    detailScore.textContent = round.score;
    detailPar.textContent = `${formatParDelta(round.score)} vs 파${PAR}`;
    detailPutts.textContent = round.putts;
    detailPuttsHint.textContent = `홀당 ${(round.putts / 18).toFixed(1)}개`;
    detailFir.textContent = `${round.fir}%`;
    detailFirHint.textContent = `약 ${Math.round((round.fir / 100) * 14)}/14홀`;
    detailMemo.textContent = round.memo || '작성된 메모가 없습니다.';

    detailOverlay.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeDetailSheet() {
    detailOverlay.classList.add('hidden');
    detailRoundId = null;
    document.body.style.overflow = '';
  }

  // Event Listeners
  navHome.addEventListener('click', () => switchView('home'));
  navRecords.addEventListener('click', () => switchView('records'));
  document.getElementById('btn-see-all').addEventListener('click', () => switchView('records'));
  document.getElementById('btn-open-add').addEventListener('click', () => openFormSheet());

  // Metric Switcher on Chart
  document.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeMetric = btn.dataset.metric;
      document.querySelectorAll('.seg-btn').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      renderTrendChart();
    });
  });

  // Search & Sort on Records View
  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    btnClearSearch.classList.toggle('hidden', !searchQuery);
    renderAllRecordsList();
  });

  btnClearSearch.addEventListener('click', () => {
    searchQuery = '';
    searchInput.value = '';
    btnClearSearch.classList.add('hidden');
    renderAllRecordsList();
    searchInput.focus();
  });

  document.querySelectorAll('.sort-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      sortMode = chip.dataset.sort;
      document.querySelectorAll('.sort-chip').forEach((c) => c.classList.toggle('active', c === chip));
      renderAllRecordsList();
    });
  });

  document.getElementById('btn-restore-samples').addEventListener('click', () => {
    rounds = SAMPLE_ROUNDS.map((r) => ({ ...r }));
    selectedChartIndex = null;
    saveRounds();
    renderAll();
    showToast('샘플 기록 5건을 불러왔습니다.');
  });

  // Sheet close handlers
  document.getElementById('btn-close-form').addEventListener('click', closeFormSheet);
  document.getElementById('btn-close-detail').addEventListener('click', closeDetailSheet);
  document.querySelectorAll('.sheet-backdrop').forEach((bd) => {
    bd.addEventListener('click', () => {
      if (bd.dataset.close === 'form') closeFormSheet();
      if (bd.dataset.close === 'detail') closeDetailSheet();
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!formOverlay.classList.contains('hidden')) closeFormSheet();
      if (!detailOverlay.classList.contains('hidden')) closeDetailSheet();
    }
  });

  // Stepper buttons
  document.querySelectorAll('.stepper-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.target);
      const step = Number(btn.dataset.step);
      const min = Number(target.min);
      const max = Number(target.max);
      const next = Math.max(min, Math.min(max, (Number(target.value) || min) + step));
      target.value = next;
    });
  });

  // Fairway slider + number sync
  inputFirRange.addEventListener('input', (e) => {
    inputFir.value = e.target.value;
    updateFirHint(e.target.value);
  });

  inputFir.addEventListener('input', (e) => {
    const val = e.target.value;
    if (val !== '') {
      const clamped = Math.max(0, Math.min(100, Number(val)));
      inputFirRange.value = clamped;
      updateFirHint(clamped);
    }
  });

  document.querySelectorAll('.preset-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const val = chip.dataset.fir;
      inputFir.value = val;
      inputFirRange.value = val;
      updateFirHint(val);
    });
  });

  // Save Round (Create / Update)
  roundForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const date = inputDate.value.trim();
    const course = inputCourse.value.trim();
    const score = Number(inputScore.value);
    const putts = Number(inputPutts.value);
    const fir = Number(inputFir.value);
    const memo = inputMemo.value.trim();

    if (!date) {
      return showFormError('날짜를 선택해주세요.');
    }
    if (!course) {
      inputCourse.focus();
      return showFormError('골프장 이름을 입력해주세요.');
    }
    if (!Number.isFinite(score) || score < 50 || score > 180) {
      return showFormError('총타수는 50~180 사이 숫자로 입력해주세요.');
    }
    if (!Number.isFinite(putts) || putts < 10 || putts > 70) {
      return showFormError('퍼트수는 10~70 사이 숫자로 입력해주세요.');
    }
    if (!Number.isFinite(fir) || fir < 0 || fir > 100) {
      return showFormError('페어웨이 안착률은 0~100% 사이로 입력해주세요.');
    }

    const editId = inputId.value;
    if (editId) {
      const idx = rounds.findIndex((r) => r.id === editId);
      if (idx !== -1) {
        rounds[idx] = { id: editId, date, course, score, putts, fir, memo };
      }
      saveRounds();
      selectedChartIndex = null;
      renderAll();
      closeFormSheet();
      showToast('라운드 기록이 수정되었습니다.');
    } else {
      const newRound = {
        id: `r-${Date.now()}`,
        date,
        course,
        score,
        putts,
        fir,
        memo
      };
      rounds.unshift(newRound);
      saveRounds();
      selectedChartIndex = null;
      renderAll();
      closeFormSheet();
      showToast(`${course} ${score}타 기록이 저장되었습니다!`);
    }
  });

  function showFormError(msg) {
    formError.textContent = msg;
    formError.classList.remove('hidden');
  }

  // Detail Actions
  document.getElementById('btn-edit-round').addEventListener('click', () => {
    const target = rounds.find((r) => r.id === detailRoundId);
    if (!target) return;
    closeDetailSheet();
    openFormSheet(target);
  });

  document.getElementById('btn-delete-round').addEventListener('click', () => {
    if (!detailRoundId) return;
    const target = rounds.find((r) => r.id === detailRoundId);
    rounds = rounds.filter((r) => r.id !== detailRoundId);
    saveRounds();
    selectedChartIndex = null;
    renderAll();
    closeDetailSheet();
    if (target) {
      showToast(`${target.course} 기록이 삭제되었습니다.`);
    }
  });

  // Initial Render
  renderAll();
})();
