const { app, BrowserWindow, ipcMain, screen } = require('electron')
const path = require('path')
const { getTodos, saveTodos, getIsPinned, saveIsPinned, getBgColor, saveBgColor } = require('./store')

const WIDGET_WIDTH  = 300
const WIDGET_HEIGHT = 460
const MINI_SIZE     = 58
const MARGIN        = 16

let mainWindow

function getBottomRightPos(width, height) {
  const { width: sw, height: sh } = screen.getPrimaryDisplay().workAreaSize
  return { x: sw - width - MARGIN, y: sh - height - MARGIN }
}

function createWindow() {
  const { x, y } = getBottomRightPos(WIDGET_WIDTH, WIDGET_HEIGHT)

  mainWindow = new BrowserWindow({
    width: WIDGET_WIDTH,
    height: WIDGET_HEIGHT,
    x,
    y,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: false,
    resizable: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'))
}

app.whenReady().then(createWindow)

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

ipcMain.handle('load-data', () => ({
  todos:    getTodos(),
  isPinned: getIsPinned(),
  bgColor:  getBgColor()
}))

ipcMain.handle('save-todos',  (_, todos)    => { saveTodos(todos) })
ipcMain.handle('save-pin',    (_, isPinned) => { saveIsPinned(isPinned) })
ipcMain.handle('save-bg',     (_, bgColor)  => { saveBgColor(bgColor) })

ipcMain.handle('minimize-to-mini', () => {
  const { x, y } = getBottomRightPos(MINI_SIZE, MINI_SIZE)
  mainWindow.setSize(MINI_SIZE, MINI_SIZE)
  mainWindow.setPosition(x, y)
})

ipcMain.handle('restore-from-mini', () => {
  const { x, y } = getBottomRightPos(WIDGET_WIDTH, WIDGET_HEIGHT)
  mainWindow.setSize(WIDGET_WIDTH, WIDGET_HEIGHT)
  mainWindow.setPosition(x, y)
})
