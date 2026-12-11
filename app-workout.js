'use strict';

// ---------------------------------------------------------
// 9. TAB 2: WORKOUT RUNNER, ROUTINES, REORDER & TIMERS
// ---------------------------------------------------------
function renderWorkoutTab() {
  var hasActive = Boolean(state.activeWorkout);
  document.getElementById('workout-step-select').classList.toggle('hidden', hasActive);
  document.getElementById('workout-step-active').classList.toggle('hidden', !hasActive);
  if (hasActive) renderActiveWorkout();
  else setWorkoutSubTab(state.workoutSubTab);
}

function setWorkoutSubTab(sub) {
  state.workoutSubTab = sub;
  document.querySelectorAll('.seg-btn').forEach(function(btn) {
    btn.classList.toggle('active', btn.dataset.wsub === sub);
  });
  document.getElementById('wsub-custom').classList.toggle('hidden', sub !== 'custom');
  document.getElementById('wsub-routines').classList.toggle('hidden', sub !== 'routines');
  document.getElementById('wsub-pick').classList.toggle('hidden', sub !== 'pick');

  if (sub === 'custom') renderCustomRoutine();
  if (sub === 'routines') renderCommonRoutines();
  if (sub === 'pick') renderPickExercises();
}

function openCustomRoutineGuide(idx) {
  var items = toArray(state.profile && state.profile.customRoutine && state.profile.customRoutine.items);
  var it = items[idx];
  if (!it) return;
  var mach = findMachineForExercise(it);
  if (mach) openMachineModal(mach.id);
  else openMachineModalForExercise(it);
}

function openRoutinePreviewGuide(idx) {
  var rp = state.routinePreview;
  if (!rp || !rp.items[idx]) return;
  var it = rp.items[idx];
  var mach = findMachineForExercise(it);
  if (mach) openMachineModal(mach.id);
  else openMachineModalForExercise(it);
}

function renderCustomRoutine() {
  var cr = state.profile && state.profile.customRoutine;
  var items = toArray(cr && cr.items);
  var myRoutines = getMyRoutinesArray();
  var box = document.getElementById('wsub-custom');

  // Top header bar with right-top '+' button to add personal workout routine
  var topBarHtml = '<div class="my-workout-topbar">' +
    '<div class="my-workout-top-title">' +
      '<strong>나만의 운동</strong>' +
      '<span>트레이너 맞춤 운동 &amp; 내가 저장한 루틴</span>' +
    '</div>' +
    '<button type="button" class="btn-my-routine-add" onclick="openMyRoutineBuilder()">+ 추가</button>' +
  '</div>';

  // Existing Trainer Custom Routine block (preserved)
  var trainerHtml = '';
  if (!cr || (!cr.comment && !items.length)) {
    trainerHtml = '<div class="empty-box" style="padding:18px 14px;"><div style="font-size:22px;margin-bottom:4px;">📋</div><div style="font-weight:800;color:var(--text);">등록된 트레이너 맞춤 운동이 아직 없습니다</div><div style="font-size:12px;margin-top:3px;">아래에 나만의 운동 루틴을 직접 등록해 보세요!</div></div>';
  } else {
    var itemsHtml = items.map(function(it, idx) {
      var isCardio = isCardioExercise(it);
      var partName = resolveExercisePart(it);
      var ps = getPartStyle(partName);
      return '<div class="log-ex-row" style="display:flex;justify-content:space-between;align-items:center;gap:8px;cursor:pointer;" onclick="openCustomRoutineGuide(' + idx + ')">' +
        '<div style="display:flex;align-items:center;gap:6px;min-width:0;flex-wrap:wrap;"><span class="badge ' + ps.badge + '">' + esc(partName) + '</span> <strong>' + esc(it.name) + '</strong><span style="font-size:11px;color:var(--primary);font-weight:700;">📖</span></div>' +
        '<span style="font-size:12px;color:var(--muted);flex-shrink:0;">' + (isCardio ? esc(formatCardioSummary(it.intensity, getCardioMinutes(it) || 20)) : ((parseNum(it.sets) || 3) + '세트 x ' + (parseNum(it.reps) || 10) + '회')) + '</span></div>';
    }).join('');

    var noticeHtml = cr.comment
      ? '<div class="trainer-custom-notice">' +
          '<div class="trainer-notice-head">' +
            '<span class="trainer-notice-pill">📢 트레이너 코멘트</span>' +
          '</div>' +
          '<div class="trainer-notice-body">' + esc(cr.comment) + '</div>' +
        '</div>'
      : '';

    trainerHtml = noticeHtml +
      '<div class="card" style="display:flex;flex-direction:column;gap:12px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;"><strong style="font-size:15.5px;">🔥 트레이너가 강추하는 맞춤 운동</strong><span class="badge blue">' + items.length + '종목</span></div>' +
        '<div class="log-ex-box">' + (itemsHtml || '<div style="padding:8px 0;font-size:12px;color:var(--muted);">종목 없음</div>') + '</div>' +
        (items.length ? '<button type="button" class="btn-primary" onclick="startCustomRoutineWorkout()">이 루틴으로 운동 시작</button>' : '') +
      '</div>';
  }

  // Personal Saved Routines Section (Private per Account)
  var isCompact = state.myRoutineCompact !== false;
  var myRoutinesCardsHtml = '';
  if (!myRoutines.length) {
    myRoutinesCardsHtml = '<div class="empty-box" style="padding:20px 14px;">' +
      '<div style="font-size:24px;margin-bottom:6px;">⭐</div>' +
      '<div style="font-weight:800;color:var(--text);">저장된 나만의 운동 루틴이 없습니다</div>' +
      '<div style="font-size:12px;margin-top:4px;line-height:1.5;">우측 상단 <strong>[+ 추가]</strong> 버튼이나 <strong>운동 찾기</strong>·<strong>운동 완료</strong> 화면에서 나만의 루틴을 등록할 수 있어요.</div>' +
    '</div>';
  } else {
    myRoutinesCardsHtml = myRoutines.map(function(rt) {
      var rItems = toArray(rt.items);
      var visibleItems = isCompact ? rItems.slice(0, 3) : rItems;
      var hiddenCount = Math.max(0, rItems.length - visibleItems.length);
      var tags = visibleItems.map(function(it) {
        var isTimer = isTimerModeExercise(it);
        var partName = resolveExercisePart(it);
        var ps = getPartStyle(partName);
        var spec = isTimer
          ? ((getCardioMinutes(it) || (isCardioExercise(it) ? 20 : 10)) + '분')
          : ((parseNum(it.sets) || 3) + '세트 x ' + (parseNum(it.reps) || 10) + '회');
        return '<span class="routine-tag ' + ps.key + '">' + esc(it.name) + ' (' + spec + ')</span>';
      }).join(' ');
      if (hiddenCount > 0) {
        tags += ' <span class="routine-tag-more">+' + hiddenCount + '개 더</span>';
      }
      return '<div class="card routine-card-clickable" role="button" tabindex="0" style="display:flex;flex-direction:column;gap:10px;" data-rtid="' + esc(rt.id) + '" onclick="openMyRoutineDetailModal(this.dataset.rtid, false)">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
          '<strong style="font-size:15px;">' + esc(rt.title || '나만의 루틴') + '</strong>' +
          '<div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">' +
            '<span style="font-size:12px;color:var(--muted);font-weight:700;">' + rItems.length + '종목</span>' +
            '<span class="routine-detail-link">자세히 ›</span>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px;">' + tags + '</div>' +
        '<div class="my-routine-card-actions">' +
          '<button type="button" class="btn-soft" style="padding:0 13px;font-size:12.5px;" data-rtid="' + esc(rt.id) + '" onclick="event.stopPropagation();openMyRoutineDetailModal(this.dataset.rtid, true)">✏️ 수정하기</button>' +
          '<button type="button" class="btn-soft" style="color:var(--primary);" data-rtid="' + esc(rt.id) + '" onclick="event.stopPropagation();startMyRoutineById(this.dataset.rtid)">이 루틴으로 시작하기</button>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  var mySectionHtml = '<div class="my-routine-section">' +
    '<div class="my-routine-section-head">' +
      '<div class="my-routine-section-title"><span>⭐ 나만의 운동 루틴</span><span class="my-routine-private-tag">나만 보기</span></div>' +
      '<div class="my-routine-head-right">' +
        '<span class="badge blue">' + myRoutines.length + '개</span>' +
        '<button type="button" class="my-routine-compact-btn ' + (isCompact ? 'active' : '') + '" onclick="toggleMyRoutineCompact()">' + (isCompact ? '✓ 간단하게 보기' : '간단하게 보기') + '</button>' +
      '</div>' +
    '</div>' +
    myRoutinesCardsHtml +
  '</div>';

  box.innerHTML = topBarHtml + trainerHtml + mySectionHtml;
}

function toggleMyRoutineCompact() {
  state.myRoutineCompact = !(state.myRoutineCompact !== false);
  safeSet(STORAGE_KEYS.MY_ROUTINE_COMPACT, state.myRoutineCompact ? '1' : '0', false);
  renderCustomRoutine();
}

// ---------------------------------------------------------
// MY ROUTINE BUILDER (Direct-Select Style) & QUICK SAVE
// ---------------------------------------------------------
function openMyRoutineBuilder() {
  var nextNum = getMyRoutinesArray().length + 1;
  state.myRoutineBuilder = { part: '전체', selectedIds: [] };
  var titleEl = document.getElementById('mrb-title');
  var searchEl = document.getElementById('mrb-search');
  if (titleEl) titleEl.value = '';
  if (titleEl) titleEl.placeholder = '예: 나만의 루틴 ' + nextNum + ' (비워두면 자동 이름)';
  if (searchEl) searchEl.value = '';
  renderMyRoutineBuilder();
  openModal('modal-my-routine-builder');
}

function closeMyRoutineBuilder() {
  closeModal('modal-my-routine-builder');
}

function setMyRoutineBuilderPart(pt) {
  state.myRoutineBuilder.part = pt;
  renderMyRoutineBuilder();
}

function toggleMyRoutineBuilderEx(id) {
  var arr = state.myRoutineBuilder.selectedIds;
  var idx = arr.indexOf(id);
  if (idx >= 0) arr.splice(idx, 1);
  else arr.push(id);
  renderMyRoutineBuilder();
}

function clearMyRoutineBuilderSelection() {
  state.myRoutineBuilder.selectedIds = [];
  renderMyRoutineBuilder();
}

function renderMyRoutineBuilder() {
  var allEx = state.catalog.exercises || [];
  var parts = ['전체'].concat(Array.from(new Set(allEx.map(function(e) { return e.part; }).filter(Boolean))));
  var q = (document.getElementById('mrb-search').value || '').trim().toLowerCase();
  var selectedArr = state.myRoutineBuilder.selectedIds || [];

  document.getElementById('mrb-parts').innerHTML = renderPartFilterChips(parts, state.myRoutineBuilder.part, 'setMyRoutineBuilderPart');

  var filtered = allEx.filter(function(e) {
    var mp = state.myRoutineBuilder.part === '전체' || e.part === state.myRoutineBuilder.part;
    var mq = !q || String(e.name || '').toLowerCase().indexOf(q) !== -1 || String(e.part || '').toLowerCase().indexOf(q) !== -1;
    return mp && mq;
  });

  document.getElementById('mrb-list').innerHTML = filtered.length ? filtered.map(function(e) {
    var checked = selectedArr.indexOf(e.id) !== -1;
    var isCardio = isCardioExercise(e);
    var ps = getPartStyle(e.part);
    return '<button type="button" class="pick-card ' + (checked ? 'checked' : '') + '" style="--accent-color:' + ps.bar + ';" data-exid="' + esc(e.id) + '" onclick="toggleMyRoutineBuilderEx(this.dataset.exid)">' +
      '<span class="pick-check-box">' + (checked ? '✓' : '') + '</span>' +
      '<div class="pick-card-body">' +
        '<div class="pick-card-top">' +
          '<div class="pick-ex-name">' + esc(e.name) + '</div>' +
          '<div class="pick-badges">' +
            '<span class="badge ' + ps.badge + '">' + esc(e.part || '기타') + '</span>' +
            '<span class="badge ' + (isCardio ? 'green' : 'gray') + '">' + (isCardio ? '유산소' : '근력') + '</span>' +
          '</div>' +
        '</div>' +
        (e.memo ? '<div class="pick-memo">' + esc(e.memo) + '</div>' : '') +
      '</div>' +
    '</button>';
  }).join('') : '<div class="empty-box">검색 결과가 없습니다.</div>';

  var count = selectedArr.length;
  var selBar = document.getElementById('mrb-sel-bar');
  var selCount = document.getElementById('mrb-sel-count');
  var saveBtn = document.getElementById('mrb-save-btn');
  if (selBar) selBar.classList.toggle('hidden', count === 0);
  if (selCount) selCount.textContent = count;
  if (saveBtn) {
    saveBtn.disabled = count === 0;
    saveBtn.textContent = count > 0 ? ('선택한 ' + count + '개 운동 저장') : '운동을 1개 이상 선택하세요';
  }
}

async function saveMyRoutineToServer(routineObj) {
  if (!state.memberId) throw new Error('NO_MEMBER');
  await fbPut('/memberProfiles/' + state.memberId + '/myRoutines/' + routineObj.id + '.json', routineObj);
  if (!state.profile.myRoutines || typeof state.profile.myRoutines !== 'object') {
    state.profile.myRoutines = {};
  }
  state.profile.myRoutines[routineObj.id] = routineObj;
  if (state.activeTab === 'workout' && !state.activeWorkout && state.workoutSubTab === 'custom') {
    renderCustomRoutine();
  }
}

async function submitMyRoutineBuilder() {
  var selectedIds = state.myRoutineBuilder.selectedIds || [];
  if (!selectedIds.length) {
    showToast('루틴에 넣을 운동을 1개 이상 선택해 주세요.', 'warn');
    return;
  }
  var allEx = state.catalog.exercises || [];
  var items = [];
  selectedIds.forEach(function(id) {
    var e = allEx.find(function(x) { return x.id === id; });
    if (!e) return;
    items.push(isCardioExercise(e)
      ? { exerciseId: e.id, name: e.name, part: '유산소', isCardio: true, intensity: '', minutes: 30 }
      : { exerciseId: e.id, name: e.name, part: e.part || '기타', isCardio: false, sets: 3, reps: 10 });
  });
  if (!items.length) return;

  var rawTitle = (document.getElementById('mrb-title').value || '').trim();
  var title = rawTitle || ('나만의 루틴 ' + (getMyRoutinesArray().length + 1));
  var nowIso = new Date().toISOString();
  var routineObj = {
    id: generateMyRoutineId(),
    title: title,
    items: items,
    createdAt: nowIso,
    updatedAt: nowIso
  };

  var saveBtn = document.getElementById('mrb-save-btn');
  if (saveBtn) saveBtn.disabled = true;
  try {
    await saveMyRoutineToServer(routineObj);
    closeMyRoutineBuilder();
    renderCustomRoutine();
    showToast('"' + title + '" 루틴이 나만의 운동에 저장되었습니다!', 'success');
  } catch (err) {
    console.error(err);
    showToast('나만의 운동 저장에 실패했습니다. 네트워크·규칙을 확인해주세요.', 'error');
  } finally {
    if (saveBtn) saveBtn.disabled = false;
  }
}

function openSaveMyRoutineModal(source, defaultTitle, items) {
  var cleanItems = toArray(items).map(cloneRoutinePlanItem);
  if (!cleanItems.length) {
    showToast('등록할 운동이 없습니다.', 'warn');
    return;
  }
  state.saveMyRoutineDraft = {
    source: source,
    title: defaultTitle || ('나만의 루틴 ' + (getMyRoutinesArray().length + 1)),
    items: cleanItems
  };

  var titleEl = document.getElementById('smr-title');
  if (titleEl) titleEl.value = state.saveMyRoutineDraft.title;
  document.getElementById('smr-count').textContent = cleanItems.length;
  document.getElementById('smr-preview-list').innerHTML = cleanItems.map(function(it) {
    var isTimer = isTimerModeExercise(it);
    var partName = resolveExercisePart(it);
    var ps = getPartStyle(partName);
    var spec = isTimer
      ? formatCardioSummary(it.intensity, getCardioMinutes(it) || (isCardioExercise(it) ? 20 : 10))
      : ((parseNum(it.sets) || 3) + '세트 × ' + (parseNum(it.reps) || 10) + '회');
    return '<div class="smr-preview-item">' +
      '<div style="display:flex;align-items:center;gap:6px;min-width:0;">' +
        '<span class="badge xs ' + ps.badge + '">' + esc(partName) + '</span>' +
        '<strong style="font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(it.name) + '</strong>' +
      '</div>' +
      '<span style="font-size:11.5px;color:var(--muted);flex-shrink:0;">' + esc(spec) + '</span>' +
    '</div>';
  }).join('');

  openModal('modal-save-my-routine');
  setTimeout(function() { if (titleEl) titleEl.focus(); }, 60);
}

function closeSaveMyRoutineModal() {
  closeModal('modal-save-my-routine');
}

async function confirmSaveMyRoutineModal() {
  var draft = state.saveMyRoutineDraft;
  if (!draft || !draft.items || !draft.items.length) return;

  var rawTitle = (document.getElementById('smr-title').value || '').trim();
  var title = rawTitle || ('나만의 루틴 ' + (getMyRoutinesArray().length + 1));
  var nowIso = new Date().toISOString();
  var routineObj = {
    id: generateMyRoutineId(),
    title: title,
    items: draft.items.map(cloneRoutinePlanItem),
    createdAt: nowIso,
    updatedAt: nowIso
  };

  var btn = document.getElementById('smr-submit-btn');
  if (btn) btn.disabled = true;
  try {
    await saveMyRoutineToServer(routineObj);
    closeSaveMyRoutineModal();
    if (draft.source === 'machines') {
      cancelMachineSelectMode();
    } else if (draft.source === 'finish') {
      state.finishRoutineSaved = true;
      var fBtn = document.getElementById('finish-save-routine-btn');
      if (fBtn) {
        fBtn.classList.add('saved');
        fBtn.innerHTML = '✓ 나만의 운동<br/>등록 완료';
      }
    }
    showToast('⭐ "' + title + '"이(가) 나만의 운동에 저장되었습니다!', 'success');
  } catch (err) {
    console.error(err);
    showToast('나만의 운동 저장에 실패했습니다. 네트워크·규칙을 확인해주세요.', 'error');
  } finally {
    if (btn) btn.disabled = false;
  }
}

function openSaveActiveWorkoutAsRoutine() {
  var aw = state.activeWorkout;
  if (!aw || !aw.exercises || !aw.exercises.length) {
    showToast('등록할 운동 종목이 없습니다.', 'warn');
    return;
  }
  var items = aw.exercises.map(function(ex) {
    if (isTimerModeExercise(ex)) {
      var isTrueCardio = isCardioExercise(ex);
      var itemObj = {
        exerciseId: ex.exerciseId || '',
        name: ex.name,
        part: isTrueCardio ? '유산소' : (ex.origPart || resolveExercisePart(ex)),
        isCardio: isTrueCardio,
        intensity: String(ex.intensity || '').trim(),
        minutes: getCardioMinutes(ex) || (isTrueCardio ? 20 : 10)
      };
      if (!isTrueCardio) itemObj.useTimer = true;
      return itemObj;
    }
    var checked = toArray(ex.sets).filter(function(s) { return s.done; });
    var list = checked.length ? checked : toArray(ex.sets);
    var setCount = Math.max(1, list.length || 3);
    var firstReps = list.length ? Math.max(1, parseNum(list[0].reps) || 10) : 10;
    return {
      exerciseId: ex.exerciseId || '',
      name: ex.name,
      part: ex.origPart || resolveExercisePart(ex),
      isCardio: false,
      sets: setCount,
      reps: firstReps
    };
  });

  var d = new Date();
  var mmdd = (d.getMonth() + 1) + '/' + d.getDate();
  var baseTitle = (aw.title && aw.title !== '직접 선택한 오늘의 운동' && aw.title !== '운동 찾기에서 선택한 운동')
    ? aw.title
    : ('나의 운동 (' + mmdd + ')');
  openSaveMyRoutineModal('finish', baseTitle, items);
}

function startMyRoutineById(routineId) {
  var rt = getMyRoutinesArray().find(function(r) { return r.id === routineId; });
  if (!rt) return;
  startWorkoutFromItems(rt.title || '나만의 루틴', toArray(rt.items));
}

function startCustomRoutineWorkout() {
  var items = toArray(state.profile && state.profile.customRoutine && state.profile.customRoutine.items);
  if (!items.length) return;
  startWorkoutFromItems('트레이너가 강추하는 맞춤 운동', items);
}

function renderCommonRoutines() {
  var list = state.catalog.routines || [];
  var box = document.getElementById('wsub-routines');
  if (!list.length) {
    box.innerHTML = '<div class="empty-box">등록된 추천 메뉴판이 없습니다.</div>';
    return;
  }
  box.innerHTML = list.map(function(rt, idx) {
    var items = toArray(rt.items);
    var tags = items.map(function(it) {
      var isCardio = isCardioExercise(it);
      var partName = resolveExercisePart(it);
      var ps = getPartStyle(partName);
      var spec = isCardio
        ? ((getCardioMinutes(it) || 20) + '분')
        : ((parseNum(it.sets) || 3) + '세트 x ' + (parseNum(it.reps) || 10) + '회');
      return '<span class="routine-tag ' + ps.key + '">' + esc(it.name) + ' (' + spec + ')</span>';
    }).join(' ');
    return '<div class="card routine-card-clickable" role="button" tabindex="0" style="display:flex;flex-direction:column;gap:10px;" onclick="openRoutineDetailModal(' + idx + ')">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
        '<strong style="font-size:15px;">' + esc(rt.title || '추천 루틴') + '</strong>' +
        '<div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">' +
          '<span style="font-size:12px;color:var(--muted);font-weight:700;">' + items.length + '종목</span>' +
          '<span class="routine-detail-link">자세히 ›</span>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:6px;">' + tags + '</div>' +
      '<button type="button" class="btn-soft" style="color:var(--primary);" onclick="event.stopPropagation();startCommonRoutine(' + idx + ')">이 루틴으로 시작하기</button></div>';
  }).join('');
}

function startCommonRoutine(idx) {
  var rt = state.catalog.routines[idx];
  if (!rt) return;
  startWorkoutFromItems(rt.title || '추천 루틴', toArray(rt.items));
}

function cloneRoutinePlanItem(it) {
  var isCardio = isCardioExercise(it);
  var useTimer = isTimerModeExercise(it);
  var partName = isCardio ? '유산소' : resolveExercisePart(it);
  if (isCardio) {
    return {
      exerciseId: it.exerciseId || it.id || '',
      name: it.name || '유산소',
      part: '유산소',
      isCardio: true,
      intensity: String(it.intensity || ''),
      minutes: getCardioMinutes(it) || 20
    };
  }
  if (useTimer) {
    return {
      exerciseId: it.exerciseId || it.id || '',
      name: it.name || '운동',
      part: partName,
      isCardio: false,
      useTimer: true,
      intensity: String(it.intensity || ''),
      minutes: getCardioMinutes(it) || 10,
      sets: Math.max(1, parseNum(it.sets) || 3),
      reps: Math.max(1, parseNum(it.reps) || 10)
    };
  }
  return {
    exerciseId: it.exerciseId || it.id || '',
    name: it.name || '운동',
    part: partName,
    isCardio: false,
    sets: Math.max(1, parseNum(it.sets) || 3),
    reps: Math.max(1, parseNum(it.reps) || 10)
  };
}

function openRoutineDetailModal(idx) {
  var rt = (state.catalog.routines || [])[idx];
  if (!rt) return;
  var orig = toArray(rt.items).map(cloneRoutinePlanItem);
  state.routinePreview = {
    source: 'common',
    routineIdx: idx,
    myRoutineId: null,
    editMode: false,
    title: rt.title || '추천 루틴',
    originalTitle: rt.title || '추천 루틴',
    originalItems: orig.map(cloneRoutinePlanItem),
    items: orig
  };
  renderRoutineDetailModal();
  openModal('modal-routine-detail');
}

function openMyRoutineDetailModal(routineId, startInEditMode) {
  var rt = getMyRoutinesArray().find(function(r) { return r.id === routineId; });
  if (!rt) return;
  var orig = toArray(rt.items).map(cloneRoutinePlanItem);
  state.routinePreview = {
    source: 'my',
    routineIdx: -1,
    myRoutineId: rt.id,
    editMode: Boolean(startInEditMode),
    title: rt.title || '나만의 루틴',
    originalTitle: rt.title || '나만의 루틴',
    originalItems: orig.map(cloneRoutinePlanItem),
    items: orig
  };
  renderRoutineDetailModal();
  openModal('modal-routine-detail');
}

function closeRoutineDetailModal() {
  closeModal('modal-routine-detail');
}

function toggleRoutinePreviewEditMode() {
  if (!state.routinePreview || state.routinePreview.source !== 'my') return;
  state.routinePreview.editMode = !state.routinePreview.editMode;
  renderRoutineDetailModal();
}

function syncRoutinePreviewModifiedUI() {
  var rp = state.routinePreview;
  if (!rp) return;
  var isMy = rp.source === 'my';
  var modified = isRoutinePreviewModified();
  var resetBtn = document.getElementById('rd-reset-btn');
  var saveBtn = document.getElementById('rd-save-btn');
  if (resetBtn) resetBtn.classList.toggle('hidden', !modified);
  if (saveBtn) saveBtn.classList.toggle('hidden', !(isMy && modified));
}

function onRoutinePreviewTitleInput(val) {
  if (!state.routinePreview) return;
  state.routinePreview.title = val;
  document.getElementById('rd-title').textContent = (val || '').trim() || '나만의 루틴';
  syncRoutinePreviewModifiedUI();
}

function updateRoutinePreviewItemField(idx, field, val) {
  var rp = state.routinePreview;
  var it = rp && rp.items && rp.items[idx];
  if (!it) return;
  if (field === 'intensity') {
    it.intensity = String(val || '');
  } else {
    var num = Math.max(1, Math.round(parseNum(val)) || 1);
    it[field] = num;
  }
  var specEl = document.getElementById('rd-spec-pill-' + idx);
  if (specEl) {
    specEl.textContent = isTimerModeExercise(it)
      ? formatCardioSummary(it.intensity, getCardioMinutes(it) || (isCardioExercise(it) ? 20 : 10))
      : ((parseNum(it.sets) || 3) + '세트 x ' + (parseNum(it.reps) || 10) + '회');
  }
  syncRoutinePreviewModifiedUI();
}

function adjustRoutinePreviewItemNum(idx, field, delta) {
  var rp = state.routinePreview;
  var it = rp && rp.items && rp.items[idx];
  if (!it) return;
  var cur = parseNum(it[field]) || (field === 'sets' ? 3 : (field === 'reps' ? 10 : 10));
  var next = Math.max(1, cur + delta);
  it[field] = next;
  renderRoutineDetailModal();
}

function toggleRoutinePreviewItemMode(idx) {
  var rp = state.routinePreview;
  var it = rp && rp.items && rp.items[idx];
  if (!it || !isOtherPartExercise(it)) return;
  it.useTimer = !it.useTimer;
  if (it.useTimer) {
    if (!it.minutes || it.minutes <= 0) it.minutes = 10;
    if (it.intensity == null) it.intensity = '';
  } else {
    if (!it.sets || it.sets <= 0) it.sets = 3;
    if (!it.reps || it.reps <= 0) it.reps = 10;
  }
  renderRoutineDetailModal();
}

function isRoutinePreviewModified() {
  var rp = state.routinePreview;
  if (!rp) return false;
  if (rp.source === 'my' && String(rp.title || '').trim() !== String(rp.originalTitle || '').trim()) return true;
  if (rp.items.length !== rp.originalItems.length) return true;
  for (var i = 0; i < rp.items.length; i++) {
    var a = rp.items[i], b = rp.originalItems[i];
    if (a.name !== b.name || a.exerciseId !== b.exerciseId) return true;
    if (Boolean(a.isCardio) !== Boolean(b.isCardio) || Boolean(a.useTimer) !== Boolean(b.useTimer)) return true;
    if (isTimerModeExercise(a)) {
      if (parseNum(a.minutes) !== parseNum(b.minutes) || String(a.intensity || '').trim() !== String(b.intensity || '').trim()) return true;
    } else {
      if (parseNum(a.sets) !== parseNum(b.sets) || parseNum(a.reps) !== parseNum(b.reps)) return true;
    }
  }
  return false;
}

function resetRoutinePreview() {
  var rp = state.routinePreview;
  if (!rp) return;
  rp.title = rp.originalTitle || rp.title;
  rp.items = rp.originalItems.map(cloneRoutinePlanItem);
  renderRoutineDetailModal();
  showToast('원래 루틴 구성으로 되돌렸습니다.');
}

function removeRoutinePreviewItem(idx) {
  var rp = state.routinePreview;
  if (!rp || idx < 0 || idx >= rp.items.length) return;
  var removed = rp.items.splice(idx, 1)[0];
  renderRoutineDetailModal();
  if (removed) showToast(removed.name + ' 항목을 제외했습니다.');
}

async function saveMyRoutinePreviewChanges() {
  var rp = state.routinePreview;
  if (!rp || rp.source !== 'my' || !rp.myRoutineId) return;
  if (!rp.items.length) {
    showToast('최소 1개 이상의 운동을 남겨주세요.', 'warn');
    return;
  }
  var cleanTitle = String(rp.title || '').trim() || '나만의 루틴';
  var existing = (state.profile && state.profile.myRoutines) ? state.profile.myRoutines[rp.myRoutineId] : null;
  var payload = {
    id: rp.myRoutineId,
    title: cleanTitle,
    items: rp.items.map(cloneRoutinePlanItem),
    createdAt: (existing && existing.createdAt) ? existing.createdAt : new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  try {
    await saveMyRoutineToServer(payload);
    rp.title = cleanTitle;
    rp.originalTitle = cleanTitle;
    rp.originalItems = rp.items.map(cloneRoutinePlanItem);
    rp.editMode = false;
    renderRoutineDetailModal();
    renderCustomRoutine();
    showToast('나만의 운동 루틴 변경사항이 저장되었습니다.', 'success');
  } catch (err) {
    console.error(err);
    showToast('루틴 저장에 실패했습니다. 네트워크·규칙을 확인해주세요.', 'error');
  }
}

async function deleteMyRoutineFromPreview() {
  var rp = state.routinePreview;
  if (!rp || rp.source !== 'my' || !rp.myRoutineId) return;
  var ok = await showConfirm('나만의 운동 삭제', '"' + (rp.originalTitle || rp.title || '나만의 루틴') + '" 루틴을 삭제할까요?');
  if (!ok) return;
  try {
    await fbDelete('/memberProfiles/' + state.memberId + '/myRoutines/' + rp.myRoutineId + '.json');
    if (state.profile && state.profile.myRoutines) {
      delete state.profile.myRoutines[rp.myRoutineId];
    }
    closeRoutineDetailModal();
    renderCustomRoutine();
    showToast('나만의 운동 루틴이 삭제되었습니다.', 'success');
  } catch (err) {
    console.error(err);
    showToast('루틴 삭제에 실패했습니다. 네트워크를 확인해주세요.', 'error');
  }
}

function renderRoutineDetailModal() {
  var rp = state.routinePreview;
  if (!rp) return;

  var isMy = rp.source === 'my';
  var isEdit = isMy && Boolean(rp.editMode);
  var modified = isRoutinePreviewModified();

  var badgeEl = document.getElementById('rd-source-badge');
  if (badgeEl) {
    badgeEl.className = isMy ? 'badge amber' : 'badge blue';
    badgeEl.textContent = isMy ? '⭐ 나만의 운동 루틴' : '추천 루틴 상세';
  }
  document.getElementById('rd-title').textContent = (rp.title || '').trim() || (isMy ? '나만의 루틴' : '추천 루틴');
  document.getElementById('rd-count-badge').textContent = rp.items.length + '종목';
  document.getElementById('rd-reset-btn').classList.toggle('hidden', !modified);

  var editToggleBtn = document.getElementById('rd-edit-toggle-btn');
  if (editToggleBtn) {
    editToggleBtn.classList.toggle('hidden', !isMy);
    editToggleBtn.classList.toggle('rd-edit-toggle-active', isEdit);
    editToggleBtn.textContent = isEdit ? '✓ 수정 닫기' : '✏️ 수정하기';
  }

  var titleWrap = document.getElementById('rd-title-edit-wrap');
  var titleInp = document.getElementById('rd-title-input');
  if (titleWrap) titleWrap.classList.toggle('hidden', !isMy);
  if (titleInp && isMy) titleInp.value = rp.title || '';

  var delBtn = document.getElementById('rd-delete-btn');
  var saveBtn = document.getElementById('rd-save-btn');
  var closeBtn = document.getElementById('rd-close-btn');
  if (delBtn) delBtn.classList.toggle('hidden', !isMy);
  if (saveBtn) saveBtn.classList.toggle('hidden', !(isMy && modified));
  if (closeBtn) closeBtn.classList.toggle('hidden', isMy);

  var startBtn = document.getElementById('rd-start-btn');
  startBtn.disabled = rp.items.length === 0;
  startBtn.textContent = rp.items.length
    ? ('이 구성으로 운동 시작 (' + rp.items.length + '개)')
    : '운동을 1개 이상 추가하세요';

  var listEl = document.getElementById('rd-items-list');
  if (!rp.items.length) {
    listEl.innerHTML = '<div class="empty-box" style="padding:20px;">포함된 운동이 없습니다.<br/>오른쪽 위 <strong>[+ 운동 추가]</strong> 버튼으로 운동을 추가해 보세요.</div>';
    return;
  }

  listEl.innerHTML = rp.items.map(function(it, idx) {
    var isCardio = isCardioExercise(it);
    var isTimer = isTimerModeExercise(it);
    var isOther = isOtherPartExercise(it);
    var partName = resolveExercisePart(it);
    var ps = getPartStyle(partName);
    var mach = findMachineForExercise(it);
    var exMeta = findCatalogExerciseMeta(it);
    var media = mach ? parseMachineMedia(mach) : null;
    var thumbSrc = (media && media.thumb) ? media.thumb : (exMeta && exMeta.image ? String(exMeta.image).trim() : '');
    var descText = (mach && mach.desc) ? String(mach.desc).trim() : (exMeta && exMeta.memo ? String(exMeta.memo).trim() : '');

    var specStr = isTimer
      ? formatCardioSummary(it.intensity, getCardioMinutes(it) || (isCardio ? 20 : 10))
      : ((parseNum(it.sets) || 3) + '세트 x ' + (parseNum(it.reps) || 10) + '회');

    var thumbHtml = thumbSrc
      ? '<img src="' + esc(thumbSrc) + '" alt="' + esc(it.name) + '" loading="lazy" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'flex\';" /><span style="display:none;font-size:24px;">' + (isCardio ? '🏃' : (isTimer ? '⏱' : '🏋️')) + '</span>'
      : '<span style="font-size:24px;">' + (isCardio ? '🏃' : (isTimer ? '⏱' : '🏋️')) + '</span>';

    var mediaPills = '';
    if (media) {
      if (media.imgSrc) mediaPills += '<span class="badge xs gray">이미지</span>';
      if (media.ytSrc) mediaPills += '<span class="badge xs red">영상</span>';
      if (media.gifSrc) mediaPills += '<span class="badge xs green">GIF</span>';
    }

    var specEditorHtml = '';
    if (isEdit) {
      var modeSwitchRow = isOther
        ? '<div style="display:flex;justify-content:flex-end;">' +
            '<button type="button" class="ex-mode-btn ' + (isTimer ? 'is-timer' : '') + '" onclick="toggleRoutinePreviewItemMode(' + idx + ')">' + (isTimer ? '🏋️ 세트로 변경' : '⏱ 타이머로 변경') + '</button>' +
          '</div>'
        : '';

      if (isTimer) {
        specEditorHtml = '<div class="rd-spec-editor">' + modeSwitchRow +
          '<div class="rd-spec-grid">' +
            '<div class="rd-stepper-group"><span class="field-label" style="margin:0;">강도</span>' +
              '<input class="input-box" style="height:34px;font-size:12.5px;padding:0 10px;border-radius:9px;" type="text" placeholder="예: 레벨5" value="' + esc(it.intensity || '') + '" oninput="updateRoutinePreviewItemField(' + idx + ',\'intensity\',this.value)" />' +
            '</div>' +
            '<div class="rd-stepper-group"><span class="field-label" style="margin:0;">목표 시간 (분)</span>' +
              '<div class="rd-stepper-row">' +
                '<button type="button" class="rd-step-btn" onclick="adjustRoutinePreviewItemNum(' + idx + ',\'minutes\',-5)">-5</button>' +
                '<input class="input-box" type="number" min="1" value="' + (getCardioMinutes(it) || (isCardio ? 20 : 10)) + '" oninput="updateRoutinePreviewItemField(' + idx + ',\'minutes\',this.value)" />' +
                '<button type="button" class="rd-step-btn" onclick="adjustRoutinePreviewItemNum(' + idx + ',\'minutes\',5)">+5</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';
      } else {
        specEditorHtml = '<div class="rd-spec-editor">' + modeSwitchRow +
          '<div class="rd-spec-grid">' +
            '<div class="rd-stepper-group"><span class="field-label" style="margin:0;">세트 수</span>' +
              '<div class="rd-stepper-row">' +
                '<button type="button" class="rd-step-btn" onclick="adjustRoutinePreviewItemNum(' + idx + ',\'sets\',-1)">-</button>' +
                '<input class="input-box" type="number" min="1" value="' + (parseNum(it.sets) || 3) + '" oninput="updateRoutinePreviewItemField(' + idx + ',\'sets\',this.value)" />' +
                '<button type="button" class="rd-step-btn" onclick="adjustRoutinePreviewItemNum(' + idx + ',\'sets\',1)">+</button>' +
              '</div>' +
            '</div>' +
            '<div class="rd-stepper-group"><span class="field-label" style="margin:0;">목표 횟수</span>' +
              '<div class="rd-stepper-row">' +
                '<button type="button" class="rd-step-btn" onclick="adjustRoutinePreviewItemNum(' + idx + ',\'reps\',-1)">-</button>' +
                '<input class="input-box" type="number" min="1" value="' + (parseNum(it.reps) || 10) + '" oninput="updateRoutinePreviewItemField(' + idx + ',\'reps\',this.value)" />' +
                '<button type="button" class="rd-step-btn" onclick="adjustRoutinePreviewItemNum(' + idx + ',\'reps\',1)">+</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';
      }
    }

    return '<div class="rd-item-card ' + ps.key + '">' +
      '<div class="rd-item-main" style="cursor:pointer;" onclick="openRoutinePreviewGuide(' + idx + ')">' +
        '<div class="rd-thumb">' + thumbHtml + '</div>' +
        '<div class="rd-item-info">' +
          '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
            '<span class="badge xs ' + ps.badge + '">' + esc(partName) + '</span>' +
            '<span id="rd-spec-pill-' + idx + '" class="log-pill-part ' + ps.key + '" style="padding:2px 8px;font-size:11px;">' + esc(specStr) + '</span>' +
          '</div>' +
          '<div style="font-size:15px;font-weight:800;color:var(--text-strong);letter-spacing:-0.01em;word-break:keep-all;">' + esc(it.name) + '</div>' +
          (descText ? '<p class="rd-item-desc">' + esc(descText) + '</p>' : '<p class="rd-item-desc" style="opacity:0.7;">운동 찾기 가이드 설명이 아직 등록되지 않았습니다.</p>') +
          (mediaPills ? '<div class="guide-media-pills" style="margin-top:2px;">' + mediaPills + '</div>' : '') +
        '</div>' +
      '</div>' +
      specEditorHtml +
      '<div class="rd-item-actions">' +
        '<button type="button" class="rd-guide-btn" onclick="openRoutinePreviewGuide(' + idx + ')">📖 기구·운동 가이드 보기</button>' +
        '<button type="button" class="rd-remove-btn" onclick="removeRoutinePreviewItem(' + idx + ')">✕ 제외</button>' +
      '</div>' +
    '</div>';
  }).join('');
}

function startRoutineFromPreview() {
  var rp = state.routinePreview;
  if (!rp || !rp.items.length) {
    showToast('시작할 운동을 1개 이상 추가해 주세요.', 'warn');
    return;
  }
  var title = rp.title || '추천 루틴';
  var items = rp.items.map(cloneRoutinePlanItem);
  closeRoutineDetailModal();
  startWorkoutFromItems(title, items);
}

function renderPickExercises() {
  var allEx = state.catalog.exercises || [];
  var parts = ['전체'].concat(Array.from(new Set(allEx.map(function(e) { return e.part; }).filter(Boolean))));
  var q = (document.getElementById('pick-search').value || '').trim().toLowerCase();

  document.getElementById('pick-parts').innerHTML = renderPartFilterChips(parts, state.pickPart, 'setPickPart');

  var filtered = allEx.filter(function(e) {
    var mp = state.pickPart === '전체' || e.part === state.pickPart;
    var mq = !q || String(e.name || '').toLowerCase().indexOf(q) !== -1 || String(e.part || '').toLowerCase().indexOf(q) !== -1;
    return mp && mq;
  });

  document.getElementById('pick-list').innerHTML = filtered.length ? filtered.map(function(e) {
    var checked = state.pickedIds.has(e.id);
    var isCardio = e.part === '유산소';
    var ps = getPartStyle(e.part);
    return '<button type="button" class="pick-card ' + (checked ? 'checked' : '') + '" style="--accent-color:' + ps.bar + ';" data-exid="' + esc(e.id) + '" onclick="togglePickExercise(this.dataset.exid)">' +
      '<span class="pick-check-box">' + (checked ? '✓' : '') + '</span>' +
      '<div class="pick-card-body">' +
        '<div class="pick-card-top">' +
          '<div class="pick-ex-name">' + esc(e.name) + '</div>' +
          '<div class="pick-badges">' +
            '<span class="badge ' + ps.badge + '">' + esc(e.part || '기타') + '</span>' +
            '<span class="badge ' + (isCardio ? 'green' : 'gray') + '">' + (isCardio ? '유산소' : '근력') + '</span>' +
          '</div>' +
        '</div>' +
        (e.memo ? '<div class="pick-memo">' + esc(e.memo) + '</div>' : '') +
      '</div>' +
    '</button>';
  }).join('') : '<div class="empty-box">검색 결과가 없습니다.</div>';

  var count = state.pickedIds.size;
  document.getElementById('pick-count').textContent = count;
  document.getElementById('pick-sticky-bar').classList.toggle('hidden', count === 0);
}

function setPickPart(pt) { state.pickPart = pt; renderPickExercises(); }
function togglePickExercise(id) {
  if (state.pickedIds.has(id)) state.pickedIds.delete(id);
  else state.pickedIds.add(id);
  renderPickExercises();
}

function startPickedWorkout() {
  var selected = (state.catalog.exercises || []).filter(function(e) { return state.pickedIds.has(e.id); });
  if (!selected.length) return;
  var items = selected.map(function(e) {
    return isCardioExercise(e)
      ? { exerciseId: e.id, name: e.name, part: '유산소', isCardio: true, intensity: '', minutes: 30 }
      : { exerciseId: e.id, name: e.name, part: e.part || '기타', isCardio: false, sets: 3, reps: 10 };
  });
  state.pickedIds.clear();
  startWorkoutFromItems('직접 선택한 오늘의 운동', items);
}

function findLastWeightForExercise(name) {
  var logs = getWorkoutLogsArray();
  for (var i = 0; i < logs.length; i++) {
    var exs = toArray(logs[i].exercises);
    for (var j = 0; j < exs.length; j++) {
      if (exs[j].name === name && !exs[j].isCardio && toArray(exs[j].sets).length) {
        var w = parseNum(exs[j].sets[0].weight);
        if (w > 0) return w;
      }
    }
  }
  return 20;
}

var activeUidSeq = 1;
function createActiveExerciseObj(item) {
  var uid = 'aex_' + Date.now() + '_' + (activeUidSeq++);
  var isCardio = isCardioExercise(item);
  var useTimer = isCardio || item.useTimer === true;
  var partName = isCardio ? '유산소' : resolveExercisePart(item);
  var memoText = String(item.memo || '').trim();
  var mins = getCardioMinutes(item) || (isCardio ? 30 : 10);
  var setCount = Math.max(1, parseNum(item.sets) || 3);
  var reps = Math.max(1, parseNum(item.reps) || 10);
  var defW = isCardio ? 0 : findLastWeightForExercise(item.name);
  var sets = [];
  for (var i = 0; i < setCount; i++) sets.push({ weight: defW, reps: reps, done: false });

  return {
    uid: uid,
    exerciseId: item.exerciseId || item.id || '',
    name: item.name,
    part: partName,
    origPart: partName,
    isCardio: isCardio,
    useTimer: useTimer,
    intensity: String(item.intensity || ''),
    minutes: mins,
    done: false,
    memo: memoText,
    memoOpen: false,
    timerMode: 'countdown',
    seconds: mins * 60,
    running: false,
    timerAnchorAt: null,
    timerBaseSeconds: mins * 60,
    sets: sets
  };
}

// ---------------------------------------------------------
// ACTIVE WORKOUT PERSISTENCE & FLOATING MINI-POPUP
// ---------------------------------------------------------
function getActiveWorkoutStorageKey() {
  return state.memberId ? ('pt_active_workout_' + state.memberId) : null;
}

function clearSavedActiveWorkout() {
  var key = getActiveWorkoutStorageKey();
  if (key) safeRemove(key, false);
}

function saveActiveWorkoutState() {
  var key = getActiveWorkoutStorageKey();
  if (!key) return;
  if (!state.activeWorkout) {
    safeRemove(key, false);
    return;
  }

  try {
    var aw = state.activeWorkout;
    var rt = state.restTimer;
    var nowTs = Date.now();
    state.activeWorkoutLastSavedAt = nowTs;
    var payload = {
      version: 1,
      savedAt: nowTs,
      lastTab: state.activeTab || 'workout',
      defaultRestSeconds: state.defaultRestSeconds || 60,
      restTimerPrefMinimized: Boolean(state.restTimerPrefMinimized),
      activeWorkout: {
        title: aw.title || '오늘의 운동',
        startedAt: Number(aw.startedAt) || Date.now(),
        exercises: toArray(aw.exercises).map(function(ex) {
          return {
            uid: ex.uid,
            exerciseId: ex.exerciseId || '',
            name: ex.name || '운동',
            part: ex.part || '기타',
            origPart: ex.origPart || ex.part || '기타',
            isCardio: Boolean(ex.isCardio),
            useTimer: Boolean(ex.useTimer),
            intensity: String(ex.intensity || ''),
            minutes: Math.max(0, parseNum(ex.minutes)),
            done: Boolean(ex.done),
            memo: String(ex.memo || ''),
            timerMode: ex.timerMode === 'stopwatch' ? 'stopwatch' : 'countdown',
            seconds: Math.max(0, Math.floor(parseNum(ex.seconds))),
            running: Boolean(ex.running),
            timerAnchorAt: ex.running ? (Number(ex.timerAnchorAt) || Date.now()) : null,
            timerBaseSeconds: Math.max(0, Math.floor(parseNum(ex.timerBaseSeconds != null ? ex.timerBaseSeconds : ex.seconds))),
            sets: toArray(ex.sets).map(function(s) {
              return {
                weight: parseNum(s.weight),
                reps: Math.max(1, parseNum(s.reps) || 1),
                done: Boolean(s.done)
              };
            })
          };
        })
      },
      restTimer: {
        active: Boolean(rt.active),
        minimized: Boolean(rt.minimized),
        paused: Boolean(rt.paused),
        remaining: Math.max(0, Math.ceil(parseNum(rt.remaining))),
        endAt: (rt.active && !rt.paused && rt.endAt) ? Number(rt.endAt) : null
      }
    };
    safeSet(key, JSON.stringify(payload), false);
  } catch (e) {
    console.error('Failed to persist active workout:', e);
  }
}

function restoreActiveWorkoutState() {
  var key = getActiveWorkoutStorageKey();
  if (!key) return null;
  var raw = safeGet(key, false);
  if (!raw) return null;

  var data = null;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    safeRemove(key, false);
    return null;
  }

  if (!data || !data.activeWorkout || !Array.isArray(data.activeWorkout.exercises) || !data.activeWorkout.exercises.length) {
    safeRemove(key, false);
    return null;
  }

  // Auto-expire abandoned workouts older than 5 hours since last activity
  var ACTIVE_WORKOUT_EXPIRE_MS = 5 * 60 * 60 * 1000;
  var lastSavedTs = Number(data.savedAt) || Number(data.activeWorkout.startedAt) || 0;
  var ageMs = Date.now() - lastSavedTs;
  if (ageMs > ACTIVE_WORKOUT_EXPIRE_MS) {
    safeRemove(key, false);
    return null;
  }

  stopAllCardioTimers(true);
  stopRestTimer(true);
  stopElapsedTimer();

  if (data.defaultRestSeconds) {
    state.defaultRestSeconds = Math.max(5, parseNum(data.defaultRestSeconds) || 60);
  }
  if (typeof data.restTimerPrefMinimized === 'boolean') {
    state.restTimerPrefMinimized = data.restTimerPrefMinimized;
  }
  state.activeWorkoutLastSavedAt = lastSavedTs;

  var restoredExercises = data.activeWorkout.exercises.map(function(ex) {
    var uid = ex.uid || ('aex_' + Date.now() + '_' + (activeUidSeq++));
    var isCardio = Boolean(ex.isCardio);
    var useTimer = isCardio || Boolean(ex.useTimer);
    var sets = toArray(ex.sets).length
      ? toArray(ex.sets).map(function(s) {
          return { weight: parseNum(s.weight), reps: Math.max(1, parseNum(s.reps) || 1), done: Boolean(s.done) };
        })
      : [{ weight: 20, reps: 10, done: false }];
    return {
      uid: uid,
      exerciseId: ex.exerciseId || '',
      name: ex.name || '운동',
      part: ex.part || (isCardio ? '유산소' : '기타'),
      origPart: ex.origPart || ex.part || (isCardio ? '유산소' : '기타'),
      isCardio: isCardio,
      useTimer: useTimer,
      intensity: String(ex.intensity || ''),
      minutes: Math.max(0, parseNum(ex.minutes)),
      done: Boolean(ex.done),
      memo: String(ex.memo || ''),
      memoOpen: false,
      timerMode: ex.timerMode === 'stopwatch' ? 'stopwatch' : 'countdown',
      seconds: Math.max(0, Math.floor(parseNum(ex.seconds))),
      running: Boolean(ex.running),
      timerAnchorAt: ex.running ? (Number(ex.timerAnchorAt) || Number(data.savedAt) || Date.now()) : null,
      timerBaseSeconds: Math.max(0, Math.floor(parseNum(ex.timerBaseSeconds != null ? ex.timerBaseSeconds : ex.seconds))),
      sets: sets
    };
  });

  state.activeReorderUid = null;
  state.activeWorkout = {
    title: data.activeWorkout.title || '오늘의 운동',
    startedAt: Number(data.activeWorkout.startedAt) || Date.now(),
    exercises: restoredExercises
  };

  // Sync and restart running cardio timers from real clock
  restoredExercises.forEach(function(ex) {
    if (ex.running && ex.timerAnchorAt) {
      tickCardioExercise(ex, true);
      if (ex.running) {
        startCardioTimerInterval(ex.uid);
      }
    }
  });

  // Restore rest timer accurately from endAt
  var srt = data.restTimer;
  if (srt && srt.active) {
    if (srt.paused) {
      state.restTimer.active = true;
      state.restTimer.minimized = Boolean(srt.minimized);
      state.restTimer.paused = true;
      state.restTimer.remaining = Math.max(1, Math.ceil(parseNum(srt.remaining)));
      state.restTimer.endAt = null;
      syncRestTimerUI();
    } else if (srt.endAt) {
      var rem = Math.ceil((Number(srt.endAt) - Date.now()) / 1000);
      if (rem > 0) {
        state.restTimer.active = true;
        state.restTimer.minimized = Boolean(srt.minimized);
        state.restTimer.paused = false;
        state.restTimer.remaining = rem;
        state.restTimer.endAt = Number(srt.endAt);
        syncRestTimerUI();
        startRestTimerInterval();
      }
    }
  }

  startElapsedTimer();
  saveActiveWorkoutState();
  showToast('진행 중이던 운동을 이어서 불러왔습니다.', 'success');

  return data.lastTab === 'workout' ? 'workout' : null;
}

function syncActiveTimersFromClock() {
  if (!state.activeWorkout) return;
  var ACTIVE_WORKOUT_EXPIRE_MS = 5 * 60 * 60 * 1000;
  if (state.activeWorkoutLastSavedAt && (Date.now() - state.activeWorkoutLastSavedAt) > ACTIVE_WORKOUT_EXPIRE_MS) {
    stopRestTimer(true);
    stopAllCardioTimers(true);
    stopElapsedTimer();
    exitReorderMode();
    state.activeWorkout = null;
    state.activeWorkoutLastSavedAt = 0;
    clearSavedActiveWorkout();
    updateActiveWorkoutPopup();
    if (state.activeTab === 'workout') renderWorkoutTab();
    showToast('5시간 이상 경과한 미완료 운동 기록이 자동 정리되었습니다.');
    return;
  }
  var needRerender = false;

  // 1. Update elapsed displays
  var elapsedStr = formatMMSS((Date.now() - state.activeWorkout.startedAt) / 1000);
  var el = document.getElementById('active-elapsed');
  if (el) el.textContent = elapsedStr;
  var popEl = document.getElementById('aw-popup-elapsed');
  if (popEl) popEl.textContent = elapsedStr;

  // 2. Sync running cardio/timer exercises from real clock
  state.activeWorkout.exercises.forEach(function(ex) {
    if (ex.running && ex.timerAnchorAt) {
      var completed = tickCardioExercise(ex, false);
      if (completed) needRerender = true;
    }
  });

  // 3. Sync rest timer from endAt
  var rt = state.restTimer;
  if (rt.active && !rt.paused && rt.endAt) {
    var rem = Math.ceil((rt.endAt - Date.now()) / 1000);
    if (rem <= 0) {
      stopRestTimer();
      playBeep();
      showToast('⏱ 쉬는 시간이 종료되었습니다! 다음 세트를 시작하세요.', 'success');
    } else {
      rt.remaining = rem;
      syncRestTimerUI();
    }
  }

  if (needRerender && state.activeTab === 'workout') {
    renderActiveWorkout();
  }
  updateActiveWorkoutPopup();
  saveActiveWorkoutState();
}

function updateActiveWorkoutPopup() {
  var wrap = document.getElementById('active-workout-popup-wrap');
  var navDot = document.getElementById('nav-workout-live-dot');
  var aw = state.activeWorkout;

  if (navDot) {
    navDot.classList.toggle('hidden', !aw);
  }
  if (!wrap) return;

  if (!aw || state.activeTab === 'workout') {
    wrap.classList.add('hidden');
    return;
  }

  var total = 0, done = 0;
  var currentExName = '';
  aw.exercises.forEach(function(ex) {
    if (isTimerModeExercise(ex)) {
      total++;
      if (ex.done) done++;
      else if (!currentExName) currentExName = ex.name;
    } else {
      var exDoneAll = true;
      ex.sets.forEach(function(s) {
        total++;
        if (s.done) done++;
        else exDoneAll = false;
      });
      if (!exDoneAll && !currentExName) currentExName = ex.name;
    }
  });

  if (!currentExName && aw.exercises.length) {
    currentExName = '모든 종목 완료!';
  }

  var titleEl = document.getElementById('aw-popup-title');
  var exEl = document.getElementById('aw-popup-current-ex');
  var progEl = document.getElementById('aw-popup-progress');
  var elapsedEl = document.getElementById('aw-popup-elapsed');

  if (titleEl) titleEl.textContent = aw.title || '오늘의 운동';
  if (exEl) exEl.textContent = currentExName || '진행 중';
  if (progEl) progEl.textContent = done + '/' + total;
  if (elapsedEl) elapsedEl.textContent = formatMMSS((Date.now() - aw.startedAt) / 1000);

  wrap.classList.remove('hidden');
}

function returnToActiveWorkout() {
  if (!state.activeWorkout) return;
  switchTab('workout');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function toggleActiveExerciseMode(uid) {
  var ex = findActiveExByUid(uid);
  if (!ex || !isOtherPartExercise(ex)) return;
  stopCardioTimer(uid);
  ex.useTimer = !ex.useTimer;
  if (ex.useTimer) {
    if (!ex.minutes || ex.minutes <= 0) ex.minutes = 10;
    ex.timerMode = ex.timerMode || 'countdown';
    ex.seconds = ex.timerMode === 'countdown' ? (ex.minutes * 60) : 0;
  } else {
    if (!ex.sets || !ex.sets.length) {
      var defW = findLastWeightForExercise(ex.name);
      ex.sets = [
        { weight: defW, reps: 10, done: false },
        { weight: defW, reps: 10, done: false },
        { weight: defW, reps: 10, done: false }
      ];
    }
  }
  saveActiveWorkoutState();
  renderActiveWorkout();
}

function findActiveExIndexByUid(uid) {
  if (!state.activeWorkout) return -1;
  var list = state.activeWorkout.exercises;
  for (var i = 0; i < list.length; i++) {
    if (list[i].uid === uid) return i;
  }
  return -1;
}

function findActiveExByUid(uid) {
  var idx = findActiveExIndexByUid(uid);
  return idx >= 0 ? state.activeWorkout.exercises[idx] : null;
}

function startElapsedTimer() {
  stopElapsedTimer();
  state.elapsedInterval = setInterval(function() {
    if (!state.activeWorkout) { stopElapsedTimer(); return; }
    var str = formatMMSS((Date.now() - state.activeWorkout.startedAt) / 1000);
    var el = document.getElementById('active-elapsed');
    if (el) el.textContent = str;
    var popEl = document.getElementById('aw-popup-elapsed');
    if (popEl) popEl.textContent = str;
  }, 1000);
}

function stopElapsedTimer() {
  if (state.elapsedInterval) { clearInterval(state.elapsedInterval); state.elapsedInterval = null; }
}

function startWorkoutFromItems(title, items) {
  stopAllCardioTimers(true);
  stopRestTimer(true);
  state.activeReorderUid = null;
  state.activeWorkout = { title: title, startedAt: Date.now(), exercises: items.map(createActiveExerciseObj) };
  startElapsedTimer();
  saveActiveWorkoutState();
  renderWorkoutTab();
  updateActiveWorkoutPopup();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ---------------------------------------------------------
// ACTIVE WORKOUT LONG-PRESS REORDER (Drag + Tap-to-Place)
// ---------------------------------------------------------
var reorderLongPressTimer = null;
var reorderPressStart = { x: 0, y: 0 };
var reorderDragging = false;
var reorderHoverSlotIdx = -1;

function clearReorderLongPress() {
  if (reorderLongPressTimer) {
    clearTimeout(reorderLongPressTimer);
    reorderLongPressTimer = null;
  }
}

function handleActiveCardPointerDown(e, uid) {
  if (!state.activeWorkout || state.activeWorkout.exercises.length < 2) return;
  if (e.target && e.target.closest && e.target.closest('button, input, textarea, select, a, .ex-memo-preview')) return;

  reorderPressStart = { x: e.clientX || 0, y: e.clientY || 0 };
  clearReorderLongPress();

  if (state.activeReorderUid === uid) {
    reorderDragging = true;
    reorderHoverSlotIdx = -1;
    attachReorderWindowListeners();
    return;
  }

  reorderLongPressTimer = setTimeout(function() {
    state.activeReorderUid = uid;
    reorderDragging = true;
    reorderHoverSlotIdx = -1;
    if (navigator.vibrate) { try { navigator.vibrate(25); } catch (err) {} }
    renderActiveWorkout();
    attachReorderWindowListeners();
  }, 400);
}

function handleActiveCardPointerMove(e) {
  if (!reorderLongPressTimer) return;
  var dx = Math.abs((e.clientX || 0) - reorderPressStart.x);
  var dy = Math.abs((e.clientY || 0) - reorderPressStart.y);
  if (dx > 10 || dy > 10) clearReorderLongPress();
}

function handleActiveCardPointerUp() {
  clearReorderLongPress();
}

function attachReorderWindowListeners() {
  window.addEventListener('pointermove', onReorderGlobalMove, { passive: false });
  window.addEventListener('pointerup', onReorderGlobalUp);
  window.addEventListener('pointercancel', onReorderGlobalUp);
}

function detachReorderWindowListeners() {
  window.removeEventListener('pointermove', onReorderGlobalMove);
  window.removeEventListener('pointerup', onReorderGlobalUp);
  window.removeEventListener('pointercancel', onReorderGlobalUp);
}

function onReorderGlobalMove(e) {
  if (!reorderDragging || !state.activeReorderUid) return;
  var clientY = e.clientY || 0;
  var slots = document.querySelectorAll('.reorder-drop-slot');
  var bestSlot = null;
  var bestDist = 48;

  slots.forEach(function(slot) {
    slot.classList.remove('drag-over');
    var rect = slot.getBoundingClientRect();
    var center = (rect.top + rect.bottom) / 2;
    var dist = Math.abs(clientY - center);
    if (dist < bestDist) {
      bestDist = dist;
      bestSlot = slot;
    }
  });

  if (bestSlot) {
    bestSlot.classList.add('drag-over');
    reorderHoverSlotIdx = Number(bestSlot.dataset.slot);
    if (e.cancelable) e.preventDefault();
  } else {
    reorderHoverSlotIdx = -1;
  }

  if (clientY < 90) window.scrollBy(0, -10);
  else if (clientY > window.innerHeight - 90) window.scrollBy(0, 10);
}

function onReorderGlobalUp() {
  detachReorderWindowListeners();
  var targetSlot = reorderHoverSlotIdx;
  reorderDragging = false;
  reorderHoverSlotIdx = -1;

  if (targetSlot >= 0 && state.activeReorderUid) {
    moveActiveExerciseToSlot(targetSlot, true);
  }
}

function moveActiveExerciseToSlot(slotIdx, finishAfter) {
  var aw = state.activeWorkout;
  if (!aw || !state.activeReorderUid) return;
  var fromIdx = findActiveExIndexByUid(state.activeReorderUid);
  if (fromIdx < 0) { exitReorderMode(); return; }

  var item = aw.exercises.splice(fromIdx, 1)[0];
  var insertIdx = slotIdx > fromIdx ? slotIdx - 1 : slotIdx;
  insertIdx = Math.max(0, Math.min(aw.exercises.length, insertIdx));
  aw.exercises.splice(insertIdx, 0, item);

  if (finishAfter) {
    state.activeReorderUid = null;
    showToast('"' + item.name + '" 순서를 변경했습니다.', 'success');
  }
  saveActiveWorkoutState();
  renderActiveWorkout();
}

function shiftActiveExercise(uid, delta) {
  var aw = state.activeWorkout;
  if (!aw) return;
  var fromIdx = findActiveExIndexByUid(uid);
  if (fromIdx < 0) return;
  var toIdx = fromIdx + delta;
  if (toIdx < 0 || toIdx >= aw.exercises.length) return;
  var item = aw.exercises.splice(fromIdx, 1)[0];
  aw.exercises.splice(toIdx, 0, item);
  saveActiveWorkoutState();
  renderActiveWorkout();
}

function exitReorderMode() {
  clearReorderLongPress();
  detachReorderWindowListeners();
  reorderDragging = false;
  reorderHoverSlotIdx = -1;
  state.activeReorderUid = null;
  renderActiveWorkout();
}

function toggleActiveExMemo(uid) {
  var ex = findActiveExByUid(uid);
  if (!ex) return;
  ex.memoOpen = !ex.memoOpen;
  renderActiveWorkout();
  if (ex.memoOpen) {
    var inp = document.getElementById('active-memo-input-' + uid);
    if (inp) inp.focus();
  }
}

function updateActiveExMemo(uid, val) {
  var ex = findActiveExByUid(uid);
  if (ex) {
    ex.memo = val;
    saveActiveWorkoutState();
  }
}

function renderActiveWorkout() {
  var aw = state.activeWorkout;
  if (!aw) return;
  document.getElementById('active-workout-title').textContent = aw.title;
  var el = document.getElementById('active-elapsed');
  if (el) el.textContent = formatMMSS((Date.now() - aw.startedAt) / 1000);

  if (state.activeReorderUid && findActiveExIndexByUid(state.activeReorderUid) === -1) {
    state.activeReorderUid = null;
  }

  var total = 0, done = 0;
  aw.exercises.forEach(function(ex) {
    if (isTimerModeExercise(ex)) { total++; if (ex.done) done++; }
    else { ex.sets.forEach(function(s) { total++; if (s.done) done++; }); }
  });
  var pct = total ? Math.round((done / total) * 100) : 0;
  document.getElementById('active-progress-bar').style.width = pct + '%';
  document.getElementById('active-progress-text').textContent = done + ' / ' + total + ' 완료 (' + pct + '%)';

  var bannerEl = document.getElementById('active-reorder-banner');
  var reorderIdx = state.activeReorderUid ? findActiveExIndexByUid(state.activeReorderUid) : -1;
  if (reorderIdx >= 0) {
    document.getElementById('active-reorder-label').textContent = '↕ "' + aw.exercises[reorderIdx].name + '" 순서 이동 중';
    bannerEl.classList.remove('hidden');
  } else {
    bannerEl.classList.add('hidden');
  }

  var html = '';
  aw.exercises.forEach(function(ex, exIdx) {
    var uid = ex.uid;
    var isMoving = state.activeReorderUid === uid;

    // Drop slot before this exercise (if reorder mode active & meaningful position)
    if (reorderIdx >= 0 && exIdx !== reorderIdx && exIdx !== reorderIdx + 1) {
      html += '<button type="button" class="reorder-drop-slot" data-slot="' + exIdx + '" onclick="moveActiveExerciseToSlot(' + exIdx + ', true)">↓ "' + esc(ex.name) + '" 앞으로 이동</button>';
    }

    var memoText = String(ex.memo || '').trim();
    var memoBtnHtml = '<button type="button" class="ex-memo-btn ' + (memoText ? 'has-memo' : '') + '" data-uid="' + esc(uid) + '" onclick="toggleActiveExMemo(this.dataset.uid)">📝 ' + (ex.memoOpen ? '닫기' : (memoText ? '메모 수정' : '메모')) + '</button>';
    var memoBodyHtml = '';
    if (ex.memoOpen) {
      memoBodyHtml = '<div class="ex-memo-inline">' +
        '<input id="active-memo-input-' + esc(uid) + '" class="input-box" type="text" maxlength="80" placeholder="예: 좁은 맥그립 사용" value="' + esc(ex.memo || '') + '" data-uid="' + esc(uid) + '" oninput="updateActiveExMemo(this.dataset.uid,this.value)" onkeydown="if(event.key===\'Enter\'){event.preventDefault();toggleActiveExMemo(this.dataset.uid);}" />' +
        '<button type="button" class="btn-soft" style="height:36px;padding:0 11px;font-size:12px;" data-uid="' + esc(uid) + '" onclick="toggleActiveExMemo(this.dataset.uid)">완료</button>' +
      '</div>';
    } else if (memoText) {
      memoBodyHtml = '<div class="ex-memo-preview" data-uid="' + esc(uid) + '" onclick="toggleActiveExMemo(this.dataset.uid)">📝 ' + esc(memoText) + '</div>';
    }

    var reorderControlsHtml = isMoving
      ? '<div class="reorder-card-controls">' +
          '<button type="button" class="reorder-move-btn" ' + (exIdx === 0 ? 'disabled' : '') + ' data-uid="' + esc(uid) + '" onclick="shiftActiveExercise(this.dataset.uid,-1)">▲ 위로</button>' +
          '<button type="button" class="reorder-move-btn" ' + (exIdx === aw.exercises.length - 1 ? 'disabled' : '') + ' data-uid="' + esc(uid) + '" onclick="shiftActiveExercise(this.dataset.uid,1)">▼ 아래로</button>' +
          '<button type="button" class="reorder-move-btn" style="margin-left:auto;background:var(--primary);color:#fff;border-color:var(--primary);" onclick="exitReorderMode()">✓ 이동 완료</button>' +
        '</div>'
      : '';

    var pointerAttrs = 'data-uid="' + esc(uid) + '" ' +
      'oncontextmenu="if(!event.target.closest(\'input,textarea\'))return false;" ' +
      'onpointerdown="handleActiveCardPointerDown(event,this.dataset.uid)" ' +
      'onpointermove="handleActiveCardPointerMove(event)" ' +
      'onpointerup="handleActiveCardPointerUp()" ' +
      'onpointercancel="handleActiveCardPointerUp()"';

    var isOther = isOtherPartExercise(ex);
    var isTimer = isTimerModeExercise(ex);
    var modeBtnHtml = isOther
      ? '<button type="button" class="ex-mode-btn ' + (isTimer ? 'is-timer' : '') + '" data-uid="' + esc(uid) + '" onclick="toggleActiveExerciseMode(this.dataset.uid)">' + (isTimer ? '🏋️ 세트로 변경' : '⏱ 타이머로 변경') + '</button>'
      : '';

    if (isTimer) {
      var timerPart = ex.isCardio ? '유산소' : (ex.origPart || resolveExercisePart(ex));
      var timerPs = getPartStyle(timerPart);
      var intPlaceholder = ex.isCardio ? '예: 경사10/속도5, 레벨7' : '예: 호흡 집중, 강도 중';
      html += '<div class="card active-ex-card ' + (isMoving ? 'reordering-source' : '') + '" ' + pointerAttrs + ' style="gap:12px;border-left:4px solid ' + (ex.done ? 'var(--green-bright)' : timerPs.bar) + ';' + (ex.done ? 'border-color:var(--green-bright);' : '') + '">' +
        reorderControlsHtml +
        '<div class="active-ex-head">' +
          '<div class="active-ex-title-wrap"><span class="badge ' + timerPs.badge + '">' + esc(timerPart) + '</span> <strong style="font-size:15px;">' + esc(ex.name) + '</strong> ' + memoBtnHtml + ' ' + modeBtnHtml + '</div>' +
          '<button type="button" style="color:var(--muted);font-weight:800;flex-shrink:0;" data-uid="' + esc(uid) + '" onclick="removeActiveExercise(this.dataset.uid)">✕</button>' +
        '</div>' +
        memoBodyHtml +
        '<div class="cardio-inputs-grid">' +
          '<div><label class="field-label">강도</label><input class="input-box" style="height:38px;font-size:13px;" type="text" placeholder="' + intPlaceholder + '" value="' + esc(ex.intensity) + '" data-uid="' + esc(uid) + '" oninput="updateActiveCardio(this.dataset.uid,\'intensity\',this.value)" /></div>' +
          '<div><label class="field-label">목표 시간 (분)</label><div class="cardio-min-stepper">' +
            '<button type="button" class="cardio-quick-btn" data-uid="' + esc(uid) + '" onclick="adjustActiveCardioMinutes(this.dataset.uid,-5)">-5</button>' +
            '<input id="cardio-min-input-' + esc(uid) + '" class="input-box" type="number" min="0" value="' + ex.minutes + '" data-uid="' + esc(uid) + '" oninput="updateActiveCardio(this.dataset.uid,\'minutes\',this.value)" />' +
            '<button type="button" class="cardio-quick-btn" data-uid="' + esc(uid) + '" onclick="adjustActiveCardioMinutes(this.dataset.uid,5)">+5</button>' +
          '</div></div>' +
        '</div>' +
        '<div style="background:var(--card-sub);border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:10px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;">' +
            '<div style="display:flex;gap:4px;">' +
              '<button type="button" class="chip ' + (ex.timerMode === 'countdown' ? 'active' : '') + '" style="padding:4px 9px;font-size:11px;" data-uid="' + esc(uid) + '" onclick="setCardioMode(this.dataset.uid,\'countdown\')">카운트다운</button>' +
              '<button type="button" class="chip ' + (ex.timerMode === 'stopwatch' ? 'active' : '') + '" style="padding:4px 9px;font-size:11px;" data-uid="' + esc(uid) + '" onclick="setCardioMode(this.dataset.uid,\'stopwatch\')">스톱워치</button>' +
            '</div>' +
            '<strong id="cardio-display-' + esc(uid) + '" style="font-size:22px;font-variant-numeric:tabular-nums;">' + formatMMSS(ex.seconds) + '</strong>' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;">' +
            '<button type="button" class="btn-primary" style="min-height:36px;height:36px;font-size:12px;' + (ex.running ? 'background:#d97706;' : '') + '" data-uid="' + esc(uid) + '" onclick="toggleCardioTimer(this.dataset.uid)">' + (ex.running ? '일시정지' : '타이머 시작') + '</button>' +
            '<button type="button" class="btn-soft" style="height:36px;font-size:12px;" data-uid="' + esc(uid) + '" onclick="resetCardioTimer(this.dataset.uid)">초기화</button>' +
            '<button type="button" class="btn-soft" style="height:36px;font-size:12px;' + (ex.done ? 'background:var(--green-bright);color:#fff;border:none;' : 'color:var(--green);') + '" data-uid="' + esc(uid) + '" onclick="toggleCardioDone(this.dataset.uid)">' + (ex.done ? '✓ 완료됨' : '완료 체크') + '</button>' +
          '</div></div></div>';
      return;
    }

    var nextIdx = ex.sets.findIndex(function(s) { return !s.done; });
    var allDone = nextIdx === -1;
    var setsHtml = ex.sets.map(function(s, sIdx) {
      var ready = !s.done && sIdx === nextIdx;
      return '<div class="set-grid" style="' + (s.done ? 'opacity:0.75;' : '') + '">' +
        '<span style="text-align:center;font-size:12.5px;font-weight:800;color:' + (s.done ? 'var(--green)' : 'var(--muted)') + ';">' + (sIdx + 1) + '</span>' +
        '<div class="num-wrap"><input type="number" step="0.5" min="0" value="' + s.weight + '" data-uid="' + esc(uid) + '" oninput="updateActiveSet(this.dataset.uid,' + sIdx + ',\'weight\',this.value)" /><span>kg</span></div>' +
        '<div class="num-wrap"><input type="number" min="1" value="' + s.reps + '" data-uid="' + esc(uid) + '" oninput="updateActiveSet(this.dataset.uid,' + sIdx + ',\'reps\',this.value)" /><span>회</span></div>' +
        '<button type="button" class="set-check-btn ' + (s.done ? 'done' : (ready ? 'ready' : '')) + '" data-uid="' + esc(uid) + '" onclick="toggleActiveSetDone(this.dataset.uid,' + sIdx + ')">✓</button>' +
      '</div>';
    }).join('');

    var awPart = ex.origPart || resolveExercisePart(ex);
    var awPs = getPartStyle(awPart);
    html += '<div class="card active-ex-card ' + (isMoving ? 'reordering-source' : '') + '" ' + pointerAttrs + ' style="border-left:4px solid ' + (allDone ? 'var(--green-bright)' : awPs.bar) + ';' + (allDone ? 'border-color:var(--green-bright);' : '') + '">' +
      reorderControlsHtml +
      '<div class="active-ex-head">' +
        '<div class="active-ex-title-wrap"><span class="badge ' + awPs.badge + '">' + esc(awPart) + '</span> <strong style="font-size:15px;">' + esc(ex.name) + '</strong> ' + memoBtnHtml + ' ' + modeBtnHtml + '</div>' +
        '<button type="button" style="color:var(--muted);font-weight:800;flex-shrink:0;" data-uid="' + esc(uid) + '" onclick="removeActiveExercise(this.dataset.uid)">✕</button>' +
      '</div>' +
      memoBodyHtml +
      '<div class="set-grid" style="font-size:11px;font-weight:700;color:var(--muted);text-align:center;"><span>세트</span><span>중량</span><span>횟수</span><span>완료</span></div>' +
      setsHtml +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;padding-top:2px;">' +
        '<button type="button" class="btn-soft" style="height:36px;font-size:12px;" data-uid="' + esc(uid) + '" onclick="addActiveSet(this.dataset.uid)">+ 세트 추가</button>' +
        '<button type="button" class="btn-soft" style="height:36px;font-size:12px;color:var(--muted);" data-uid="' + esc(uid) + '" onclick="removeActiveSet(this.dataset.uid)">- 세트 삭제</button>' +
      '</div></div>';
  });

  // Drop slot at the very end
  if (reorderIdx >= 0 && reorderIdx !== aw.exercises.length - 1) {
    html += '<button type="button" class="reorder-drop-slot" data-slot="' + aw.exercises.length + '" onclick="moveActiveExerciseToSlot(' + aw.exercises.length + ', true)">↓ 맨 아래로 이동</button>';
  }

  document.getElementById('active-exercises-container').innerHTML = html;
  updateActiveWorkoutPopup();
}

function updateActiveSet(uid, sIdx, field, val) {
  var ex = findActiveExByUid(uid);
  var s = ex && ex.sets && ex.sets[sIdx];
  if (s) {
    s[field] = Math.max(0, parseNum(val));
    saveActiveWorkoutState();
  }
}

function toggleActiveSetDone(uid, sIdx) {
  var ex = findActiveExByUid(uid);
  if (!ex) return;
  var target = ex.sets[sIdx];
  if (!target.done) {
    var firstUndone = ex.sets.findIndex(function(s) { return !s.done; });
    if (sIdx !== firstUndone) {
      showToast((firstUndone + 1) + '세트부터 순서대로 체크해 주세요!', 'warn');
      return;
    }
    target.done = true;
    startRestTimer(state.defaultRestSeconds);
  } else {
    if (sIdx < ex.sets.length - 1 && ex.sets[sIdx + 1].done) {
      showToast('마지막 완료 세트부터 해제할 수 있습니다.', 'warn');
      return;
    }
    target.done = false;
  }
  saveActiveWorkoutState();
  renderActiveWorkout();
}

function addActiveSet(uid) {
  var ex = findActiveExByUid(uid);
  if (!ex) return;
  var last = ex.sets[ex.sets.length - 1] || { weight: 20, reps: 10 };
  ex.sets.push({ weight: last.weight, reps: last.reps, done: false });
  saveActiveWorkoutState();
  renderActiveWorkout();
}

function removeActiveSet(uid) {
  var ex = findActiveExByUid(uid);
  if (!ex || ex.sets.length <= 1) { showToast('최소 1세트는 남겨두어야 합니다.', 'warn'); return; }
  ex.sets.pop();
  saveActiveWorkoutState();
  renderActiveWorkout();
}

async function removeActiveExercise(uid) {
  var ok = await showConfirm('종목 제거', '이 운동 종목을 진행 목록에서 제거할까요?');
  if (!ok) return;
  stopCardioTimer(uid);
  var idx = findActiveExIndexByUid(uid);
  if (idx >= 0) state.activeWorkout.exercises.splice(idx, 1);
  if (state.activeReorderUid === uid) state.activeReorderUid = null;
  saveActiveWorkoutState();
  renderActiveWorkout();
}

async function confirmCancelWorkout() {
  var ok = await showConfirm('운동 취소', '진행 중인 운동 기록을 취소할까요? 저장되지 않은 내용은 사라집니다.');
  if (!ok) return;
  stopRestTimer(true);
  stopAllCardioTimers(true);
  stopElapsedTimer();
  exitReorderMode();
  state.activeWorkout = null;
  clearSavedActiveWorkout();
  renderWorkoutTab();
  updateActiveWorkoutPopup();
}

// Rest & UID-keyed Cardio Timers
function syncRestTimerUI() {
  var rt = state.restTimer;
  var barEl = document.getElementById('rest-timer-bar');
  var miniEl = document.getElementById('rest-timer-mini');
  var mainEl = document.getElementById('main-content');
  var dispEl = document.getElementById('rest-timer-display');
  var miniDispEl = document.getElementById('rest-timer-mini-display');
  var pauseBtn = document.getElementById('rest-pause-btn');
  var dotEl = document.getElementById('rest-timer-mini-dot');

  var timeStr = formatMMSS(rt.remaining);
  if (dispEl) dispEl.textContent = timeStr;
  if (miniDispEl) miniDispEl.textContent = timeStr;
  if (pauseBtn) pauseBtn.textContent = rt.paused ? '재개' : '일시정지';
  if (dotEl) dotEl.classList.toggle('paused', Boolean(rt.paused));

  if (barEl) barEl.classList.toggle('hidden', !rt.active || rt.minimized);
  if (miniEl) miniEl.classList.toggle('hidden', !rt.active || !rt.minimized);
  if (mainEl) {
    mainEl.classList.toggle('rest-open', Boolean(rt.active && !rt.minimized));
    mainEl.classList.toggle('rest-minimized', Boolean(rt.active && rt.minimized));
  }
}

function minimizeRestTimer(flag) {
  var isMin = Boolean(flag);
  state.restTimerPrefMinimized = isMin;
  safeSet(STORAGE_KEYS.REST_TIMER_MINIMIZED, isMin ? '1' : '0', false);
  if (!state.restTimer.active) return;
  state.restTimer.minimized = isMin;
  syncRestTimerUI();
  saveActiveWorkoutState();
}

function startRestTimerInterval() {
  if (state.restTimer.interval) { clearInterval(state.restTimer.interval); state.restTimer.interval = null; }
  state.restTimer.interval = setInterval(function() {
    var rt = state.restTimer;
    if (!rt.active || rt.paused || !rt.endAt) return;
    var rem = Math.ceil((rt.endAt - Date.now()) / 1000);
    if (rem <= 0) {
      stopRestTimer();
      playBeep();
      showToast('⏱ 쉬는 시간이 종료되었습니다! 다음 세트를 시작하세요.', 'success');
      return;
    }
    rt.remaining = rem;
    syncRestTimerUI();
  }, 500);
}

function startRestTimer(sec) {
  if (state.restTimer.interval) { clearInterval(state.restTimer.interval); state.restTimer.interval = null; }
  state.defaultRestSeconds = sec;
  state.restTimer.active = true;
  state.restTimer.minimized = Boolean(state.restTimerPrefMinimized);
  state.restTimer.remaining = sec;
  state.restTimer.paused = false;
  state.restTimer.endAt = Date.now() + sec * 1000;
  syncRestTimerUI();
  startRestTimerInterval();
  saveActiveWorkoutState();
}

function adjustRestTimer(delta) {
  var rt = state.restTimer;
  if (!rt.active) return;
  var curRem = (!rt.paused && rt.endAt) ? Math.max(0, Math.ceil((rt.endAt - Date.now()) / 1000)) : rt.remaining;
  rt.remaining = Math.max(5, curRem + delta);
  if (!rt.paused) {
    rt.endAt = Date.now() + rt.remaining * 1000;
  }
  syncRestTimerUI();
  saveActiveWorkoutState();
}

function toggleRestTimerPause() {
  var rt = state.restTimer;
  if (!rt.active) return;
  if (!rt.paused) {
    if (rt.endAt) {
      rt.remaining = Math.max(1, Math.ceil((rt.endAt - Date.now()) / 1000));
    }
    rt.endAt = null;
    rt.paused = true;
  } else {
    rt.paused = false;
    rt.endAt = Date.now() + Math.max(1, rt.remaining) * 1000;
    startRestTimerInterval();
  }
  syncRestTimerUI();
  saveActiveWorkoutState();
}

function stopRestTimer(skipSave) {
  if (state.restTimer.interval) { clearInterval(state.restTimer.interval); state.restTimer.interval = null; }
  state.restTimer.active = false;
  state.restTimer.minimized = false;
  state.restTimer.paused = false;
  state.restTimer.remaining = 0;
  state.restTimer.endAt = null;
  syncRestTimerUI();
  if (!skipSave && state.activeWorkout) saveActiveWorkoutState();
}

function updateActiveCardio(uid, field, val) {
  var ex = findActiveExByUid(uid);
  if (!ex) return;
  if (field === 'minutes') {
    ex.minutes = Math.max(0, parseNum(val));
    if (ex.timerMode === 'countdown' && !ex.running) {
      ex.seconds = ex.minutes * 60;
      ex.timerBaseSeconds = ex.seconds;
      var d = document.getElementById('cardio-display-' + uid);
      if (d) d.textContent = formatMMSS(ex.seconds);
    }
  } else {
    ex[field] = val;
  }
  saveActiveWorkoutState();
}

function adjustActiveCardioMinutes(uid, delta) {
  var ex = findActiveExByUid(uid);
  if (!ex) return;
  ex.minutes = Math.max(1, (parseNum(ex.minutes) || 0) + delta);
  var inp = document.getElementById('cardio-min-input-' + uid);
  if (inp) inp.value = ex.minutes;
  if (ex.timerMode === 'countdown' && !ex.running) {
    ex.seconds = ex.minutes * 60;
    ex.timerBaseSeconds = ex.seconds;
    var d = document.getElementById('cardio-display-' + uid);
    if (d) d.textContent = formatMMSS(ex.seconds);
  }
  saveActiveWorkoutState();
}

function setCardioMode(uid, mode) {
  var ex = findActiveExByUid(uid);
  if (!ex) return;
  stopCardioTimer(uid, true);
  ex.timerMode = mode;
  ex.seconds = mode === 'countdown' ? ex.minutes * 60 : 0;
  ex.timerBaseSeconds = ex.seconds;
  ex.timerAnchorAt = null;
  saveActiveWorkoutState();
  renderActiveWorkout();
}

function tickCardioExercise(cur, silent) {
  if (!cur || !cur.running || !cur.timerAnchorAt) return false;
  var elapsed = Math.max(0, Math.floor((Date.now() - cur.timerAnchorAt) / 1000));
  var baseSec = Math.max(0, Math.floor(parseNum(cur.timerBaseSeconds)));

  if (cur.timerMode === 'countdown') {
    cur.seconds = Math.max(0, baseSec - elapsed);
    if (cur.seconds <= 0) {
      if (state.cardioTimers[cur.uid]) {
        clearInterval(state.cardioTimers[cur.uid]);
        delete state.cardioTimers[cur.uid];
      }
      cur.running = false;
      cur.timerAnchorAt = null;
      cur.timerBaseSeconds = 0;
      cur.done = true;
      if (!silent) {
        playBeep();
        showToast('🏃 ' + cur.name + ' 목표 시간 완료!', 'success');
      }
      saveActiveWorkoutState();
      return true;
    }
  } else {
    cur.seconds = baseSec + elapsed;
    var elapsedMins = Math.max(1, Math.round(cur.seconds / 60));
    if (elapsedMins > (parseNum(cur.minutes) || 0)) {
      cur.minutes = elapsedMins;
      var inp = document.getElementById('cardio-min-input-' + cur.uid);
      if (inp) inp.value = cur.minutes;
    }
  }

  var d = document.getElementById('cardio-display-' + cur.uid);
  if (d) d.textContent = formatMMSS(cur.seconds);
  return false;
}

function startCardioTimerInterval(uid) {
  if (state.cardioTimers[uid]) { clearInterval(state.cardioTimers[uid]); delete state.cardioTimers[uid]; }
  state.cardioTimers[uid] = setInterval(function() {
    var cur = findActiveExByUid(uid);
    if (!cur || !cur.running) {
      if (state.cardioTimers[uid]) { clearInterval(state.cardioTimers[uid]); delete state.cardioTimers[uid]; }
      return;
    }
    var finished = tickCardioExercise(cur, false);
    if (finished) {
      renderActiveWorkout();
    }
  }, 500);
}

function toggleCardioTimer(uid) {
  var ex = findActiveExByUid(uid);
  if (!ex) return;
  if (ex.running) {
    stopCardioTimer(uid);
    renderActiveWorkout();
    return;
  }
  ex.running = true;
  ex.timerAnchorAt = Date.now();
  ex.timerBaseSeconds = ex.seconds;
  startCardioTimerInterval(uid);
  saveActiveWorkoutState();
  renderActiveWorkout();
}

function resetCardioTimer(uid) {
  var ex = findActiveExByUid(uid);
  if (!ex) return;
  stopCardioTimer(uid, true);
  ex.seconds = ex.timerMode === 'countdown' ? ex.minutes * 60 : 0;
  ex.timerBaseSeconds = ex.seconds;
  ex.timerAnchorAt = null;
  saveActiveWorkoutState();
  renderActiveWorkout();
}

function toggleCardioDone(uid) {
  var ex = findActiveExByUid(uid);
  if (!ex) return;
  ex.done = !ex.done;
  if (ex.done) stopCardioTimer(uid, true);
  saveActiveWorkoutState();
  renderActiveWorkout();
}

function stopCardioTimer(uid, skipSave) {
  if (state.cardioTimers[uid]) { clearInterval(state.cardioTimers[uid]); delete state.cardioTimers[uid]; }
  var ex = findActiveExByUid(uid);
  if (ex) {
    if (ex.running && ex.timerAnchorAt) {
      var elapsed = Math.max(0, Math.floor((Date.now() - ex.timerAnchorAt) / 1000));
      var baseSec = Math.max(0, Math.floor(parseNum(ex.timerBaseSeconds)));
      ex.seconds = ex.timerMode === 'countdown' ? Math.max(0, baseSec - elapsed) : (baseSec + elapsed);
    }
    ex.running = false;
    ex.timerAnchorAt = null;
    ex.timerBaseSeconds = ex.seconds;
  }
  if (!skipSave && state.activeWorkout) saveActiveWorkoutState();
}

function stopAllCardioTimers(skipSave) {
  Object.keys(state.cardioTimers).forEach(function(k) { clearInterval(state.cardioTimers[k]); });
  state.cardioTimers = {};
  if (!skipSave && state.activeWorkout) {
    state.activeWorkout.exercises.forEach(function(ex) {
      if (ex.running) {
        ex.running = false;
        ex.timerAnchorAt = null;
        ex.timerBaseSeconds = ex.seconds;
      }
    });
    saveActiveWorkoutState();
  }
}

// ---------------------------------------------------------
// 10. ADD EXERCISE PICKER (Single +추가 + Long-Press Multi-Select)
// ---------------------------------------------------------
var addExLongPressTimer = null;
var addExPressStart = { x: 0, y: 0 };
var addExDidLongPress = false;

function openAddExerciseModal(target) {
  state.addExTarget = target;
  state.addExPart = '전체';
  state.addExMultiMode = false;
  state.addExSelectedIds.clear();
  document.getElementById('add-ex-search').value = '';
  renderAddExList();
  openModal('modal-add-ex');
}

function closeAddExerciseModal() {
  clearAddExLongPress();
  state.addExMultiMode = false;
  state.addExSelectedIds.clear();
  closeModal('modal-add-ex');
}

function cancelAddExMultiMode() {
  state.addExMultiMode = false;
  state.addExSelectedIds.clear();
  renderAddExList();
}

function clearAddExLongPress() {
  if (addExLongPressTimer) {
    clearTimeout(addExLongPressTimer);
    addExLongPressTimer = null;
  }
}

function handleAddExPointerDown(e, exId) {
  if (state.addExMultiMode) return;
  if (e.target && e.target.closest && e.target.closest('.add-ex-single-btn')) return;
  addExDidLongPress = false;
  addExPressStart = { x: e.clientX || 0, y: e.clientY || 0 };
  clearAddExLongPress();
  addExLongPressTimer = setTimeout(function() {
    addExDidLongPress = true;
    state.addExMultiMode = true;
    state.addExSelectedIds.add(exId);
    if (navigator.vibrate) { try { navigator.vibrate(25); } catch (err) {} }
    renderAddExList();
  }, 400);
}

function handleAddExPointerMove(e) {
  if (!addExLongPressTimer) return;
  var dx = Math.abs((e.clientX || 0) - addExPressStart.x);
  var dy = Math.abs((e.clientY || 0) - addExPressStart.y);
  if (dx > 10 || dy > 10) clearAddExLongPress();
}

function handleAddExPointerUp() {
  clearAddExLongPress();
}

function handleAddExCardClick(exId) {
  if (addExDidLongPress) {
    addExDidLongPress = false;
    return;
  }
  if (state.addExMultiMode) {
    if (state.addExSelectedIds.has(exId)) state.addExSelectedIds.delete(exId);
    else state.addExSelectedIds.add(exId);
    if (state.addExSelectedIds.size === 0) state.addExMultiMode = false;
    renderAddExList();
  }
}

function renderAddExList() {
  var allEx = state.catalog.exercises || [];
  var parts = ['전체'].concat(Array.from(new Set(allEx.map(function(e) { return e.part; }).filter(Boolean))));
  var q = (document.getElementById('add-ex-search').value || '').trim().toLowerCase();

  var multiMode = state.addExMultiMode;
  var selCount = state.addExSelectedIds.size;

  document.getElementById('add-ex-hint').classList.toggle('hidden', multiMode);
  document.getElementById('add-ex-multi-bar').classList.toggle('hidden', !multiMode);
  document.getElementById('add-ex-multi-top-count').textContent = selCount;

  var footerEl = document.getElementById('add-ex-footer');
  var confirmBtn = document.getElementById('add-ex-confirm-btn');
  footerEl.classList.toggle('hidden', !multiMode);
  confirmBtn.disabled = selCount === 0;
  confirmBtn.textContent = '선택한 ' + selCount + '개 운동 한 번에 추가';

  document.getElementById('add-ex-parts').innerHTML = renderPartFilterChips(parts, state.addExPart, 'setAddExPart');

  var filtered = allEx.filter(function(e) {
    var mp = state.addExPart === '전체' || e.part === state.addExPart;
    var mq = !q || String(e.name || '').toLowerCase().indexOf(q) !== -1 || String(e.part || '').toLowerCase().indexOf(q) !== -1;
    return mp && mq;
  });

  document.getElementById('add-ex-list').innerHTML = filtered.length ? filtered.map(function(e) {
    var ps = getPartStyle(e.part);
    var checked = multiMode && state.addExSelectedIds.has(e.id);
    var eid = esc(e.id);
    return '<div role="button" tabindex="0" class="pick-card add-ex-item ' + (checked ? 'checked' : '') + '" style="--accent-color:' + ps.bar + ';padding:12px 14px 12px 18px;" ' +
      'data-exid="' + eid + '" ' +
      'oncontextmenu="return false;" ' +
      'onpointerdown="handleAddExPointerDown(event,this.dataset.exid)" ' +
      'onpointermove="handleAddExPointerMove(event)" ' +
      'onpointerup="handleAddExPointerUp()" ' +
      'onpointercancel="handleAddExPointerUp()" ' +
      'onclick="handleAddExCardClick(this.dataset.exid)">' +
      '<div class="pick-card-body">' +
        '<div class="pick-card-top">' +
          '<div class="pick-ex-name" style="font-size:15.5px;">' + esc(e.name) + '</div>' +
          '<span class="badge ' + ps.badge + '">' + esc(e.part || '기타') + '</span>' +
        '</div>' +
      '</div>' +
      (multiMode
        ? '<span class="pick-check-box">' + (checked ? '✓' : '') + '</span>'
        : '<button type="button" class="add-ex-single-btn" data-exid="' + eid + '" onclick="event.stopPropagation();selectAddExercise(this.dataset.exid)">+ 추가</button>') +
    '</div>';
  }).join('') : '<div class="empty-box">등록된 운동 종목이 없습니다.</div>';
}

function setAddExPart(pt) { state.addExPart = pt; renderAddExList(); }

function appendExerciseToTarget(found) {
  var isCardio = isCardioExercise(found);
  if (state.addExTarget === 'routine') {
    if (!state.routinePreview) return;
    state.routinePreview.items.push(
      isCardio
        ? { exerciseId: found.id, name: found.name, part: '유산소', isCardio: true, intensity: '', minutes: 20 }
        : { exerciseId: found.id, name: found.name, part: found.part || '기타', isCardio: false, sets: 3, reps: 10 }
    );
  } else if (state.addExTarget === 'editor') {
    var lastW = findLastWeightForExercise(found.name);
    var pName = isCardio ? '유산소' : (found.part || '기타');
    state.dateEditor.exercises.push(
      isCardio
        ? { exerciseId: found.id, name: found.name, part: '유산소', origPart: '유산소', isCardio: true, useTimer: true, intensity: '', minutes: 30, memo: '', memoOpen: false, sets: [{ weight: 0, reps: 10 }] }
        : { exerciseId: found.id, name: found.name, part: pName, origPart: pName, isCardio: false, useTimer: false, intensity: '', minutes: 10, memo: '', memoOpen: false, sets: [{ weight: lastW, reps: 10 }] }
    );
  } else if (state.activeWorkout) {
    state.activeWorkout.exercises.push(createActiveExerciseObj(
      isCardio
        ? { exerciseId: found.id, name: found.name, part: '유산소', isCardio: true, intensity: '', minutes: 30 }
        : { exerciseId: found.id, name: found.name, part: found.part || '기타', isCardio: false, sets: 3, reps: 10 }
    ));
  }
}

function selectAddExercise(exId) {
  var found = (state.catalog.exercises || []).find(function(e) { return e.id === exId; });
  if (!found) return;
  appendExerciseToTarget(found);
  if (state.addExTarget === 'routine') renderRoutineDetailModal();
  else if (state.addExTarget === 'editor') renderDateEditorExercises();
  else if (state.activeWorkout) { saveActiveWorkoutState(); renderActiveWorkout(); }
  closeAddExerciseModal();
  showToast(found.name + ' 종목이 추가되었습니다.', 'success');
}

function confirmAddExMulti() {
  var allEx = state.catalog.exercises || [];
  var selected = allEx.filter(function(e) { return state.addExSelectedIds.has(e.id); });
  if (!selected.length) return;
  selected.forEach(appendExerciseToTarget);
  if (state.addExTarget === 'routine') renderRoutineDetailModal();
  else if (state.addExTarget === 'editor') renderDateEditorExercises();
  else if (state.activeWorkout) { saveActiveWorkoutState(); renderActiveWorkout(); }
  var count = selected.length;
  closeAddExerciseModal();
  showToast(count + '개 운동 종목이 한 번에 추가되었습니다.', 'success');
}

function openFinishWorkoutModal() {
  var aw = state.activeWorkout;
  if (!aw || !aw.exercises.length) { showToast('완료할 운동 종목이 없습니다.', 'warn'); return; }

  var doneSets = 0, totalVol = 0, cardioMins = 0, otherTimerMins = 0;
  aw.exercises.forEach(function(ex) {
    if (isCardioExercise(ex)) cardioMins += parseNum(ex.minutes);
    else if (isTimerModeExercise(ex)) otherTimerMins += parseNum(ex.minutes);
    else {
      var checked = ex.sets.filter(function(s) { return s.done; });
      var list = checked.length ? checked : ex.sets;
      list.forEach(function(s) { doneSets++; totalVol += parseNum(s.weight) * parseNum(s.reps); });
    }
  });

  var summary = ['총 ' + aw.exercises.length + '종목'];
  if (doneSets > 0) summary.push('근력 ' + doneSets + '세트 · 볼륨 ' + totalVol.toLocaleString() + 'kg');
  if (cardioMins > 0) summary.push('유산소 ' + cardioMins + '분');
  if (otherTimerMins > 0) summary.push('타이머 ' + otherTimerMins + '분');
  document.getElementById('finish-summary').textContent = summary.join(' / ');

  document.getElementById('finish-date').value = getTodayStr();
  document.getElementById('finish-review').value = '';
  state.finishRating = 5;
  state.finishRatingIcon = 'star';
  state.finishRoutineSaved = false;
  var fBtn = document.getElementById('finish-save-routine-btn');
  if (fBtn) {
    fBtn.classList.remove('saved');
    fBtn.innerHTML = '⭐ 나만의 운동<br/>등록하기';
  }
  renderRatingPicker('finish', state.finishRatingIcon, state.finishRating, 'setFinishRatingIcon', 'setFinishRating');
  openModal('modal-finish');
}

async function saveActiveWorkoutLog() {
  var aw = state.activeWorkout;
  if (!aw) return;

  var dateStr = document.getElementById('finish-date').value || getTodayStr();
  var review = document.getElementById('finish-review').value.trim();
  var logId = generateLogId(dateStr);

  var exercises = aw.exercises.map(function(ex) {
    var memoStr = String(ex.memo || '').trim();
    if (isTimerModeExercise(ex)) {
      var isTrueCardio = isCardioExercise(ex);
      var mins = getCardioMinutes(ex);
      var cObj = {
        exerciseId: ex.exerciseId || '',
        name: ex.name,
        part: isTrueCardio ? '유산소' : (ex.origPart || ex.part || '기타'),
        isCardio: isTrueCardio,
        intensity: String(ex.intensity || '').trim(),
        minutes: mins > 0 ? mins : 1
      };
      if (!isTrueCardio) cObj.useTimer = true;
      if (memoStr) cObj.memo = memoStr;
      return cObj;
    }
    var checked = ex.sets.filter(function(s) { return s.done; });
    var list = checked.length ? checked : ex.sets;
    var sObj = {
      exerciseId: ex.exerciseId || '',
      name: ex.name,
      part: ex.origPart || ex.part || '기타',
      isCardio: false,
      sets: list.map(function(s) { return { weight: parseNum(s.weight), reps: Math.max(1, parseNum(s.reps) || 1) }; })
    };
    if (memoStr) sObj.memo = memoStr;
    return sObj;
  });

  var logObj = {
    id: logId,
    date: dateStr,
    rating: state.finishRating,
    ratingIcon: state.finishRatingIcon,
    review: review,
    exercises: exercises,
    createdAt: new Date().toISOString()
  };

  try {
    await fbPut('/memberProfiles/' + state.memberId + '/workoutLogs/' + logId + '.json', logObj);
  } catch (err) {
    console.error(err);
    showToast('기록 저장에 실패했습니다. 네트워크를 확인해주세요.', 'error');
    return;
  }

  if (!state.profile.workoutLogs) state.profile.workoutLogs = {};
  state.profile.workoutLogs[logId] = logObj;

  stopRestTimer(true);
  stopAllCardioTimers(true);
  stopElapsedTimer();
  exitReorderMode();
  state.activeWorkout = null;
  clearSavedActiveWorkout();
  updateActiveWorkoutPopup();
  closeModal('modal-finish');

  var parts = dateStr.split('-').map(Number);
  if (parts[0] && parts[1]) { state.calYear = parts[0]; state.calMonth = parts[1] - 1; }
  state.selectedDate = dateStr;
  renderGrowthTab();
  switchTab('home');
  showToast('🎉 오늘 개인 운동이 기록되었습니다!', 'success');
}
