jest.mock('electron-store', () => {
  return jest.fn().mockImplementation(() => ({
    get: jest.fn((key, def) => def),
    set: jest.fn()
  }))
})

const { getTodos, saveTodos, getIsPinned, saveIsPinned, getBgColor, saveBgColor } = require('../store')

describe('store', () => {
  test('getTodos returns empty array by default', () => {
    expect(getTodos()).toEqual([])
  })

  test('saveTodos calls store.set with todos', () => {
    const Store = require('electron-store')
    const instance = Store.mock.results[0].value
    const todos = [{ id: '1', text: 'test' }]
    saveTodos(todos)
    expect(instance.set).toHaveBeenCalledWith('todos', todos)
  })

  test('getIsPinned returns true by default', () => {
    expect(getIsPinned()).toBe(true)
  })

  test('saveIsPinned calls store.set with boolean', () => {
    const Store = require('electron-store')
    const instance = Store.mock.results[0].value
    saveIsPinned(false)
    expect(instance.set).toHaveBeenCalledWith('isPinned', false)
  })

  test('getBgColor returns army by default', () => {
    expect(getBgColor()).toBe('army')
  })

  test('saveBgColor calls store.set with bgColor', () => {
    const Store = require('electron-store')
    const instance = Store.mock.results[0].value
    saveBgColor('navy')
    expect(instance.set).toHaveBeenCalledWith('bgColor', 'navy')
  })
})
