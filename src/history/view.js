import * as T from 'three'
import { buildEra } from './site'
import { disposeModel } from './miniature'

// Keep a site fixed in the frame across dates. A perspective camera matches
// the eye-level photos. The aerial instead uses a north-up orthographic lens.
const views = {
  lawn: [-0.365, 0.281, 9, 2, 81, 41],
  west: [0, 0.048, 11.4, 3, 77, 35],
  arches: [-0.076, 0.016, 8.87, 10.27, 29, 18.19],
  east: [Math.PI - 0.198, 0.141, 9.65, -2, 81, 38],
  plan: [Math.PI / 2, Math.PI / 2, 0, 17, 84, 81],
}
const { min, max, cos, sin, PI } = Math
const clamp = T.MathUtils.clamp

export function viewer(host, data, ground, compact) {
  const canvas = host.querySelector('canvas')
  const notice = host.querySelector('output')
  const scene = new T.Scene()
  const ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 500)
  const cam = new T.PerspectiveCamera(34, 1, 0.18, 650)
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: !compact })
  const sun = new T.DirectionalLight(0xfff6ec, 2.11)
  sun.position.set(-44, 69, 59)
  sun.target.position.set(0, 1.8, 6)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(compact ? 1024 : 2048)
  Object.assign(sun.shadow.camera, {
    left: -52,
    right: 52,
    bottom: -54,
    top: 54,
    near: 8,
    far: 186,
  })
  sun.shadow.normalBias = 0.049
  sun.shadow.bias = -0.00013
  sun.shadow.radius = 1.63
  scene.add(sun, sun.target, new T.HemisphereLight(0xfffaff, 0xe0c6a8, 1.713))
  // Every shadow is static for the lifetime of one model.
  renderer.shadowMap.enabled = true
  renderer.shadowMap.autoUpdate = false
  let part,
    year,
    az,
    tilt,
    zoom,
    preset,
    disposed = false,
    frame = 0,
    contextLost = false
  const pointers = new Map()
  const target = new T.Vector3()
  const outline = host.querySelector('.site-outline')
  function requestDraw() {
    if (!frame && !contextLost && !disposed) frame = requestAnimationFrame(draw)
  }
  function draw() {
    frame = 0
    if (disposed || contextLost || !part) return
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    const aspect = w / h
    const scale = min(
      devicePixelRatio,
      compact ? 1.5 : 2,
      Math.sqrt((compact ? 660000 : 1840000) / (w * h)),
    )
    const W = Math.floor(scale * w),
      H = Math.floor(scale * h)
    if (W !== canvas.width || H !== canvas.height) renderer.setSize(W, H, false)
    const [, , height, z, width, depth] = views[preset]
    const plan = preset === 'plan'
    const margins = w < 560 && plan ? (74 * h) / max(96, h - 84) : 0
    const span = max(depth, width / aspect, margins)
    let camera
    if (plan) {
      camera = ortho
      Object.assign(ortho, {
        left: (-span * aspect) / 2,
        right: (span * aspect) / 2,
        bottom: -span / 2,
        top: span / 2,
      })
      // As the plan enlarges, keep the site rather than the lawn centred.
      const centre = z / max(1, zoom)
      ortho.zoom = zoom
      ortho.position.set(0, 162, centre)
      ortho.up.set(-1, 0, 0)
      ortho.lookAt(0, 0, centre)
      const px = (h * zoom) / span
      // The dashed rectangle is a footprint estimate, not a property line.
      outline.style.width = 22 * px + 'px'
      outline.style.height = 62 * px + 'px'
      outline.style.left = w / 2 + centre * px + 'px'
    } else {
      camera = cam
      cam.aspect = aspect
      // Optical zoom leaves the orbit outside even the furthest wing when a
      // visitor turns from the west steps to the rear at full magnification.
      const distance = max(44, span / (2 * Math.tan((cam.fov * PI) / 360)))
      cam.zoom = (zoom * (distance * 2 * Math.tan((cam.fov * PI) / 360))) / span
      target.set(0, height, z)
      cam.position.set(sin(az) * cos(tilt), sin(tilt), cos(az) * cos(tilt))
      cam.position.multiplyScalar(distance).add(target)
      cam.lookAt(target)
    }
    outline.hidden = !plan
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    canvas.dataset.year = String(year)
    canvas.dataset.view = preset
    canvas.dataset.zoom = zoom.toFixed(2)
    notice.hidden = true
  }
  const trees = host.querySelector('.era-trees')
  let planted = true
  function showTrees() {
    for (const m of part.children) if (m.userData.trees) m.visible = planted
    trees.textContent = planted ? 'Hide trees' : 'Show trees'
    renderer.shadowMap.needsUpdate = true
    requestDraw()
  }
  trees.onclick = () => {
    planted = !planted
    showTrees()
  }
  function select(value) {
    if (value === year) return
    const next = buildEra(value, data, ground)
    if (part) disposeModel(part)
    year = value
    part = next
    scene.add(part)
    showTrees()
  }
  const viewsUI = host.querySelectorAll('[data-preset]')
  function setView(name) {
    preset = name
    ;[az, tilt] = views[name]
    zoom = 1
    for (const button of viewsUI)
      button.setAttribute('aria-pressed', String(button.dataset.preset === name))
    requestDraw()
  }
  function turn(dx, dy) {
    if (preset === 'plan') {
      setView('lawn')
      az = PI / 2
      tilt = 1.414
    }
    az -= dx
    tilt = clamp(tilt + dy, 0.018, 1.561)
    requestDraw()
  }
  function scaleBy(value) {
    zoom = clamp(zoom * value, 0.69, preset === 'plan' ? 2.3 : 3.8)
    requestDraw()
  }
  for (const button of viewsUI) button.onclick = () => setView(button.dataset.preset)
  for (const button of host.querySelectorAll('[data-zoom]'))
    button.onclick = () => scaleBy(1.3 ** Number(button.dataset.zoom))
  canvas.onwheel = (e) => {
    e.preventDefault()
    scaleBy(Math.exp(clamp(-e.deltaY * 0.0028, -0.45, 0.45)))
  }
  canvas.onkeydown = (e) => {
    const key = e.key
    if (key === 'ArrowLeft' || key === 'ArrowRight') turn(key === 'ArrowLeft' ? 0.178 : -0.178, 0)
    else if (key === 'ArrowDown' || key === 'ArrowUp') turn(0, key === 'ArrowUp' ? 0.106 : -0.106)
    else if (key === '-' || key === '+' || key === '=') scaleBy(key === '-' ? 1 / 1.3 : 1.3)
    else if (key === 'Home') setView('lawn')
    else return
    e.preventDefault()
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0 || pointers.size === 2) return
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, e)
  }
  function pinch() {
    const [a, b] = pointers.values()
    return max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY))
  }
  canvas.onpointermove = (e) => {
    const from = pointers.get(e.pointerId)
    if (!from) return
    if (pointers.size === 2) {
      const before = pinch()
      pointers.set(e.pointerId, e)
      scaleBy(pinch() / before)
    } else {
      pointers.set(e.pointerId, e)
      turn((e.clientX - from.clientX) * 0.008, (e.clientY - from.clientY) * 0.006)
    }
  }
  canvas.onpointerup =
    canvas.onpointercancel =
    canvas.onlostpointercapture =
      (e) => pointers.delete(e.pointerId)
  function lost() {
    contextLost = true
    notice.hidden = false
    notice.textContent = 'Restoring the model…'
  }
  function restored() {
    contextLost = false
    renderer.shadowMap.needsUpdate = true
    requestDraw()
  }
  canvas.addEventListener('webglcontextlost', lost)
  canvas.addEventListener('webglcontextrestored', restored)
  const size = new ResizeObserver(requestDraw)
  size.observe(canvas)
  const dialog = host.closest('dialog')
  function release() {
    if (disposed) return
    disposed = true
    life.disconnect()
    size.disconnect()
    pointers.clear()
    canvas.removeEventListener('webglcontextlost', lost)
    canvas.removeEventListener('webglcontextrestored', restored)
    cancelAnimationFrame(frame)
    if (part) disposeModel(part)
    part = undefined
    sun.shadow.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
    if (!dialog.open) host.replaceChildren()
  }
  // The same dialog can close normally, navigate via Back or be replaced
  // in place by another tool. Release the secondary context in all cases.
  const life = new MutationObserver(() => {
    if (!dialog.open || !host.isConnected) release()
  })
  life.observe(dialog, { childList: true, attributes: true, attributeFilter: ['open'] })
  setView('lawn')
  return { select, release }
}
