const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('api', {
  loadData:       ()         => ipcRenderer.invoke('load-data'),
  saveTodos:      (todos)    => ipcRenderer.invoke('save-todos', todos),
  savePin:        (isPinned) => ipcRenderer.invoke('save-pin', isPinned),
  saveBg:         (bgColor)  => ipcRenderer.invoke('save-bg', bgColor),
  minimizeToMini: ()         => ipcRenderer.invoke('minimize-to-mini'),
  restoreFromMini:()         => ipcRenderer.invoke('restore-from-mini')
})
