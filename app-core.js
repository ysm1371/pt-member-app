'use strict';

// ---------------------------------------------------------
// 1. CONSTANTS & GLOBAL STATE
// ---------------------------------------------------------
var DB_URL = 'https://pt-schedule-pro-default-rtdb.asia-southeast1.firebasedatabase.app';
var STORAGE_KEYS = {
  MEMBER_ID: 'pt_member_id',
  CRED_KEY: 'pt_cred_key',
  SAVED_ID: 'pt_member_saved_id',
  THEME: 'pt_member_theme',
  MACHINE_VIEW: 'pt_machine_view_mode',
  MY_ROUTINE_COMPACT: 'pt_my_routine_compact',
  REST_TIMER_MINIMIZED: 'pt_rest_timer_minimized'
};

var DAILY_GREETINGS = [
  '일요일에도 가볍게 몸 풀어볼까요? ☀️',
  '월요병은 땀으로 날려버려요! 💪',
  '화요일도 어제보다 한 걸음 더! 🔥',
  '한 주의 절반! 꾸준함이 가장 큰 변화를 만듭니다 ✨',
  '목요일, 조금만 더 힘내면 주말이에요! 🚀',
  '불금 전 오운완으로 기분 좋게 마무리해요! 🎉',
  '주말에도 나를 위한 건강한 투자! 🏋️'
];

var WEEKDAYS_KO = ['일', '월', '화', '수', '목', '금', '토'];

var PART_PALETTE = {
  cardio:   { key: 'part-cardio',   bar: '#10b981', badge: 'part-badge part-cardio' },
  chest:    { key: 'part-chest',    bar: '#e11d48', badge: 'part-badge part-chest' },
  back:     { key: 'part-back',     bar: '#2563eb', badge: 'part-badge part-back' },
  legs:     { key: 'part-legs',     bar: '#ea580c', badge: 'part-badge part-legs' },
  shoulder: { key: 'part-shoulder', bar: '#7c3aed', badge: 'part-badge part-shoulder' },
  arms:     { key: 'part-arms',     bar: '#0284c7', badge: 'part-badge part-arms' },
  core:     { key: 'part-core',     bar: '#0d9488', badge: 'part-badge part-core' },
  glutes:   { key: 'part-glutes',   bar: '#c026d3', badge: 'part-badge part-glutes' },
  full:     { key: 'part-full',     bar: '#4f46e5', badge: 'part-badge part-full' },
  stretch:  { key: 'part-stretch',  bar: '#ca8a04', badge: 'part-badge part-stretch' },
  other:    { key: 'part-other',    bar: '#64748b', badge: 'part-badge part-other' }
};

var STRENGTH_FALLBACK_KEYS = ['chest', 'back', 'legs', 'shoulder', 'arms', 'core', 'glutes', 'full', 'stretch'];

function getPartStyle(part) {
  var p = String(part || '').trim().toLowerCase().replace(/\s+/g, '');
  if (!p) return PART_PALETTE.other;
  if (p.indexOf('유산소') !== -1 || p.indexOf('cardio') !== -1) return PART_PALETTE.cardio;
  if (p.indexOf('가슴') !== -1 || p.indexOf('흉근') !== -1 || p.indexOf('chest') !== -1) return PART_PALETTE.chest;
  if (p === '등' || p.indexOf('등') !== -1 || p.indexOf('광배') !== -1 || p.indexOf('back') !== -1) return PART_PALETTE.back;
  if (p.indexOf('하체') !== -1 || p.indexOf('다리') !== -1 || p.indexOf('대퇴') !== -1 || p.indexOf('종아리') !== -1 || p.indexOf('leg') !== -1) return PART_PALETTE.legs;
  if (p.indexOf('어깨') !== -1 || p.indexOf('삼각근') !== -1 || p.indexOf('shoulder') !== -1) return PART_PALETTE.shoulder;
  if (p === '팔' || p.indexOf('팔') !== -1 || p.indexOf('이두') !== -1 || p.indexOf('삼두') !== -1 || p.indexOf('전완') !== -1 || p.indexOf('arm') !== -1) return PART_PALETTE.arms;
  if (p.indexOf('복근') !== -1 || p.indexOf('코어') !== -1 || p.indexOf('복부') !== -1 || p.indexOf('허리') !== -1 || p.indexOf('core') !== -1 || p.indexOf('abs') !== -1) return PART_PALETTE.core;
  if (p.indexOf('둔근') !== -1 || p.indexOf('엉덩이') !== -1 || p.indexOf('힙') !== -1 || p.indexOf('glute') !== -1) return PART_PALETTE.glutes;
  if (p.indexOf('전신') !== -1 || p.indexOf('full') !== -1) return PART_PALETTE.full;
  if (p.indexOf('스트레칭') !== -1 || p.indexOf('모빌리티') !== -1 || p.indexOf('재활') !== -1 || p.indexOf('이완') !== -1) return PART_PALETTE.stretch;
  if (p === '근력' || p === '운동' || p === '기타') return PART_PALETTE.other;

  var hash = 0;
  for (var i = 0; i < p.length; i++) hash = ((hash << 5) - hash + p.charCodeAt(i)) | 0;
  var fk = STRENGTH_FALLBACK_KEYS[Math.abs(hash) % STRENGTH_FALLBACK_KEYS.length];
  return PART_PALETTE[fk];
}

function getPartOrderRank(part) {
  var p = String(part || '').trim().toLowerCase().replace(/\s+/g, '');
  if (p === '전체') return -100;
  if (!p) return 103;
  if (p.indexOf('유산소') !== -1 || p.indexOf('cardio') !== -1) return 0;
  if (p === '팔' || p.indexOf('팔') !== -1 || p.indexOf('이두') !== -1 || p.indexOf('삼두') !== -1 || p.indexOf('전완') !== -1 || p === 'arm' || p === 'arms') return 100;
  if (p.indexOf('코어') !== -1 || p.indexOf('복근') !== -1 || p.indexOf('복부') !== -1 || p.indexOf('core') !== -1 || p.indexOf('abs') !== -1) return 101;
  if (p.indexOf('전신') !== -1 || p.indexOf('full') !== -1) return 102;
  if (p === '기타' || p === 'other') return 103;
  return 10;
}

function sortPartsList(parts) {
  return toArray(parts)
    .map(function(pt, idx) { return { pt: pt, idx: idx, rank: getPartOrderRank(pt) }; })
    .sort(function(a, b) {
      if (a.rank !== b.rank) return a.rank - b.rank;
      return a.idx - b.idx;
    })
    .map(function(x) { return x.pt; });
}

function sortCatalogItemsByPart(items) {
  return toArray(items)
    .map(function(item, idx) {
      var isC = item && (item.isCardio === true || item.isCardio === 'true' || item.isCardio === 1 || item.isCardio === '1');
      var partLabel = isC ? '유산소' : (item && item.part);
      return { item: item, idx: idx, rank: getPartOrderRank(partLabel) };
    })
    .sort(function(a, b) {
      if (a.rank !== b.rank) return a.rank - b.rank;
      return a.idx - b.idx;
    })
    .map(function(x) { return x.item; });
}

function renderPartFilterChips(parts, activePart, onClickFn) {
  return sortPartsList(parts).map(function(pt) {
    var isAll = pt === '전체';
    var isAct = activePart === pt;
    if (isAll) {
      return '<button type="button" class="chip ' + (isAct ? 'active' : '') + '" data-part="' + esc(pt) + '" onclick="' + onClickFn + '(this.dataset.part)">' + esc(pt) + '</button>';
    }
    var ps = getPartStyle(pt);
    return '<button type="button" class="chip part-chip ' + ps.key + (isAct ? ' active' : '') + '" data-part="' + esc(pt) + '" onclick="' + onClickFn + '(this.dataset.part)"><span class="chip-part-dot"></span>' + esc(pt) + '</button>';
  }).join('');
}

var ACHIEVEMENT_TIERS = [
  {
    match: function(r) { return r <= 0; },
    messages: [
      '트레이너가 달력을 지켜보고 있어요 👀\n오늘 첫 출석 도장 찍어볼까요?',
      '근손실 경보가 발령됐습니다 🚨\n가볍게 몸부터 풀러 가볼까요?',
      '운동화 먼지 털 시간입니다 👟\n첫 기록만 남겨도 반은 성공!',
      '소파와 물아일체 주의보 🛋️\n오늘은 10분만 움직여 볼까요?'
    ]
  },
  {
    match: function(r) { return r >= 1 && r <= 19; },
    messages: [
      '드디어 시동이 걸렸어요! 👟\n첫 발자국만으로도 정말 멋져요',
      '시작이 반이면 벌써 50%죠?\n(트레이너: 그건 아닌데요 🤨)',
      '초록불이 켜졌습니다! 📡\n감시망에 아주 좋은 신호 포착!',
      '첫 단추 완벽하게 끼웠어요 ✨\n이 기세로 한 번 더 가볼까요?'
    ]
  },
  {
    match: function(r) { return r >= 20 && r <= 39; },
    messages: [
      '워밍업 완료! 🔥\n이제 본격적으로 땀 흘릴 시간!',
      '어라, 생각보다 잘 나오시네요?\n트레이너가 슬슬 기대하는 중 😏',
      '지금 멈추면 치킨이 웃습니다 🍗\n한 번 더 가서 근육에 밥 줘요!',
      '운동 리듬이 붙기 시작했어요 💪\n이번 주 한 번만 더 채워봐요!'
    ]
  },
  {
    match: function(r) { return r >= 40 && r <= 59; },
    messages: [
      '오호라~ 꽤 꾸준한데요? 👀\n거울 속 라인이 달라질 시기!',
      '운동은 절대 배신하지 않아요!\n(어젯밤 야식은 배신하지만 🍕)',
      '딱 절반 가까이 돌파했어요! 😂\n여기서 멈추면 근육이 서운해요',
      '차곡차곡 멋지게 쌓이는 중 🚀\n반환점을 신나게 넘어볼까요?'
    ]
  },
  {
    match: function(r) { return r >= 60 && r <= 74; },
    messages: [
      '페이스가 미쳤는데요?! 🔥\n이 정도면 헬스장 단골 인증각!',
      '근육들이 수군거리는 중 💬\n"주인님 요즘 좀 치시네요?"',
      '어제보다 확실히 강해졌어요 💥\n75% 고지도 금방 넘겠어요!',
      '트레이너 감시 일지 기록 중 😈\n"성실함 우수, 무게 증량 검토"'
    ]
  },
  {
    match: function(r) { return r >= 75 && r <= 89; },
    messages: [
      '거의 다 왔어요! 😱\n포기하면 꿈에서 스쿼트 시켜요',
      '목표가 눈앞에 아른거려요 🏆\n몇 번만 더 찍으면 이번 달 완주!',
      '이 페이스면 헬스장 명예회원\n증서 발급해야겠는데요? 🪪✨',
      '막판 스퍼트 구간 진입! 💦\n지금 흘리는 땀이 제일 값져요'
    ]
  },
  {
    match: function(r) { return r >= 90 && r <= 99; },
    messages: [
      '99%에서 멈추는 건 불법! 🚨\n딱 한 번만 더 가서 100% 찍어요!',
      '결승선 1m 앞입니다 ⚡\n안 뛰면 평생 이불킥 각이에요!',
      '트레이너가 폭죽 들고 대기 중 🎆\n얼른 100% 터뜨려 주세요!',
      '거의 완벽하게 해냈어요 🧩\n마지막 퍼즐 한 조각만 맞춰요!'
    ]
  },
  {
    match: function(r) { return r === 100; },
    messages: [
      '🎉 목표 100% 완벽 달성! 👏\n트레이너가 기립박수 치는 중!',
      '목표 클리어했습니다 🥩\n오늘은 당당하게 맛있는 거 드세요',
      '해냈습니다! 꾸준함의 아이콘 🏆\n이 멋진 기록 평생 박제해요!',
      '감시 카메라 off... 아니 😎\n이제 초과 달성 구경할게요!'
    ]
  },
  {
    match: function(r) { return r >= 101 && r <= 114; },
    messages: [
      '100%를 넘겨버렸네요! 🔥\n보너스 근성장이 적립 중입니다',
      '목표 초과 달성 시작! 🚀\n오늘의 땀은 내일의 자신감!',
      '트레이너가 엄지 척 올리는 중 👍\n이 열정이면 뭐든 해내겠어요',
      '초과 달성 구간 돌파! ✨\n컨디션 조절도 잊지 마세요'
    ]
  },
  {
    match: function(r) { return r >= 115 && r <= 125; },
    messages: [
      '목표 초과 달성! 🏠😂\n헬스장에 월세 내고 사시나요?',
      '115%를 가볍게 돌파했어요 🔥\n이 열정이면 근성장 무조건이죠!',
      '트레이너가 감동해서 🥹👏\n눈물을 훔치고 있습니다!',
      '한계를 멋지게 넘는 중! 🧘‍♂️\n휴식과 스트레칭도 꼭 챙겨요'
    ]
  },
  {
    match: function(r) { return r >= 126; },
    messages: [
      '👑 감시 종료! 선수급 페이스!\n트레이너가 배우러 가야겠어요',
      '역대급 달성률 갱신 중 🏋️‍♂️\n기구들이 회원님 눈치를 봐요!',
      '인간 승리 그 자체! 😎🔥\n주간 다짐 횟수를 올려볼까요?',
      '압도적인 꾸준함에 기립박수 👑\n부상 방지를 위해 회복도 챙겨요'
    ]
  }
];

var RATING_ICONS = [
  { key: 'star',     emoji: '⭐', label: '별' },
  { key: 'muscle',   emoji: '💪', label: '운동' },
  { key: 'dumbbell', emoji: '🏋️', label: '덤벨' },
  { key: 'fire',     emoji: '🔥', label: '불' },
  { key: 'vomit',    emoji: '🤮', label: '토함' }
];

var state = {
  memberId: null,
  credKey: null,
  profile: null,
  catalog: { machines: [], exercises: [], routines: [] },
  activeTab: 'home',
  calYear: new Date().getFullYear(),
  calMonth: new Date().getMonth(),
  selectedDate: getTodayStr(),
  achMsgCache: {},
  achLastMonthKey: null,
  achLastDoneDays: null,
  logExpandState: {},
  workoutSubTab: 'custom',
  pickPart: '전체',
  pickedIds: new Set(),
  activeWorkout: null,
  activeReorderUid: null,
  elapsedInterval: null,
  defaultRestSeconds: 60,
  finishRating: 5,
  finishRatingIcon: 'star',
  dateEditor: {
    logId: null,
    date: getTodayStr(),
    exercises: [],
    rating: 5,
    ratingIcon: 'star',
    review: ''
  },
  addExTarget: 'active',
  addExPart: '전체',
  addExMultiMode: false,
  addExSelectedIds: new Set(),
  restTimer: { active: false, minimized: false, remaining: 0, paused: false, endAt: null, interval: null },
  restTimerPrefMinimized: false,
  activeWorkoutLastSavedAt: 0,
  importRoutineTab: 'my',
  cardioTimers: {},
  machinePart: '전체',
  machineViewMode: 'grid2',
  machineSelectMode: false,
  machineSelectedOrder: [],
  machineModal: { noteKey: null, parsed: null, mode: 'image', imgIdx: 0, editingNote: false },
  routinePreview: { source: 'common', routineIdx: -1, myRoutineId: null, editMode: false, title: '', originalTitle: '', originalItems: [], items: [] },
  myRoutineCompact: true,
  myRoutineBuilder: { part: '전체', selectedIds: [] },
  saveMyRoutineDraft: { source: null, title: '', items: [] },
  finishRoutineSaved: false,
  growthTypeFilter: 'all',
  growthSelectedKey: null,
  growthMetric: 'maxWeight',
  growthMetricManual: false,
  growthSelectedPointIdx: -1,
  growthCurrentRecords: [],
  growthCurrentIsCardio: false,
  growthPickerPart: '전체',
  growthPickerSort: 'count',
  growthHistoryPeriod: 'all',
  growthHistoryLimit: 5,
  pollTimer: null
};

// ---------------------------------------------------------
// 2. SAFE STORAGE & UTILITIES
// ---------------------------------------------------------
function safeGet(key, useSession) {
  try {
    var store = useSession ? window.sessionStorage : window.localStorage;
    return store ? store.getItem(key) : null;
  } catch (e) { return null; }
}

function safeSet(key, val, useSession) {
  try {
    var store = useSession ? window.sessionStorage : window.localStorage;
    if (store) store.setItem(key, val);
  } catch (e) {}
}

function safeRemove(key, useSession) {
  try {
    var store = useSession ? window.sessionStorage : window.localStorage;
    if (store) store.removeItem(key);
  } catch (e) {}
}

function toArray(v) {
  if (!v) return [];
  if (Array.isArray(v)) return v.filter(Boolean);
  if (typeof v === 'object') return Object.values(v).filter(Boolean);
  return [];
}

function parseNum(v) {
  if (typeof v === 'number') return isFinite(v) ? v : 0;
  var cleaned = String(v == null ? '' : v).replace(/[^0-9.]/g, '');
  var n = parseFloat(cleaned);
  return isFinite(n) ? n : 0;
}

function normalizeExerciseKey(name) {
  return String(name || '').trim().replace(/\s+/g, '').toLowerCase();
}

function sanitizeFirebaseKey(raw) {
  return String(raw || '').trim().replace(/[.#$\[\]\/\s]+/g, '_').replace(/^_+|_+$/g, '');
}

function getExerciseNoteKey(item) {
  if (!item) return '';
  var idStr = sanitizeFirebaseKey(item.id || item.machineId || '');
  if (idStr) return 'm_' + idStr;
  var nameStr = sanitizeFirebaseKey(normalizeExerciseKey(item.name || ''));
  return nameStr ? ('n_' + nameStr) : '';
}

function getPersonalExerciseNote(itemOrKey) {
  if (!state.profile || !state.profile.exerciseNotes) return '';
  var key = typeof itemOrKey === 'string' ? itemOrKey : getExerciseNoteKey(itemOrKey);
  if (!key) return '';
  var raw = state.profile.exerciseNotes[key];
  return typeof raw === 'string' ? raw : '';
}

function generateMyRoutineId() {
  var rand = Math.random().toString(36).slice(2, 7);
  return 'myrt_' + Date.now() + '_' + rand;
}

function getMyRoutinesArray() {
  if (!state.profile || !state.profile.myRoutines) return [];
  var raw = state.profile.myRoutines;
  var arr = [];
  if (Array.isArray(raw)) {
    raw.forEach(function(item, idx) {
      if (item && typeof item === 'object') {
        if (!item.id) item.id = 'myrt_' + idx;
        arr.push(item);
      }
    });
  } else if (typeof raw === 'object') {
    Object.keys(raw).forEach(function(k) {
      var item = raw[k];
      if (item && typeof item === 'object') {
        if (!item.id) item.id = k;
        arr.push(item);
      }
    });
  }
  return arr.sort(function(a, b) {
    return String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || ''));
  });
}

function isMachineFavorite(machineOrKey) {
  if (!state.profile || !state.profile.favoriteMachines) return false;
  var key = typeof machineOrKey === 'string' ? machineOrKey : getExerciseNoteKey(machineOrKey);
  if (!key) return false;
  return state.profile.favoriteMachines[key] === true;
}

function getFavoriteMachinesCount() {
  var machines = (state.catalog && state.catalog.machines) ? state.catalog.machines : [];
  var cnt = 0;
  for (var i = 0; i < machines.length; i++) {
    if (isMachineFavorite(machines[i])) cnt++;
  }
  return cnt;
}

function findCatalogExerciseMeta(ex) {
  if (!ex) return null;
  var exId = String(ex.exerciseId || ex.id || '').trim();
  var exKey = normalizeExerciseKey(ex.name);
  var catalogList = (state.catalog && state.catalog.exercises) ? state.catalog.exercises : [];

  for (var i = 0; i < catalogList.length; i++) {
    var c = catalogList[i];
    if (!c) continue;
    if (exId && String(c.id || '') === exId) return c;
    if (exKey && normalizeExerciseKey(c.name) === exKey) return c;
  }

  var routines = (state.catalog && state.catalog.routines) ? state.catalog.routines : [];
  for (var r = 0; r < routines.length; r++) {
    var items = toArray(routines[r] && routines[r].items);
    for (var j = 0; j < items.length; j++) {
      var it = items[j];
      if (!it) continue;
      if (exId && String(it.exerciseId || it.id || '') === exId) return it;
      if (exKey && normalizeExerciseKey(it.name) === exKey) return it;
    }
  }

  var customItems = toArray(state.profile && state.profile.customRoutine && state.profile.customRoutine.items);
  for (var k = 0; k < customItems.length; k++) {
    var ci = customItems[k];
    if (!ci) continue;
    if (exId && String(ci.exerciseId || ci.id || '') === exId) return ci;
    if (exKey && normalizeExerciseKey(ci.name) === exKey) return ci;
  }
  return null;
}

function findMachineForExercise(item) {
  if (!item) return null;
  var machines = (state.catalog && state.catalog.machines) ? state.catalog.machines : [];
  if (!machines.length) return null;

  var mId = String(item.machineId || '').trim();
  var exId = String(item.exerciseId || item.id || '').trim();
  var exKey = normalizeExerciseKey(item.name);

  for (var i = 0; i < machines.length; i++) {
    var m = machines[i];
    if (!m) continue;
    if (mId && String(m.id || '') === mId) return m;
    if (exId && (String(m.id || '') === exId || String(m.exerciseId || '') === exId)) return m;
  }

  if (exKey) {
    for (var j = 0; j < machines.length; j++) {
      var m2 = machines[j];
      if (m2 && normalizeExerciseKey(m2.name) === exKey) return m2;
    }
    if (exKey.length >= 2) {
      var best = null;
      var bestDiff = 9999;
      for (var k = 0; k < machines.length; k++) {
        var m3 = machines[k];
        if (!m3) continue;
        var mk = normalizeExerciseKey(m3.name);
        if (mk.length >= 2 && (mk.indexOf(exKey) !== -1 || exKey.indexOf(mk) !== -1)) {
          var diff = Math.abs(mk.length - exKey.length);
          if (diff < bestDiff) { bestDiff = diff; best = m3; }
        }
      }
      if (best) return best;
    }
  }
  return null;
}

function resolveExercisePart(ex) {
  if (!ex) return '기타';
  if (isCardioExercise(ex)) return '유산소';
  var p = String(ex.part || '').trim();
  if (p && p !== '근력' && p !== '운동' && p !== '기타') return p;
  var meta = findCatalogExerciseMeta(ex);
  if (meta && meta.part && String(meta.part).trim()) return String(meta.part).trim();
  var mach = findMachineForExercise(ex);
  if (mach && mach.part && String(mach.part).trim()) return String(mach.part).trim();
  return p || '근력';
}

function isCardioExercise(ex) {
  if (!ex || typeof ex !== 'object') return false;
  if (ex.useTimer === true && String(ex.origPart || ex.part || '').trim() === '기타') return false;
  if (ex.isCardio === true || ex.isCardio === 'true' || ex.isCardio === 1 || ex.isCardio === '1') return true;
  var partStr = String(ex.part || '').replace(/\s+/g, '');
  if (partStr.indexOf('유산소') !== -1 || /cardio/i.test(partStr)) return true;

  var meta = findCatalogExerciseMeta(ex);
  if (meta) {
    if (meta.isCardio === true || meta.isCardio === 'true' || meta.isCardio === 1) return true;
    var mPart = String(meta.part || '').replace(/\s+/g, '');
    if (mPart.indexOf('유산소') !== -1 || /cardio/i.test(mPart)) return true;
  }

  if (ex.isCardio === false || ex.isCardio === 'false' || ex.isCardio === 0 || ex.isCardio === '0') return false;
  if ((typeof ex.sets === 'number' && ex.sets > 0) || (ex.reps != null && parseNum(ex.reps) > 0)) return false;

  var setsArr = toArray(ex.sets);
  if (setsArr.length === 0) {
    var hasCardioField =
      ex.minutes != null ||
      ex.duration != null ||
      ex.time != null ||
      ex.targetMinutes != null ||
      ex.min != null ||
      (ex.intensity != null && String(ex.intensity).trim() !== '');
    if (hasCardioField) return true;
  }
  return false;
}

function isOtherPartExercise(ex) {
  if (!ex || typeof ex !== 'object') return false;
  if (isCardioExercise(ex)) return false;
  var p = String(ex.origPart || ex.part || '').trim();
  if (p === '기타') return true;
  var meta = findCatalogExerciseMeta(ex);
  if (meta && String(meta.part || '').trim() === '기타') return true;
  var mach = findMachineForExercise(ex);
  if (mach && String(mach.part || '').trim() === '기타') return true;
  return false;
}

function isTimerModeExercise(ex) {
  if (!ex || typeof ex !== 'object') return false;
  return ex.useTimer === true || isCardioExercise(ex);
}

function getCardioMinutes(ex) {
  if (!ex || typeof ex !== 'object') return 0;
  var candidates = [ex.minutes, ex.duration, ex.time, ex.targetMinutes, ex.min];
  for (var i = 0; i < candidates.length; i++) {
    var raw = candidates[i];
    if (raw == null || String(raw).trim() === '') continue;
    if (typeof raw === 'number') return isFinite(raw) ? Math.max(0, raw) : 0;

    var s = String(raw).trim();
    var hm = s.match(/(\d+(?:\.\d+)?)\s*시간(?:\s*(\d+(?:\.\d+)?)\s*분?)?/);
    if (hm) {
      var hrs = parseFloat(hm[1]) || 0;
      var mins = parseFloat(hm[2]) || 0;
      return Math.max(0, Math.round((hrs * 60 + mins) * 10) / 10);
    }
    if (s.indexOf(':') !== -1) {
      var parts = s.split(':').map(function(p) { return parseFloat(p) || 0; });
      if (parts.length === 3) {
        return Math.max(0, Math.round((parts[0] * 60 + parts[1] + parts[2] / 60) * 10) / 10);
      }
      if (parts.length === 2) {
        return Math.max(0, Math.round((parts[0] + parts[1] / 60) * 10) / 10);
      }
    }
    var n = parseNum(s);
    if (isFinite(n)) return Math.max(0, n);
  }
  return 0;
}

function getTodayStr() {
  var d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function formatDateKorean(dateStr) {
  var parts = String(dateStr || '').split('-').map(Number);
  if (parts.length !== 3 || !parts[0]) return dateStr;
  var d = new Date(parts[0], parts[1] - 1, parts[2]);
  return parts[0] + '년 ' + parts[1] + '월 ' + parts[2] + '일 (' + WEEKDAYS_KO[d.getDay()] + ')';
}

function formatMMSS(sec) {
  var s = Math.max(0, Math.floor(sec));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}

function esc(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function generateLogId(dateStr) {
  var clean = String(dateStr || getTodayStr()).replace(/-/g, '');
  var rand = Math.random().toString(36).slice(2, 7);
  return 'wlog_' + clean + '_' + rand;
}

function getRatingEmoji(key) {
  for (var i = 0; i < RATING_ICONS.length; i++) {
    if (RATING_ICONS[i].key === key) return RATING_ICONS[i].emoji;
  }
  return '⭐';
}

function formatCardioSummary(intensity, minutes) {
  var cleanInt = String(intensity || '').trim();
  var mins = parseNum(minutes);
  return cleanInt ? ('강도: ' + cleanInt + ' · ' + mins + '분') : (mins + '분');
}

function showToast(msg, type) {
  var container = document.getElementById('toast-container');
  if (!container) return;
  var el = document.createElement('div');
  el.className = 'toast ' + (type || '');
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(function() {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s';
    setTimeout(function() { el.remove(); }, 260);
  }, 2800);
}

var confirmResolver = null;
function showConfirm(title, msg) {
  document.getElementById('confirm-title').textContent = title;
  document.getElementById('confirm-msg').textContent = msg;
  openModal('modal-confirm');
  return new Promise(function(resolve) { confirmResolver = resolve; });
}
function resolveConfirm(val) {
  closeModal('modal-confirm');
  if (confirmResolver) { confirmResolver(val); confirmResolver = null; }
}

function playBeep() {
  try {
    var AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    var ctx = new AudioCtx();
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
  } catch (e) {}
}

function getGenderAvatarSvg(gender) {
  if (gender === 'M') {
    return '<div style="width:100%;height:100%;background:#dbeafe;display:flex;align-items:center;justify-content:center;">' +
      '<svg viewBox="0 0 40 40" width="36" height="36" fill="none" xmlns="http://www.w3.org/2000/svg">' +
      '<circle cx="20" cy="15" r="7" fill="#3B82F6"/>' +
      '<path d="M13 13C13 9.5 16 7 20 7C24 7 27 9.5 27 13C25.5 11.2 23 10.5 20 10.5C17 10.5 14.5 11.2 13 13Z" fill="#1D4ED8"/>' +
      '<path d="M8 35C8 28.4 13.4 24 20 24C26.6 24 32 28.4 32 35V38H8V35Z" fill="#2563EB"/>' +
      '</svg></div>';
  }
  if (gender === 'F') {
    return '<div style="width:100%;height:100%;background:#ffe4e6;display:flex;align-items:center;justify-content:center;">' +
      '<svg viewBox="0 0 40 40" width="36" height="36" fill="none" xmlns="http://www.w3.org/2000/svg">' +
      '<path d="M11 17C11 10.5 14.8 6.5 20 6.5C25.2 6.5 29 10.5 29 17V24C29 25.5 27.8 26.5 26.5 26.5H13.5C12.2 26.5 11 25.5 11 24V17Z" fill="#BE123C"/>' +
      '<circle cx="20" cy="15.5" r="6.5" fill="#FB7185"/>' +
      '<path d="M9 35C9 28.8 13.8 24.5 20 24.5C26.2 24.5 31 28.8 31 35V38H9V35Z" fill="#F43F5E"/>' +
      '</svg></div>';
  }
  return '<div style="width:100%;height:100%;background:#e2e8f0;display:flex;align-items:center;justify-content:center;">' +
    '<svg viewBox="0 0 40 40" width="34" height="34" fill="none" xmlns="http://www.w3.org/2000/svg">' +
    '<circle cx="20" cy="14" r="6.5" fill="#64748B"/>' +
    '<path d="M9 34C9 28 13.8 24 20 24C26.2 24 31 28 31 34V37H9V34Z" fill="#475569"/>' +
    '</svg></div>';
}

function getAchievementMessage(year, monthIdx, rate) {
  var tierIdx = 0;
  for (var i = 0; i < ACHIEVEMENT_TIERS.length; i++) {
    if (ACHIEVEMENT_TIERS[i].match(rate)) { tierIdx = i; break; }
  }
  var cacheKey = year + '-' + monthIdx + '_' + tierIdx;
  if (!state.achMsgCache[cacheKey]) {
    var pool = ACHIEVEMENT_TIERS[tierIdx].messages;
    state.achMsgCache[cacheKey] = pool[Math.floor(Math.random() * pool.length)];
  }
  return state.achMsgCache[cacheKey];
}

function getYouTubeEmbedUrl(url) {
  if (!url) return null;
  var str = String(url).trim();
  var patterns = [
    /(?:youtube\.com\/watch\?v=)([A-Za-z0-9_-]{11})/,
    /(?:youtube\.com\/shorts\/)([A-Za-z0-9_-]{11})/,
    /(?:youtube\.com\/live\/)([A-Za-z0-9_-]{11})/,
    /(?:youtu\.be\/)([A-Za-z0-9_-]{11})/,
    /(?:youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/
  ];
  for (var i = 0; i < patterns.length; i++) {
    var m = str.match(patterns[i]);
    if (m && m[1]) return 'https://www.youtube.com/embed/' + m[1] + '?rel=0&playsinline=1';
  }
  return null;
}

function parseMachineMedia(m) {
  var thumb = String(m.image || m.guideImage || '').trim();
  var imgSrc = String(m.guideImage || m.image || '').trim();
  var ytSrc = String(m.youtubeUrl || (m.mediaType === 'youtube' ? m.mediaUrl : '') || '').trim();
  var gifSrc = String(m.gifUrl || (m.mediaType === 'gif' ? m.mediaUrl : '') || '').trim();

  return {
    thumb: thumb,
    imgSrc: imgSrc,
    ytSrc: ytSrc,
    youtubeEmbed: getYouTubeEmbedUrl(ytSrc),
    gifSrc: gifSrc
  };
}

// ---------------------------------------------------------
// 3. SHA-256 (Web Crypto + Pure JS Fallback)
// ---------------------------------------------------------
async function sha256Hex(message) {
  var data = new TextEncoder().encode(message);
  if (window.crypto && window.crypto.subtle) {
    try {
      var buf = await window.crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(buf)).map(function(b) {
        return b.toString(16).padStart(2, '0');
      }).join('');
    } catch (e) {}
  }
  return sha256PureJS(data);
}

function sha256PureJS(bytes) {
  var K = [
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ];
  var H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  var l = bytes.length, bitLen = l * 8, padLen = ((l + 9 + 63) & ~63);
  var buf = new Uint8Array(padLen);
  buf.set(bytes);
  buf[l] = 0x80;
  var view = new DataView(buf.buffer);
  view.setUint32(padLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(padLen - 4, bitLen >>> 0, false);

  var W = new Uint32Array(64);
  function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }

  for (var i = 0; i < padLen; i += 64) {
    for (var t = 0; t < 16; t++) W[t] = view.getUint32(i + t * 4, false);
    for (var t2 = 16; t2 < 64; t2++) {
      var s0 = rotr(W[t2 - 15], 7) ^ rotr(W[t2 - 15], 18) ^ (W[t2 - 15] >>> 3);
      var s1 = rotr(W[t2 - 2], 17) ^ rotr(W[t2 - 2], 19) ^ (W[t2 - 2] >>> 10);
      W[t2] = (W[t2 - 16] + s0 + W[t2 - 7] + s1) >>> 0;
    }
    var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
    for (var j = 0; j < 64; j++) {
      var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      var ch = (e & f) ^ (~e & g);
      var temp1 = (h + S1 + ch + K[j] + W[j]) >>> 0;
      var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      var maj = (a & b) ^ (a & c) ^ (b & c);
      var temp2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    H = [(H[0]+a)>>>0,(H[1]+b)>>>0,(H[2]+c)>>>0,(H[3]+d)>>>0,(H[4]+e)>>>0,(H[5]+f)>>>0,(H[6]+g)>>>0,(H[7]+h)>>>0];
  }
  return H.map(function(x) { return x.toString(16).padStart(8, '0'); }).join('');
}

// ---------------------------------------------------------
// 4. THEME MANAGEMENT
// ---------------------------------------------------------
function initTheme() {
  var saved = safeGet(STORAGE_KEYS.THEME, false);
  applyTheme(saved === 'dark');
}

function applyTheme(isDark) {
  document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  document.querySelectorAll('.theme-icon').forEach(function(el) {
    el.textContent = isDark ? '☀️' : '🌙';
  });
  var meta = document.getElementById('meta-theme-color');
  if (meta) meta.setAttribute('content', isDark ? '#0f172a' : '#2563eb');
  safeSet(STORAGE_KEYS.THEME, isDark ? 'dark' : 'light', false);
}

function toggleTheme() {
  var cur = document.documentElement.getAttribute('data-theme') === 'dark';
  applyTheme(!cur);
}

// ---------------------------------------------------------
// 5. FIREBASE REST API & AUTH
// ---------------------------------------------------------
async function fbGet(path) {
  var res = await fetch(DB_URL + path, { cache: 'no-store' });
  if (res.status === 401 || res.status === 403) {
    var err = new Error('UNAUTHORIZED');
    err.status = res.status;
    throw err;
  }
  if (!res.ok) throw new Error('HTTP_' + res.status);
  return res.json();
}

async function fbPut(path, data) {
  var res = await fetch(DB_URL + path, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error('HTTP_' + res.status);
  return res.json();
}

async function fbPatch(path, data) {
  var res = await fetch(DB_URL + path, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error('HTTP_' + res.status);
  return res.json();
}

async function fbDelete(path) {
  var res = await fetch(DB_URL + path, { method: 'DELETE' });
  if (!res.ok) {
    var fallback = await fetch(DB_URL + path, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: 'null'
    });
    if (!fallback.ok) throw new Error('HTTP_' + fallback.status);
  }
  return true;
}

async function handleLoginSubmit(e) {
  e.preventDefault();
  var btn = document.getElementById('login-submit-btn');
  var rawId = document.getElementById('login-id').value;
  var rawPw = document.getElementById('login-pw').value;
  var saveId = document.getElementById('chk-save-id').checked;
  var autoLogin = document.getElementById('chk-auto-login').checked;

  var idNorm = String(rawId || '').trim().toLowerCase();
  var pwNorm = String(rawPw || '').trim().replace(/[\s\-]/g, '');

  if (!idNorm || !pwNorm) {
    showToast('아이디와 비밀번호를 입력해주세요.', 'warn');
    return;
  }

  btn.disabled = true;
  btn.textContent = '로그인 확인 중...';

  try {
    var credKey = await sha256Hex(idNorm + '::' + pwNorm);
    var lookup = await fbGet('/authLookup/' + credKey + '.json');

    if (!lookup) {
      showToast('아이디 또는 비밀번호가 일치하지 않습니다.', 'error');
      return;
    }
    if (lookup.approved !== true) {
      showLoginNotice('트레이너 승인 대기 중 또는 이용 제한 계정입니다.');
      showToast('트레이너 승인 대기 중 또는 이용 제한 계정입니다.', 'warn');
      return;
    }

    if (saveId) safeSet(STORAGE_KEYS.SAVED_ID, rawId.trim(), false);
    else safeRemove(STORAGE_KEYS.SAVED_ID, false);

    safeRemove(STORAGE_KEYS.MEMBER_ID, false);
    safeRemove(STORAGE_KEYS.CRED_KEY, false);
    safeRemove(STORAGE_KEYS.MEMBER_ID, true);
    safeRemove(STORAGE_KEYS.CRED_KEY, true);

    safeSet(STORAGE_KEYS.MEMBER_ID, lookup.memberId, !autoLogin);
    safeSet(STORAGE_KEYS.CRED_KEY, credKey, !autoLogin);

    state.memberId = lookup.memberId;
    state.credKey = credKey;

    hideLoginNotice();
    await loadAllDataAndEnter();
    showToast((lookup.name || '회원') + ' 님, 환영합니다!', 'success');
  } catch (err) {
    console.error(err);
    showToast('서버 연결에 실패했습니다. 네트워크를 확인해주세요.', 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '로그인';
  }
}

async function loadAllDataAndEnter() {
  var results = await Promise.all([
    fbGet('/memberProfiles/' + state.memberId + '.json'),
    fbGet('/catalog.json').catch(function() { return {}; })
  ]);
  var profile = results[0];
  var catalog = results[1] || {};

  if (!profile || profile.approved !== true) {
    forceLogout('계정 승인이 해제되어 자동 로그아웃되었습니다.');
    return;
  }

  state.profile = profile;
  state.catalog = {
    machines: sortCatalogItemsByPart(catalog.machines),
    exercises: sortCatalogItemsByPart(catalog.exercises),
    routines: toArray(catalog.routines)
  };

  var restoredTab = null;
  if (typeof restoreActiveWorkoutState === 'function') {
    restoredTab = restoreActiveWorkoutState();
  }
  if (restoredTab) {
    state.activeTab = restoredTab;
  }

  showMainApp();
  renderAll();
  if (typeof updateActiveWorkoutPopup === 'function') {
    updateActiveWorkoutPopup();
  }
  startPolling();
}

async function checkApprovalAndSync(silent) {
  if (!state.memberId) return;
  try {
    var results = await Promise.all([
      fbGet('/memberProfiles/' + state.memberId + '.json'),
      silent ? Promise.resolve(null) : fbGet('/catalog.json').catch(function() { return null; })
    ]);
    var profile = results[0];
    var catalog = results[1];

    if (!profile || profile.approved !== true) {
      forceLogout('계정 승인이 해제되어 자동 로그아웃되었습니다.');
      showToast('계정 승인이 해제되어 자동 로그아웃되었습니다.', 'warn');
      return;
    }
    state.profile = profile;
    if (catalog) {
      state.catalog = {
        machines: sortCatalogItemsByPart(catalog.machines),
        exercises: sortCatalogItemsByPart(catalog.exercises),
        routines: toArray(catalog.routines)
      };
    }
    renderHeader();
    renderCalendarAndHome();
    renderGrowthTab();
    if (state.activeTab === 'workout' && !state.activeWorkout && state.workoutSubTab === 'custom') {
      renderCustomRoutine();
    }
    if (!silent) {
      if (state.activeTab === 'machines') renderMachines();
      if (state.activeTab === 'workout' && !state.activeWorkout) renderWorkoutTab();
      showToast('최신 데이터로 동기화되었습니다.', 'success');
    }
  } catch (err) {
    if (err && (err.status === 401 || err.status === 403)) {
      forceLogout('계정 승인이 해제되어 자동 로그아웃되었습니다.');
      showToast('계정 승인이 해제되어 자동 로그아웃되었습니다.', 'warn');
    } else if (!silent) {
      showToast('동기화 중 오류가 발생했습니다.', 'error');
    }
  }
}

function startPolling() {
  stopPolling();
  state.pollTimer = setInterval(function() {
    if (document.visibilityState === 'visible') checkApprovalAndSync(true);
  }, 30000);
}

function stopPolling() {
  if (state.pollTimer) { clearInterval(state.pollTimer); state.pollTimer = null; }
}

function forceLogout(reasonMsg) {
  stopPolling();
  stopRestTimer(true);
  stopAllCardioTimers(true);
  stopElapsedTimer();
  safeRemove(STORAGE_KEYS.MEMBER_ID, false);
  safeRemove(STORAGE_KEYS.CRED_KEY, false);
  safeRemove(STORAGE_KEYS.MEMBER_ID, true);
  safeRemove(STORAGE_KEYS.CRED_KEY, true);
  state.memberId = null;
  state.credKey = null;
  state.profile = null;
  state.activeWorkout = null;
  state.activeReorderUid = null;
  state.machineSelectMode = false;
  state.machineSelectedOrder = [];
  state.myRoutineBuilder = { part: '전체', selectedIds: [] };
  state.saveMyRoutineDraft = { source: null, title: '', items: [] };
  state.finishRoutineSaved = false;
  state.logExpandState = {};
  state.achLastMonthKey = null;
  state.achLastDoneDays = null;
  if (typeof updateActiveWorkoutPopup === 'function') {
    updateActiveWorkoutPopup();
  }
  showLoginScreen();
  if (reasonMsg) showLoginNotice(reasonMsg);
}

async function handleLogout() {
  closeModal('modal-mypage');
  var ok = await showConfirm('로그아웃', '정말 로그아웃하시겠습니까?');
  if (!ok) return;
  forceLogout();
  showToast('로그아웃되었습니다.');
}

function showLoginNotice(msg) {
  document.getElementById('login-notice-text').textContent = msg;
  document.getElementById('login-notice').classList.remove('hidden');
}
function hideLoginNotice() {
  document.getElementById('login-notice').classList.add('hidden');
}

function showLoginScreen() {
  document.getElementById('main-app').classList.add('hidden');
  document.getElementById('login-screen').classList.remove('hidden');
  var savedId = safeGet(STORAGE_KEYS.SAVED_ID, false);
  if (savedId) {
    document.getElementById('login-id').value = savedId;
    document.getElementById('chk-save-id').checked = true;
  }
}

function showMainApp() {
  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('main-app').classList.remove('hidden');
}

// ---------------------------------------------------------
// 6. NAVIGATION, HEADER, MODALS & MYPAGE
// ---------------------------------------------------------
function renderAll() {
  renderHeader();
  switchTab(state.activeTab || 'home');
}

function switchTab(tab) {
  state.activeTab = tab;
  document.querySelectorAll('.tab-panel').forEach(function(el) { el.classList.add('hidden'); });
  var target = document.getElementById('tab-' + tab);
  if (target) target.classList.remove('hidden');

  document.querySelectorAll('.nav-btn').forEach(function(btn) {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });

  var mainEl = document.getElementById('main-content');
  if (mainEl) {
    mainEl.classList.toggle('machine-select-open', tab === 'machines' && state.machineSelectMode);
  }

  if (tab === 'home') renderCalendarAndHome();
  if (tab === 'workout') renderWorkoutTab();
  if (tab === 'machines') renderMachines();
  if (tab === 'growth') renderGrowthTab();

  if (typeof updateActiveWorkoutPopup === 'function') {
    updateActiveWorkoutPopup();
  }
  if (state.activeWorkout && typeof saveActiveWorkoutState === 'function') {
    saveActiveWorkoutState();
  }
}

function renderHeader() {
  var p = state.profile;
  if (!p) return;
  document.getElementById('header-avatar').innerHTML = getGenderAvatarSvg(p.gender);
  document.getElementById('header-name').textContent = (p.name || '회원') + ' 님';
  document.getElementById('header-pt-badge').textContent = p.unlimited ? 'PT' : ('잔여 ' + (p.remaining != null ? p.remaining : 0) + '회');
  document.getElementById('header-greeting').textContent = DAILY_GREETINGS[new Date().getDay()] || DAILY_GREETINGS[0];
}

function openMyPage() {
  var p = state.profile;
  if (!p) return;
  document.getElementById('mp-name').textContent = p.name || '회원';
  document.getElementById('mp-start').textContent = p.startDate || '-';
  document.getElementById('mp-pt').textContent = p.unlimited ? '- -' : ((p.remaining != null ? p.remaining : 0) + ' / ' + (p.total != null ? p.total : 0) + '회');

  var goal = Number(p.weeklyGoal) || 3;
  document.getElementById('mp-goal-label').textContent = '주 ' + goal + '회';
  document.getElementById('mp-goal-buttons').innerHTML = [1,2,3,4,5,6,7].map(function(n) {
    return '<button type="button" class="goal-btn ' + (n === goal ? 'active' : '') + '" onclick="updateWeeklyGoal(' + n + ')">' + n + '</button>';
  }).join('');

  openModal('modal-mypage');
}

async function updateWeeklyGoal(goal) {
  if (!state.profile) return;
  var nowIso = new Date().toISOString();
  state.profile.weeklyGoal = goal;
  state.profile.weeklyGoalUpdatedAt = nowIso;
  openMyPage();
  renderCalendarAndHome();
  renderGrowthTab();
  try {
    await Promise.all([
      fbPut('/memberProfiles/' + state.memberId + '/weeklyGoal.json', goal),
      fbPut('/memberProfiles/' + state.memberId + '/weeklyGoalUpdatedAt.json', nowIso)
    ]);
    showToast('주간 다짐이 주 ' + goal + '회로 저장되었습니다.', 'success');
  } catch (err) {
    console.error(err);
    showToast('목표 저장에 실패했습니다. 네트워크를 확인해주세요.', 'error');
  }
}

async function manualSync() {
  closeModal('modal-mypage');
  await checkApprovalAndSync(false);
}

function syncModalBodyLock() {
  var anyOpen = Array.from(document.querySelectorAll('.modal-backdrop')).some(function(el) {
    return !el.classList.contains('hidden');
  });
  document.body.classList.toggle('modal-open', anyOpen);
}

function openModal(id) {
  var el = document.getElementById(id);
  if (el) el.classList.remove('hidden');
  syncModalBodyLock();
}

function closeModal(id) {
  var el = document.getElementById(id);
  if (el) el.classList.add('hidden');
  syncModalBodyLock();
}

// ---------------------------------------------------------
// 7. TAB 1: CALENDAR & ACHIEVEMENT
// ---------------------------------------------------------
function getWorkoutLogsArray() {
  if (!state.profile || !state.profile.workoutLogs) return [];
  var raw = state.profile.workoutLogs;
  var arr = [];
  if (Array.isArray(raw)) {
    raw.forEach(function(item, idx) {
      if (item && typeof item === 'object') {
        if (!item.id) item.id = 'wlog_' + idx;
        arr.push(item);
      }
    });
  } else if (typeof raw === 'object') {
    Object.keys(raw).forEach(function(k) {
      var item = raw[k];
      if (item && typeof item === 'object') {
        if (!item.id) item.id = k;
        arr.push(item);
      }
    });
  }
  return arr.sort(function(a, b) {
    return String(b.date || '').localeCompare(String(a.date || ''));
  });
}

function calcMonthAchievement(year, monthIdx) {
  var prefix = year + '-' + String(monthIdx + 1).padStart(2, '0');
  var logs = getWorkoutLogsArray().filter(function(l) { return String(l.date || '').indexOf(prefix) === 0; });
  var uniqueDates = new Set(logs.map(function(l) { return l.date; }));
  var weeklyGoal = Math.max(1, Number(state.profile && state.profile.weeklyGoal) || 3);
  var target = weeklyGoal * 4;
  var rate = Math.round((uniqueDates.size / target) * 100);
  return { doneDays: uniqueDates.size, target: target, weeklyGoal: weeklyGoal, rate: rate };
}

function getAchievementMedalRank(rate) {
  if (rate >= 100) return 4;
  if (rate >= 75) return 3;
  if (rate >= 50) return 2;
  if (rate >= 25) return 1;
  return 0;
}

function getAchievementMedalInfoByRank(rank) {
  if (rank >= 4) return { rank: 4, emoji: '🏆', label: '100% 트로피 달성', cls: 'medal-trophy' };
  if (rank === 3) return { rank: 3, emoji: '🥇', label: '75% 금메달 달성', cls: 'medal-gold' };
  if (rank === 2) return { rank: 2, emoji: '🥈', label: '50% 은메달 달성', cls: 'medal-silver' };
  if (rank === 1) return { rank: 1, emoji: '🥉', label: '25% 동메달 달성', cls: 'medal-bronze' };
  return null;
}

function getMemberMonthMedalsStore() {
  if (!state.memberId) return {};
  var raw = safeGet('pt_monthly_medals_' + state.memberId, false);
  if (!raw) return {};
  try {
    var parsed = JSON.parse(raw);
    return (parsed && typeof parsed === 'object') ? parsed : {};
  } catch (e) {
    return {};
  }
}

function saveMemberMonthMedalsStore(mapObj) {
  if (!state.memberId) return;
  try {
    safeSet('pt_monthly_medals_' + state.memberId, JSON.stringify(mapObj || {}), false);
  } catch (e) {}
}

function getDisplayMonthMedal(y, m, ach) {
  var liveRank = getAchievementMedalRank(ach.rate);
  var now = new Date();
  var isCurrentMonth = (y === now.getFullYear() && m === now.getMonth());
  var mKey = y + '-' + String(m + 1).padStart(2, '0');
  var store = getMemberMonthMedalsStore();
  var storedRank = Number(store[mKey]) || 0;

  // Current month reflects live logs accurately (and updates stored peak when achieved);
  // Past months preserve highest achieved medal (isolated per memberId) even if weeklyGoal changed later
  var effectiveRank = isCurrentMonth ? liveRank : Math.max(liveRank, storedRank);

  if (isCurrentMonth) {
    if (liveRank !== storedRank) {
      if (liveRank > 0) store[mKey] = liveRank;
      else delete store[mKey];
      saveMemberMonthMedalsStore(store);
    }
  } else if (liveRank > storedRank) {
    store[mKey] = liveRank;
    saveMemberMonthMedalsStore(store);
  }

  return getAchievementMedalInfoByRank(effectiveRank);
}

function getAchievementGameTier(rate) {
  if (rate <= 0) return { cls: 'tier-0', lv: 'LV.0', title: '퀘스트 대기', icon: '👟' };
  if (rate < 25) return { cls: 'tier-1', lv: 'LV.1', title: '시동 걸기', icon: '🌱' };
  if (rate < 50) return { cls: 'tier-2', lv: 'LV.2', title: '땀방울 루키', icon: '💧' };
  if (rate < 75) return { cls: 'tier-3', lv: 'LV.3', title: '헬스장 단골', icon: '🔥' };
  if (rate < 100) return { cls: 'tier-4', lv: 'LV.4', title: '근성장 마스터', icon: '⚡' };
  if (rate === 100) return { cls: 'tier-5', lv: 'LV.5', title: '월간 클리어!', icon: '🏆' };
  return { cls: 'tier-overdrive', lv: 'MAX', title: 'OVERDRIVE +' + (rate - 100) + '%', icon: '👑' };
}

function getAchievementNextQuestText(ach) {
  var checkpoints = [
    { pct: 25, label: '🥉 25%' },
    { pct: 50, label: '🥈 50%' },
    { pct: 75, label: '🥇 75%' },
    { pct: 100, label: '🏆 클리어' }
  ];
  if (ach.doneDays === 0) {
    return '🎯 첫 출석까지 딱 1일!';
  }
  if (ach.rate >= 100) {
    var extra = ach.doneDays - ach.target;
    return extra > 0 ? ('👑 목표 초과 +' + extra + '일 돌파 중!') : '🎉 이번 달 목표 퀘스트 완료!';
  }
  for (var i = 0; i < checkpoints.length; i++) {
    var cp = checkpoints[i];
    if (ach.rate < cp.pct) {
      var needDays = Math.max(1, Math.ceil((ach.target * cp.pct) / 100) - ach.doneDays);
      return cp.label + '까지 ' + needDays + '일 남음';
    }
  }
  return '🔥 목표 달성 직전!';
}

function renderAchievementGameBar(y, m, ach) {
  var tier = getAchievementGameTier(ach.rate);
  var visualPct = Math.max(0, Math.min(100, ach.rate));
  var runnerPct = ach.rate <= 0 ? 4 : Math.max(5, Math.min(96, visualPct));

  var cardEl = document.getElementById('ach-card');
  if (cardEl) {
    cardEl.className = 'ach-card ' + tier.cls;
  }

  var lvEl = document.getElementById('ach-lv-badge');
  if (lvEl) lvEl.textContent = tier.icon + ' ' + tier.lv + ' · ' + tier.title;

  var qEl = document.getElementById('ach-next-quest');
  if (qEl) qEl.textContent = getAchievementNextQuestText(ach);

  var barEl = document.getElementById('ach-bar');
  if (barEl) {
    barEl.className = 'ach-bar-fill ' + tier.cls;
    barEl.style.width = visualPct + '%';
  }

  var runnerEl = document.getElementById('ach-runner');
  if (runnerEl) {
    runnerEl.textContent = tier.icon;
    runnerEl.style.left = runnerPct + '%';
  }

  // Segment ticks matching exact monthly target days (when <= 28)
  var segEl = document.getElementById('ach-bar-segments');
  if (segEl) {
    var segCount = ach.target <= 28 ? ach.target : 4;
    var segHtml = '';
    for (var s = 0; s < segCount; s++) segHtml += '<span class="ach-bar-seg"></span>';
    segEl.innerHTML = segHtml;
  }

  // Milestone reward checkpoints
  var msEl = document.getElementById('ach-milestones');
  if (msEl) {
    var milestones = [
      { pct: 25, icon: '🥉', cls: '' },
      { pct: 50, icon: '🥈', cls: '' },
      { pct: 75, icon: '🥇', cls: '' },
      { pct: 100, icon: '🏆', cls: 'pos-100' }
    ];
    var highestIdx = -1;
    for (var i = 0; i < milestones.length; i++) {
      if (ach.rate >= milestones[i].pct) highestIdx = i;
    }
    msEl.innerHTML = milestones.map(function(ms, idx) {
      var reached = ach.rate >= ms.pct;
      var isCurrent = idx === highestIdx;
      return '<span class="ach-ms-node ' + ms.cls + (reached ? ' reached' : '') + (isCurrent ? ' current' : '') + '" style="left:' + ms.pct + '%;">' +
        '<span>' + ms.icon + '</span><span>' + ms.pct + '%</span></span>';
    }).join('');
  }

  // Auto-fire celebratory EXP spark if doneDays increased in the same viewed month
  var mKey = y + '-' + m;
  var prevKey = state.achLastMonthKey;
  var prevDone = state.achLastDoneDays;
  state.achLastMonthKey = mKey;
  state.achLastDoneDays = ach.doneDays;

  if (prevKey === mKey && prevDone !== null && ach.doneDays > prevDone) {
    var gained = ach.doneDays - prevDone;
    triggerAchBarSpark('+' + gained + ' EXP! ' + tier.icon);
  }
}

function triggerAchBarSpark(customLabel) {
  var layer = document.getElementById('ach-spark-layer');
  var runnerEl = document.getElementById('ach-runner');
  if (!layer) return;

  var ach = calcMonthAchievement(state.calYear, state.calMonth);
  var tier = getAchievementGameTier(ach.rate);
  var leftPos = runnerEl ? (runnerEl.style.left || '10%') : '10%';

  var icons = ach.rate >= 100 ? ['✨', '🏆', '🎉', '⚡', '👑', '🔥'] : ['✨', '⚡', '🔥', '💪', '⭐', '✨'];
  var offsets = [
    { dx: -26, dy: -26 },
    { dx: -14, dy: -34 },
    { dx: 0,   dy: -38 },
    { dx: 14,  dy: -34 },
    { dx: 26,  dy: -26 },
    { dx: 6,   dy: -20 }
  ];

  offsets.forEach(function(off, i) {
    var sp = document.createElement('span');
    sp.className = 'ach-spark-dot';
    sp.textContent = icons[i % icons.length];
    sp.style.left = leftPos;
    sp.style.setProperty('--dx', off.dx + 'px');
    sp.style.setProperty('--dy', off.dy + 'px');
    layer.appendChild(sp);
    setTimeout(function() { sp.remove(); }, 900);
  });

  var pop = document.createElement('span');
  pop.className = 'ach-float-exp';
  pop.style.left = leftPos;
  pop.textContent = customLabel || (ach.rate > 0 ? (tier.lv + ' · ' + ach.rate + '%!') : '첫 운동 GO! 💪');
  layer.appendChild(pop);
  setTimeout(function() { pop.remove(); }, 1100);
}

function toggleLogExercises(logId) {
  if (!logId) return;
  var logs = getWorkoutLogsArray();
  var target = logs.find(function(l) { return l.id === logId; });
  var exCount = target ? toArray(target.exercises).length : 0;
  var currentExpanded = (logId in state.logExpandState) ? state.logExpandState[logId] : (exCount < 4);
  state.logExpandState[logId] = !currentExpanded;
  renderCalendarAndHome();
}

function renderCalendarAndHome() {
  if (!state.profile) return;
  var y = state.calYear, m = state.calMonth;
  var ach = calcMonthAchievement(y, m);

  document.getElementById('ach-month-label').textContent = y + '년 ' + (m + 1) + '월 개인 운동 달성률';
  document.getElementById('ach-percent').textContent = ach.rate + '%';
  document.getElementById('ach-detail').textContent = '개인운동 ' + ach.doneDays + '일 / 목표 ' + ach.target + '회 (주 ' + ach.weeklyGoal + '회 × 4주)';
  document.getElementById('ach-message').textContent = getAchievementMessage(y, m, ach.rate);
  renderAchievementGameBar(y, m, ach);

  var ptMap = {};
  toArray(state.profile.ptHistory).forEach(function(pt) {
    if (!pt.date) return;
    if (!ptMap[pt.date]) ptMap[pt.date] = [];
    ptMap[pt.date].push(pt);
  });

  var logMap = {};
  getWorkoutLogsArray().forEach(function(l) {
    if (!l.date) return;
    if (!logMap[l.date]) logMap[l.date] = [];
    logMap[l.date].push(l);
  });

  document.getElementById('cal-title').textContent = y + '년 ' + (m + 1) + '월';
  var medalEl = document.getElementById('cal-month-medal');
  if (medalEl) {
    var medalInfo = getDisplayMonthMedal(y, m, ach);
    if (medalInfo) {
      medalEl.className = 'cal-month-medal ' + medalInfo.cls;
      medalEl.textContent = medalInfo.emoji;
      medalEl.title = medalInfo.label;
      medalEl.setAttribute('aria-label', medalInfo.label);
    } else {
      medalEl.className = 'cal-month-medal hidden';
      medalEl.textContent = '';
    }
  }
  var firstDay = new Date(y, m, 1).getDay();
  var daysInMonth = new Date(y, m + 1, 0).getDate();
  var todayStr = getTodayStr();

  var html = '';
  for (var i = 0; i < firstDay; i++) html += '<div></div>';

  for (var day = 1; day <= daysInMonth; day++) {
    var dStr = y + '-' + String(m + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0');
    var isSel = dStr === state.selectedDate;
    var isToday = dStr === todayStr;

    var pts = ptMap[dStr] || [];
    var hasDone = pts.some(function(p) { return p.status === 'completed' && !p.absent; });
    var hasAbsent = pts.some(function(p) { return p.absent === true; });
    var hasCancel = pts.some(function(p) { return p.status === 'canceled'; });
    var hasWorkout = (logMap[dStr] || []).length > 0;

    var dots = '';
    if (hasDone) dots += '<span class="dot blue"></span>';
    if (hasAbsent) dots += '<span class="dot amber"></span>';
    if (hasCancel) dots += '<span class="dot red"></span>';
    if (hasWorkout) dots += '<span class="dot green"></span>';

    var cls = 'cal-day' + (isSel ? ' selected' : (isToday ? ' today' : ''));
    html += '<button type="button" class="' + cls + '" data-date="' + dStr + '" onclick="selectCalDate(this.dataset.date)"><span>' + day + '</span><div class="cal-dots">' + dots + '</div></button>';
  }
  document.getElementById('cal-grid').innerHTML = html;
  renderSelectedDateDetail(ptMap[state.selectedDate] || [], logMap[state.selectedDate] || []);
}

function changeCalMonth(delta) {
  state.calMonth += delta;
  if (state.calMonth < 0) { state.calMonth = 11; state.calYear--; }
  if (state.calMonth > 11) { state.calMonth = 0; state.calYear++; }
  renderCalendarAndHome();
}

function goCalToday() {
  var now = new Date();
  state.calYear = now.getFullYear();
  state.calMonth = now.getMonth();
  state.selectedDate = getTodayStr();
  renderCalendarAndHome();
}

function selectCalDate(dStr) {
  state.selectedDate = dStr;
  renderCalendarAndHome();
}

function renderSelectedDateDetail(pts, logs) {
  document.getElementById('selected-date-title').textContent = formatDateKorean(state.selectedDate);
  var container = document.getElementById('selected-date-content');

  if (!pts.length && !logs.length) {
    container.innerHTML = '<div class="empty-box"><div style="font-size:24px;margin-bottom:6px;">📝</div><div style="font-weight:700;color:var(--text);">기록된 운동이 없습니다</div><div style="font-size:12px;margin-top:4px;">우측 상단 [+ 기록 추가]로 깜빡한 운동을 등록해 보세요!</div></div>';
    return;
  }

  var html = '';

  pts.forEach(function(pt) {
    var badge = '';
    if (pt.status === 'canceled') badge = '<span class="badge red">🔴 취소</span>';
    else if (pt.absent) badge = '<span class="badge amber">🟡 미참여</span>';
    else badge = '<span class="badge blue">🔵 출석</span>';

    html += '<div class="card" style="display:flex;align-items:center;justify-content:space-between;padding:14px 16px;">' +
      '<div style="display:flex;align-items:center;gap:10px;">' + badge + '<strong style="font-size:14px;">' + esc(pt.time || '') + '</strong></div>' +
      '<span style="font-size:18px;">📋</span></div>';
  });

  logs.forEach(function(log) {
    var emoji = getRatingEmoji(log.ratingIcon);
    var count = Math.max(1, Math.min(5, Number(log.rating) || 5));
    var stars = emoji.repeat(count);
    var exList = toArray(log.exercises);
    var isExpanded = (log.id in state.logExpandState) ? Boolean(state.logExpandState[log.id]) : (exList.length < 4);

    var cardioCnt = 0;
    var strengthCnt = 0;
    var totalSetsCnt = 0;
    var timerOtherCnt = 0;
    exList.forEach(function(ex) {
      if (isCardioExercise(ex)) cardioCnt++;
      else if (isTimerModeExercise(ex)) timerOtherCnt++;
      else {
        strengthCnt++;
        totalSetsCnt += toArray(ex.sets).length;
      }
    });

    var summaryParts = [];
    if (strengthCnt > 0) summaryParts.push('근력 ' + strengthCnt + '종 · ' + totalSetsCnt + '세트');
    if (cardioCnt > 0) summaryParts.push('유산소 ' + cardioCnt + '종');
    if (timerOtherCnt > 0) summaryParts.push('타이머 ' + timerOtherCnt + '종');
    var summarySubText = summaryParts.join(' / ');

    var exSectionHtml = '';
    if (!exList.length) {
      exSectionHtml = '<div class="log-ex-box"><div style="padding:8px 0;font-size:12px;color:var(--muted);">등록된 종목 없음</div></div>';
    } else if (!isExpanded) {
      var previewPills = exList.map(function(ex) {
        var isC = isCardioExercise(ex);
        var isT = isTimerModeExercise(ex);
        var partName = resolveExercisePart(ex);
        var ps = getPartStyle(partName);
        var metaStr = isT ? (getCardioMinutes(ex) + '분') : (toArray(ex.sets).length + '세트');
        var ic = isC ? '🏃' : (isT ? '⏱' : '💪');
        return '<span class="log-ex-preview-pill ' + ps.key + '">' +
          '<span>' + ic + '</span>' +
          '<span class="log-ex-preview-pill-name">' + esc(ex.name) + '</span>' +
          '<span class="log-ex-preview-pill-meta">' + esc(metaStr) + '</span>' +
        '</span>';
      }).join('');

      exSectionHtml = '<div class="log-ex-collapsed">' +
        '<div class="log-ex-collapsed-top">' +
          '<span>📋 운동 기록 · 총 ' + exList.length + '종목</span>' +
          (summarySubText ? '<span class="log-ex-collapsed-sub">' + esc(summarySubText) + '</span>' : '') +
        '</div>' +
        '<div class="log-ex-preview-pills">' + previewPills + '</div>' +
        '<button type="button" class="log-ex-toggle-btn" data-logid="' + esc(log.id) + '" onclick="toggleLogExercises(this.dataset.logid)">▾ 운동 기록 펼치기 (' + exList.length + '종목 상세 보기)</button>' +
      '</div>';
    } else {
      var exHtml = exList.map(function(ex) {
        var shortMemo = String(ex.memo || '').trim();
        var memoHtml = shortMemo
          ? '<div class="log-ex-memo"><span>📝</span><span>' + esc(shortMemo) + '</span></div>'
          : '';

        if (isTimerModeExercise(ex)) {
          var isTrueCardio = isCardioExercise(ex);
          var tPart = isTrueCardio ? '유산소' : resolveExercisePart(ex);
          var tPs = getPartStyle(tPart);
          return '<div class="log-ex-row">' +
            '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;">' +
              '<div style="display:flex;align-items:center;gap:6px;min-width:0;flex-wrap:wrap;">' +
                '<strong style="font-size:13.5px;color:var(--text-strong);">' + (isTrueCardio ? '🏃 ' : '⏱ ') + esc(ex.name) + '</strong>' +
                '<span class="badge xs ' + tPs.badge + '">' + esc(tPart) + '</span>' +
              '</div>' +
              '<span class="log-pill-cardio">' + esc(formatCardioSummary(ex.intensity, getCardioMinutes(ex))) + '</span>' +
            '</div>' +
            memoHtml +
          '</div>';
        }
        var sets = toArray(ex.sets);
        var partName = resolveExercisePart(ex);
        var ps = getPartStyle(partName);
        var chipsHtml = sets.map(function(s, idx) {
          return '<span class="log-set-chip">' + (idx + 1) + '세트 ' + esc(parseNum(s.weight) + 'kg×' + parseNum(s.reps)) + '</span>';
        }).join('');
        return '<div class="log-ex-row">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
            '<div style="display:flex;align-items:center;gap:6px;min-width:0;flex-wrap:wrap;">' +
              '<strong style="font-size:13.5px;color:var(--text-strong);">💪 ' + esc(ex.name) + '</strong>' +
              (partName ? '<span class="badge xs ' + ps.badge + '">' + esc(partName) + '</span>' : '') +
            '</div>' +
            '<span class="log-pill-part ' + ps.key + '">🏋️ ' + sets.length + '세트</span>' +
          '</div>' +
          (chipsHtml ? '<div class="log-set-chips">' + chipsHtml + '</div>' : '') +
          memoHtml +
        '</div>';
      }).join('');

      var topFoldBar = '<div class="log-ex-head-bar">' +
        '<span>총 ' + exList.length + '종목' + (summarySubText ? ' · ' + esc(summarySubText) : '') + '</span>' +
        '<button type="button" class="log-ex-mini-toggle" data-logid="' + esc(log.id) + '" onclick="toggleLogExercises(this.dataset.logid)">접기 ▴</button>' +
      '</div>';

      var bottomFoldBtn = exList.length >= 4
        ? '<button type="button" class="log-ex-toggle-btn fold-bottom" data-logid="' + esc(log.id) + '" onclick="toggleLogExercises(this.dataset.logid)">▴ 운동 기록 접기</button>'
        : '';

      exSectionHtml = '<div class="log-ex-box">' + topFoldBar + exHtml + bottomFoldBtn + '</div>';
    }

    var fbHtml = (log.trainerComment || log.trainerEmoji)
      ? '<div class="trainer-fb">' +
          '<span style="font-size:24px;line-height:1;">' + esc(log.trainerEmoji || '👏') + '</span>' +
          '<div style="min-width:0;flex:1;">' +
            '<div style="font-size:11px;font-weight:800;color:var(--indigo);">트레이너 피드백</div>' +
            (log.trainerComment ? '<div style="font-size:13px;margin-top:3px;word-break:keep-all;">' + esc(log.trainerComment) + '</div>' : '') +
          '</div>' +
        '</div>'
      : '';

    html += '<div class="log-card">' +
      '<div class="log-top">' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
          '<span class="badge green">🟢 개인 운동</span>' +
          '<span style="font-size:15px;letter-spacing:1px;">' + stars + '</span>' +
        '</div>' +
        '<button type="button" class="log-edit-btn" data-logid="' + esc(log.id) + '" onclick="openDateLogEditor(this.dataset.logid)">기록 수정 / 운동 추가</button>' +
      '</div>' +
      (log.review ? '<p class="log-review">"' + esc(log.review) + '"</p>' : '') +
      exSectionHtml +
      fbHtml +
    '</div>';
  });

  container.innerHTML = html;
}

// ---------------------------------------------------------
// 8. RATING PICKER & DATE LOG EDITOR
// ---------------------------------------------------------
function renderRatingPicker(prefix, iconKey, ratingVal, iconFn, scoreFn) {
  var emoji = getRatingEmoji(iconKey);
  document.getElementById(prefix + '-icon-shapes').innerHTML = RATING_ICONS.map(function(ic) {
    return '<button type="button" class="rating-chip ' + (ic.key === iconKey ? 'active' : '') + '" aria-label="' + ic.label + '" title="' + ic.label + '" onclick="' + iconFn + '(\'' + ic.key + '\')">' + ic.emoji + '</button>';
  }).join('');

  document.getElementById(prefix + '-rating-score').textContent = ratingVal + ' / 5점';
  document.getElementById(prefix + '-rating-buttons').innerHTML = [1, 2, 3, 4, 5].map(function(n) {
    return '<button type="button" class="rating-star-btn ' + (n <= ratingVal ? 'filled' : '') + '" aria-label="' + n + '점" onclick="' + scoreFn + '(' + n + ')">' + emoji + '</button>';
  }).join('');
}

function setFinishRatingIcon(k) {
  state.finishRatingIcon = k;
  renderRatingPicker('finish', state.finishRatingIcon, state.finishRating, 'setFinishRatingIcon', 'setFinishRating');
}
function setFinishRating(n) {
  state.finishRating = n;
  renderRatingPicker('finish', state.finishRatingIcon, state.finishRating, 'setFinishRatingIcon', 'setFinishRating');
}
function setDateEditorRatingIcon(k) {
  state.dateEditor.ratingIcon = k;
  renderRatingPicker('de', state.dateEditor.ratingIcon, state.dateEditor.rating, 'setDateEditorRatingIcon', 'setDateEditorRating');
}
function setDateEditorRating(n) {
  state.dateEditor.rating = n;
  renderRatingPicker('de', state.dateEditor.ratingIcon, state.dateEditor.rating, 'setDateEditorRatingIcon', 'setDateEditorRating');
}

function openDateLogEditor(logId) {
  var existing = (logId && state.profile && state.profile.workoutLogs) ? state.profile.workoutLogs[logId] : null;
  state.dateEditor = {
    logId: existing ? existing.id : null,
    date: existing ? (existing.date || state.selectedDate) : (state.selectedDate || getTodayStr()),
    rating: existing ? (Number(existing.rating) || 5) : 5,
    ratingIcon: existing ? (existing.ratingIcon || 'star') : 'star',
    review: existing ? (existing.review || '') : '',
    exercises: existing ? toArray(existing.exercises).map(function(ex) {
      var isCardio = isCardioExercise(ex);
      var useTimer = isTimerModeExercise(ex);
      var partName = isCardio ? '유산소' : (ex.part || resolveExercisePart(ex));
      var memoText = String(ex.memo || '').trim();
      return {
        exerciseId: ex.exerciseId || '',
        name: ex.name,
        part: partName,
        origPart: partName,
        isCardio: isCardio,
        useTimer: useTimer,
        intensity: String(ex.intensity || ''),
        minutes: getCardioMinutes(ex) || (isCardio ? 30 : 10),
        memo: memoText,
        memoOpen: false,
        sets: toArray(ex.sets).length
          ? toArray(ex.sets).map(function(s) { return { weight: parseNum(s.weight), reps: parseNum(s.reps) || 10 }; })
          : [{ weight: 20, reps: 10 }]
      };
    }) : []
  };

  document.getElementById('de-title').textContent = existing ? '기록 수정 / 운동 추가' : '운동 기록 추가';
  document.getElementById('de-date').value = state.dateEditor.date;
  document.getElementById('de-review').value = state.dateEditor.review;
  document.getElementById('de-delete-btn').classList.toggle('hidden', !existing);
  document.getElementById('de-cancel-btn').classList.toggle('hidden', Boolean(existing));
  toggleManualExForm(false);
  renderDateEditorExercises();
  renderRatingPicker('de', state.dateEditor.ratingIcon, state.dateEditor.rating, 'setDateEditorRatingIcon', 'setDateEditorRating');
  openModal('modal-date-editor');
}

function toggleManualExForm(force) {
  var el = document.getElementById('de-manual-form');
  var show = typeof force === 'boolean' ? force : el.classList.contains('hidden');
  el.classList.toggle('hidden', !show);
  if (show) {
    document.getElementById('de-manual-name').value = '';
    document.getElementById('de-manual-name').focus();
  }
}

function addManualExToEditor() {
  var name = document.getElementById('de-manual-name').value.trim();
  var type = document.getElementById('de-manual-type').value;
  if (!name) { showToast('운동 이름을 입력해주세요.', 'warn'); return; }
  if (type === '유산소') {
    state.dateEditor.exercises.push({ exerciseId: '', name: name, part: '유산소', origPart: '유산소', isCardio: true, useTimer: true, intensity: '', minutes: 20, memo: '', memoOpen: false, sets: [{ weight: 20, reps: 10 }] });
  } else {
    state.dateEditor.exercises.push({ exerciseId: '', name: name, part: '근력', origPart: '근력', isCardio: false, useTimer: false, intensity: '', minutes: 10, memo: '', memoOpen: false, sets: [{ weight: 20, reps: 10 }] });
  }
  toggleManualExForm(false);
  renderDateEditorExercises();
}

function toggleEditorExMemo(exIdx) {
  var ex = state.dateEditor.exercises[exIdx];
  if (!ex) return;
  ex.memoOpen = !ex.memoOpen;
  renderDateEditorExercises();
  if (ex.memoOpen) {
    var inp = document.getElementById('de-memo-input-' + exIdx);
    if (inp) inp.focus();
  }
}

function updateEditorExMemo(exIdx, val) {
  var ex = state.dateEditor.exercises[exIdx];
  if (ex) ex.memo = val;
}

function toggleEditorExMode(exIdx) {
  var ex = state.dateEditor.exercises[exIdx];
  if (!ex || !isOtherPartExercise(ex)) return;
  ex.useTimer = !ex.useTimer;
  if (ex.useTimer && (!ex.minutes || ex.minutes <= 0)) ex.minutes = 10;
  if (!ex.useTimer && (!ex.sets || !ex.sets.length)) ex.sets = [{ weight: 20, reps: 10 }];
  renderDateEditorExercises();
}

function renderDateEditorExercises() {
  var listEl = document.getElementById('de-exercises-list');
  if (!state.dateEditor.exercises.length) {
    listEl.innerHTML = '<div class="empty-box" style="padding:16px;">아직 추가된 운동이 없습니다.<br/>위 [+ 목록에서 추가] 또는 [+ 직접 입력]을 눌러주세요.</div>';
    return;
  }

  listEl.innerHTML = state.dateEditor.exercises.map(function(ex, exIdx) {
    var memoText = String(ex.memo || '').trim();
    var memoBtnHtml = '<button type="button" class="ex-memo-btn ' + (memoText ? 'has-memo' : '') + '" onclick="toggleEditorExMemo(' + exIdx + ')">📝 ' + (ex.memoOpen ? '닫기' : (memoText ? '메모 수정' : '메모')) + '</button>';
    var isOther = isOtherPartExercise(ex);
    var isTimer = isTimerModeExercise(ex);
    var modeBtnHtml = isOther
      ? '<button type="button" class="ex-mode-btn ' + (isTimer ? 'is-timer' : '') + '" onclick="toggleEditorExMode(' + exIdx + ')">' + (isTimer ? '🏋️ 세트로 변경' : '⏱ 타이머로 변경') + '</button>'
      : '';
    var memoBodyHtml = '';
    if (ex.memoOpen) {
      memoBodyHtml = '<div class="ex-memo-inline">' +
        '<input id="de-memo-input-' + exIdx + '" class="input-box" type="text" maxlength="80" placeholder="예: 좁은 맥그립 사용" value="' + esc(ex.memo || '') + '" oninput="updateEditorExMemo(' + exIdx + ',this.value)" onkeydown="if(event.key===\'Enter\'){event.preventDefault();toggleEditorExMemo(' + exIdx + ');}" />' +
        '<button type="button" class="btn-soft" style="height:36px;padding:0 11px;font-size:12px;" onclick="toggleEditorExMemo(' + exIdx + ')">완료</button>' +
      '</div>';
    } else if (memoText) {
      memoBodyHtml = '<div class="ex-memo-preview" onclick="toggleEditorExMemo(' + exIdx + ')">📝 ' + esc(memoText) + '</div>';
    }

    if (isTimer) {
      var tPart = ex.isCardio ? '유산소' : resolveExercisePart(ex);
      var tPs = getPartStyle(tPart);
      return '<div style="background:var(--card-sub);border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:8px;border-left:4px solid ' + tPs.bar + ';">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
          '<div class="active-ex-title-wrap"><span class="badge ' + tPs.badge + '">' + esc(tPart) + '</span> <strong style="font-size:13.5px;">' + esc(ex.name) + '</strong> ' + memoBtnHtml + ' ' + modeBtnHtml + '</div>' +
          '<button type="button" style="color:var(--red);font-size:12px;font-weight:700;flex-shrink:0;" onclick="removeEditorEx(' + exIdx + ')">삭제</button>' +
        '</div>' +
        memoBodyHtml +
        '<div style="display:grid;grid-template-columns:1.4fr 0.8fr;gap:8px;">' +
          '<div><label class="field-label">강도</label><input class="input-box" style="height:36px;font-size:12.5px;" type="text" placeholder="예: 경사10/속도5" value="' + esc(ex.intensity || '') + '" oninput="updateEditorCardio(' + exIdx + ',\'intensity\',this.value)" /></div>' +
          '<div><label class="field-label">시간 (분)</label><input class="input-box" style="height:36px;font-size:12.5px;text-align:center;font-weight:700;" type="number" min="1" value="' + (ex.minutes || 10) + '" oninput="updateEditorCardio(' + exIdx + ',\'minutes\',this.value)" /></div>' +
        '</div></div>';
    }

    var setsHtml = ex.sets.map(function(s, sIdx) {
      return '<div class="set-grid">' +
        '<span style="text-align:center;font-size:12px;font-weight:700;color:var(--muted);">' + (sIdx + 1) + '</span>' +
        '<div class="num-wrap"><input type="number" step="0.5" min="0" value="' + s.weight + '" oninput="updateEditorSet(' + exIdx + ',' + sIdx + ',\'weight\',this.value)" /><span>kg</span></div>' +
        '<div class="num-wrap"><input type="number" min="1" value="' + s.reps + '" oninput="updateEditorSet(' + exIdx + ',' + sIdx + ',\'reps\',this.value)" /><span>회</span></div>' +
        '<button type="button" style="color:var(--muted);font-weight:800;font-size:13px;" onclick="removeEditorSet(' + exIdx + ',' + sIdx + ')">✕</button>' +
      '</div>';
    }).join('');

    var edPart = resolveExercisePart(ex);
    var edPs = getPartStyle(edPart);
    return '<div style="background:var(--card-sub);border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:8px;border-left:4px solid ' + edPs.bar + ';">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
        '<div class="active-ex-title-wrap"><span class="badge ' + edPs.badge + '">' + esc(edPart) + '</span> <strong style="font-size:13.5px;">' + esc(ex.name) + '</strong> ' + memoBtnHtml + ' ' + modeBtnHtml + '</div>' +
        '<button type="button" style="color:var(--red);font-size:12px;font-weight:700;flex-shrink:0;" onclick="removeEditorEx(' + exIdx + ')">삭제</button>' +
      '</div>' +
      memoBodyHtml +
      setsHtml +
      '<button type="button" class="btn-soft" style="height:34px;font-size:12px;color:var(--primary);" onclick="addEditorSet(' + exIdx + ')">+ 세트 추가</button></div>';
  }).join('');
}

function removeEditorEx(exIdx) { state.dateEditor.exercises.splice(exIdx, 1); renderDateEditorExercises(); }
function updateEditorCardio(exIdx, field, val) {
  var ex = state.dateEditor.exercises[exIdx];
  if (!ex) return;
  ex[field] = field === 'minutes' ? Math.max(0, parseNum(val)) : val;
}
function updateEditorSet(exIdx, sIdx, field, val) {
  var s = state.dateEditor.exercises[exIdx] && state.dateEditor.exercises[exIdx].sets[sIdx];
  if (!s) return;
  s[field] = Math.max(0, parseNum(val));
}
function addEditorSet(exIdx) {
  var ex = state.dateEditor.exercises[exIdx];
  if (!ex) return;
  var last = ex.sets[ex.sets.length - 1] || { weight: 20, reps: 10 };
  ex.sets.push({ weight: last.weight, reps: last.reps });
  renderDateEditorExercises();
}
function removeEditorSet(exIdx, sIdx) {
  var ex = state.dateEditor.exercises[exIdx];
  if (!ex || ex.sets.length <= 1) { showToast('최소 1세트는 유지해야 합니다.', 'warn'); return; }
  ex.sets.splice(sIdx, 1);
  renderDateEditorExercises();
}

async function deleteDateEditorLog() {
  var logId = state.dateEditor.logId;
  if (!logId) return;
  var ok = await showConfirm(
    '운동 기록 삭제',
    '이 개인 운동 기록을 완전히 삭제할까요?\n삭제된 기록은 트레이너 앱 달력에서도 함께 사라집니다.'
  );
  if (!ok) return;

  try {
    await fbDelete('/memberProfiles/' + state.memberId + '/workoutLogs/' + logId + '.json');
  } catch (err) {
    console.error(err);
    showToast('기록 삭제에 실패했습니다. 네트워크를 확인해주세요.', 'error');
    return;
  }

  if (state.profile && state.profile.workoutLogs) {
    delete state.profile.workoutLogs[logId];
  }

  closeModal('modal-date-editor');
  renderCalendarAndHome();
  renderGrowthTab();
  showToast('운동 기록이 삭제되었습니다.', 'success');
}

async function saveDateEditorLog() {
  var dateStr = document.getElementById('de-date').value || state.selectedDate || getTodayStr();
  var review = document.getElementById('de-review').value.trim();

  if (!state.dateEditor.exercises.length) {
    showToast('최소 1개 이상의 운동 종목을 추가해주세요.', 'warn');
    return;
  }

  var isEdit = Boolean(state.dateEditor.logId);
  var logId = isEdit ? state.dateEditor.logId : generateLogId(dateStr);
  var existing = (isEdit && state.profile && state.profile.workoutLogs) ? state.profile.workoutLogs[logId] : null;

  var cleaned = state.dateEditor.exercises.map(function(ex) {
    var memoStr = String(ex.memo || '').trim();
    if (isTimerModeExercise(ex)) {
      var isTrueCardio = isCardioExercise(ex);
      var cObj = {
        exerciseId: ex.exerciseId || '',
        name: ex.name,
        part: isTrueCardio ? '유산소' : (ex.origPart || ex.part || '기타'),
        isCardio: isTrueCardio,
        intensity: String(ex.intensity || '').trim(),
        minutes: Math.max(1, parseNum(ex.minutes) || 1)
      };
      if (!isTrueCardio) cObj.useTimer = true;
      if (memoStr) cObj.memo = memoStr;
      return cObj;
    }
    var sObj = {
      exerciseId: ex.exerciseId || '',
      name: ex.name,
      part: ex.origPart || ex.part || '기타',
      isCardio: false,
      sets: ex.sets.map(function(s) { return { weight: parseNum(s.weight), reps: Math.max(1, parseNum(s.reps) || 1) }; })
    };
    if (memoStr) sObj.memo = memoStr;
    return sObj;
  });

  var payload = {
    id: logId,
    date: dateStr,
    rating: state.dateEditor.rating,
    ratingIcon: state.dateEditor.ratingIcon,
    review: review,
    exercises: cleaned,
    createdAt: (existing && existing.createdAt) ? existing.createdAt : new Date().toISOString()
  };

  if (existing) {
    if (existing.trainerComment !== undefined) payload.trainerComment = existing.trainerComment;
    if (existing.trainerEmoji !== undefined) payload.trainerEmoji = existing.trainerEmoji;
    if (existing.feedbackUpdatedAt !== undefined) payload.feedbackUpdatedAt = existing.feedbackUpdatedAt;
  }

  try {
    if (isEdit) {
      await fbPatch('/memberProfiles/' + state.memberId + '/workoutLogs/' + logId + '.json', payload);
    } else {
      await fbPut('/memberProfiles/' + state.memberId + '/workoutLogs/' + logId + '.json', payload);
    }
  } catch (err) {
    console.error(err);
    showToast('서버 저장에 실패했습니다. 네트워크를 확인해주세요.', 'error');
    return;
  }

  if (!state.profile.workoutLogs) state.profile.workoutLogs = {};
  state.profile.workoutLogs[logId] = existing ? Object.assign({}, existing, payload) : payload;

  closeModal('modal-date-editor');
  var parts = dateStr.split('-').map(Number);
  if (parts[0] && parts[1]) { state.calYear = parts[0]; state.calMonth = parts[1] - 1; }
  state.selectedDate = dateStr;
  renderCalendarAndHome();
  renderGrowthTab();
  showToast(isEdit ? '운동 기록이 수정되었습니다!' : '운동 기록이 추가되었습니다!', 'success');
}


// ---------------------------------------------------------
// 8-B. IMPORT ROUTINE INTO DATE LOG EDITOR
// ---------------------------------------------------------
function openImportRoutineModal() {
  var hasMy = getMyRoutinesArray().length > 0 || toArray(state.profile && state.profile.customRoutine && state.profile.customRoutine.items).length > 0;
  state.importRoutineTab = hasMy ? 'my' : 'common';
  renderImportRoutineModal();
  openModal('modal-import-routine');
}

function closeImportRoutineModal() {
  closeModal('modal-import-routine');
}

function setImportRoutineTab(tab) {
  state.importRoutineTab = tab === 'common' ? 'common' : 'my';
  renderImportRoutineModal();
}

function renderImportRoutineCard(source, keyVal, badgeText, badgeCls, title, items) {
  var list = toArray(items);
  var tags = list.map(function(it) {
    var isTimer = isTimerModeExercise(it);
    var partName = resolveExercisePart(it);
    var ps = getPartStyle(partName);
    var spec = isTimer
      ? ((getCardioMinutes(it) || (isCardioExercise(it) ? 20 : 10)) + '분')
      : ((parseNum(it.sets) || 3) + '세트 x ' + (parseNum(it.reps) || 10) + '회');
    return '<span class="routine-tag ' + ps.key + '">' + esc(it.name) + ' (' + spec + ')</span>';
  }).join(' ');

  return '<div class="import-rt-card" role="button" tabindex="0" data-src="' + esc(source) + '" data-key="' + esc(keyVal) + '" onclick="importRoutineIntoDateEditor(this.dataset.src, this.dataset.key)">' +
    '<div class="import-rt-head">' +
      '<div class="import-rt-title-wrap">' +
        '<span class="badge xs ' + badgeCls + '">' + esc(badgeText) + '</span>' +
        '<strong style="font-size:14.5px;color:var(--text-strong);word-break:keep-all;">' + esc(title) + '</strong>' +
        '<span style="font-size:11.5px;color:var(--muted);font-weight:700;">' + list.length + '종목</span>' +
      '</div>' +
      '<button type="button" class="import-rt-apply-btn" data-src="' + esc(source) + '" data-key="' + esc(keyVal) + '" onclick="event.stopPropagation();importRoutineIntoDateEditor(this.dataset.src, this.dataset.key)">+ 가져오기</button>' +
    '</div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:5px;">' + tags + '</div>' +
  '</div>';
}

function renderImportRoutineModal() {
  var tab = state.importRoutineTab || 'my';
  document.querySelectorAll('.ir-tab-btn').forEach(function(btn) {
    btn.classList.toggle('active', btn.dataset.irtab === tab);
  });

  var listEl = document.getElementById('import-routine-list');
  if (!listEl) return;

  if (tab === 'my') {
    var html = '';
    var crItems = toArray(state.profile && state.profile.customRoutine && state.profile.customRoutine.items);
    if (crItems.length) {
      html += renderImportRoutineCard('trainer', 'custom', '트레이너 맞춤', 'blue', '🔥 트레이너가 강추하는 맞춤 운동', crItems);
    }

    var myRoutines = getMyRoutinesArray();
    myRoutines.forEach(function(rt) {
      var rItems = toArray(rt.items);
      if (!rItems.length) return;
      html += renderImportRoutineCard('my', rt.id, '나만의 루틴', 'amber', rt.title || '나만의 루틴', rItems);
    });

    if (!html) {
      listEl.innerHTML = '<div class="empty-box" style="padding:24px 16px;">' +
        '<div style="font-size:26px;margin-bottom:6px;">⭐</div>' +
        '<div style="font-weight:800;color:var(--text);">저장된 나만의 운동 루틴이 없습니다</div>' +
        '<div style="font-size:12px;margin-top:4px;">위 <strong>[추천 메뉴판]</strong> 탭에서 가져오거나 나만의 운동을 먼저 등록해 보세요.</div>' +
      '</div>';
    } else {
      listEl.innerHTML = html;
    }
    return;
  }

  var commonList = state.catalog.routines || [];
  var commonHtml = '';
  commonList.forEach(function(rt, idx) {
    var rItems = toArray(rt.items);
    if (!rItems.length) return;
    commonHtml += renderImportRoutineCard('common', String(idx), '추천 메뉴판', 'blue', rt.title || '추천 루틴', rItems);
  });

  if (!commonHtml) {
    listEl.innerHTML = '<div class="empty-box" style="padding:24px 16px;">등록된 추천 메뉴판이 없습니다.</div>';
  } else {
    listEl.innerHTML = commonHtml;
  }
}

function importRoutineIntoDateEditor(source, keyVal) {
  var title = '';
  var items = [];

  if (source === 'trainer') {
    title = '트레이너 맞춤 운동';
    items = toArray(state.profile && state.profile.customRoutine && state.profile.customRoutine.items);
  } else if (source === 'my') {
    var rt = getMyRoutinesArray().find(function(r) { return r.id === keyVal; });
    if (rt) {
      title = rt.title || '나만의 루틴';
      items = toArray(rt.items);
    }
  } else if (source === 'common') {
    var crt = (state.catalog.routines || [])[Number(keyVal)];
    if (crt) {
      title = crt.title || '추천 루틴';
      items = toArray(crt.items);
    }
  }

  if (!items.length) {
    showToast('가져올 운동 종목이 없습니다.', 'warn');
    return;
  }

  items.forEach(function(it) {
    var isCardio = isCardioExercise(it);
    var useTimer = isTimerModeExercise(it);
    var partName = isCardio ? '유산소' : resolveExercisePart(it);
    var lastW = isCardio ? 0 : (typeof findLastWeightForExercise === 'function' ? findLastWeightForExercise(it.name) : 20);

    if (isCardio) {
      state.dateEditor.exercises.push({
        exerciseId: it.exerciseId || it.id || '',
        name: it.name || '유산소',
        part: '유산소',
        origPart: '유산소',
        isCardio: true,
        useTimer: true,
        intensity: String(it.intensity || ''),
        minutes: getCardioMinutes(it) || 20,
        memo: '',
        memoOpen: false,
        sets: [{ weight: 0, reps: 10 }]
      });
      return;
    }

    var setCount = Math.max(1, parseNum(it.sets) || 3);
    var reps = Math.max(1, parseNum(it.reps) || 10);
    var setsArr = [];
    for (var s = 0; s < setCount; s++) {
      setsArr.push({ weight: lastW, reps: reps });
    }

    state.dateEditor.exercises.push({
      exerciseId: it.exerciseId || it.id || '',
      name: it.name || '운동',
      part: partName,
      origPart: partName,
      isCardio: false,
      useTimer: useTimer,
      intensity: String(it.intensity || ''),
      minutes: getCardioMinutes(it) || 10,
      memo: '',
      memoOpen: false,
      sets: setsArr
    });
  });

  closeImportRoutineModal();
  renderDateEditorExercises();
  showToast('"' + title + '" (' + items.length + '종목)을 불러왔습니다!', 'success');
}
