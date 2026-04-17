const Store = require('electron-store')

const store = new Store({
  schema: {
    todos:    { type: 'array',   default: [] },
    isPinned: { type: 'boolean', default: true },
    bgColor:  { type: 'string',  default: 'army' }
  }
})

module.exports = {
  getTodos:     () => store.get('todos', []),
  saveTodos:    (todos) => store.set('todos', todos),
  getIsPinned:  () => store.get('isPinned', true),
  saveIsPinned: (val) => store.set('isPinned', val),
  getBgColor:   () => store.get('bgColor', 'army'),
  saveBgColor:  (val) => store.set('bgColor', val)
}
