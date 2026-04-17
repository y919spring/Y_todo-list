const {
  addTodo, deleteTodo, updateTodoColor, updateTodoFont,
  updateTodoText, toggleTodoDone, moveTodoUp, moveTodoDown
} = require('../renderer/todos')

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
