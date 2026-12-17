const { app, BrowserWindow, ipcMain, screen } = require('electron')
const path = require('path')
const { getTodos, saveTodos, getIsPinned, saveIsPinned, getBgColor, saveBgColor,
        getWidgetWidth, saveWidgetWidth, getWidgetHeight, saveWidgetHeight,
        getHistory, saveHistory, getMiniSize, saveMiniSize } = require('./store')

const MIN_WIDTH     = 200
const MAX_WIDTH     = 420
let   widgetWidth   = 300
let   widgetHeight  = 460
const MIN_HEIGHT    = 180
const MAX_HEIGHT    = 1000
const MINI_MIN      = 28
const MINI_MAX      = 120
let   miniSize      = 36
const MARGIN        = 16

let mainWindow
let isMini = false
let dragStart = null
// 창의 오른쪽 아래 모서리 위치를 직접 기억 (크기가 바뀌어도 이 점은 고정)
let anchor = null   // { right, bottom }

function getBottomRightPos(width, height) {
  const { width: sw, height: sh } = screen.getPrimaryDisplay().workAreaSize
  return { x: sw - width - MARGIN, y: sh - height - MARGIN }
}

// 오른쪽 아래 모서리를 고정한 채 크기만 바꿈
// (setResizable을 껐다 켜면 Windows에서 창이 조금씩 커지며 위로 밀리는 문제가 있어 쓰지 않음)
function setWindowBounds(width, height) {
  if (!mainWindow) return
  width = Math.round(width); height = Math.round(height)
  let x = anchor.right - width, y = anchor.bottom - height
  // 화면 밖으로 나가지 않게
  const wa = screen.getDisplayNearestPoint({ x: anchor.right, y: anchor.bottom }).workArea
  x = Math.min(Math.max(x, wa.x), wa.x + wa.width - width)
  y = Math.min(Math.max(y, wa.y), wa.y + wa.height - height)
  mainWindow.setBounds({ x, y, width, height })
  anchor = { right: x + width, bottom: y + height }
}

// 지금 창이 가져야 할 크기 (창에서 크기를 다시 읽지 않음:
// Windows 배율 125%·150% 등에서 읽을 때마다 1px씩 커져서 위로 밀려 올라가는 원인이었음)
function currentSize() {
  return isMini ? { w: miniSize, h: miniSize } : { w: widgetWidth, h: widgetHeight }
}

function rememberAnchor() {
  if (dragStart) return
  const [x, y] = mainWindow.getPosition()
  const { w, h } = currentSize()
  anchor = { right: x + w, bottom: y + h }
}

function clampWidth(w) {
  return Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, Math.round(Number(w) || 300)))
}

function clampMini(n) {
  return Math.min(MINI_MAX, Math.max(MINI_MIN, Math.round(Number(n) || 36)))
}

function clampHeight(h) {
  const wa = screen.getPrimaryDisplay().workAreaSize
  return Math.min(MAX_HEIGHT, wa.height - MARGIN, Math.max(MIN_HEIGHT, Math.round(Number(h) || 460)))
}

function createWindow() {
  widgetWidth  = clampWidth(getWidgetWidth())
  widgetHeight = clampHeight(getWidgetHeight())
  miniSize     = clampMini(getMiniSize())
  const { x, y } = getBottomRightPos(widgetWidth, widgetHeight)

  mainWindow = new BrowserWindow({
    width: widgetWidth,
    height: widgetHeight,
    x,
    y,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: false,
    resizable: false,
    hasShadow: false,
    icon: path.join(__dirname, 'assets', 'icon.png'),   // 작업 표시줄 아이콘 (코기)
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  mainWindow.setMinimumSize(1, 1)
  anchor = { right: x + widgetWidth, bottom: y + widgetHeight }
  // 사용자가 머리글을 끌어 위젯을 옮기면 새 위치를 기준으로 삼음
  mainWindow.on('moved', rememberAnchor)

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'))
}

// 위젯은 하나만 (설치한 것과 npm start가 겹쳐 두 개 뜨는 것 방지)
if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => { if (mainWindow) mainWindow.show() })
  app.whenReady().then(createWindow)
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

ipcMain.handle('load-data', () => ({
  todos:    getTodos(),
  isPinned: getIsPinned(),
  bgColor:  getBgColor(),
  history:  getHistory()
}))
ipcMain.handle('save-history', (_, history) => { saveHistory(history) })

ipcMain.handle('save-todos',  (_, todos)    => { saveTodos(todos) })
ipcMain.handle('save-pin',    (_, isPinned) => { saveIsPinned(isPinned) })
ipcMain.handle('save-bg',     (_, bgColor)  => { saveBgColor(bgColor) })


ipcMain.handle('minimize-to-mini', () => {
  isMini = true
  mainWindow.setIgnoreMouseEvents(false)
  setWindowBounds(miniSize, miniSize)
})

ipcMain.handle('restore-from-mini', (_, height) => {
  isMini = false
  slid = false; lastInside = null
  setWindowBounds(widgetWidth, widgetHeight)
})

// 위젯 실제 높이에 맞춰 창 크기 조절 → 위젯 밖 투명 영역이 클릭을 막지 않음
ipcMain.handle('fit-height', (_, height) => {
  if (isMini || !mainWindow) return
  const h = Math.ceil(height)
  // 높이는 고정이므로 아무것도 하지 않음
})

// 왼쪽·위쪽 가장자리를 끌어서 넓이·높이 조절 (오른쪽 아래 모서리는 고정)
ipcMain.handle('set-size', (_, width, height, persist) => {
  if (isMini || !mainWindow) return
  if (width  != null) widgetWidth  = clampWidth(width)
  if (height != null) widgetHeight = clampHeight(height)
  setWindowBounds(widgetWidth, widgetHeight)
  if (persist) { saveWidgetWidth(widgetWidth); saveWidgetHeight(widgetHeight) }
})

// 최소화 캐릭터 크기 조절 (마우스 휠). 오른쪽 아래 모서리 고정
ipcMain.handle('set-mini-size', (_, size, persist) => {
  if (!isMini || !mainWindow) return miniSize
  miniSize = clampMini(size)
  setWindowBounds(miniSize, miniSize)
  if (persist) saveMiniSize(miniSize)
  return miniSize
})

// 최소화 상자 끌어서 옮기기
ipcMain.handle('drag-start', () => {
  if (!mainWindow) return
  const [x, y] = mainWindow.getPosition()
  dragStart = { x, y }
})
ipcMain.handle('drag-move', (_, dx, dy) => {
  if (!mainWindow || !dragStart) return
  const { w, h } = currentSize()
  const x = Math.round(dragStart.x + dx), y = Math.round(dragStart.y + dy)
  mainWindow.setBounds({ x, y, width: w, height: h })
  anchor = { right: x + w, bottom: y + h }
})
ipcMain.handle('drag-end', () => { dragStart = null })

// ── 고정 해제(자동 숨김) 시 마우스 위치를 직접 확인 ─────────────────
// (제목 줄 같은 '창 끌기' 영역에서는 mouseleave가 안 생기는 Windows 문제 때문에
//  화면 이벤트 대신 커서 위치를 0.05초마다 확인 → 마우스가 떠나는 즉시 숨김)
const PEEK = 10            // 숨었을 때 화면에 남는 손잡이 폭(px)
let autoHide = false, slid = false, lastInside = null, hoverTimer = null

let outsideCount = 0
function pollCursor() {
  if (!mainWindow || isMini || !autoHide || mainWindow.isDestroyed()) return
  const p = screen.getCursorScreenPoint()
  // 실제 창 위치·크기를 그대로 읽어서 비교 (계산값과 몇 px 어긋나 '안에 있는데 숨는' 문제 방지)
  const b = mainWindow.getBounds()
  const T = 4                                   // 가장자리 여유 (px)
  let left, right
  if (slid) {
    // 숨었을 때: 오른쪽 끝 손잡이 + 화면 끝 쪽 여백
    left  = b.x + b.width - PEEK - 6
    right = b.x + b.width + MARGIN + 4
  } else {
    left  = b.x - T
    right = b.x + b.width + T
  }
  const inside = p.x >= left && p.x < right && p.y >= b.y - T && p.y < b.y + b.height + T

  if (inside) {
    outsideCount = 0
    if (lastInside !== true) { lastInside = true; mainWindow.webContents.send('hover', true) }
  } else {
    // 잠깐 튀는 값에 숨지 않도록 0.1초(2번 연속) 밖에 있을 때만 숨김
    outsideCount++
    if (outsideCount >= 2 && lastInside !== false) {
      lastInside = false
      mainWindow.webContents.send('hover', false)
    }
  }
}

ipcMain.handle('set-auto-hide', (_, on) => {
  autoHide = !!on
  lastInside = null
  clearInterval(hoverTimer)
  if (autoHide) hoverTimer = setInterval(pollCursor, 50)
})
ipcMain.handle('set-slid', (_, on) => { slid = !!on; lastInside = null })

// 투명 부분은 클릭이 뒤 창으로 통과하도록
ipcMain.handle('set-click-through', (_, on) => {
  if (!mainWindow) return
  if (on) mainWindow.setIgnoreMouseEvents(true, { forward: true })
  else    mainWindow.setIgnoreMouseEvents(false)
})
