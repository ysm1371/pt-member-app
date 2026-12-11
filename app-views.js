'use strict';

// ---------------------------------------------------------
// 11. TAB 3: 운동 찾기 (3 View Modes + Multi-Select + Personal Memo)
// ---------------------------------------------------------
var machineLongPressTimer = null;
var machinePressStart = { x: 0, y: 0 };
var machineDidLongPress = false;

function setMachineViewMode(mode) {
  if (mode !== 'grid2' && mode !== 'large1' && mode !== 'list') mode = 'grid2';
  state.machineViewMode = mode;
  safeSet(STORAGE_KEYS.MACHINE_VIEW, mode, false);
  renderMachines();
}

function clearMachineLongPress() {
  if (machineLongPressTimer) {
    clearTimeout(machineLongPressTimer);
    machineLongPressTimer = null;
  }
}

function handleMachinePointerDown(e, mId) {
  if (state.machineSelectMode) return;
  if (e.target && e.target.closest && e.target.closest('.machine-fav-btn')) return;
  machineDidLongPress = false;
  machinePressStart = { x: e.clientX || 0, y: e.clientY || 0 };
  clearMachineLongPress();
  machineLongPressTimer = setTimeout(function() {
    machineDidLongPress = true;
    state.machineSelectMode = true;
    if (state.machineSelectedOrder.indexOf(mId) === -1) {
      state.machineSelectedOrder.push(mId);
    }
    if (navigator.vibrate) { try { navigator.vibrate(25); } catch (err) {} }
    renderMachines();
  }, 400);
}

function handleMachinePointerMove(e) {
  if (!machineLongPressTimer) return;
  var dx = Math.abs((e.clientX || 0) - machinePressStart.x);
  var dy = Math.abs((e.clientY || 0) - machinePressStart.y);
  if (dx > 10 || dy > 10) clearMachineLongPress();
}

function handleMachinePointerUp() {
  clearMachineLongPress();
}

function handleMachineCardClick(mId) {
  if (machineDidLongPress) {
    machineDidLongPress = false;
    return;
  }
  if (state.machineSelectMode) {
    var idx = state.machineSelectedOrder.indexOf(mId);
    if (idx >= 0) state.machineSelectedOrder.splice(idx, 1);
    else state.machineSelectedOrder.push(mId);
    renderMachines();
    return;
  }
  openMachineModal(mId);
}

function cancelMachineSelectMode() {
  clearMachineLongPress();
  state.machineSelectMode = false;
  state.machineSelectedOrder = [];
  renderMachines();
}

async function toggleMachineFavorite(mId) {
  if (!state.memberId || !state.profile) return;
  var m = (state.catalog.machines || []).find(function(x) { return x.id === mId; });
  if (!m) return;
  var key = getExerciseNoteKey(m);
  if (!key) return;

  if (!state.profile.favoriteMachines || typeof state.profile.favoriteMachines !== 'object') {
    state.profile.favoriteMachines = {};
  }
  var prev = state.profile.favoriteMachines[key] === true;
  var next = !prev;

  // Optimistic update
  if (next) state.profile.favoriteMachines[key] = true;
  else delete state.profile.favoriteMachines[key];
  renderMachines();

  try {
    if (next) {
      await fbPut('/memberProfiles/' + state.memberId + '/favoriteMachines/' + key + '.json', true);
      showToast('⭐ "' + m.name + '" 즐겨찾기에 추가되었습니다.', 'success');
    } else {
      await fbDelete('/memberProfiles/' + state.memberId + '/favoriteMachines/' + key + '.json');
      showToast('"' + m.name + '" 즐겨찾기가 해제되었습니다.');
    }
  } catch (err) {
    console.error(err);
    // Revert on failure
    if (prev) state.profile.favoriteMachines[key] = true;
    else delete state.profile.favoriteMachines[key];
    renderMachines();
    showToast('즐겨찾기 저장에 실패했습니다. 네트워크·규칙을 확인해주세요.', 'error');
  }
}

function buildSelectedMachineItems() {
  var machines = state.catalog.machines || [];
  var items = [];
  state.machineSelectedOrder.forEach(function(mId) {
    var m = machines.find(function(x) { return x.id === mId; });
    if (!m) return;
    var exMeta = findCatalogExerciseMeta(m);
    var isCardio = isCardioExercise(exMeta || m);
    if (isCardio) {
      items.push({
        exerciseId: (exMeta && exMeta.id) ? exMeta.id : m.id,
        name: m.name,
        part: '유산소',
        isCardio: true,
        intensity: '',
        minutes: 30
      });
    } else {
      items.push({
        exerciseId: (exMeta && exMeta.id) ? exMeta.id : m.id,
        name: m.name,
        part: m.part || (exMeta && exMeta.part) || '기타',
        isCardio: false,
        sets: 3,
        reps: 10
      });
    }
  });
  return items;
}

function openSaveSelectedMachinesAsRoutine() {
  if (!state.machineSelectedOrder.length) {
    showToast('등록할 운동을 1개 이상 선택해 주세요.', 'warn');
    return;
  }
  var items = buildSelectedMachineItems();
  if (!items.length) return;
  var nextNum = getMyRoutinesArray().length + 1;
  openSaveMyRoutineModal('machines', '나만의 루틴 ' + nextNum, items);
}

async function startSelectedMachinesWorkout() {
  if (!state.machineSelectedOrder.length) {
    showToast('시작할 운동을 1개 이상 선택해 주세요.', 'warn');
    return;
  }
  var items = buildSelectedMachineItems();
  if (!items.length) return;

  if (state.activeWorkout) {
    var ok = await showConfirm(
      '진행 중인 운동에 추가',
      '현재 진행 중인 운동이 있습니다.\n선택한 ' + items.length + '개 운동을 기존 진행 목록에 추가할까요?'
    );
    if (!ok) return;
    items.forEach(function(it) {
      state.activeWorkout.exercises.push(createActiveExerciseObj(it));
    });
    saveActiveWorkoutState();
    cancelMachineSelectMode();
    switchTab('workout');
    showToast('진행 중인 운동에 ' + items.length + '개 종목이 추가되었습니다!', 'success');
    return;
  }

  cancelMachineSelectMode();
  startWorkoutFromItems('운동 찾기에서 선택한 운동', items);
  switchTab('workout');
  showToast(items.length + '개 운동을 시작합니다!', 'success');
}

function renderMachines() {
  var machines = state.catalog.machines || [];
  var bodyParts = Array.from(new Set(machines.map(function(m) { return m.part; }).filter(Boolean)));
  var favCount = getFavoriteMachinesCount();
  var q = (document.getElementById('machine-search').value || '').trim().toLowerCase();

  var selectMode = state.machineSelectMode;
  var selCount = state.machineSelectedOrder.length;

  document.getElementById('machine-select-hint').classList.toggle('hidden', selectMode);
  document.getElementById('machine-multi-bar').classList.toggle('hidden', !selectMode);
  document.getElementById('machine-multi-count').textContent = selCount;

  var saveRtBtn = document.getElementById('machine-save-routine-btn');
  if (saveRtBtn) saveRtBtn.disabled = selCount === 0;

  var floatBar = document.getElementById('machine-floating-cta');
  var startBtn = document.getElementById('machine-start-btn');
  floatBar.classList.toggle('hidden', !selectMode);
  startBtn.disabled = selCount === 0;
  startBtn.textContent = selCount > 0 ? ('이대로 운동 시작하기 (' + selCount + '개)') : '운동을 선택하세요';

  var mainEl = document.getElementById('main-content');
  if (mainEl) {
    mainEl.classList.toggle('machine-select-open', state.activeTab === 'machines' && selectMode);
  }

  document.querySelectorAll('.view-btn').forEach(function(btn) {
    btn.classList.toggle('active', btn.dataset.vmode === state.machineViewMode);
  });

  // Render filter chips: 전체 + ⭐ 즐겨찾기 + body parts
  var isAllAct = state.machinePart === '전체';
  var isFavAct = state.machinePart === '__favorites__';
  var chipsHtml = '<button type="button" class="chip ' + (isAllAct ? 'active' : '') + '" data-part="전체" onclick="setMachinePart(this.dataset.part)">전체</button>' +
    '<button type="button" class="chip fav-chip ' + (isFavAct ? 'active' : '') + '" data-part="__favorites__" onclick="setMachinePart(this.dataset.part)">⭐ 즐겨찾기' + (favCount > 0 ? ' (' + favCount + ')' : '') + '</button>' +
    renderPartFilterChips(bodyParts, state.machinePart, 'setMachinePart');
  document.getElementById('machine-parts').innerHTML = chipsHtml;

  var filtered = machines.filter(function(m) {
    var mp = state.machinePart === '전체'
      ? true
      : (state.machinePart === '__favorites__' ? isMachineFavorite(m) : m.part === state.machinePart);
    var mq = !q || String(m.name || '').toLowerCase().indexOf(q) !== -1 || String(m.part || '').toLowerCase().indexOf(q) !== -1 || String(m.desc || '').toLowerCase().indexOf(q) !== -1;
    return mp && mq;
  });

  var countEl = document.getElementById('machine-count-badge');
  if (countEl) countEl.textContent = filtered.length + '개';

  var container = document.getElementById('machine-list');
  if (!filtered.length) {
    container.className = '';
    if (state.machinePart === '__favorites__' && !q) {
      container.innerHTML = '<div class="empty-box"><div style="font-size:26px;margin-bottom:6px;">⭐</div><div style="font-weight:800;color:var(--text);">즐겨찾기한 운동이 아직 없습니다</div><div style="font-size:12px;margin-top:4px;">2열 또는 대형 1열 보기에서 이미지 우측 상단의 ☆ 별표를 눌러 등록해 보세요!</div></div>';
    } else {
      container.innerHTML = '<div class="empty-box">일치하는 운동 가이드가 없습니다.</div>';
    }
    return;
  }

  var mode = state.machineViewMode;

  function buildCardAttrs(m) {
    return 'data-mid="' + esc(m.id) + '" ' +
      'oncontextmenu="return false;" ' +
      'onpointerdown="handleMachinePointerDown(event,this.dataset.mid)" ' +
      'onpointermove="handleMachinePointerMove(event)" ' +
      'onpointerup="handleMachinePointerUp()" ' +
      'onpointercancel="handleMachinePointerUp()" ' +
      'onclick="handleMachineCardClick(this.dataset.mid)"';
  }

  function buildFavBtn(m) {
    if (selectMode) return '';
    var isFav = isMachineFavorite(m);
    return '<button type="button" class="machine-fav-btn ' + (isFav ? 'active' : '') + '" ' +
      'data-mid="' + esc(m.id) + '" ' +
      'aria-label="' + (isFav ? '즐겨찾기 해제' : '즐겨찾기 추가') + '" ' +
      'onpointerdown="event.stopPropagation()" ' +
      'onclick="event.stopPropagation();toggleMachineFavorite(this.dataset.mid)">' +
      (isFav ? '★' : '☆') + '</button>';
  }

  if (mode === 'grid2') {
    container.className = 'machine-list-grid2';
    container.innerHTML = filtered.map(function(m) {
      var media = parseMachineMedia(m);
      var ps = getPartStyle(m.part);
      var isSel = selectMode && state.machineSelectedOrder.indexOf(m.id) !== -1;
      var hasNote = Boolean(getPersonalExerciseNote(m));
      var imgTag = media.thumb
        ? '<img src="' + esc(media.thumb) + '" alt="' + esc(m.name) + '" loading="lazy" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'flex\';" /><div style="display:none;flex-direction:column;align-items:center;gap:4px;color:var(--muted);"><span style="font-size:26px;">🏋️</span><span style="font-size:11px;font-weight:700;">이미지 없음</span></div>'
        : '<div style="display:flex;flex-direction:column;align-items:center;gap:4px;color:var(--muted);"><span style="font-size:26px;">🏋️</span><span style="font-size:11px;font-weight:700;">이미지 없음</span></div>';

      var pills = '';
      if (media.imgSrc) pills += '<span class="badge xs gray">이미지</span>';
      if (media.ytSrc) pills += '<span class="badge xs red">영상</span>';
      if (media.gifSrc) pills += '<span class="badge xs green">GIF</span>';
      if (hasNote) pills += '<span class="machine-note-dot">📝 메모</span>';

      return '<div role="button" tabindex="0" class="guide-card-grid2 machine-card-selectable ' + (isSel ? 'selected' : '') + '" style="border-top:3px solid ' + ps.bar + ';" ' + buildCardAttrs(m) + '>' +
        (selectMode ? '<span class="machine-select-check">' + (isSel ? '✓' : '') + '</span>' : '') +
        '<div class="guide-thumb-grid2">' + buildFavBtn(m) + imgTag + '</div>' +
        '<div class="guide-body-grid2">' +
          '<span class="badge xs ' + ps.badge + '" style="align-self:flex-start;">' + esc(m.part || '운동') + '</span>' +
          '<h3 class="guide-name-grid2">' + esc(m.name) + '</h3>' +
          (pills ? '<div class="guide-media-pills" style="margin-top:auto;">' + pills + '</div>' : '') +
        '</div>' +
      '</div>';
    }).join('');
    return;
  }

  if (mode === 'large1') {
    container.className = 'machine-list-large1';
    container.innerHTML = filtered.map(function(m) {
      var media = parseMachineMedia(m);
      var ps = getPartStyle(m.part);
      var isSel = selectMode && state.machineSelectedOrder.indexOf(m.id) !== -1;
      var hasNote = Boolean(getPersonalExerciseNote(m));
      var imgTag = media.thumb
        ? '<img src="' + esc(media.thumb) + '" alt="' + esc(m.name) + '" loading="lazy" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'flex\';" /><div style="display:none;flex-direction:column;align-items:center;gap:6px;color:var(--muted);"><span style="font-size:34px;">🏋️</span><span style="font-size:12px;font-weight:700;">이미지 없음</span></div>'
        : '<div style="display:flex;flex-direction:column;align-items:center;gap:6px;color:var(--muted);"><span style="font-size:34px;">🏋️</span><span style="font-size:12px;font-weight:700;">등록된 이미지 없음</span></div>';

      var pills = '';
      if (media.imgSrc) pills += '<span class="badge gray">🖼️ 이미지</span>';
      if (media.ytSrc) pills += '<span class="badge red">▶️ 영상</span>';
      if (media.gifSrc) pills += '<span class="badge green">🎞️ GIF</span>';
      if (hasNote) pills += '<span class="machine-note-dot">📝 메모</span>';

      return '<div role="button" tabindex="0" class="guide-card-large1 machine-card-selectable ' + (isSel ? 'selected' : '') + '" style="border-top:4px solid ' + ps.bar + ';" ' + buildCardAttrs(m) + '>' +
        (selectMode ? '<span class="machine-select-check">' + (isSel ? '✓' : '') + '</span>' : '') +
        '<div class="guide-thumb-large1">' + buildFavBtn(m) + imgTag + '</div>' +
        '<div class="guide-body-large1">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
            '<span class="badge ' + ps.badge + '">' + esc(m.part || '운동') + '</span>' +
            '<div class="guide-media-pills">' + pills + '</div>' +
          '</div>' +
          '<h3 class="guide-name-large1">' + esc(m.name) + '</h3>' +
          (m.desc ? '<p class="guide-desc-preview">' + esc(m.desc) + '</p>' : '') +
        '</div>' +
      '</div>';
    }).join('');
    return;
  }

  // List view: intentionally does NOT support favorite registration (no image)
  container.className = 'machine-list-compact';
  container.innerHTML = filtered.map(function(m) {
    var media = parseMachineMedia(m);
    var ps = getPartStyle(m.part);
    var isSel = selectMode && state.machineSelectedOrder.indexOf(m.id) !== -1;
    var hasNote = Boolean(getPersonalExerciseNote(m));
    var pills = '';
    if (media.imgSrc) pills += '<span class="badge xs gray">이미지</span>';
    if (media.ytSrc) pills += '<span class="badge xs red">영상</span>';
    if (media.gifSrc) pills += '<span class="badge xs green">GIF</span>';
    if (hasNote) pills += '<span class="machine-note-dot">📝</span>';

    return '<div role="button" tabindex="0" class="guide-card-list machine-card-selectable ' + (isSel ? 'selected' : '') + '" style="--accent-color:' + ps.bar + ';" ' + buildCardAttrs(m) + '>' +
      '<div class="guide-list-left">' +
        '<span class="badge ' + ps.badge + '">' + esc(m.part || '운동') + '</span>' +
        '<span class="guide-name-list">' + esc(m.name) + '</span>' +
      '</div>' +
      '<div class="guide-list-right">' +
        pills +
        (selectMode
          ? '<span class="pick-check-box" style="margin-left:4px;' + (isSel ? 'background:var(--primary);border-color:var(--primary);' : '') + '">' + (isSel ? '✓' : '') + '</span>'
          : '<span style="color:var(--muted);font-size:16px;font-weight:700;margin-left:2px;">›</span>') +
      '</div>' +
    '</div>';
  }).join('');
}

function setMachinePart(pt) { state.machinePart = pt; renderMachines(); }

function openMachineModal(id) {
  var m = (state.catalog.machines || []).find(function(item) { return item.id === id; });
  if (!m) return;
  openMachineModalWithObject(m);
}

function openMachineModalForExercise(item) {
  if (!item) return;
  var mach = findMachineForExercise(item);
  if (mach) { openMachineModalWithObject(mach); return; }
  var exMeta = findCatalogExerciseMeta(item);
  openMachineModalWithObject({
    id: item.exerciseId || item.id || '',
    name: item.name || '운동',
    part: resolveExercisePart(item),
    desc: (exMeta && exMeta.memo) ? exMeta.memo : '등록된 기구 설정 및 운동 방법이 없습니다.',
    image: (exMeta && exMeta.image) ? exMeta.image : ''
  });
}

function openMachineModalWithObject(m) {
  var parsed = parseMachineMedia(m);
  var ps = getPartStyle(m.part);
  var partEl = document.getElementById('md-part');
  partEl.className = 'badge ' + ps.badge;
  partEl.textContent = m.part || '운동';

  document.getElementById('md-name').textContent = m.name || '';
  document.getElementById('md-desc').textContent = m.desc || '등록된 기구 설정 및 운동 방법이 없습니다.';

  var defaultMode = parsed.imgSrc ? 'image' : (parsed.ytSrc ? 'youtube' : (parsed.gifSrc ? 'gif' : 'image'));
  var noteKey = getExerciseNoteKey(m);

  state.machineModal = {
    noteKey: noteKey,
    parsed: parsed,
    mode: defaultMode,
    imgIdx: 0,
    editingNote: false
  };
  renderMachineMediaViewer();
  renderMachinePersonalNote();
  openModal('modal-machine');
}

function renderMachinePersonalNote() {
  var noteKey = state.machineModal.noteKey;
  var savedNote = getPersonalExerciseNote(noteKey);
  var isEdit = Boolean(state.machineModal.editingNote);

  var viewEl = document.getElementById('md-note-view');
  var editorEl = document.getElementById('md-note-editor');
  var editBtn = document.getElementById('md-note-edit-btn');
  var delBtn = document.getElementById('md-note-delete-btn');
  var inputEl = document.getElementById('md-note-input');

  viewEl.classList.toggle('hidden', isEdit);
  editorEl.classList.toggle('hidden', !isEdit);
  editBtn.classList.toggle('hidden', isEdit);
  editBtn.textContent = savedNote ? '수정' : '메모 작성';

  if (savedNote) {
    viewEl.classList.remove('empty');
    viewEl.textContent = savedNote;
  } else {
    viewEl.classList.add('empty');
    viewEl.textContent = '아직 작성한 나만의 메모가 없습니다. 터치해서 의자 높이·핀 위치·자주 쓰는 그립 등을 기록해 보세요.';
  }

  if (isEdit) {
    inputEl.value = savedNote;
    delBtn.classList.toggle('hidden', !savedNote);
    setTimeout(function() { inputEl.focus(); }, 50);
  }
}

function toggleMachineNoteEdit(flag) {
  state.machineModal.editingNote = Boolean(flag);
  renderMachinePersonalNote();
}

async function saveMachinePersonalNote() {
  var noteKey = state.machineModal.noteKey;
  if (!noteKey || !state.memberId) return;
  var val = (document.getElementById('md-note-input').value || '').trim();
  var saveBtn = document.getElementById('md-note-save-btn');
  if (saveBtn) saveBtn.disabled = true;

  try {
    if (val) {
      await fbPut('/memberProfiles/' + state.memberId + '/exerciseNotes/' + noteKey + '.json', val);
      if (!state.profile.exerciseNotes) state.profile.exerciseNotes = {};
      state.profile.exerciseNotes[noteKey] = val;
      showToast('나만의 세팅 메모가 저장되었습니다.', 'success');
    } else {
      await fbDelete('/memberProfiles/' + state.memberId + '/exerciseNotes/' + noteKey + '.json');
      if (state.profile.exerciseNotes) delete state.profile.exerciseNotes[noteKey];
      showToast('메모가 삭제되었습니다.');
    }
    state.machineModal.editingNote = false;
    renderMachinePersonalNote();
    if (state.activeTab === 'machines') renderMachines();
  } catch (err) {
    console.error(err);
    showToast('메모 저장에 실패했습니다. 네트워크를 확인해주세요.', 'error');
  } finally {
    if (saveBtn) saveBtn.disabled = false;
  }
}

async function deleteMachinePersonalNote() {
  document.getElementById('md-note-input').value = '';
  await saveMachinePersonalNote();
}

function switchMachineMediaMode(mode) {
  var p = state.machineModal.parsed;
  if (!p) return;
  if (mode === 'image' && !p.imgSrc) return;
  if (mode === 'youtube' && !p.ytSrc) return;
  if (mode === 'gif' && !p.gifSrc) return;
  state.machineModal.mode = mode;
  renderMachineMediaViewer();
}

function renderMachineMediaViewer() {
  var p = state.machineModal.parsed;
  var mode = state.machineModal.mode;
  var stage = document.getElementById('md-viewer-stage');
  var ytExtWrap = document.getElementById('md-yt-ext-wrap');

  var btnImg = document.getElementById('md-btn-image');
  var btnYt = document.getElementById('md-btn-youtube');
  var btnGif = document.getElementById('md-btn-gif');

  var hasImg = Boolean(p && p.imgSrc);
  var hasYt = Boolean(p && p.ytSrc);
  var hasGif = Boolean(p && p.gifSrc);

  btnImg.disabled = !hasImg;
  btnYt.disabled = !hasYt;
  btnGif.disabled = !hasGif;

  btnImg.innerHTML = hasImg ? '🖼️ 이미지' : '🖼️ 이미지 <span class="tab-none">없음</span>';
  btnYt.innerHTML = hasYt ? '▶️ 영상' : '▶️ 영상 <span class="tab-none">없음</span>';
  btnGif.innerHTML = hasGif ? '🎞️ GIF' : '🎞️ GIF <span class="tab-none">없음</span>';

  btnImg.className = 'media-ctrl-btn' + (mode === 'image' && hasImg ? ' active' : '');
  btnYt.className = 'media-ctrl-btn' + (hasYt ? ' video-ready' : '') + (mode === 'youtube' && hasYt ? ' active' : '');
  btnGif.className = 'media-ctrl-btn' + (hasGif ? ' gif-ready' : '') + (mode === 'gif' && hasGif ? ' active' : '');

  stage.innerHTML = '';
  ytExtWrap.innerHTML = '';
  ytExtWrap.classList.add('hidden');

  if (mode === 'youtube' && hasYt) {
    if (p.youtubeEmbed) {
      stage.innerHTML = '<div class="video-wrap"><iframe src="' + p.youtubeEmbed + '" title="운동 가이드 영상" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div>';
      ytExtWrap.innerHTML = '<a href="' + esc(p.ytSrc) + '" target="_blank" rel="noopener noreferrer" class="yt-ext-link">▶️ YouTube 앱에서 열기 ↗</a>';
      ytExtWrap.classList.remove('hidden');
    } else {
      stage.innerHTML = '<a href="' + esc(p.ytSrc) + '" target="_blank" rel="noopener noreferrer" style="padding:20px;color:var(--primary);font-weight:800;text-decoration:none;">▶️ YouTube 앱에서 영상 보기 ↗</a>';
    }
    return;
  }

  if (mode === 'gif' && hasGif) {
    stage.innerHTML = '<img src="' + esc(p.gifSrc) + '" alt="운동 가이드 GIF" />';
    return;
  }

  if (hasImg) {
    stage.innerHTML = '<img src="' + esc(p.imgSrc) + '" alt="운동 가이드 이미지" />';
  } else {
    stage.innerHTML = '<div style="padding:28px 16px;text-align:center;color:var(--muted);"><div style="font-size:32px;margin-bottom:6px;">🖼️</div><div style="font-size:13px;font-weight:700;">등록된 미디어가 없습니다</div></div>';
  }
}

function closeMachineModal() {
  document.getElementById('md-viewer-stage').innerHTML = '';
  var ytExtWrap = document.getElementById('md-yt-ext-wrap');
  if (ytExtWrap) {
    ytExtWrap.innerHTML = '';
    ytExtWrap.classList.add('hidden');
  }
  state.machineModal.parsed = null;
  state.machineModal.editingNote = false;
  closeModal('modal-machine');
}

// ---------------------------------------------------------
// 12. TAB 4: GROWTH & INTERACTIVE PROGRESS DASHBOARD
// ---------------------------------------------------------
function buildGrowthDataset() {
  var logs = getWorkoutLogsArray();
  var exMap = {};

  logs.forEach(function(log) {
    var dateStr = String(log.date || '').trim();
    if (!dateStr) return;
    toArray(log.exercises).forEach(function(ex) {
      if (!ex || typeof ex !== 'object') return;
      var displayName = String(ex.name || '운동').trim();
      var key = normalizeExerciseKey(displayName);
      if (!key) return;

      var rawSets = toArray(ex.sets);
      var isTrueCardio = isCardioExercise(ex);
      var isCardio = isTimerModeExercise(ex);
      var minsVal = isCardio ? getCardioMinutes(ex) : 0;

      var resolvedPart = resolveExercisePart(ex);
      if (!exMap[key]) {
        exMap[key] = {
          key: key,
          name: displayName,
          part: resolvedPart,
          isCardio: isCardio,
          byDate: {}
        };
      } else {
        if (isTrueCardio) { exMap[key].isCardio = true; exMap[key].part = '유산소'; }
        else if (isCardio) { exMap[key].isCardio = true; }
        else if ((!exMap[key].part || exMap[key].part === '근력' || exMap[key].part === '기타') && resolvedPart) {
          exMap[key].part = resolvedPart;
        }
      }

      var group = exMap[key];
      if (!group.byDate[dateStr]) {
        group.byDate[dateStr] = {
          date: dateStr,
          minutes: 0,
          intensities: [],
          memos: [],
          maxWeight: 0,
          volume: 0,
          totalReps: 0,
          sets: [],
          rating: Number(log.rating) || 0,
          ratingIcon: log.ratingIcon || 'star',
          review: String(log.review || '').trim()
        };
      }

      var rec = group.byDate[dateStr];
      var mStr = String(ex.memo || '').trim();
      if (mStr && rec.memos.indexOf(mStr) === -1) rec.memos.push(mStr);

      if (group.isCardio) {
        rec.minutes = Math.round((rec.minutes + minsVal) * 10) / 10;
        var cleanInt = String(ex.intensity || '').trim();
        if (cleanInt && rec.intensities.indexOf(cleanInt) === -1) rec.intensities.push(cleanInt);
      } else {
        rawSets.forEach(function(s) {
          var w = parseNum(s.weight);
          var r = parseNum(s.reps);
          if (w > rec.maxWeight) rec.maxWeight = w;
          rec.volume += w * r;
          rec.totalReps += r;
          rec.sets.push({ weight: w, reps: r });
        });
      }
    });
  });

  var result = {};
  Object.keys(exMap).forEach(function(k) {
    var g = exMap[k];
    var records = Object.keys(g.byDate).sort().map(function(d) {
      var r = g.byDate[d];
      r.intensity = r.intensities.join(', ');
      r.memo = r.memos.join(' / ');
      return r;
    });
    if (records.length > 0) {
      result[k] = {
        key: g.key,
        name: g.name,
        part: g.part || (g.isCardio ? '유산소' : '근력'),
        isCardio: g.isCardio,
        lastDate: records[records.length - 1].date,
        records: records
      };
    }
  });
  return result;
}

function getMetricValue(rec, isCardio, metric) {
  if (!rec) return 0;
  if (isCardio) return parseNum(rec.minutes);
  if (metric === 'volume') return Math.round(parseNum(rec.volume));
  if (metric === 'totalReps') return Math.round(parseNum(rec.totalReps));
  return parseNum(rec.maxWeight);
}

function getMetricUnit(isCardio, metric) {
  if (isCardio) return '분';
  if (metric === 'totalReps') return '회';
  return 'kg';
}

function getMetricLabel(isCardio, metric) {
  if (isCardio) return '운동 시간';
  if (metric === 'volume') return '총 볼륨';
  if (metric === 'totalReps') return '총 반복수';
  return '최고 중량';
}

function setGrowthTypeFilter(type) {
  state.growthTypeFilter = type;
  state.growthMetricManual = false;
  state.growthSelectedPointIdx = -1;
  state.growthHistoryLimit = 5;
  renderGrowthTab();
}

function selectGrowthExercise(key) {
  if (!key) return;
  state.growthSelectedKey = key;
  state.growthMetricManual = false;
  state.growthSelectedPointIdx = -1;
  state.growthHistoryLimit = 5;
  renderGrowthTab();
}

function setGrowthMetric(m) {
  state.growthMetric = m;
  state.growthMetricManual = true;
  renderGrowthTab();
}

function selectGrowthPoint(idx) {
  state.growthSelectedPointIdx = idx;
  renderGrowthChartAndInspector();
}

// Growth Picker Modal (Search + Part Filter + Sort)
function openGrowthPickerModal() {
  state.growthPickerPart = '전체';
  var sEl = document.getElementById('growth-picker-search');
  if (sEl) sEl.value = '';
  renderGrowthPickerList();
  openModal('modal-growth-picker');
}

function setGrowthPickerPart(pt) {
  state.growthPickerPart = pt;
  renderGrowthPickerList();
}

function setGrowthPickerSort(sortBy) {
  state.growthPickerSort = sortBy;
  renderGrowthPickerList();
}

function pickGrowthExerciseFromModal(key) {
  closeModal('modal-growth-picker');
  selectGrowthExercise(key);
}

function renderGrowthPickerList() {
  var exMap = buildGrowthDataset();
  var allKeys = Object.keys(exMap).filter(function(k) {
    if (state.growthTypeFilter === 'strength') return !exMap[k].isCardio;
    if (state.growthTypeFilter === 'cardio') return exMap[k].isCardio;
    return true;
  });

  var parts = ['전체'].concat(Array.from(new Set(allKeys.map(function(k) { return exMap[k].part; }).filter(Boolean))));
  if (parts.indexOf(state.growthPickerPart) === -1) state.growthPickerPart = '전체';
  document.getElementById('growth-picker-parts').innerHTML = renderPartFilterChips(parts, state.growthPickerPart, 'setGrowthPickerPart');

  document.querySelectorAll('.gs-btn').forEach(function(btn) {
    btn.classList.toggle('active', btn.dataset.gsort === state.growthPickerSort);
  });

  var q = (document.getElementById('growth-picker-search').value || '').trim().toLowerCase();
  var filtered = allKeys.filter(function(k) {
    var item = exMap[k];
    var mp = state.growthPickerPart === '전체' || item.part === state.growthPickerPart;
    var mq = !q || item.name.toLowerCase().indexOf(q) !== -1 || item.part.toLowerCase().indexOf(q) !== -1;
    return mp && mq;
  });

  filtered.sort(function(a, b) {
    var ia = exMap[a], ib = exMap[b];
    if (state.growthPickerSort === 'recent') {
      return String(ib.lastDate || '').localeCompare(String(ia.lastDate || '')) || (ib.records.length - ia.records.length);
    }
    if (state.growthPickerSort === 'name') {
      return ia.name.localeCompare(ib.name, 'ko');
    }
    return (ib.records.length - ia.records.length) || String(ib.lastDate || '').localeCompare(String(ia.lastDate || ''));
  });

  var listEl = document.getElementById('growth-picker-list');
  if (!filtered.length) {
    listEl.innerHTML = '<div class="empty-box" style="padding:20px;">일치하는 종목이 없습니다.</div>';
    return;
  }

  listEl.innerHTML = filtered.map(function(k) {
    var item = exMap[k];
    var ps = getPartStyle(item.part);
    var isSel = k === state.growthSelectedKey;
    return '<button type="button" class="pick-card ' + (isSel ? 'checked' : '') + '" style="--accent-color:' + ps.bar + ';padding:11px 14px 11px 18px;" data-exkey="' + esc(k) + '" onclick="pickGrowthExerciseFromModal(this.dataset.exkey)">' +
      '<div class="pick-card-body">' +
        '<div class="pick-card-top">' +
          '<div class="pick-ex-name" style="font-size:15px;">' + (item.isCardio ? '🏃 ' : '🏋️ ') + esc(item.name) + '</div>' +
          '<span class="badge ' + ps.badge + '">' + esc(item.part) + '</span>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:8px;font-size:11.5px;color:var(--muted);font-weight:600;">' +
          '<span>누적 ' + item.records.length + '일</span>' +
          '<span>·</span>' +
          '<span>최근 ' + esc(item.lastDate || '-') + '</span>' +
        '</div>' +
      '</div>' +
      (isSel ? '<span class="pick-check-box">✓</span>' : '<span style="color:var(--muted);font-size:16px;font-weight:700;">›</span>') +
    '</button>';
  }).join('');
}

// Growth History Period Filter & Pagination
function setGrowthHistoryPeriod(period) {
  state.growthHistoryPeriod = period;
  state.growthHistoryLimit = 5;
  renderGrowthHistoryList();
}

function loadMoreGrowthHistory() {
  state.growthHistoryLimit += 10;
  renderGrowthHistoryList();
}

function collapseGrowthHistory() {
  state.growthHistoryLimit = 5;
  renderGrowthHistoryList();
}

function selectGrowthDateFromHistory(dateStr) {
  var records = state.growthCurrentRecords || [];
  for (var i = 0; i < records.length; i++) {
    if (records[i].date === dateStr) {
      selectGrowthPoint(i);
      var chartEl = document.getElementById('growth-chart-box');
      if (chartEl && chartEl.scrollIntoView) {
        chartEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }
  }
}

function renderGrowthHistoryList() {
  var records = state.growthCurrentRecords || [];
  var isCardio = state.growthCurrentIsCardio;
  var exMap = buildGrowthDataset();
  var selected = exMap[state.growthSelectedKey];
  var histSection = document.getElementById('growth-history-section');
  var histEl = document.getElementById('growth-history-list');
  var pagerEl = document.getElementById('growth-history-pager');
  var titleEl = document.getElementById('growth-history-title');

  document.querySelectorAll('.gp-btn').forEach(function(btn) {
    btn.classList.toggle('active', btn.dataset.gperiod === state.growthHistoryPeriod);
  });

  if (!records.length || !selected) {
    histSection.classList.add('hidden');
    return;
  }

  var cutoffStr = '';
  if (state.growthHistoryPeriod === '1m' || state.growthHistoryPeriod === '3m') {
    var d = new Date();
    d.setMonth(d.getMonth() - (state.growthHistoryPeriod === '1m' ? 1 : 3));
    cutoffStr = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  var filteredDesc = records.slice().reverse().filter(function(r) {
    return !cutoffStr || String(r.date || '') >= cutoffStr;
  });

  titleEl.textContent = '날짜별 상세 기록 (' + filteredDesc.length + '건)';
  histSection.classList.remove('hidden');

  if (!filteredDesc.length) {
    histEl.innerHTML = '<div class="empty-box" style="padding:16px;">선택한 기간에 기록이 없습니다.</div>';
    pagerEl.classList.add('hidden');
    return;
  }

  var visible = filteredDesc.slice(0, state.growthHistoryLimit);
  var remaining = filteredDesc.length - visible.length;

  histEl.innerHTML = visible.map(function(r) {
    var memoHtml = r.memo
      ? '<div class="log-ex-memo"><span>📝</span><span>' + esc(r.memo) + '</span></div>'
      : '';

    if (isCardio) {
      return '<div style="background:var(--card-sub);border-radius:14px;padding:11px 13px;font-size:12.5px;cursor:pointer;" data-date="' + esc(r.date) + '" onclick="selectGrowthDateFromHistory(this.dataset.date)">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
          '<span style="color:var(--muted);font-weight:700;">' + esc(r.date) + '</span>' +
          '<span class="log-pill-cardio">🏃 ' + esc(formatCardioSummary(r.intensity, r.minutes)) + '</span>' +
        '</div>' + memoHtml + '</div>';
    }
    var chips = r.sets.map(function(s, idx) {
      return '<span class="log-set-chip">' + (idx + 1) + '세트 ' + s.weight + 'kg×' + s.reps + '</span>';
    }).join('');
    return '<div style="background:var(--card-sub);border-radius:14px;padding:11px 13px;font-size:12.5px;cursor:pointer;" data-date="' + esc(r.date) + '" onclick="selectGrowthDateFromHistory(this.dataset.date)">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
        '<span style="color:var(--muted);font-weight:700;">' + esc(r.date) + '</span>' +
        '<div style="display:flex;align-items:center;gap:6px;">' +
          '<strong style="color:var(--text-strong);font-size:12px;">최고 ' + r.maxWeight + 'kg · 볼륨 ' + Math.round(r.volume).toLocaleString() + 'kg</strong>' +
          '<span class="log-pill-part ' + getPartStyle(selected.part).key + '">🏋️ ' + r.sets.length + '세트</span>' +
        '</div>' +
      '</div>' +
      '<div class="log-set-chips">' + chips + '</div>' +
      memoHtml +
    '</div>';
  }).join('');

  if (remaining > 0 || state.growthHistoryLimit > 5) {
    var pagerHtml = '';
    if (remaining > 0) {
      pagerHtml += '<button type="button" class="btn-soft" style="flex:1;height:38px;font-size:12.5px;color:var(--primary);" onclick="loadMoreGrowthHistory()">기록 더보기 (+' + Math.min(10, remaining) + '건 · 남은 ' + remaining + '건)</button>';
    }
    if (state.growthHistoryLimit > 5) {
      pagerHtml += '<button type="button" class="btn-soft" style="height:38px;padding:0 14px;font-size:12px;" onclick="collapseGrowthHistory()">접기</button>';
    }
    pagerEl.innerHTML = pagerHtml;
    pagerEl.classList.remove('hidden');
  } else {
    pagerEl.classList.add('hidden');
  }
}

function renderGrowthTab() {
  if (!state.profile) return;
  var now = new Date();
  var monthAch = calcMonthAchievement(now.getFullYear(), now.getMonth());
  var logs = getWorkoutLogsArray();
  var uniqueDates = new Set(logs.map(function(l) { return l.date; }).filter(Boolean));
  var ptDoneCount = toArray(state.profile.ptHistory).filter(function(p) {
    return p && p.status === 'completed' && !p.absent;
  }).length;

  var exMap = buildGrowthDataset();
  var allKeys = Object.keys(exMap).sort(function(a, b) {
    return (exMap[b].records.length - exMap[a].records.length) || String(exMap[b].lastDate || '').localeCompare(String(exMap[a].lastDate || ''));
  });
  var strengthCount = allKeys.filter(function(k) { return !exMap[k].isCardio; }).length;
  var cardioCount = allKeys.filter(function(k) { return exMap[k].isCardio; }).length;

  document.getElementById('kpi-total-days').textContent = uniqueDates.size + '일';
  document.getElementById('kpi-month-rate').textContent = monthAch.rate + '%';
  document.getElementById('kpi-pt-done').textContent = ptDoneCount + '회';
  document.getElementById('kpi-ex-count').textContent = allKeys.length + '종';
  document.getElementById('growth-total-badge').textContent = allKeys.length + '종목';

  document.querySelectorAll('.gt-btn').forEach(function(btn) {
    var gt = btn.dataset.gtype;
    btn.classList.toggle('active', gt === state.growthTypeFilter);
    if (gt === 'all') btn.textContent = '전체 (' + allKeys.length + ')';
    if (gt === 'strength') btn.textContent = '근력 (' + strengthCount + ')';
    if (gt === 'cardio') btn.textContent = '유산소 (' + cardioCount + ')';
  });

  var filteredKeys = allKeys.filter(function(k) {
    if (state.growthTypeFilter === 'strength') return !exMap[k].isCardio;
    if (state.growthTypeFilter === 'cardio') return exMap[k].isCardio;
    return true;
  });

  var triggerBtn = document.getElementById('growth-selector-trigger');
  var quickChipsEl = document.getElementById('growth-quick-chips');
  var summaryEl = document.getElementById('growth-mini-summary');
  var cardioBadgeEl = document.getElementById('growth-cardio-badge');
  var toggleEl = document.getElementById('growth-metric-toggle');
  var chartBox = document.getElementById('growth-chart-box');
  var inspectorEl = document.getElementById('growth-inspector');
  var histSection = document.getElementById('growth-history-section');

  if (!filteredKeys.length) {
    triggerBtn.classList.add('hidden');
    quickChipsEl.innerHTML = '';
    summaryEl.classList.add('hidden');
    cardioBadgeEl.classList.add('hidden');
    toggleEl.classList.add('hidden');
    inspectorEl.classList.add('hidden');
    histSection.classList.add('hidden');
    chartBox.innerHTML = '<div style="padding:28px 16px;text-align:center;color:var(--muted);"><div style="font-size:28px;margin-bottom:6px;">📈</div><div style="font-weight:700;color:var(--text);">표시할 운동 기록이 없습니다</div><div style="font-size:12px;margin-top:4px;">개인 운동을 완료하면 종목별 성장 그래프가 자동으로 그려집니다.</div></div>';
    return;
  }

  if (!state.growthSelectedKey || filteredKeys.indexOf(state.growthSelectedKey) === -1) {
    state.growthSelectedKey = filteredKeys[0];
    state.growthMetricManual = false;
    state.growthSelectedPointIdx = -1;
    state.growthHistoryLimit = 5;
  }

  var selected = exMap[state.growthSelectedKey];
  var records = selected.records;
  var isCardio = selected.isCardio;
  var selPs = getPartStyle(selected.part);

  if (!isCardio && !state.growthMetricManual) {
    var hasWeight = records.some(function(r) { return r.maxWeight > 0; });
    state.growthMetric = hasWeight ? 'maxWeight' : 'totalReps';
  }

  // Selector trigger summary button
  triggerBtn.classList.remove('hidden');
  var selPartEl = document.getElementById('growth-sel-part');
  selPartEl.className = 'badge ' + selPs.badge;
  selPartEl.textContent = selected.part;
  document.getElementById('growth-sel-name').textContent = (isCardio ? '🏃 ' : '🏋️ ') + selected.name;
  document.getElementById('growth-sel-sub').textContent = '누적 ' + records.length + '일 · 최근 ' + (selected.lastDate || '-');

  // Quick-access chips (max 5 + "전체 검색" pill when > 5)
  var quickKeys = filteredKeys.slice(0, 5);
  if (quickKeys.indexOf(state.growthSelectedKey) === -1) {
    quickKeys = [state.growthSelectedKey].concat(filteredKeys.filter(function(k) { return k !== state.growthSelectedKey; }).slice(0, 4));
  }
  var quickHtml = quickKeys.map(function(k) {
    var item = exMap[k];
    var ps = getPartStyle(item.part || (item.isCardio ? '유산소' : '근력'));
    return '<button type="button" class="chip part-chip ' + ps.key + (k === state.growthSelectedKey ? ' active' : '') + '" data-exkey="' + esc(k) + '" onclick="selectGrowthExercise(this.dataset.exkey)">' +
      '<span class="chip-part-dot"></span>' + esc(item.name) + ' · ' + item.records.length + '일</button>';
  }).join('');
  if (filteredKeys.length > 5) {
    quickHtml += '<button type="button" class="chip" style="color:var(--primary);border-color:rgba(37,99,235,0.3);background:var(--primary-soft);" onclick="openGrowthPickerModal()">🔍 전체 ' + filteredKeys.length + '종 검색</button>';
  }
  quickChipsEl.innerHTML = quickHtml;

  cardioBadgeEl.classList.toggle('hidden', !isCardio);
  toggleEl.classList.toggle('hidden', isCardio);
  document.querySelectorAll('.gm-tab-btn').forEach(function(btn) {
    btn.classList.toggle('active', btn.dataset.gm === state.growthMetric);
  });

  var metric = state.growthMetric;
  var unit = getMetricUnit(isCardio, metric);
  var vals = records.map(function(r) { return getMetricValue(r, isCardio, metric); });
  var prVal = Math.max.apply(null, vals);
  var latestVal = vals[vals.length - 1];
  var totalSum = Math.round(vals.reduce(function(acc, v) { return acc + v; }, 0) * 10) / 10;

  var deltaHtml = '<span class="delta-same">첫 기록</span>';
  if (vals.length >= 2) {
    var diff = Math.round((latestVal - vals[vals.length - 2]) * 10) / 10;
    if (diff > 0) deltaHtml = '<span class="delta-up">▲ +' + diff.toLocaleString() + unit + '</span>';
    else if (diff < 0) deltaHtml = '<span class="delta-down">▼ ' + diff.toLocaleString() + unit + '</span>';
    else deltaHtml = '<span class="delta-same">변화 없음</span>';
  }

  summaryEl.classList.remove('hidden');
  if (isCardio) {
    summaryEl.innerHTML =
      '<div class="growth-mini-card"><span class="growth-mini-label">최고 시간 (PR)</span><span class="growth-mini-val" style="color:var(--green);">' + prVal.toLocaleString() + '분</span></div>' +
      '<div class="growth-mini-card"><span class="growth-mini-label">최근 기록</span><span class="growth-mini-val">' + latestVal.toLocaleString() + '분</span></div>' +
      '<div class="growth-mini-card"><span class="growth-mini-label">직전 대비</span><span class="growth-mini-val">' + deltaHtml + '</span></div>' +
      '<div class="growth-mini-card"><span class="growth-mini-label">누적 시간</span><span class="growth-mini-val">총 ' + totalSum.toLocaleString() + '분 · ' + records.length + '일</span></div>';
  } else {
    summaryEl.innerHTML =
      '<div class="growth-mini-card"><span class="growth-mini-label">최고 기록 (PR)</span><span class="growth-mini-val" style="color:var(--primary);">' + prVal.toLocaleString() + unit + '</span></div>' +
      '<div class="growth-mini-card"><span class="growth-mini-label">최근 기록</span><span class="growth-mini-val">' + latestVal.toLocaleString() + unit + '</span></div>' +
      '<div class="growth-mini-card"><span class="growth-mini-label">직전 대비</span><span class="growth-mini-val">' + deltaHtml + '</span></div>' +
      '<div class="growth-mini-card"><span class="growth-mini-label">누적 수행일</span><span class="growth-mini-val">' + records.length + '일</span></div>';
  }

  state.growthCurrentRecords = records;
  state.growthCurrentIsCardio = isCardio;
  if (state.growthSelectedPointIdx < 0 || state.growthSelectedPointIdx >= records.length) {
    state.growthSelectedPointIdx = records.length - 1;
  }

  renderGrowthChartAndInspector();
  renderGrowthHistoryList();
}

function renderGrowthChartAndInspector() {
  var records = state.growthCurrentRecords || [];
  var isCardio = state.growthCurrentIsCardio;
  var metric = state.growthMetric;
  var chartBox = document.getElementById('growth-chart-box');
  var inspectorEl = document.getElementById('growth-inspector');

  if (!records.length) return;

  var unit = getMetricUnit(isCardio, metric);
  var values = records.map(function(r) { return getMetricValue(r, isCardio, metric); });
  var stroke = isCardio ? '#10b981' : '#2563eb';
  var gradId = isCardio ? 'gradCardio' : 'gradStrength';

  var w = 360, h = 216;
  var padL = 48, padR = 24, padT = 28, padB = 34;
  var plotW = w - padL - padR;
  var plotH = h - padT - padB;

  var rawMin = Math.min.apply(null, values);
  var rawMax = Math.max.apply(null, values);
  var yMin, yMax;

  if (rawMax === rawMin) {
    if (rawMax === 0) {
      yMin = 0;
      yMax = 10;
    } else {
      yMin = 0;
      yMax = Math.ceil(rawMax * 1.3);
    }
  } else {
    var pad = Math.max(2, (rawMax - rawMin) * 0.22);
    yMin = Math.max(0, Math.floor(rawMin - pad * 0.7));
    yMax = Math.ceil(rawMax + pad);
    if (yMax <= yMin) yMax = yMin + 1;
  }
  var yRange = yMax - yMin;

  var pts = records.map(function(r, i) {
    var x = records.length === 1
      ? (padL + plotW / 2)
      : (padL + (i / (records.length - 1)) * plotW);
    var y = padT + plotH - ((values[i] - yMin) / yRange) * plotH;
    return {
      idx: i,
      x: x,
      y: y,
      val: values[i],
      label: String(r.date || '').slice(5).replace('-', '/')
    };
  });

  var yTicks = [yMax, Math.round((yMax + yMin) / 2), yMin];
  var gridSvg = yTicks.map(function(tv) {
    var ty = padT + plotH - ((tv - yMin) / yRange) * plotH;
    return '<line x1="' + padL + '" y1="' + ty.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + ty.toFixed(1) + '" stroke="#94a3b8" stroke-opacity="0.28" stroke-dasharray="3 3" />' +
      '<text x="' + (padL - 8) + '" y="' + (ty + 3.5).toFixed(1) + '" text-anchor="end" font-size="9.5" font-weight="600" fill="#94a3b8">' + tv.toLocaleString() + '</text>';
  }).join('');

  var areaSvg = '';
  var lineSvg = '';
  if (pts.length > 1) {
    var polyPts = pts.map(function(p) { return p.x.toFixed(1) + ',' + p.y.toFixed(1); }).join(' ');
    var baseY = (padT + plotH).toFixed(1);
    var areaPath = 'M ' + pts[0].x.toFixed(1) + ',' + baseY + ' ' +
      pts.map(function(p) { return 'L ' + p.x.toFixed(1) + ',' + p.y.toFixed(1); }).join(' ') +
      ' L ' + pts[pts.length - 1].x.toFixed(1) + ',' + baseY + ' Z';
    areaSvg = '<path d="' + areaPath + '" fill="url(#' + gradId + ')" />';
    lineSvg = '<polyline points="' + polyPts + '" fill="none" stroke="' + stroke + '" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />';
  }

  var step = pts.length >= 8 ? Math.ceil(pts.length / 5) : 1;
  var selIdx = state.growthSelectedPointIdx;

  var pointsSvg = pts.map(function(p, i) {
    var isSel = i === selIdx;
    var showX = (i === 0 || i === pts.length - 1 || i % step === 0 || isSel);
    var showVal = (pts.length <= 7 || isSel || i === pts.length - 1);
    var anchor = (i === 0 && pts.length > 1) ? 'start' : ((i === pts.length - 1 && pts.length > 1) ? 'end' : 'middle');
    var labelX = (i === 0 && pts.length > 1) ? (p.x + 2) : ((i === pts.length - 1 && pts.length > 1) ? (p.x - 2) : p.x);

    return '<g style="cursor:pointer;" onclick="selectGrowthPoint(' + i + ')">' +
      (isSel ? '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="9.5" fill="' + stroke + '" fill-opacity="0.22" />' : '') +
      '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (isSel ? '5.5' : '4.2') + '" fill="' + stroke + '" stroke="#ffffff" stroke-width="2" />' +
      (showVal ? '<text x="' + labelX.toFixed(1) + '" y="' + (p.y - 11).toFixed(1) + '" text-anchor="' + anchor + '" font-size="' + (isSel ? '10.5' : '9.5') + '" font-weight="800" fill="' + (isSel ? stroke : 'currentColor') + '">' + p.val.toLocaleString() + unit + '</text>' : '') +
      (showX ? '<text x="' + p.x.toFixed(1) + '" y="' + (h - 10) + '" text-anchor="middle" font-size="9.5" font-weight="' + (isSel ? '800' : '600') + '" fill="' + (isSel ? stroke : '#94a3b8') + '">' + p.label + '</text>' : '') +
      '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="20" fill="transparent" />' +
    '</g>';
  }).join('');

  chartBox.innerHTML =
    '<svg viewBox="0 0 ' + w + ' ' + h + '" style="width:100%;height:auto;display:block;overflow:visible;">' +
      '<defs>' +
        '<linearGradient id="' + gradId + '" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="' + stroke + '" stop-opacity="0.28" />' +
          '<stop offset="100%" stop-color="' + stroke + '" stop-opacity="0.02" />' +
        '</linearGradient>' +
      '</defs>' +
      gridSvg + areaSvg + lineSvg + pointsSvg +
    '</svg>' +
    (pts.length === 1 ? '<div class="chart-single-note">💡 2일 이상 기록이 쌓이면 성장 추세선이 연결됩니다.</div>' : '<div class="chart-single-note">👆 그래프의 점을 누르면 해당 날짜의 상세 기록을 볼 수 있어요.</div>');

  var curRec = records[selIdx];
  if (!curRec) {
    inspectorEl.classList.add('hidden');
    return;
  }

  var curVal = values[selIdx];
  var deltaStr = '<span class="delta-same">첫 기록</span>';
  if (selIdx > 0) {
    var diff = Math.round((curVal - values[selIdx - 1]) * 10) / 10;
    if (diff > 0) deltaStr = '<span class="delta-up">▲ 직전 대비 +' + diff.toLocaleString() + unit + '</span>';
    else if (diff < 0) deltaStr = '<span class="delta-down">▼ 직전 대비 ' + diff.toLocaleString() + unit + '</span>';
    else deltaStr = '<span class="delta-same">직전과 동일</span>';
  }

  var detailBody = '';
  if (isCardio) {
    detailBody = '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
      '<span style="font-size:12.5px;color:var(--muted);font-weight:700;">세부 내용</span>' +
      '<span class="log-pill-cardio">🏃 ' + esc(formatCardioSummary(curRec.intensity, curRec.minutes)) + '</span></div>';
  } else {
    var setChips = curRec.sets.map(function(s, idx) {
      return '<span class="log-set-chip">' + (idx + 1) + '세트 ' + s.weight + 'kg×' + s.reps + '</span>';
    }).join('');
    detailBody = '<div class="log-set-chips" style="margin-top:0;">' + setChips + '</div>';
  }

  var memoBlock = curRec.memo
    ? '<div class="log-ex-memo" style="margin-top:0;"><span>📝</span><span>' + esc(curRec.memo) + '</span></div>'
    : '';

  var reviewFooter = (curRec.rating > 0 || curRec.review)
    ? '<div style="border-top:1px solid var(--border);padding-top:8px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px;">' +
        (curRec.rating > 0 ? '<span>' + getRatingEmoji(curRec.ratingIcon).repeat(Math.min(5, curRec.rating)) + '</span>' : '') +
        (curRec.review ? '<span style="color:var(--muted);word-break:keep-all;">"' + esc(curRec.review) + '"</span>' : '') +
      '</div>'
    : '';

  inspectorEl.className = 'inspector-box' + (isCardio ? ' cardio' : '');
  inspectorEl.innerHTML =
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
      '<strong style="font-size:13px;color:var(--text-strong);">📅 ' + esc(formatDateKorean(curRec.date)) + '</strong>' +
      '<span style="font-size:12px;">' + deltaStr + '</span>' +
    '</div>' +
    '<div style="display:flex;align-items:baseline;gap:8px;">' +
      '<span style="font-size:12px;font-weight:700;color:var(--muted);">' + getMetricLabel(isCardio, metric) + '</span>' +
      '<strong style="font-size:20px;font-weight:900;color:' + stroke + ';">' + curVal.toLocaleString() + unit + '</strong>' +
    '</div>' +
    detailBody +
    memoBlock +
    reviewFooter;
}

// ---------------------------------------------------------
// 13. APP INITIALIZATION & SAFE PWA SERVICE WORKER
// ---------------------------------------------------------
async function initApp() {
  initTheme();

  var savedView = safeGet(STORAGE_KEYS.MACHINE_VIEW, false);
  if (savedView === 'grid2' || savedView === 'large1' || savedView === 'list') {
    state.machineViewMode = savedView;
  }

  var savedCompact = safeGet(STORAGE_KEYS.MY_ROUTINE_COMPACT, false);
  state.myRoutineCompact = savedCompact === '0' ? false : true;

  state.restTimerPrefMinimized = safeGet(STORAGE_KEYS.REST_TIMER_MINIMIZED, false) === '1';

  var savedId = safeGet(STORAGE_KEYS.SAVED_ID, false);
  if (savedId) {
    var idEl = document.getElementById('login-id');
    var chkEl = document.getElementById('chk-save-id');
    if (idEl) idEl.value = savedId;
    if (chkEl) chkEl.checked = true;
  }

  document.addEventListener('visibilitychange', function() {
    if (document.visibilityState === 'hidden') {
      if (state.activeWorkout && typeof saveActiveWorkoutState === 'function') {
        saveActiveWorkoutState();
      }
    } else if (document.visibilityState === 'visible' && state.memberId) {
      if (typeof syncActiveTimersFromClock === 'function') {
        syncActiveTimersFromClock();
      }
      checkApprovalAndSync(true);
    }
  });

  window.addEventListener('pagehide', function() {
    if (state.activeWorkout && typeof saveActiveWorkoutState === 'function') {
      saveActiveWorkoutState();
    }
  });

  window.addEventListener('beforeunload', function() {
    if (state.activeWorkout && typeof saveActiveWorkoutState === 'function') {
      saveActiveWorkoutState();
    }
  });

  var savedMemberId = safeGet(STORAGE_KEYS.MEMBER_ID, false) || safeGet(STORAGE_KEYS.MEMBER_ID, true);
  var savedCredKey = safeGet(STORAGE_KEYS.CRED_KEY, false) || safeGet(STORAGE_KEYS.CRED_KEY, true);

  if (savedMemberId && savedCredKey) {
    state.memberId = savedMemberId;
    state.credKey = savedCredKey;
    try {
      await loadAllDataAndEnter();
      return;
    } catch (err) {
      console.error(err);
      showLoginScreen();
      showToast('자동 로그인에 실패했습니다. 다시 로그인해주세요.', 'warn');
    }
  }
}

window.addEventListener('DOMContentLoaded', initApp);

window.addEventListener('load', function() {
  try {
    if (
      'serviceWorker' in navigator &&
      location.protocol.indexOf('http') === 0 &&
      location.hostname.indexOf('googleusercontent') === -1
    ) {
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
        .then(function(reg) {
          if (reg && reg.update) reg.update().catch(function() {});
        })
        .catch(function() {});
    }
  } catch (e) {}
});
