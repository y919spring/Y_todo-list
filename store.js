const Store = require('electron-store')

const store = new Store({
  schema: {
    todos:    { type: 'array',   default: [] },
    isPinned: { type: 'boolean', default: true },
    bgColor:  { type: 'string',  default: 'army' },
    widgetWidth: { type: 'number', default: 300 },
    widgetHeight: { type: 'number', default: 460 },
    history:  { type: 'array',   default: [] },
    miniSize: { type: 'number',  default: 36 }
  }
})

module.exports = {
  getTodos:     () => store.get('todos', []),
  saveTodos:    (todos) => store.set('todos', todos),
  getIsPinned:  () => store.get('isPinned', true),
  saveIsPinned: (val) => store.set('isPinned', val),
  getBgColor:   () => store.get('bgColor', 'army'),
  saveBgColor:  (val) => store.set('bgColor', val),
  getWidgetWidth:  () => store.get('widgetWidth', 300),
  saveWidgetWidth: (val) => store.set('widgetWidth', val),
  getWidgetHeight:  () => store.get('widgetHeight', 460),
  saveWidgetHeight: (val) => store.set('widgetHeight', val),
  getHistory:  () => store.get('history', []),
  saveHistory: (val) => store.set('history', val),
  getMiniSize:  () => store.get('miniSize', 36),
  saveMiniSize: (val) => store.set('miniSize', val)
}
