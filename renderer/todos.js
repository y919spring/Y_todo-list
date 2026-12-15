function generateId() {
  return Math.random().toString(36).slice(2, 10)
}

function addTodo(todos, text) {
  return [...todos, { id: generateId(), text, color: 'white', font: 'sans', done: false }]
}

function deleteTodo(todos, id) {
  return todos.filter(t => t.id !== id)
}

function updateTodoColor(todos, id, color) {
  return todos.map(t => t.id === id ? { ...t, color } : t)
}

function updateTodoFont(todos, id, font) {
  return todos.map(t => t.id === id ? { ...t, font } : t)
}

function updateTodoText(todos, id, text) {
  return todos.map(t => t.id === id ? { ...t, text } : t)
}

function toggleTodoDone(todos, id) {
  return todos.map(t => t.id === id ? { ...t, done: !t.done } : t)
}

function toggleTodoBold(todos, id) {
  return todos.map(t => t.id === id ? { ...t, bold: !t.bold } : t)
}

// ── 완료 기록 (달력 히스토리) ──────────────────────────
function toDateKey(d) {
  const p = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

function recordDone(history, todo, now = new Date()) {
  return [...history, {
    todoId: todo.id, text: todo.text, color: todo.color,
    date: toDateKey(now), ts: now.getTime()
  }]
}

// 완료 체크를 취소하면 그 할 일의 가장 최근 기록 하나를 지움
function undoDone(history, todoId) {
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].todoId === todoId) return [...history.slice(0, i), ...history.slice(i + 1)]
  }
  return history
}

function countByDate(history) {
  const counts = {}
  history.forEach(h => { counts[h.date] = (counts[h.date] || 0) + 1 })
  return counts
}

function moveTodoUp(todos, id) {
  const idx = todos.findIndex(t => t.id === id)
  if (idx <= 0) return todos
  const result = [...todos]
  ;[result[idx - 1], result[idx]] = [result[idx], result[idx - 1]]
  return result
}

function moveTodoDown(todos, id) {
  const idx = todos.findIndex(t => t.id === id)
  if (idx < 0 || idx === todos.length - 1) return todos
  const result = [...todos]
  ;[result[idx], result[idx + 1]] = [result[idx + 1], result[idx]]
  return result
}

// Dual export: Node/Jest via module.exports, browser via globals
if (typeof module !== 'undefined') {
  module.exports = {
    addTodo, deleteTodo, updateTodoColor, updateTodoFont,
    updateTodoText, toggleTodoDone, toggleTodoBold, moveTodoUp, moveTodoDown,
    toDateKey, recordDone, undoDone, countByDate
  }
}
