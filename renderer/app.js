;(async () => {
  // ── State ────────────────────────────────────────────────────────────
  const data    = await window.api.loadData()
  let todos     = data.todos
  let isPinned  = data.isPinned
  let bgColor   = data.bgColor || 'army'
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
      item.className = `todo-item color-${todo.color} font-${todo.font}${todo.done ? ' done' : ''}`
      item.dataset.id = todo.id
      item.innerHTML = `
        <div class="todo-check${todo.done ? ' checked' : ''}" data-action="check"></div>
        <span class="todo-text">${escapeHtml(todo.text)}</span>
        <div class="item-actions">
          <button data-action="color" title="색상">🎨</button>
          <button data-action="font"  title="폰트">Aa</button>
          <button data-action="up"    title="위로">▲</button>
          <button data-action="down"  title="아래">▼</button>
          <button data-action="delete" title="삭제">✕</button>
        </div>`
      todoList.appendChild(item)
    })
    miniCount.textContent = `${todos.length}`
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
      todos = toggleTodoDone(todos, id)
      save()
    } else if (action === 'delete') {
      todos = deleteTodo(todos, id)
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

  // ── Slide (unpin + mouseleave) ────────────────────────────────────────
  widget.addEventListener('mouseleave', () => {
    if (!isPinned) widget.classList.add('slid-out')
  })

  widget.addEventListener('mouseenter', () => {
    widget.classList.remove('slid-out')
  })

  // ── Minimize → mini-box ───────────────────────────────────────────────
  btnMin.addEventListener('click', async () => {
    widget.classList.add('hidden')
    miniBox.classList.remove('hidden')
    await window.api.minimizeToMini()
  })

  // ── Restore (double-click mini-box) ──────────────────────────────────
  miniBox.addEventListener('dblclick', async () => {
    miniBox.classList.add('hidden')
    widget.classList.remove('hidden')
    await window.api.restoreFromMini()
  })

  // ── Init ──────────────────────────────────────────────────────────────
  applyBgColor(bgColor)
  render()
})()
