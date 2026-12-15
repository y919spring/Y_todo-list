const {
  addTodo, deleteTodo, updateTodoColor, updateTodoFont,
  updateTodoText, toggleTodoDone, toggleTodoBold, moveTodoUp, moveTodoDown,
  toDateKey, recordDone, undoDone, countByDate
} = require('../renderer/todos')

describe('history', () => {
  const day = new Date(2026, 11, 16, 9, 30)
  test('toDateKey uses local date', () => {
    expect(toDateKey(day)).toBe('2026-12-16')
  })
  test('recordDone adds an entry for the day', () => {
    const todo = addTodo([], '독서')[0]
    const h = recordDone([], todo, day)
    expect(h).toHaveLength(1)
    expect(h[0]).toMatchObject({ todoId: todo.id, text: '독서', date: '2026-12-16' })
  })
  test('undoDone removes only the latest entry of that todo', () => {
    const [a, b] = addTodo(addTodo([], 'A'), 'B')
    let h = recordDone([], a, day)
    h = recordDone(h, b, day)
    h = recordDone(h, a, new Date(2026, 11, 17))
    h = undoDone(h, a.id)
    expect(h.map(x => x.date)).toEqual(['2026-12-16', '2026-12-16'])
  })
  test('countByDate counts per day', () => {
    const t = addTodo([], 'A')[0]
    const h = recordDone(recordDone([], t, day), t, day)
    expect(countByDate(h)).toEqual({ '2026-12-16': 2 })
  })
})

describe('toggleTodoBold', () => {
  test('toggles bold on and off', () => {
    const todos = addTodo([], 'Test')
    const on  = toggleTodoBold(todos, todos[0].id)
    expect(on[0].bold).toBe(true)
    const off = toggleTodoBold(on, todos[0].id)
    expect(off[0].bold).toBe(false)
  })
})

describe('addTodo', () => {
  test('adds todo with defaults', () => {
    const result = addTodo([], 'Buy milk')
    expect(result).toHaveLength(1)
    expect(result[0].text).toBe('Buy milk')
    expect(result[0].color).toBe('white')
    expect(result[0].font).toBe('sans')
    expect(result[0].done).toBe(false)
    expect(typeof result[0].id).toBe('string')
  })

  test('appends to existing list', () => {
    const existing = addTodo([], 'First')
    const result   = addTodo(existing, 'Second')
    expect(result).toHaveLength(2)
    expect(result[1].text).toBe('Second')
  })
})

describe('deleteTodo', () => {
  test('removes todo by id', () => {
    const todos  = addTodo([], 'Test')
    const result = deleteTodo(todos, todos[0].id)
    expect(result).toHaveLength(0)
  })

  test('does not mutate original array', () => {
    const todos  = addTodo([], 'Test')
    const result = deleteTodo(todos, todos[0].id)
    expect(todos).toHaveLength(1)
    expect(result).toHaveLength(0)
  })
})

describe('updateTodoColor', () => {
  test('updates color of matching todo', () => {
    const todos  = addTodo([], 'Test')
    const result = updateTodoColor(todos, todos[0].id, 'red')
    expect(result[0].color).toBe('red')
  })
})

describe('updateTodoFont', () => {
  test('updates font of matching todo', () => {
    const todos  = addTodo([], 'Test')
    const result = updateTodoFont(todos, todos[0].id, 'mono')
    expect(result[0].font).toBe('mono')
  })
})

describe('moveTodoUp', () => {
  test('moves todo up one position', () => {
    let todos = addTodo(addTodo([], 'A'), 'B')
    const result = moveTodoUp(todos, todos[1].id)
    expect(result[0].text).toBe('B')
    expect(result[1].text).toBe('A')
  })

  test('does nothing if already first', () => {
    let todos = addTodo(addTodo([], 'A'), 'B')
    const result = moveTodoUp(todos, todos[0].id)
    expect(result[0].text).toBe('A')
  })
})

describe('moveTodoDown', () => {
  test('moves todo down one position', () => {
    let todos = addTodo(addTodo([], 'A'), 'B')
    const result = moveTodoDown(todos, todos[0].id)
    expect(result[0].text).toBe('B')
    expect(result[1].text).toBe('A')
  })

  test('does nothing if already last', () => {
    let todos = addTodo(addTodo([], 'A'), 'B')
    const result = moveTodoDown(todos, todos[1].id)
    expect(result[1].text).toBe('B')
  })
})

describe('updateTodoText', () => {
  test('updates text of matching todo', () => {
    const todos  = addTodo([], 'Original')
    const result = updateTodoText(todos, todos[0].id, 'Updated')
    expect(result[0].text).toBe('Updated')
  })

  test('does not mutate original array', () => {
    const todos = addTodo([], 'Original')
    updateTodoText(todos, todos[0].id, 'Updated')
    expect(todos[0].text).toBe('Original')
  })
})

describe('toggleTodoDone', () => {
  test('sets done to true when false', () => {
    const todos  = addTodo([], 'Test')
    const result = toggleTodoDone(todos, todos[0].id)
    expect(result[0].done).toBe(true)
  })

  test('sets done to false when true', () => {
    const todos  = addTodo([], 'Test')
    const once   = toggleTodoDone(todos, todos[0].id)
    const result = toggleTodoDone(once, once[0].id)
    expect(result[0].done).toBe(false)
  })

  test('does not mutate original array', () => {
    const todos = addTodo([], 'Test')
    toggleTodoDone(todos, todos[0].id)
    expect(todos[0].done).toBe(false)
  })
})
