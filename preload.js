const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('api', {
  loadData:       ()         => ipcRenderer.invoke('load-data'),
  saveTodos:      (todos)    => ipcRenderer.invoke('save-todos', todos),
  savePin:        (isPinned) => ipcRenderer.invoke('save-pin', isPinned),
  saveBg:         (bgColor)  => ipcRenderer.invoke('save-bg', bgColor),
  saveHistory:    (history)  => ipcRenderer.invoke('save-history', history),
  minimizeToMini: ()         => ipcRenderer.invoke('minimize-to-mini'),
  restoreFromMini:(height)   => ipcRenderer.invoke('restore-from-mini', height),
  fitHeight:      (height)   => ipcRenderer.invoke('fit-height', height),
  setClickThrough:(on)       => ipcRenderer.invoke('set-click-through', on),
  setSize:        (w, h, save) => ipcRenderer.invoke('set-size', w, h, save),
  setAutoHide:    (on)       => ipcRenderer.invoke('set-auto-hide', on),
  setSlid:        (on)       => ipcRenderer.invoke('set-slid', on),
  onHover:        (cb)       => ipcRenderer.on('hover', (_, inside) => cb(inside)),
  setMiniSize:    (n, save)  => ipcRenderer.invoke('set-mini-size', n, save),
  dragStart:      ()         => ipcRenderer.invoke('drag-start'),
  dragMove:       (dx, dy)   => ipcRenderer.invoke('drag-move', dx, dy),
  dragEnd:        ()         => ipcRenderer.invoke('drag-end')
})
