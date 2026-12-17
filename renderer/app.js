;(async () => {
  // ── State ────────────────────────────────────────────────────────────
  const data    = await window.api.loadData()
  let todos     = data.todos
  let isPinned  = data.isPinned
  let bgColor   = data.bgColor || 'army'
  let history   = data.history || []
  let activePopup = null

  // ── DOM refs ─────────────────────────────────────────────────────────
  const widget     = document.getElementById('widget')
  const todoList   = document.getElementById('todo-list')
  const addInput   = document.getElementById('add-input')
  const btnAdd     = document.getElementById('btn-add')
  const btnPin     = document.getElementById('btn-pin')
  const btnBg      = document.getElementById('btn-bg')
  const btnMin     = document.getElementById('btn-minimize')
  const miniBox    = document.getElementById('mini-box')
  const miniCount  = document.getElementById('mini-count')
  const colorPopup = document.getElementById('color-popup')
  const fontPopup  = document.getElementById('font-popup')
  const bgPopup    = document.getElementById('bg-popup')

  // ── Helpers ───────────────────────────────────────────────────────────
  function escapeHtml(str) {
    const div = document.createElement('div')
    div.appendChild(document.createTextNode(str))
    return div.innerHTML
  }

  function updatePinUI() {
    btnPin.classList.toggle('unpinned', !isPinned)
    btnPin.title = isPinned ? '고정 해제' : '고정'
  }

  function applyBgColor(key) {
    widget.dataset.bg = key
    miniBox.dataset.bg = key
    bgColor = key
    bgPopup.querySelectorAll('.bg-dot').forEach(d => {
      d.classList.toggle('active', d.dataset.bg === key)
    })
  }

  // ── Render ────────────────────────────────────────────────────────────
  function render() {
    todoList.innerHTML = ''
    const sorted = [...todos.filter(t => !t.done), ...todos.filter(t => t.done)]
    sorted.forEach(todo => {
      const item = document.createElement('div')
      item.className = `todo-item color-${todo.color} font-${todo.font}${todo.done ? ' done' : ''}${todo.bold ? ' bold' : ''}`
      item.dataset.id = todo.id
      item.innerHTML = `
        <div class="todo-check${todo.done ? ' checked' : ''}" data-action="check"></div>
        <span class="todo-text">${escapeHtml(todo.text)}</span>
        <div class="item-actions">
          <button data-action="color" title="색상">🎨</button>
          <button data-action="font"  title="폰트">Aa</button>
          <button data-action="bold"  title="굵게" class="${todo.bold ? 'on' : ''}"><b>B</b></button>
          <button data-action="up"    title="위로">▲</button>
          <button data-action="down"  title="아래">▼</button>
          <button data-action="delete" title="삭제">✕</button>
        </div>`
      todoList.appendChild(item)
    })
    const left = todos.filter(t => !t.done).length
    miniBox.querySelectorAll('.minibox-count').forEach(el => { el.textContent = left ? `${left}` : '✓' })
    miniBox.classList.toggle('all-done', left === 0)
    updatePinUI()
  }

  // ── Save + re-render ──────────────────────────────────────────────────
  async function save() {
    await window.api.saveTodos(todos)
    render()
  }

  // ── Add todo ──────────────────────────────────────────────────────────
  function handleAdd() {
    const text = addInput.value.trim()
    if (!text) return
    todos = addTodo(todos, text)
    addInput.value = ''
    save()
  }

  btnAdd.addEventListener('click', handleAdd)
  addInput.addEventListener('keydown', e => { if (e.key === 'Enter') handleAdd() })

  // ── Item action delegation ────────────────────────────────────────────
  todoList.addEventListener('click', e => {
    const btn = e.target.closest('[data-action]')
    if (!btn) return
    const id     = btn.closest('.todo-item').dataset.id
    const action = btn.dataset.action

    if (action === 'check') {
      const before = todos.find(t => t.id === id)
      todos = toggleTodoDone(todos, id)
      history = before && !before.done ? recordDone(history, before) : undoDone(history, id)
      window.api.saveHistory(history)
      save()
    } else if (action === 'delete') {
      todos = deleteTodo(todos, id)
      save()
    } else if (action === 'bold') {
      todos = toggleTodoBold(todos, id)
      save()
    } else if (action === 'up') {
      todos = moveTodoUp(todos, id)
      save()
    } else if (action === 'down') {
      todos = moveTodoDown(todos, id)
      save()
    } else if (action === 'color') {
      showColorPopup(btn, id)
    } else if (action === 'font') {
      showFontPopup(btn, id)
    }
  })

  // ── Inline edit (double-click todo text) ─────────────────────────────
  todoList.addEventListener('dblclick', e => {
    const span = e.target.closest('.todo-text')
    if (!span) return
    const item = span.closest('.todo-item')
    const id   = item.dataset.id
    const originalText = span.textContent

    const input = document.createElement('input')
    input.className = 'todo-edit-input'
    input.value = originalText
    span.replaceWith(input)
    input.focus()
    input.select()

    let committed = false
    function commit() {
      if (committed) return
      committed = true
      const newText = input.value.trim()
      if (newText && newText !== originalText) {
        todos = updateTodoText(todos, id, newText)
        save()
      } else {
        input.replaceWith(span)
      }
    }

    input.addEventListener('keydown', e => {
      if (e.key === 'Enter')  { e.preventDefault(); commit() }
      if (e.key === 'Escape') { committed = true; input.replaceWith(span) }
    })
    input.addEventListener('blur', commit)
  })

  // ── Popups ────────────────────────────────────────────────────────────
  function closePopups() {
    colorPopup.classList.add('hidden')
    fontPopup.classList.add('hidden')
    bgPopup.classList.add('hidden')
    activePopup = null
  }

  function positionPopup(popup, anchor) {
    const rect = anchor.getBoundingClientRect()
    popup.style.top  = (rect.bottom + 4) + 'px'
    popup.style.left = '0px'           // 일단 표시해서 실제 너비 측정
    popup.classList.remove('hidden')
    // 창 아래로 넘치면 버튼 위쪽에 표시 (창 크기를 위젯에 딱 맞췄기 때문)
    if (rect.bottom + 4 + popup.offsetHeight > window.innerHeight) {
      popup.style.top = Math.max(2, rect.top - popup.offsetHeight - 4) + 'px'
    }
    const popupW = popup.offsetWidth
    const left   = Math.min(rect.left, window.innerWidth - popupW - 4)
    popup.style.left = Math.max(2, left) + 'px'
  }

  function showColorPopup(anchor, todoId) {
    closePopups()
    activePopup = { type: 'color', todoId }
    positionPopup(colorPopup, anchor)
  }

  function showFontPopup(anchor, todoId) {
    closePopups()
    activePopup = { type: 'font', todoId }
    const todo = todos.find(t => t.id === todoId)
    fontPopup.querySelectorAll('.font-opt').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.font === todo?.font)
    })
    positionPopup(fontPopup, anchor)
  }

  function showBgPopup(anchor) {
    closePopups()
    activePopup = { type: 'bg' }
    positionPopup(bgPopup, anchor)
  }

  colorPopup.addEventListener('click', e => {
    const dot = e.target.closest('.color-dot')
    if (!dot || !activePopup) return
    todos = updateTodoColor(todos, activePopup.todoId, dot.dataset.color)
    save()
    closePopups()
  })

  fontPopup.addEventListener('click', e => {
    const opt = e.target.closest('.font-opt')
    if (!opt || !activePopup) return
    todos = updateTodoFont(todos, activePopup.todoId, opt.dataset.font)
    save()
    closePopups()
  })

  bgPopup.addEventListener('click', async e => {
    const dot = e.target.closest('.bg-dot')
    if (!dot || !activePopup) return
    applyBgColor(dot.dataset.bg)
    await window.api.saveBg(bgColor)
    closePopups()
  })

  btnBg.addEventListener('click', () => showBgPopup(btnBg))

  document.addEventListener('click', e => {
    if (
      !colorPopup.contains(e.target) &&
      !fontPopup.contains(e.target) &&
      !bgPopup.contains(e.target) &&
      !e.target.closest('[data-action="color"]') &&
      !e.target.closest('[data-action="font"]') &&
      !e.target.closest('#btn-bg')
    ) {
      closePopups()
    }
  })

  // ── Pin ───────────────────────────────────────────────────────────────
  btnPin.addEventListener('click', async () => {
    isPinned = !isPinned
    updatePinUI()
    await window.api.savePin(isPinned)
  })

  // ── 제목 줄 끌어서 위젯 옮기기 ─────────────────────────────────────
  // (Windows의 '창 끌기 영역'을 쓰면 그 위에서 마우스 신호가 사라져 자동 숨김이 오작동해서 직접 처리)
  const header = document.getElementById('drag-region')
  let headerDrag = null
  header.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.target.closest('button')) return
    e.preventDefault()
    header.setPointerCapture(e.pointerId)
    header.classList.add('dragging')
    headerDrag = { sx: e.screenX, sy: e.screenY, dx: 0, dy: 0, raf: 0 }
    window.api.dragStart()
  })
  header.addEventListener('pointermove', e => {
    if (!headerDrag) return
    headerDrag.dx = e.screenX - headerDrag.sx
    headerDrag.dy = e.screenY - headerDrag.sy
    if (!headerDrag.raf) headerDrag.raf = requestAnimationFrame(() => {
      if (!headerDrag) return
      headerDrag.raf = 0
      window.api.dragMove(headerDrag.dx, headerDrag.dy)
    })
  })
  const endHeaderDrag = () => {
    if (!headerDrag) return
    const d = headerDrag; headerDrag = null
    if (d.raf) cancelAnimationFrame(d.raf)
    header.classList.remove('dragging')
    window.api.dragMove(d.dx, d.dy)
    window.api.dragEnd()
  }
  header.addEventListener('pointerup', endHeaderDrag)
  header.addEventListener('pointercancel', endHeaderDrag)

  // ── 고정 해제 시 자동 숨김 ─────────────────────────────────────────
  // 창 = 위젯 크기라서, 마우스가 창을 떠나는 순간(mouseleave) 바로 숨고
  // 숨은 동안엔 오른쪽 손잡이에 마우스가 닿는 순간(mouseenter) 바로 나옴
  function slideOut() {
    if (isPinned || widget.classList.contains('slid-out') || widget.classList.contains('hidden')) return
    if (drag || headerDrag) return                     // 크기 조절·옮기는 중엔 숨지 않음
    const ae = document.activeElement
    if (ae && ae.tagName === 'INPUT' && ae !== addInput) return   // 할 일 수정 중엔 숨지 않음
    if (ae === addInput && addInput.value.trim()) return          // 입력 중인 글자가 있으면 숨지 않음
    closePopups()
    if (ae && ae.blur) ae.blur()
    widget.classList.add('slid-out')
    window.api.setSlid(true)
    window.api.setClickThrough(true)
  }
  function slideIn() {
    if (!widget.classList.contains('slid-out')) return
    widget.classList.remove('slid-out')
    window.api.setSlid(false)
    window.api.setClickThrough(false)
  }
  document.documentElement.addEventListener('mouseleave', slideOut)
  widget.addEventListener('mouseenter', slideIn)
  widget.addEventListener('mousemove', slideIn)      // 혹시 mouseenter를 놓쳐도 움직이면 나옴

  // 고정 버튼을 누르면 바로 나오게
  btnPin.addEventListener('click', () => { if (isPinned) slideIn() })

  // ── 크기 조절 (왼쪽=넓이, 위쪽=높이, 왼쪽 위 모서리=둘 다) ─────────
  let drag = null
  function dragSize(e) {
    const dx = drag.startX - e.screenX, dy = drag.startY - e.screenY
    return {
      w: drag.dir.includes('w') ? drag.startW + dx : null,
      h: drag.dir.includes('h') ? drag.startH + dy : null
    }
  }
  document.querySelectorAll('.resize-handle').forEach(handle => {
    handle.addEventListener('pointerdown', e => {
      e.preventDefault()
      closePopups()
      handle.setPointerCapture(e.pointerId)
      handle.classList.add('dragging')
      drag = { handle, dir: handle.dataset.dir, startX: e.screenX, startY: e.screenY,
               startW: window.innerWidth, startH: window.innerHeight, pending: null, raf: 0 }
    })
    handle.addEventListener('pointermove', e => {
      if (!drag) return
      drag.pending = dragSize(e)
      if (!drag.raf) {
        drag.raf = requestAnimationFrame(() => {
          if (!drag) return
          drag.raf = 0
          window.api.setSize(drag.pending.w, drag.pending.h, false)
        })
      }
    })
    const end = e => {
      if (!drag) return
      const { w, h } = dragSize(e)
      if (drag.raf) cancelAnimationFrame(drag.raf)
      drag.handle.classList.remove('dragging')
      drag = null
      window.api.setSize(w, h, true)
    }
    handle.addEventListener('pointerup', end)
    handle.addEventListener('pointercancel', end)
  })

  // ── 창 높이를 위젯 높이에 맞춤 ──────────────────────────────────────
  function fitWindow() {
    if (widget.classList.contains('hidden')) return
    window.api.fitHeight(widget.getBoundingClientRect().height)
  }
  // (높이 자동 맞춤은 끔: 넓이를 바꿔도 위젯 위치·높이가 고정되도록)

  // ── Minimize → mini-box ───────────────────────────────────────────────
  btnMin.addEventListener('click', async () => {
    closePopups()
    widget.classList.remove('slid-out')
    widget.classList.add('hidden')
    miniBox.classList.remove('hidden')
    await window.api.minimizeToMini()
    corgi.start()
  })

  // ── 최소화 상자: 끌면 옮기기, 더블클릭하면 바로 열기 ──────────────
  // (살짝 손이 떨려도 '옮기기'로 처리되지 않게 4px 이상 움직여야 이동)
  const DRAG_THRESHOLD = 4
  const DBL_MS = 400
  let miniDrag = null
  let lastClick = 0

  async function restoreWidget() {
    lastClick = 0
    corgi.stop()
    miniBox.classList.add('hidden')
    widget.classList.remove('hidden')
    await window.api.restoreFromMini()
  }

  miniBox.addEventListener('pointerdown', e => {
    if (e.button !== 0) return
    miniBox.setPointerCapture(e.pointerId)
    miniDrag = { sx: e.screenX, sy: e.screenY, raf: 0, dx: 0, dy: 0, moving: false }
  })
  miniBox.addEventListener('pointermove', e => {
    if (!miniDrag) return
    miniDrag.dx = e.screenX - miniDrag.sx
    miniDrag.dy = e.screenY - miniDrag.sy
    if (!miniDrag.moving) {
      if (Math.hypot(miniDrag.dx, miniDrag.dy) < DRAG_THRESHOLD) return
      miniDrag.moving = true
      window.api.dragStart()
    }
    if (!miniDrag.raf) {
      miniDrag.raf = requestAnimationFrame(() => {
        if (!miniDrag) return
        miniDrag.raf = 0
        window.api.dragMove(miniDrag.dx, miniDrag.dy)
      })
    }
  })
  function endMiniDrag(e) {
    if (!miniDrag) return
    const d = miniDrag
    miniDrag = null
    if (d.raf) cancelAnimationFrame(d.raf)
    if (d.moving) {
      window.api.dragMove(d.dx, d.dy)
      window.api.dragEnd()
      lastClick = 0
      return
    }
    if (e.type !== 'pointerup') return
    // 움직이지 않은 클릭 → 두 번째 클릭이면 바로 열기
    const now = Date.now()
    if (now - lastClick < DBL_MS) restoreWidget()
    else lastClick = now
  }
  // 마우스 휠로 캐릭터 크기 조절 (위로 굴리면 커지고 아래로 굴리면 작아짐)
  let miniSaveTimer = 0
  let miniSizeNow = 0
  miniBox.addEventListener('wheel', async e => {
    e.preventDefault()
    const step = e.deltaY < 0 ? 4 : -4
    if (!miniSizeNow) miniSizeNow = window.innerWidth
    miniSizeNow = await window.api.setMiniSize(miniSizeNow + step, false)
    clearTimeout(miniSaveTimer)
    miniSaveTimer = setTimeout(() => window.api.setMiniSize(miniSizeNow, true), 400)
  }, { passive: false })

  miniBox.addEventListener('pointerup', endMiniDrag)
  miniBox.addEventListener('pointercancel', endMiniDrag)

  // ── 달력 히스토리 ────────────────────────────────────────────────────
  const btnCal      = document.getElementById('btn-cal')
  const calView     = document.getElementById('cal-view')
  const calTitle    = document.getElementById('cal-title')
  const calGrid     = document.getElementById('cal-grid')
  const calDayTitle = document.getElementById('cal-day-title')
  const calDayList  = document.getElementById('cal-day-list')
  const addRow      = document.getElementById('add-row')
  const today       = () => toDateKey(new Date())
  let calMonth      = new Date(); calMonth.setDate(1)
  let calSelected   = today()

  function renderCalendar() {
    const y = calMonth.getFullYear(), m = calMonth.getMonth()
    calTitle.textContent = `${y}년 ${m + 1}월`
    const counts = countByDate(history)
    const firstDow = new Date(y, m, 1).getDay()
    const days = new Date(y, m + 1, 0).getDate()
    let html = ['일','월','화','수','목','금','토']
      .map((d, i) => `<div class="cal-dow${i === 0 ? ' sun' : i === 6 ? ' sat' : ''}">${d}</div>`).join('')
    for (let i = 0; i < firstDow; i++) html += '<div class="cal-cell empty"></div>'
    for (let d = 1; d <= days; d++) {
      const key = toDateKey(new Date(y, m, d))
      const n = counts[key] || 0
      const lvl = n === 0 ? 0 : n < 2 ? 1 : n < 4 ? 2 : 3
      const cls = ['cal-cell', `lvl-${lvl}`,
        key === today() ? 'today' : '', key === calSelected ? 'selected' : ''].join(' ')
      html += `<button class="${cls}" data-date="${key}" title="${n ? n + '개 완료' : ''}">
        <span class="cal-num">${d}</span>${n ? `<span class="cal-count">${n}</span>` : ''}</button>`
    }
    calGrid.innerHTML = html
    renderDayList()
  }

  function renderDayList() {
    const [, mm, dd] = calSelected.split('-')
    const items = history.filter(h => h.date === calSelected).sort((a, b) => a.ts - b.ts)
    calDayTitle.textContent = `${Number(mm)}월 ${Number(dd)}일 · 완료 ${items.length}개`
    calDayList.innerHTML = items.length
      ? items.map(h => {
          const t = new Date(h.ts)
          const hm = `${String(t.getHours()).padStart(2,'0')}:${String(t.getMinutes()).padStart(2,'0')}`
          return `<div class="cal-done color-${h.color || 'white'}">
            <span class="cal-done-text">${escapeHtml(h.text)}</span>
            <span class="cal-done-time">${hm}</span></div>`
        }).join('')
      : '<div class="cal-empty">이 날 완료한 일이 없어요</div>'
  }

  function setCalendarOpen(open) {
    closePopups()
    calView.classList.toggle('hidden', !open)
    todoList.classList.toggle('hidden', open)
    addRow.classList.toggle('hidden', open)
    btnCal.classList.toggle('active', open)
    if (open) {
      calMonth = new Date(); calMonth.setDate(1)
      calSelected = today()
      renderCalendar()
    }
  }

  btnCal.addEventListener('click', () => setCalendarOpen(calView.classList.contains('hidden')))
  document.getElementById('cal-prev').addEventListener('click', () => {
    calMonth.setMonth(calMonth.getMonth() - 1); renderCalendar()
  })
  document.getElementById('cal-next').addEventListener('click', () => {
    calMonth.setMonth(calMonth.getMonth() + 1); renderCalendar()
  })
  calGrid.addEventListener('click', e => {
    const cell = e.target.closest('.cal-cell[data-date]')
    if (!cell) return
    calSelected = cell.dataset.date
    renderCalendar()
  })

  // ── 코기 캐릭터 애니메이션 ──────────────────────────────────────────
  // 공 물고 있기 → (가끔) 공 떨어뜨림 → 데굴데굴 굴러감 → 혀 내밀고 기다림
  // → 공이 굴러 돌아와 통! 입으로. 그 사이 눈 깜빡임과 귀여운 동작.
  const corgi = (() => {
    const dog    = document.getElementById('mini-dog')
    const hold   = document.getElementById('mini-hold')
    const tongue = document.getElementById('mini-tongue')
    const blink  = document.getElementById('mini-blink')
    const ball   = document.getElementById('mini-ball')
    const mouthCount = document.getElementById('mini-count')
    const MOUTH  = { x: 0.476, y: 0.750 }      // 입에 문 공 중심 (상자 비율)
    const GROUND = { x: 0.44,  y: 0.885 }      // 바닥에 떨어진 공 중심
    const BALL_D = 0.212                       // 공 지름 (상자 비율)
    let running = false, timers = [], anims = [], hasBall = true

    const rand  = (a, b) => a + Math.random() * (b - a)
    const wait  = ms => new Promise(r => timers.push(setTimeout(r, ms)))
    const W     = () => miniBox.clientWidth || window.innerWidth
    // 공 중심 좌표(비율) → transform
    const at = (x, y, rot = 0, sc = 1) => {
      const w = W(), d = BALL_D * w
      return `translate(${x * w - d / 2}px, ${y * w - d / 2}px) rotate(${rot}deg) scale(${sc})`
    }
    const lastAnim = new Map()
    function play(el, frames, opts) {
      const a = el.animate(frames, { fill: 'forwards', ...opts })
      const prev = lastAnim.get(el)          // 이전 애니메이션은 정리 (계속 쌓이지 않게)
      if (prev && prev !== a) { try { prev.cancel() } catch {} }
      lastAnim.set(el, a)
      anims = anims.filter(x => x.playState !== 'idle').concat(a)
      return a.finished.catch(() => {})
    }
    function showBall(on) {
      hasBall = on
      hold.classList.toggle('hidden', !on)
      tongue.classList.toggle('hidden', on)
      mouthCount.classList.toggle('hidden', !on)   // 공이 입에 없으면 입 위 숫자도 숨김
    }

    // 눈 깜빡임 (가끔 두 번)
    async function blinkLoop() {
      while (running) {
        await wait(rand(2500, 5500))
        if (!running) break
        const times = Math.random() < 0.3 ? 2 : 1
        for (let i = 0; i < times; i++) {
          blink.classList.add('on');    await wait(110)
          blink.classList.remove('on'); await wait(140)
        }
      }
    }

    // 귀여운 동작들
    const moves = {
      tilt:   () => play(dog, [{ transform: 'rotate(0)' }, { transform: 'rotate(-9deg)' },
                               { transform: 'rotate(-9deg)', offset: .7 }, { transform: 'rotate(0)' }],
                             { duration: 1400, easing: 'ease-in-out', fill: 'none' }),
      tiltR:  () => play(dog, [{ transform: 'rotate(0)' }, { transform: 'rotate(9deg)' },
                               { transform: 'rotate(9deg)', offset: .7 }, { transform: 'rotate(0)' }],
                             { duration: 1400, easing: 'ease-in-out', fill: 'none' }),
      hop:    () => play(dog, [{ transform: 'translateY(0) scale(1,1)' },
                               { transform: 'translateY(2%) scale(1.06,.92)', offset: .15 },
                               { transform: 'translateY(-14%) scale(.96,1.05)', offset: .45 },
                               { transform: 'translateY(0) scale(1.05,.94)', offset: .8 },
                               { transform: 'translateY(0) scale(1,1)' }],
                             { duration: 650, easing: 'ease-out', fill: 'none' }),
      wiggle: () => play(dog, [{ transform: 'rotate(0)' }, { transform: 'rotate(-7deg)' }, { transform: 'rotate(7deg)' },
                               { transform: 'rotate(-6deg)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(0)' }],
                             { duration: 700, easing: 'ease-in-out', fill: 'none' }),
      nod:    () => play(dog, [{ transform: 'translateY(0)' }, { transform: 'translateY(3%) rotate(2deg)' },
                               { transform: 'translateY(0)' }, { transform: 'translateY(3%) rotate(-2deg)' },
                               { transform: 'translateY(0)' }],
                             { duration: 800, easing: 'ease-in-out', fill: 'none' })
    }
    const randomMove = () => {
      const k = Object.keys(moves)
      return moves[k[Math.floor(Math.random() * k.length)]]()
    }

    // 공 떨어뜨리고 굴러가기
    async function dropAndRoll() {
      showBall(false)
      ball.classList.remove('hidden')
      const { x, y } = MOUTH, g = GROUND
      // 툭 떨어짐
      await play(ball, [{ transform: at(x, y) }, { transform: at(g.x, g.y, -30) }],
                 { duration: 380, easing: 'cubic-bezier(.5,0,1,1)' })
      // 통통
      await play(ball, [{ transform: at(g.x, g.y, -30) }, { transform: at(g.x - .05, g.y - .12, -70) },
                        { transform: at(g.x - .1, g.y, -110) }],
                 { duration: 420, easing: 'ease-in-out' })
      await play(ball, [{ transform: at(g.x - .1, g.y, -110) }, { transform: at(g.x - .14, g.y - .04, -140) },
                        { transform: at(g.x - .18, g.y, -170) }],
                 { duration: 260, easing: 'ease-in-out' })
      // 데굴데굴 왼쪽으로
      await play(ball, [{ transform: at(g.x - .18, g.y, -170) }, { transform: at(-.3, g.y + .02, -900) }],
                 { duration: 1500, easing: 'cubic-bezier(.3,0,.7,1)' })
    }

    // 공이 굴러 돌아와서 입으로 쏙
    async function rollBackAndCatch() {
      const g = GROUND
      await play(ball, [{ transform: at(-.3, g.y, -720) }, { transform: at(.30, g.y, 0) }],
                 { duration: 1500, easing: 'cubic-bezier(.2,.6,.4,1)' })
      moves.hop()
      await play(ball, [{ transform: at(.30, g.y, 0) }, { transform: at(.40, .58, 120) },
                        { transform: at(MOUTH.x, MOUTH.y, 180) }],
                 { duration: 520, easing: 'ease-out' })
      ball.classList.add('hidden')
      showBall(true)
      await moves.wiggle()
    }

    async function mainLoop() {
      while (running) {
        // 공 물고 놀기: 귀여운 동작 몇 번
        const n = Math.floor(rand(2, 4))
        for (let i = 0; i < n && running; i++) {
          await wait(rand(2200, 4200)); if (!running) return
          await randomMove()
        }
        await wait(rand(800, 1800)); if (!running) return
        // 공 떨어뜨림
        await moves.nod()
        if (!running) return
        await dropAndRoll()
        // 공 기다리기: 고개 갸웃
        await wait(500); if (!running) return
        await moves.tilt()
        await wait(rand(1500, 3000)); if (!running) return
        if (Math.random() < .6) await moves.tiltR()
        await wait(600); if (!running) return
        await rollBackAndCatch()
      }
    }

    function reset() {
      timers.forEach(clearTimeout); timers = []
      anims.forEach(a => { try { a.cancel() } catch {} }); anims = []
      blink.classList.remove('on')
      ball.classList.add('hidden')
      showBall(true)
    }

    return {
      start() {
        if (running) return
        reset(); running = true
        blinkLoop(); mainLoop()
      },
      stop() { running = false; reset() }
    }
  })()

  // ── Init ──────────────────────────────────────────────────────────────
  applyBgColor(bgColor)
  render()
})()
