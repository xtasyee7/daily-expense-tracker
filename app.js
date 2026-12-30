(() => {
  'use strict';

  /* ==================== 常量与配置 ==================== */
  const STORAGE_KEYS = {
    items: 'expense_tracker_items_v1',
    budget: 'expense_tracker_budget_v1',
    theme: 'expense_tracker_theme_v1',
    initialized: 'expense_tracker_init_v1',
  };

  const DEFAULT_BUDGET = 150;

  const CATEGORIES = [
    {
      id: 'food',
      name: '餐饮美食',
      icon: 'utensils',
      color: '#F97316',
      bgLight: '#FFF7ED',
      bgDark: 'rgba(249, 115, 22, 0.16)',
      ring: 'rgba(249, 115, 22, 0.22)',
    },
    {
      id: 'transport',
      name: '交通出行',
      icon: 'train-front',
      color: '#3B82F6',
      bgLight: '#EFF6FF',
      bgDark: 'rgba(59, 130, 246, 0.16)',
      ring: 'rgba(59, 130, 246, 0.22)',
    },
    {
      id: 'shopping',
      name: '日常购物',
      icon: 'shopping-bag',
      color: '#8B5CF6',
      bgLight: '#F5F3FF',
      bgDark: 'rgba(139, 92, 246, 0.16)',
      ring: 'rgba(139, 92, 246, 0.22)',
    },
    {
      id: 'home',
      name: '居家固定',
      icon: 'home',
      color: '#06B6D4',
      bgLight: '#ECFEFF',
      bgDark: 'rgba(6, 182, 212, 0.16)',
      ring: 'rgba(6, 182, 212, 0.22)',
    },
    {
      id: 'entertainment',
      name: '休闲娱乐',
      icon: 'gamepad-2',
      color: '#EC4899',
      bgLight: '#FDF2F8',
      bgDark: 'rgba(236, 72, 153, 0.16)',
      ring: 'rgba(236, 72, 153, 0.22)',
    },
    {
      id: 'other',
      name: '其他杂项',
      icon: 'more-horizontal',
      color: '#64748B',
      bgLight: '#F1F5F9',
      bgDark: 'rgba(100, 116, 139, 0.22)',
      ring: 'rgba(100, 116, 139, 0.24)',
    },
  ];

  const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
  const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

  /* ==================== 应用状态 ==================== */
  const nowInit = new Date();
  const state = {
    items: [],
    dailyBudget: DEFAULT_BUDGET,
    selectedCategory: 'food',
    doughnutRange: 'month', // 'today' | 'week' | 'month'
    selectedYear: nowInit.getFullYear(),
    selectedMonth: nowInit.getMonth() + 1, // 1..12
    searchQuery: '',
    filterYear: 'all', // 'all' | 'YYYY'
    filterMonth: 'all', // 'all' | '01'..'12'
    filterDate: '',
    selectedItemId: null,
  };

  let categoryChart = null;
  let weeklyChart = null;
  let lastDeletedItem = null;

  /* ==================== DOM 引用 ==================== */
  const el = {
    headerSubtitle: document.getElementById('header-subtitle'),
    btnPrevMonth: document.getElementById('btn-prev-month'),
    btnNextMonth: document.getElementById('btn-next-month'),
    selectYear: document.getElementById('select-year'),
    selectMonth: document.getElementById('select-month'),
    btnCurrentMonth: document.getElementById('btn-current-month'),
    btnExportCsv: document.getElementById('btn-export-csv'),
    btnExportJson: document.getElementById('btn-export-json'),
    btnImportJson: document.getElementById('btn-import-json'),
    inputImportFile: document.getElementById('input-import-file'),
    btnClearData: document.getElementById('btn-clear-data'),
    btnThemeToggle: document.getElementById('btn-theme-toggle'),

    statTodayTotal: document.getElementById('stat-today-total'),
    statTodayCount: document.getElementById('stat-today-count'),
    statMonthLabel: document.getElementById('stat-month-label'),
    statMonthTotal: document.getElementById('stat-month-total'),
    statMonthMeta: document.getElementById('stat-month-meta'),
    statYearLabel: document.getElementById('stat-year-label'),
    statYearTotal: document.getElementById('stat-year-total'),
    statYearMeta: document.getElementById('stat-year-meta'),
    statRemaining: document.getElementById('stat-remaining'),
    budgetDisplayBtn: document.getElementById('budget-display-btn'),
    budgetDisplayValue: document.getElementById('budget-display-value'),
    budgetEditGroup: document.getElementById('budget-edit-group'),
    budgetEditInput: document.getElementById('budget-edit-input'),
    budgetStatusBadge: document.getElementById('budget-status-badge'),
    budgetProgressPercent: document.getElementById('budget-progress-percent'),
    budgetProgressTrack: document.getElementById('budget-progress-track'),
    budgetProgressFill: document.getElementById('budget-progress-fill'),
    progressScaleMax: document.getElementById('progress-scale-max'),

    expenseForm: document.getElementById('expense-form'),
    inputAmount: document.getElementById('input-amount'),
    categorySelector: document.getElementById('category-selector'),
    inputNote: document.getElementById('input-note'),
    inputDate: document.getElementById('input-date'),
    quickShortcuts: document.getElementById('quick-shortcuts'),

    listSummaryBadge: document.getElementById('list-summary-badge'),
    filterSearch: document.getElementById('filter-search'),
    btnClearSearch: document.getElementById('btn-clear-search'),
    filterYear: document.getElementById('filter-year'),
    filterMonth: document.getElementById('filter-month'),
    filterDate: document.getElementById('filter-date'),
    btnClearDate: document.getElementById('btn-clear-date'),
    expenseList: document.getElementById('expense-list'),

    doughnutRangeTabs: document.getElementById('doughnut-range-tabs'),
    tabMonthBtn: document.getElementById('tab-month-btn'),
    tabYearBtn: document.getElementById('tab-year-btn'),
    doughnutBody: document.getElementById('doughnut-body'),
    doughnutEmpty: document.getElementById('doughnut-empty'),
    doughnutCenterLabel: document.getElementById('doughnut-center-label'),
    doughnutCenterValue: document.getElementById('doughnut-center-value'),
    doughnutCenterSub: document.getElementById('doughnut-center-sub'),
    categoryLegend: document.getElementById('category-legend'),
    chartCategory: document.getElementById('chart-category'),

    weeklyAvgLabel: document.getElementById('weekly-avg-label'),
    barLegendBudget: document.getElementById('bar-legend-budget'),
    chartWeekly: document.getElementById('chart-weekly'),

    clearModal: document.getElementById('clear-modal'),
    btnCancelClear: document.getElementById('btn-cancel-clear'),
    btnConfirmClear: document.getElementById('btn-confirm-clear'),
    toastContainer: document.getElementById('toast-container'),
  };

  /* ==================== 工具函数 ==================== */
  function isDark() {
    return document.documentElement.getAttribute('data-theme') === 'dark';
  }

  function getCategory(id) {
    return CATEGORY_MAP[id] || CATEGORY_MAP.other;
  }

  function getCategoryBg(cat) {
    return isDark() ? cat.bgDark : cat.bgLight;
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function formatDateYMD(dateObj) {
    return `${dateObj.getFullYear()}-${pad2(dateObj.getMonth() + 1)}-${pad2(dateObj.getDate())}`;
  }

  function getTodayStr() {
    return formatDateYMD(new Date());
  }

  function getOffsetDateStr(daysAgo) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - daysAgo);
    return formatDateYMD(d);
  }

  function getCurrentTimeHM() {
    const d = new Date();
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }

  function roundMoney(num) {
    return Math.round((Number(num) + Number.EPSILON) * 100) / 100;
  }

  function formatMoney(num) {
    return `¥${roundMoney(num).toFixed(2)}`;
  }

  function formatMoneyCompact(num) {
    const val = roundMoney(num);
    return Number.isInteger(val) ? `¥${val}` : `¥${val.toFixed(2)}`;
  }

  function formatDisplayDate(ymd) {
    const today = getTodayStr();
    const yesterday = getOffsetDateStr(1);
    if (ymd === today) return `今天 (${ymd.replace(/-/g, '/')})`;
    if (ymd === yesterday) return `昨天 (${ymd.replace(/-/g, '/')})`;
    return ymd.replace(/-/g, '/');
  }

  function getSelectedYearMonthPrefix() {
    return `${state.selectedYear}-${pad2(state.selectedMonth)}`;
  }

  function isViewingCurrentMonth() {
    const now = new Date();
    return state.selectedYear === now.getFullYear() && state.selectedMonth === now.getMonth() + 1;
  }

  function getDaysInMonth(year, month) {
    return new Date(year, month, 0).getDate();
  }

  function getAvailableYears() {
    const nowYear = new Date().getFullYear();
    const set = new Set([nowYear - 2, nowYear - 1, nowYear, nowYear + 1, state.selectedYear]);
    for (const item of state.items) {
      const y = Number(item.date.slice(0, 4));
      if (Number.isFinite(y) && y >= 1970 && y <= 2100) {
        set.add(y);
      }
    }
    return Array.from(set).sort((a, b) => b - a);
  }

  function shiftSelectedMonth(delta) {
    const d = new Date(state.selectedYear, state.selectedMonth - 1 + delta, 1);
    state.selectedYear = d.getFullYear();
    state.selectedMonth = d.getMonth() + 1;
    state.filterYear = String(state.selectedYear);
    state.filterMonth = pad2(state.selectedMonth);
    state.filterDate = '';
    el.filterDate.value = '';
    renderAll();
  }

  function renderYearMonthSelectors() {
    const years = getAvailableYears();
    el.selectYear.innerHTML = years
      .map((y) => `<option value="${y}"${y === state.selectedYear ? ' selected' : ''}>${y}</option>`)
      .join('');

    el.selectMonth.innerHTML = Array.from({ length: 12 }, (_, idx) => {
      const m = idx + 1;
      return `<option value="${m}"${m === state.selectedMonth ? ' selected' : ''}>${pad2(m)}</option>`;
    }).join('');

    el.btnCurrentMonth.hidden = isViewingCurrentMonth();

    // 明细列表筛选下拉（包含“全部”选项）
    el.filterYear.innerHTML = [
      `<option value="all"${state.filterYear === 'all' ? ' selected' : ''}>全部年份</option>`,
      ...years.map((y) => `<option value="${y}"${String(y) === state.filterYear ? ' selected' : ''}>${y}年</option>`),
    ].join('');

    el.filterMonth.innerHTML = [
      `<option value="all"${state.filterMonth === 'all' ? ' selected' : ''}>全部月份</option>`,
      ...Array.from({ length: 12 }, (_, idx) => {
        const m = pad2(idx + 1);
        return `<option value="${m}"${m === state.filterMonth ? ' selected' : ''}>${idx + 1}月</option>`;
      }),
    ].join('');

    const isCurrentYear = state.selectedYear === new Date().getFullYear();
    el.tabMonthBtn.textContent = isViewingCurrentMonth() ? '本月' : `${state.selectedMonth}月`;
    el.tabYearBtn.textContent = isCurrentYear ? '全年' : `${state.selectedYear}年`;
  }

  function generateId() {
    return `exp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function refreshIcons(root) {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons(root ? { root } : undefined);
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getWeekRangeStrings() {
    // 以近7天作为“本周”还是自然周（周一至周日）？采用自然周（周一至周日），与近7日柱状图互补
    const now = new Date();
    const day = now.getDay();
    const diffToMon = day === 0 ? 6 : day - 1;
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diffToMon);
    const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
    return {
      start: formatDateYMD(monday),
      end: formatDateYMD(sunday),
    };
  }

  function getLast7DayStrings() {
    const arr = [];
    for (let i = 6; i >= 0; i -= 1) {
      arr.push(getOffsetDateStr(i));
    }
    return arr;
  }

  function sortItemsDesc(items) {
    return [...items].sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      if ((a.time || '') !== (b.time || '')) return (b.time || '').localeCompare(a.time || '');
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
  }

  /* ==================== 模拟数据 ==================== */
  function createMockData() {
    const baseTs = Date.now();
    const templates = [
      // 今天 (合计 ¥83.50，约 55.7%，绿色健康状态，方便预览加一笔变成橙色/红色)
      { daysAgo: 0, time: '08:15', category: 'food', amount: 15, note: '豆浆油条早饭' },
      { daysAgo: 0, time: '08:42', category: 'transport', amount: 8, note: '早高峰地铁' },
      { daysAgo: 0, time: '12:25', category: 'food', amount: 35.5, note: '番茄肥牛拌饭' },
      { daysAgo: 0, time: '14:10', category: 'food', amount: 25, note: '冰美式咖啡' },
      // 昨天 (超支 ¥192.00 -> 红色柱子)
      { daysAgo: 1, time: '19:30', category: 'shopping', amount: 128, note: '日用品补货与洗衣液' },
      { daysAgo: 1, time: '12:20', category: 'food', amount: 42, note: '黄焖鸡外卖' },
      { daysAgo: 1, time: '09:00', category: 'transport', amount: 22, note: '打车去公司' },
      // 2 天前 (¥136.00 -> 90.7%)
      { daysAgo: 2, time: '20:15', category: 'entertainment', amount: 88, note: '周末电影票两张' },
      { daysAgo: 2, time: '13:05', category: 'food', amount: 48, note: '轻食沙拉午餐' },
      // 3 天前 (¥96.00)
      { daysAgo: 3, time: '18:50', category: 'food', amount: 58, note: '晚餐拉面加小菜' },
      { daysAgo: 3, time: '11:20', category: 'other', amount: 38, note: '理发修剪' },
      // 4 天前 (超支 ¥218.50 -> 红色柱子)
      { daysAgo: 4, time: '21:10', category: 'home', amount: 156.5, note: '本月电费与宽带分摊' },
      { daysAgo: 4, time: '12:40', category: 'food', amount: 34, note: '快餐午饭' },
      { daysAgo: 4, time: '18:10', category: 'transport', amount: 28, note: '晚间网约车' },
      // 5 天前 (¥112.00)
      { daysAgo: 5, time: '16:30', category: 'shopping', amount: 69, note: '手机数据线与钢化膜' },
      { daysAgo: 5, time: '12:10', category: 'food', amount: 28, note: '牛肉面套餐' },
      { daysAgo: 5, time: '08:25', category: 'food', amount: 15, note: '便利店早饭' },
      // 6 天前 (¥74.00)
      { daysAgo: 6, time: '20:00', category: 'entertainment', amount: 45, note: '视频会员月费' },
      { daysAgo: 6, time: '12:30', category: 'food', amount: 21, note: '公司食堂午餐' },
      { daysAgo: 6, time: '08:35', category: 'transport', amount: 8, note: '地铁通勤' },
    ];

    return templates.map((t, idx) => ({
      id: `seed_${idx}_${Date.now().toString(36)}`,
      amount: roundMoney(t.amount),
      category: t.category,
      note: t.note,
      date: getOffsetDateStr(t.daysAgo),
      time: t.time,
      createdAt: baseTs - t.daysAgo * 86400000 - idx * 60000,
    }));
  }

  /* ==================== 本地持久化 ==================== */
  function saveItems() {
    try {
      localStorage.setItem(STORAGE_KEYS.items, JSON.stringify(state.items));
      localStorage.setItem(STORAGE_KEYS.initialized, 'true');
    } catch (e) {
      showToast('本地存储空间不足，保存失败');
    }
  }

  function saveBudget() {
    try {
      localStorage.setItem(STORAGE_KEYS.budget, String(state.dailyBudget));
    } catch (e) {
      // ignore
    }
  }

  function loadInitialState() {
    try {
      const savedBudget = Number(localStorage.getItem(STORAGE_KEYS.budget));
      if (Number.isFinite(savedBudget) && savedBudget > 0) {
        state.dailyBudget = roundMoney(savedBudget);
      }

      const initialized = localStorage.getItem(STORAGE_KEYS.initialized) === 'true';
      const rawItems = localStorage.getItem(STORAGE_KEYS.items);

      if (!initialized && rawItems === null) {
        state.items = createMockData();
        saveItems();
      } else if (rawItems) {
        const parsed = JSON.parse(rawItems);
        state.items = Array.isArray(parsed) ? parsed.filter(isValidItem).map(normalizeItem) : [];
        if (!initialized && state.items.length === 0) {
          state.items = createMockData();
          saveItems();
        }
      } else {
        state.items = [];
      }
    } catch (e) {
      state.items = createMockData();
      saveItems();
    }
  }

  function isValidItem(item) {
    return (
      item &&
      typeof item === 'object' &&
      Number.isFinite(Number(item.amount)) &&
      Number(item.amount) > 0 &&
      typeof item.date === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(item.date)
    );
  }

  function normalizeItem(item) {
    const cat = CATEGORY_MAP[item.category] ? item.category : 'other';
    return {
      id: typeof item.id === 'string' && item.id ? item.id : generateId(),
      amount: roundMoney(Number(item.amount)),
      category: cat,
      note: typeof item.note === 'string' ? item.note.trim().slice(0, 40) : '',
      date: item.date,
      time: typeof item.time === 'string' && item.time ? item.time : '12:00',
      createdAt: Number.isFinite(Number(item.createdAt)) ? Number(item.createdAt) : Date.now(),
    };
  }

  /* ==================== Toast 提示 ==================== */
  function showToast(message, options = {}) {
    const toast = document.createElement('div');
    toast.className = 'toast';

    const text = document.createElement('span');
    text.textContent = message;
    toast.appendChild(text);

    if (options.undoLabel && typeof options.onUndo === 'function') {
      const undoBtn = document.createElement('button');
      undoBtn.type = 'button';
      undoBtn.className = 'toast-undo';
      undoBtn.textContent = options.undoLabel;
      undoBtn.addEventListener('click', () => {
        options.onUndo();
        toast.remove();
      });
      toast.appendChild(undoBtn);
    }

    el.toastContainer.appendChild(toast);

    // 限制最多显示 3 条 toast
    while (el.toastContainer.children.length > 3) {
      el.toastContainer.firstElementChild.remove();
    }

    const duration = options.duration || 3200;
    window.setTimeout(() => {
      toast.classList.add('is-leaving');
      window.setTimeout(() => toast.remove(), 220);
    }, duration);
  }

  /* ==================== 渲染：顶部日期 ==================== */
  function renderHeaderSubtitle() {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth() + 1;
    const d = now.getDate();
    const wd = WEEKDAYS[now.getDay()];
    el.headerSubtitle.textContent = `${y}年${m}月${d}日 ${wd} · 数据保存在浏览器本地`;
  }

  /* ==================== 渲染：分类选择按钮 ==================== */
  function renderCategorySelector() {
    el.categorySelector.innerHTML = CATEGORIES.map((cat) => {
      const selected = cat.id === state.selectedCategory;
      const bg = getCategoryBg(cat);
      return `
        <button
          type="button"
          class="cat-btn${selected ? ' is-selected' : ''}"
          data-cat-id="${cat.id}"
          role="radio"
          aria-checked="${selected}"
          style="--cat-color: ${cat.color}; --cat-bg: ${bg}; --cat-ring: ${cat.ring};"
        >
          <span class="cat-badge">
            <i data-lucide="${cat.icon}"></i>
          </span>
          <span class="cat-label">${cat.name}</span>
        </button>
      `;
    }).join('');
    refreshIcons(el.categorySelector);
  }

  /* ==================== 渲染：顶部概览 ==================== */
  function renderOverview() {
    const todayStr = getTodayStr();
    const monthPrefix = getSelectedYearMonthPrefix();
    const yearPrefix = `${state.selectedYear}-`;
    const currentYear = new Date().getFullYear();
    const viewingCurrent = isViewingCurrentMonth();
    const viewingCurrentYear = state.selectedYear === currentYear;

    let todayTotal = 0;
    let todayCount = 0;
    let monthTotal = 0;
    let monthCount = 0;
    let yearTotal = 0;
    let yearCount = 0;

    for (const item of state.items) {
      if (item.date === todayStr) {
        todayTotal += item.amount;
        todayCount += 1;
      }
      if (item.date.startsWith(monthPrefix)) {
        monthTotal += item.amount;
        monthCount += 1;
      }
      if (item.date.startsWith(yearPrefix)) {
        yearTotal += item.amount;
        yearCount += 1;
      }
    }

    todayTotal = roundMoney(todayTotal);
    monthTotal = roundMoney(monthTotal);
    yearTotal = roundMoney(yearTotal);
    const remaining = roundMoney(state.dailyBudget - todayTotal);
    const ratio = state.dailyBudget > 0 ? (todayTotal / state.dailyBudget) * 100 : 0;
    const clampedPct = Math.min(ratio, 100);

    el.statTodayTotal.textContent = formatMoney(todayTotal);
    el.statTodayCount.textContent = `今日 ${todayCount} 笔`;

    const now = new Date();
    const daysTotal = getDaysInMonth(state.selectedYear, state.selectedMonth);
    const elapsedDays = viewingCurrent
      ? now.getDate()
      : monthPrefix < todayStr.slice(0, 7)
        ? daysTotal
        : 0;
    const monthDailyAvg = elapsedDays > 0 ? monthTotal / elapsedDays : 0;

    el.statMonthLabel.textContent = viewingCurrent
      ? '本月累计支出'
      : `${state.selectedYear}年${state.selectedMonth}月支出`;
    el.statMonthTotal.textContent = formatMoney(monthTotal);
    el.statMonthMeta.textContent =
      elapsedDays > 0
        ? `${state.selectedYear}/${pad2(state.selectedMonth)} · ${monthCount} 笔 · 日均 ${formatMoneyCompact(monthDailyAvg)}`
        : `${state.selectedYear}/${pad2(state.selectedMonth)} · ${monthCount} 笔`;

    const elapsedMonths = viewingCurrentYear
      ? now.getMonth() + 1
      : state.selectedYear < currentYear
        ? 12
        : 0;
    const yearMonthlyAvg = elapsedMonths > 0 ? yearTotal / elapsedMonths : 0;

    el.statYearLabel.textContent = viewingCurrentYear
      ? '当年总支出'
      : `${state.selectedYear}年总支出`;
    el.statYearTotal.textContent = formatMoney(yearTotal);
    el.statYearMeta.textContent =
      elapsedMonths > 0
        ? `${state.selectedYear}年 · ${yearCount} 笔 · 月均 ${formatMoneyCompact(yearMonthlyAvg)}`
        : `${state.selectedYear}年 · ${yearCount} 笔`;

    if (remaining >= 0) {
      el.statRemaining.textContent = formatMoney(remaining);
      el.statRemaining.classList.remove('is-over');
      el.statRemaining.classList.toggle('is-safe', remaining > state.dailyBudget * 0.2);
    } else {
      el.statRemaining.textContent = `超支 ${formatMoney(Math.abs(remaining))}`;
      el.statRemaining.classList.add('is-over');
      el.statRemaining.classList.remove('is-safe');
    }

    el.budgetDisplayValue.textContent = formatMoneyCompact(state.dailyBudget);
    el.progressScaleMax.textContent = formatMoneyCompact(state.dailyBudget);
    el.barLegendBudget.textContent = `每日预算 ${formatMoneyCompact(state.dailyBudget)}`;

    el.budgetProgressPercent.textContent = `${ratio.toFixed(ratio >= 100 ? 0 : 1)}%`;
    el.budgetProgressFill.style.width = `${clampedPct}%`;
    el.budgetProgressTrack.setAttribute('aria-valuenow', String(Math.round(clampedPct)));

    el.budgetProgressFill.classList.remove('is-warn', 'is-over');
    el.budgetStatusBadge.classList.remove('status-safe', 'status-warn', 'status-over');

    if (ratio > 100) {
      el.budgetProgressFill.classList.add('is-over');
      el.budgetStatusBadge.classList.add('status-over');
      el.budgetStatusBadge.textContent = '已超支';
    } else if (ratio >= 80) {
      el.budgetProgressFill.classList.add('is-warn');
      el.budgetStatusBadge.classList.add('status-warn');
      el.budgetStatusBadge.textContent = '接近预算';
    } else {
      el.budgetStatusBadge.classList.add('status-safe');
      el.budgetStatusBadge.textContent = '宽裕';
    }
  }

  /* ==================== 渲染：支出明细列表 ==================== */
  function getFilteredItems() {
    const q = state.searchQuery.trim().toLowerCase();
    const dateFilter = state.filterDate;
    const yearFilter = state.filterYear;
    const monthFilter = state.filterMonth;
    return sortItemsDesc(state.items).filter((item) => {
      if (dateFilter && item.date !== dateFilter) return false;
      if (!dateFilter) {
        if (yearFilter !== 'all' && item.date.slice(0, 4) !== yearFilter) return false;
        if (monthFilter !== 'all' && item.date.slice(5, 7) !== monthFilter) return false;
      }
      if (q) {
        const cat = getCategory(item.category);
        const hay = `${item.note} ${cat.name} ${item.date}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderExpenseList() {
    const filtered = getFilteredItems();
    const sum = filtered.reduce((acc, item) => acc + item.amount, 0);
    el.listSummaryBadge.textContent = `共 ${filtered.length} 笔 · ${formatMoney(sum)}`;

    el.btnClearSearch.hidden = !state.searchQuery;
    el.btnClearDate.hidden = !state.filterDate;

    if (filtered.length === 0) {
      const hasAnyItems = state.items.length > 0;
      el.expenseList.innerHTML = `
        <li class="list-empty">
          <i data-lucide="${hasAnyItems ? 'search-x' : 'wallet-cards'}"></i>
          <p>${hasAnyItems ? '没有匹配的支出记录，试试调整筛选条件' : '还没有任何记账记录，在上方记一笔吧'}</p>
          ${
            hasAnyItems
              ? ''
              : '<button type="button" class="restore-demo-btn" id="btn-restore-demo">加载近 7 天示例数据</button>'
          }
        </li>
      `;
      const restoreBtn = document.getElementById('btn-restore-demo');
      if (restoreBtn) {
        restoreBtn.addEventListener('click', () => {
          state.items = createMockData();
          saveItems();
          renderAll();
          showToast('已加载近 7 天示例数据');
        });
      }
      refreshIcons(el.expenseList);
      return;
    }

    el.expenseList.innerHTML = filtered
      .map((item) => {
        const cat = getCategory(item.category);
        const title = item.note ? item.note : cat.name;
        const bg = getCategoryBg(cat);
        const selectedClass = state.selectedItemId === item.id ? ' is-selected' : '';
        return `
          <li class="expense-item${selectedClass}" data-id="${escapeHtml(item.id)}">
            <div class="expense-icon-badge" style="background: ${bg}; color: ${cat.color};">
              <i data-lucide="${cat.icon}"></i>
            </div>
            <div class="expense-main">
              <div class="expense-note">${escapeHtml(title)}</div>
              <div class="expense-meta">${escapeHtml(cat.name)} · ${formatDisplayDate(item.date)} ${escapeHtml(item.time || '')}</div>
            </div>
            <div class="expense-right">
              <span class="expense-amount">-${formatMoney(item.amount)}</span>
              <button type="button" class="delete-btn" data-delete-id="${escapeHtml(item.id)}" aria-label="删除此记录">
                <i data-lucide="trash-2"></i>
                <span>删除</span>
              </button>
            </div>
          </li>
        `;
      })
      .join('');

    refreshIcons(el.expenseList);
  }

  /* ==================== 图表：分类占比环形图 ==================== */
  function getRangeItems(range) {
    const today = getTodayStr();
    if (range === 'today') {
      return state.items.filter((i) => i.date === today);
    }
    if (range === 'week') {
      const { start, end } = getWeekRangeStrings();
      return state.items.filter((i) => i.date >= start && i.date <= end);
    }
    if (range === 'year') {
      const yearPrefix = `${state.selectedYear}-`;
      return state.items.filter((i) => i.date.startsWith(yearPrefix));
    }
    const monthPrefix = getSelectedYearMonthPrefix();
    return state.items.filter((i) => i.date.startsWith(monthPrefix));
  }

  function renderCategoryChart() {
    const monthLabel = `${state.selectedYear}年${state.selectedMonth}月`;
    const rangeLabelMap = {
      today: '今日总支出',
      week: '本周总支出',
      month: `${monthLabel}支出`,
      year: `${state.selectedYear}年总支出`,
    };
    const items = getRangeItems(state.doughnutRange);
    const total = roundMoney(items.reduce((acc, i) => acc + i.amount, 0));

    el.doughnutCenterLabel.textContent = rangeLabelMap[state.doughnutRange] || '总支出';
    el.doughnutCenterValue.textContent = formatMoney(total);
    el.doughnutCenterSub.textContent = `${items.length} 笔`;

    if (items.length === 0 || total <= 0) {
      el.doughnutBody.hidden = true;
      el.doughnutEmpty.hidden = false;
      if (categoryChart) {
        categoryChart.destroy();
        categoryChart = null;
      }
      return;
    }

    el.doughnutBody.hidden = false;
    el.doughnutEmpty.hidden = true;

    // 按金额倒序聚合
    const totalsByCat = {};
    for (const item of items) {
      totalsByCat[item.category] = (totalsByCat[item.category] || 0) + item.amount;
    }
    const entries = Object.entries(totalsByCat)
      .map(([catId, amount]) => ({
        cat: getCategory(catId),
        amount: roundMoney(amount),
        pct: (amount / total) * 100,
      }))
      .sort((a, b) => b.amount - a.amount);

    el.categoryLegend.innerHTML = entries
      .map(
        (e) => `
          <li class="legend-item">
            <span class="legend-color-dot" style="background: ${e.cat.color};"></span>
            <span class="legend-name">${escapeHtml(e.cat.name)}</span>
            <span class="legend-values">
              <span class="legend-amount">${formatMoneyCompact(e.amount)}</span>
              <span class="legend-pct">${e.pct.toFixed(1)}%</span>
            </span>
          </li>
        `
      )
      .join('');

    if (!window.Chart) return;

    const borderColor = isDark() ? '#131a27' : '#ffffff';
    const data = {
      labels: entries.map((e) => e.cat.name),
      datasets: [
        {
          data: entries.map((e) => e.amount),
          backgroundColor: entries.map((e) => e.cat.color),
          borderColor,
          borderWidth: 2.5,
          hoverOffset: 7,
        },
      ],
    };

    const options = {
      responsive: true,
      maintainAspectRatio: true,
      cutout: '68%',
      animation: { duration: 420 },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: isDark() ? '#1e293b' : '#0f172a',
          titleColor: '#f8fafc',
          bodyColor: '#e2e8f0',
          padding: 10,
          cornerRadius: 10,
          displayColors: true,
          callbacks: {
            label: (ctx) => {
              const val = Number(ctx.raw || 0);
              const pct = total > 0 ? (val / total) * 100 : 0;
              return ` ${formatMoney(val)}（${pct.toFixed(1)}%）`;
            },
          },
        },
      },
    };

    if (categoryChart) {
      categoryChart.data = data;
      categoryChart.options = options;
      categoryChart.update();
    } else {
      categoryChart = new Chart(el.chartCategory.getContext('2d'), {
        type: 'doughnut',
        data,
        options,
      });
    }
  }

  /* ==================== 图表：近 7 日支出柱状图（含预算虚线） ==================== */
  const budgetDashedLinePlugin = {
    id: 'budgetDashedLine',
    afterDatasetsDraw(chart, _args, pluginOptions) {
      const budget = Number(pluginOptions?.budget);
      if (!Number.isFinite(budget) || budget <= 0) return;

      const { ctx, chartArea, scales } = chart;
      const yScale = scales.y;
      if (!yScale || !chartArea) return;

      const yPos = yScale.getPixelForValue(budget);
      if (yPos < chartArea.top - 4 || yPos > chartArea.bottom + 4) return;

      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = pluginOptions.lineColor || '#F59E0B';
      ctx.lineWidth = 1.8;
      ctx.moveTo(chartArea.left, yPos);
      ctx.lineTo(chartArea.right, yPos);
      ctx.stroke();
      ctx.setLineDash([]);

      // 在虚线右侧绘制预算胶囊标签
      const label = `预算 ${formatMoneyCompact(budget)}`;
      ctx.font = '600 10.5px -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif';
      const textWidth = ctx.measureText(label).width;
      const pillW = textWidth + 12;
      const pillH = 18;
      const pillX = chartArea.right - pillW - 2;
      const pillY = Math.max(chartArea.top, yPos - pillH - 4);

      ctx.fillStyle = pluginOptions.pillBg || 'rgba(245, 158, 11, 0.16)';
      roundRectPath(ctx, pillX, pillY, pillW, pillH, 9);
      ctx.fill();

      ctx.fillStyle = pluginOptions.textColor || '#D97706';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, pillX + pillW / 2, pillY + pillH / 2 + 0.5);
      ctx.restore();
    },
  };

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function renderWeeklyChart() {
    const days = getLast7DayStrings();
    const todayStr = getTodayStr();
    const totals = days.map((dateStr) =>
      roundMoney(
        state.items.reduce((acc, item) => (item.date === dateStr ? acc + item.amount : acc), 0)
      )
    );
    const counts = days.map((dateStr) =>
      state.items.reduce((acc, item) => (item.date === dateStr ? acc + 1 : acc), 0)
    );

    const weekSum = totals.reduce((a, b) => a + b, 0);
    const startLabel = days[0].replace(/-/g, '/');
    const endLabel = days[6].slice(5).replace(/-/g, '/');
    el.weeklyAvgLabel.textContent = `${startLabel}–${endLabel} · 日均 ${formatMoney(weekSum / 7)}`;

    if (!window.Chart) return;

    const maxVal = Math.max(...totals, state.dailyBudget, 50);
    const suggestedMax = Math.ceil((maxVal * 1.18) / 10) * 10;

    const labels = days.map((d) => {
      if (d === todayStr) return '今天';
      const [, m, day] = d.split('-');
      return `${Number(m)}/${Number(day)}`;
    });

    const dark = isDark();
    const normalColor = dark ? '#60A5FA' : '#3B82F6';
    const normalHover = dark ? '#3B82F6' : '#2563EB';
    const overColor = dark ? '#F87171' : '#EF4444';
    const overHover = '#DC2626';
    const tickColor = dark ? '#94A3B8' : '#64748B';
    const gridColor = dark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(15, 23, 42, 0.06)';

    const data = {
      labels,
      datasets: [
        {
          label: '每日支出',
          data: totals,
          backgroundColor: totals.map((v) => (v > state.dailyBudget ? overColor : normalColor)),
          hoverBackgroundColor: totals.map((v) => (v > state.dailyBudget ? overHover : normalHover)),
          borderRadius: { topLeft: 8, topRight: 8, bottomLeft: 2, bottomRight: 2 },
          borderSkipped: false,
          maxBarThickness: 36,
        },
      ],
    };

    const options = {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 420 },
      layout: { padding: { top: 8, right: 4, bottom: 0, left: 0 } },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: {
            color: (ctx) => (days[ctx.index] === todayStr ? (dark ? '#F1F5F9' : '#0F172A') : tickColor),
            font: (ctx) => ({
              size: 11.5,
              weight: days[ctx.index] === todayStr ? '700' : '500',
            }),
          },
        },
        y: {
          beginAtZero: true,
          suggestedMax,
          border: { display: false },
          grid: { color: gridColor },
          ticks: {
            color: tickColor,
            maxTicksLimit: 5,
            font: { size: 11 },
            callback: (val) => `¥${val}`,
          },
        },
      },
      plugins: {
        legend: { display: false },
        budgetDashedLine: {
          budget: state.dailyBudget,
          lineColor: '#F59E0B',
          pillBg: dark ? 'rgba(245, 158, 11, 0.22)' : 'rgba(245, 158, 11, 0.16)',
          textColor: dark ? '#FBBF24' : '#B45309',
        },
        tooltip: {
          backgroundColor: dark ? '#1e293b' : '#0f172a',
          titleColor: '#f8fafc',
          bodyColor: '#e2e8f0',
          padding: 10,
          cornerRadius: 10,
          callbacks: {
            title: (items) => {
              const idx = items[0].dataIndex;
              return `${days[idx]}${days[idx] === todayStr ? '（今天）' : ''}`;
            },
            label: (ctx) => {
              const val = Number(ctx.raw || 0);
              const count = counts[ctx.dataIndex];
              const diff = roundMoney(state.dailyBudget - val);
              const statusText =
                diff >= 0
                  ? `预算剩余 ${formatMoney(diff)}`
                  : `超支 ${formatMoney(Math.abs(diff))}`;
              return [` 支出：${formatMoney(val)}（${count} 笔）`, ` ${statusText}`];
            },
          },
        },
      },
    };

    if (weeklyChart) {
      weeklyChart.data = data;
      weeklyChart.options = options;
      weeklyChart.update();
    } else {
      weeklyChart = new Chart(el.chartWeekly.getContext('2d'), {
        type: 'bar',
        data,
        options,
        plugins: [budgetDashedLinePlugin],
      });
    }
  }

  /* ==================== 全局渲染 ==================== */
  function renderAll() {
    renderHeaderSubtitle();
    renderYearMonthSelectors();
    renderCategorySelector();
    renderOverview();
    renderExpenseList();
    renderCategoryChart();
    renderWeeklyChart();
  }

  /* ==================== 业务操作 ==================== */
  function addExpense({ amount, category, note, date }) {
    const num = roundMoney(Number(amount));
    if (!Number.isFinite(num) || num <= 0) {
      el.inputAmount.closest('.amount-row').classList.remove('shake');
      void el.inputAmount.offsetWidth;
      el.inputAmount.closest('.amount-row').classList.add('shake');
      el.inputAmount.focus();
      showToast('请输入大于 0 的有效金额');
      return false;
    }

    const cat = getCategory(category);
    const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : getTodayStr();
    const record = {
      id: generateId(),
      amount: num,
      category: cat.id,
      note: (note || '').trim().slice(0, 40),
      date: cleanDate,
      time: getCurrentTimeHM(),
      createdAt: Date.now(),
    };

    state.items.unshift(record);
    // 如果用户补记了其他年月的支出，自动切换到对应年月便于立刻看到结果
    const recYear = Number(cleanDate.slice(0, 4));
    const recMonth = Number(cleanDate.slice(5, 7));
    if (recYear !== state.selectedYear || recMonth !== state.selectedMonth) {
      state.selectedYear = recYear;
      state.selectedMonth = recMonth;
      state.filterYear = String(recYear);
      state.filterMonth = pad2(recMonth);
    }
    saveItems();
    renderAll();

    const displayNote = record.note || cat.name;
    showToast(`已记一笔：${displayNote} ${formatMoney(record.amount)}`);
    return true;
  }

  function deleteExpense(id) {
    const idx = state.items.findIndex((i) => i.id === id);
    if (idx === -1) return;

    const [removed] = state.items.splice(idx, 1);
    lastDeletedItem = { item: removed, idx };
    if (state.selectedItemId === id) {
      state.selectedItemId = null;
    }
    saveItems();
    renderAll();

    const cat = getCategory(removed.category);
    showToast(`已删除「${removed.note || cat.name} ${formatMoney(removed.amount)}」`, {
      undoLabel: '撤销',
      duration: 4500,
      onUndo: () => {
        if (!lastDeletedItem) return;
        const { item, idx: oldIdx } = lastDeletedItem;
        if (!state.items.some((i) => i.id === item.id)) {
          state.items.splice(Math.min(oldIdx, state.items.length), 0, item);
          saveItems();
          renderAll();
          showToast('已恢复该条记录');
        }
        lastDeletedItem = null;
      },
    });
  }

  /* ==================== 预算行内编辑 ==================== */
  function openBudgetEditor() {
    el.budgetDisplayBtn.hidden = true;
    el.budgetEditGroup.hidden = false;
    el.budgetEditInput.value = String(state.dailyBudget);
    el.budgetEditInput.focus();
    el.budgetEditInput.select();
  }

  function closeBudgetEditor(shouldSave) {
    if (el.budgetEditGroup.hidden) return;
    if (shouldSave) {
      const val = roundMoney(Number(el.budgetEditInput.value));
      if (Number.isFinite(val) && val > 0 && val <= 999999) {
        if (val !== state.dailyBudget) {
          state.dailyBudget = val;
          saveBudget();
          renderOverview();
          renderWeeklyChart();
          showToast(`每日预算已更新为 ${formatMoneyCompact(val)}`);
        }
      } else {
        showToast('请输入有效的预算金额');
      }
    }
    el.budgetEditGroup.hidden = true;
    el.budgetDisplayBtn.hidden = false;
  }

  /* ==================== 导出 / 导入 / 清空 ==================== */
  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function escapeCsvCell(value) {
    const str = String(value ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function exportCsv() {
    if (state.items.length === 0) {
      showToast('暂无数据可导出');
      return;
    }
    const header = ['日期', '时间', '分类', '备注', '金额(元)'];
    const rows = sortItemsDesc(state.items).map((item) => {
      const cat = getCategory(item.category);
      return [item.date, item.time || '', cat.name, item.note || '', item.amount.toFixed(2)]
        .map(escapeCsvCell)
        .join(',');
    });
    const csvContent = `\uFEFF${header.join(',')}\n${rows.join('\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    triggerDownload(blob, `每日开销明细_${getTodayStr()}.csv`);
    showToast(`已导出 ${state.items.length} 条记录为 CSV`);
  }

  function exportJson() {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      dailyBudget: state.dailyBudget,
      items: sortItemsDesc(state.items),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    triggerDownload(blob, `每日开销备份_${getTodayStr()}.json`);
    showToast('已导出 JSON 备份文件');
  }

  function importJsonFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        let rawItems = [];
        let importedBudget = null;

        if (Array.isArray(parsed)) {
          rawItems = parsed;
        } else if (parsed && typeof parsed === 'object' && Array.isArray(parsed.items)) {
          rawItems = parsed.items;
          if (Number.isFinite(Number(parsed.dailyBudget)) && Number(parsed.dailyBudget) > 0) {
            importedBudget = roundMoney(Number(parsed.dailyBudget));
          }
        } else {
          throw new Error('格式不正确');
        }

        const validItems = rawItems.filter(isValidItem).map(normalizeItem);
        if (rawItems.length > 0 && validItems.length === 0) {
          throw new Error('未识别到有效记录');
        }

        state.items = validItems;
        if (importedBudget !== null) {
          state.dailyBudget = importedBudget;
          saveBudget();
        }
        saveItems();
        renderAll();
        showToast(`成功导入 ${validItems.length} 条支出记录`);
      } catch (err) {
        showToast('导入失败：JSON 备份文件格式无效');
      } finally {
        el.inputImportFile.value = '';
      }
    };
    reader.onerror = () => {
      showToast('读取文件失败');
      el.inputImportFile.value = '';
    };
    reader.readAsText(file, 'utf-8');
  }

  /* ==================== 主题切换 ==================== */
  function syncThemeColorMeta() {
    const meta = document.getElementById('theme-color-meta');
    if (meta) {
      meta.setAttribute('content', isDark() ? '#0b0f17' : '#f3f5f8');
    }
  }

  function toggleTheme() {
    const next = isDark() ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem(STORAGE_KEYS.theme, next);
    } catch (e) {
      // ignore
    }
    syncThemeColorMeta();
    renderCategorySelector();
    renderExpenseList();
    renderCategoryChart();
    renderWeeklyChart();
  }

  /* ==================== PWA 离线支持 ==================== */
  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    const isSecure =
      window.location.protocol === 'https:' ||
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';
    if (!isSecure) return;

    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('./sw.js', { scope: './' })
        .then((reg) => {
          const isFirstInstall = !navigator.serviceWorker.controller;
          reg.addEventListener('updatefound', () => {
            const worker = reg.installing;
            if (!worker) return;
            worker.addEventListener('statechange', () => {
              if (worker.state === 'installed' && isFirstInstall) {
                showToast('已开启离线支持，断网也能正常打开');
              } else if (worker.state === 'installed' && navigator.serviceWorker.controller) {
                worker.postMessage({ type: 'SKIP_WAITING' });
              }
            });
          });
        })
        .catch(() => {
          // 离线或受限环境下静默失败，不影响记账功能
        });
    });

    window.addEventListener('offline', () => {
      showToast('当前处于离线模式，记账数据仍会保存在本地');
    });
    window.addEventListener('online', () => {
      showToast('网络已恢复');
    });
  }

  /* ==================== 事件绑定 ==================== */
  function bindEvents() {
    el.btnThemeToggle.addEventListener('click', toggleTheme);
    el.btnPrevMonth.addEventListener('click', () => shiftSelectedMonth(-1));
    el.btnNextMonth.addEventListener('click', () => shiftSelectedMonth(1));
    el.selectYear.addEventListener('change', (e) => {
      state.selectedYear = Number(e.target.value);
      state.filterYear = String(state.selectedYear);
      state.filterMonth = pad2(state.selectedMonth);
      state.filterDate = '';
      el.filterDate.value = '';
      renderAll();
    });
    el.selectMonth.addEventListener('change', (e) => {
      state.selectedMonth = Number(e.target.value);
      state.filterYear = String(state.selectedYear);
      state.filterMonth = pad2(state.selectedMonth);
      state.filterDate = '';
      el.filterDate.value = '';
      renderAll();
    });
    el.btnCurrentMonth.addEventListener('click', () => {
      const now = new Date();
      state.selectedYear = now.getFullYear();
      state.selectedMonth = now.getMonth() + 1;
      state.filterYear = 'all';
      state.filterMonth = 'all';
      state.filterDate = '';
      el.filterDate.value = '';
      renderAll();
    });
    el.btnExportCsv.addEventListener('click', exportCsv);
    el.btnExportJson.addEventListener('click', exportJson);
    el.btnImportJson.addEventListener('click', () => el.inputImportFile.click());
    el.inputImportFile.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      importJsonFile(file);
    });

    // 清空弹窗
    el.btnClearData.addEventListener('click', () => {
      el.clearModal.hidden = false;
    });
    el.btnCancelClear.addEventListener('click', () => {
      el.clearModal.hidden = true;
    });
    el.clearModal.addEventListener('click', (e) => {
      if (e.target === el.clearModal) {
        el.clearModal.hidden = true;
      }
    });
    el.btnConfirmClear.addEventListener('click', () => {
      state.items = [];
      state.selectedItemId = null;
      lastDeletedItem = null;
      saveItems();
      el.clearModal.hidden = true;
      renderAll();
      showToast('已清空所有支出记录');
    });

    // 预算修改
    el.budgetDisplayBtn.addEventListener('click', openBudgetEditor);
    el.budgetEditInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        closeBudgetEditor(true);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closeBudgetEditor(false);
      }
    });
    el.budgetEditInput.addEventListener('blur', () => closeBudgetEditor(true));

    // 分类选择
    el.categorySelector.addEventListener('click', (e) => {
      const btn = e.target.closest('.cat-btn');
      if (!btn) return;
      state.selectedCategory = btn.dataset.catId;
      renderCategorySelector();
    });

    // 表单提交
    el.expenseForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const ok = addExpense({
        amount: el.inputAmount.value,
        category: state.selectedCategory,
        note: el.inputNote.value,
        date: el.inputDate.value,
      });
      if (ok) {
        el.inputAmount.value = '';
        el.inputNote.value = '';
        el.inputAmount.focus();
      }
    });

    // 快捷记账胶囊
    el.quickShortcuts.addEventListener('click', (e) => {
      const pill = e.target.closest('.shortcut-pill');
      if (!pill) return;
      pill.classList.remove('is-pulsing');
      void pill.offsetWidth;
      pill.classList.add('is-pulsing');
      addExpense({
        amount: pill.dataset.amount,
        category: pill.dataset.category,
        note: pill.dataset.note,
        date: getTodayStr(),
      });
    });

    // 环形图时间段切换
    el.doughnutRangeTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      const range = btn.dataset.range;
      if (range === state.doughnutRange) return;
      state.doughnutRange = range;
      el.doughnutRangeTabs.querySelectorAll('.seg-btn').forEach((b) => {
        const active = b.dataset.range === range;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      renderCategoryChart();
    });

    // 明细搜索、年月与日期筛选
    el.filterSearch.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderExpenseList();
    });
    el.btnClearSearch.addEventListener('click', () => {
      state.searchQuery = '';
      el.filterSearch.value = '';
      renderExpenseList();
      el.filterSearch.focus();
    });
    el.filterYear.addEventListener('change', (e) => {
      state.filterYear = e.target.value;
      state.filterDate = '';
      el.filterDate.value = '';
      renderExpenseList();
    });
    el.filterMonth.addEventListener('change', (e) => {
      state.filterMonth = e.target.value;
      state.filterDate = '';
      el.filterDate.value = '';
      renderExpenseList();
    });
    el.filterDate.addEventListener('change', (e) => {
      state.filterDate = e.target.value;
      if (state.filterDate) {
        state.filterYear = state.filterDate.slice(0, 4);
        state.filterMonth = state.filterDate.slice(5, 7);
        renderYearMonthSelectors();
      }
      renderExpenseList();
    });
    el.btnClearDate.addEventListener('click', () => {
      state.filterDate = '';
      el.filterDate.value = '';
      renderExpenseList();
    });

    // 明细行点击选中 / 删除
    el.expenseList.addEventListener('click', (e) => {
      const delBtn = e.target.closest('[data-delete-id]');
      if (delBtn) {
        e.stopPropagation();
        deleteExpense(delBtn.dataset.deleteId);
        return;
      }
      const row = e.target.closest('.expense-item');
      if (!row) return;
      const id = row.dataset.id;
      state.selectedItemId = state.selectedItemId === id ? null : id;
      el.expenseList.querySelectorAll('.expense-item').forEach((li) => {
        li.classList.toggle('is-selected', li.dataset.id === state.selectedItemId);
      });
    });

    // ESC 关闭弹窗
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !el.clearModal.hidden) {
        el.clearModal.hidden = true;
      }
    });
  }

  /* ==================== 初始化 ==================== */
  function init() {
    syncThemeColorMeta();
    loadInitialState();
    el.inputDate.value = getTodayStr();
    bindEvents();
    refreshIcons();
    renderAll();
    registerServiceWorker();

    // 确保金额输入框在首次加载后自动聚焦
    window.setTimeout(() => {
      if (document.activeElement === document.body) {
        el.inputAmount.focus();
      }
    }, 60);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
