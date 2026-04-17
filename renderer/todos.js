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
    updateTodoText, toggleTodoDone, moveTodoUp, moveTodoDown
  }
}
