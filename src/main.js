import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import * as M from './components/materials.js'
import { tvScreenTex, glowTex } from './components/materials.js'
import { makeHelpers } from './components/helpers.js'
import { buildShell } from './components/shell.js'
import { buildBed } from './components/bed.js'
import { buildAlmirah } from './components/almirah.js'
import { buildWardrobe } from './components/wardrobe.js'
import { buildWindow } from './components/window.js'
import { buildFan } from './components/fan.js'
import { buildTvWall } from './components/tvWall.js'

/* ================= Bruno-style setup: soft studio, ACES, sRGB ============ */
const canvas = document.getElementById('scene')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFShadowMap
renderer.outputColorSpace = THREE.SRGBColorSpace
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.15

const scene = new THREE.Scene()
const DAY_BG = new THREE.Color(0x2a2e3a)
const NIGHT_BG = new THREE.Color(0x0e1016)
scene.background = DAY_BG.clone()
scene.fog = new THREE.Fog(scene.background.clone(), 16, 32)

/* ======================== dimensions & camera ============================ */
const W = 4.4, D = 3.8, H = 2.9

const camera = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.1, 100)
camera.position.set(8.5, 6.0, 2.2)

const controls = new OrbitControls(camera, renderer.domElement)
controls.target.set(0, 0.85, 0)
// exposed for Chrome verification (positions / camera views)
window.__room = { scene, camera, controls, W, D, H }
controls.enableDamping = true
controls.dampingFactor = 0.06
controls.minDistance = 3.2
controls.maxDistance = 12
controls.minPolarAngle = 0.15
controls.maxPolarAngle = 1.45
// 360° full rotation enabled (no azimuth limits)
controls.enablePan = false
controls.autoRotate = true
controls.autoRotateSpeed = 0.55
renderer.domElement.addEventListener('pointerdown', () => { controls.autoRotate = false }, { once: true })

/* ============================== lights =================================== */
const hemi = new THREE.HemisphereLight(0xfff6e8, 0x3a3f52, 0.95)
scene.add(hemi)
const sun = new THREE.DirectionalLight(0xfff1d6, 1.7)
sun.position.set(4, 6.5, 3)
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
sun.shadow.bias = -0.0004
sun.shadow.normalBias = 0.02
Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 20 })
scene.add(sun)
const fill = new THREE.DirectionalLight(0xbfd4ff, 0.45)
fill.position.set(-5, 3.5, 4)
scene.add(fill)
const warm = new THREE.PointLight(0xffd9a0, 12, 9, 1.8)
warm.position.set(0.25, 2.51, -D / 2 + 0.20)
scene.add(warm)
scene.add(new THREE.AmbientLight(0xffffff, 0.15))

/* ====================== compose the room components ====================== */
const { box, rbox, aoBlob } = makeHelpers(scene)
const ctx = { M, box, rbox, aoBlob, W, D, H }
buildShell(scene, ctx)
buildBed(scene, ctx)
buildAlmirah(scene, ctx)
buildWardrobe(scene, ctx)
const { curtains, waveCurtains, nightGlass, bulbMesh, bulbGlow } = buildWindow(scene, ctx)
const { motor, blades, blurDisc } = buildFan(scene, ctx)
const { tvBody, tvScreen, tvGlow, brandLed, secH } = buildTvWall(scene, ctx)

/* ==================== dust motes (Bruno atmosphere) ====================== */
const DUST = 220
const dustGeo = new THREE.BufferGeometry()
const dpos = new Float32Array(DUST * 3)
const dseed = new Float32Array(DUST)
for (let i = 0; i < DUST; i++) {
  dpos[i * 3] = (Math.random() - 0.5) * W
  dpos[i * 3 + 1] = Math.random() * H
  dpos[i * 3 + 2] = (Math.random() - 0.5) * D
  dseed[i] = Math.random() * 100
}
dustGeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3))
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
  map: glowTex, color: 0xffe9c4, size: 0.035, transparent: true, opacity: 0.35,
  depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true
}))
scene.add(dust)

/* ================= night mix (Bruno uNightMix homage) ==================== */
let tvOn = false
let fanOn = true
let fanSpeed = 5
let lightOn = true
let nightMix = 0.85
const sunDay = 1.7, hemiDay = 0.95
function applyNightMix(v) {
  nightMix = THREE.MathUtils.clamp(v, 0, 1)
  scene.background.copy(DAY_BG).lerp(NIGHT_BG, nightMix)
  scene.fog.color.copy(scene.background)
  sun.intensity = sunDay * (1 - nightMix * 0.85)
  hemi.intensity = hemiDay * (1 - nightMix * 0.6)
  fill.intensity = 0.45 * (1 - nightMix * 0.4)
  if (lightOn) warm.intensity = 12 * (0.35 + nightMix * 0.9)
  nightGlass.material.opacity = 0.55 + nightMix * 0.35
}
window.setNightMix = applyNightMix
applyNightMix(0.85)
if (!document.getElementById('chip-daynight')) {
  const chips = document.querySelector('.chips')
  if (chips) {
    const b = document.createElement('button')
    b.id = 'chip-daynight'
    b.textContent = '☀️ Day'
    b.onclick = () => {
      const to = nightMix > 0.5 ? 0.15 : 0.9
      applyNightMix(to)
      b.textContent = nightMix > 0.5 ? '☀️ Day' : '🌙 Night'
      showToast(nightMix > 0.5 ? 'Night mode' : 'Day mode')
    }
    chips.appendChild(b)
  }
}

/* ============================== interaction ============================== */
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2()
const toast = document.getElementById('toast')
let toastTimer = 0
function showToast(msg) {
  toast.textContent = msg; toast.classList.remove('hidden')
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.add('hidden'), 1400)
}
function setTV(on, silent) {
  tvOn = on
  tvScreen.material.map = tvScreenTex(on); tvScreen.material.needsUpdate = true
  tvScreen.material.emissive = new THREE.Color(on ? 0xbfe9ff : 0x000000)
  tvScreen.material.emissiveIntensity = on ? 0.9 : 0
  tvScreen.material.emissiveMap = on ? tvScreen.material.map : null
  tvGlow.intensity = on ? 6 : 0
  brandLed.material.emissive.set(on ? 0x39ff6a : 0xff3333)
  if (!silent) showToast(on ? 'TV on' : 'TV off')
}
function setFan(on) {
  fanOn = on; showToast(on ? 'Fan on' : 'Fan paused')
}
function setLight(on) {
  lightOn = on
  applyNightMix(nightMix)
  bulbMesh.material.emissiveIntensity = on ? 2.2 : 0.05
  bulbGlow.material.opacity = on ? 0.45 : 0.04
  if (!on) warm.intensity = 0
  showToast(on ? 'Lamp on' : 'Lamp off')
}
const clickables = [tvBody, tvScreen, motor, bulbMesh]
function pick(e) {
  ptr.x = (e.clientX / window.innerWidth) * 2 - 1
  ptr.y = -(e.clientY / window.innerHeight) * 2 + 1
  ray.setFromCamera(ptr, camera)
  const hit = ray.intersectObjects(clickables, false)[0]
  return hit ? hit.object : null
}
renderer.domElement.addEventListener('pointermove', (e) => {
  const o = pick(e)
  renderer.domElement.style.cursor = o ? 'pointer' : 'grab'
})
renderer.domElement.addEventListener('click', (e) => {
  const o = pick(e)
  if (o === tvBody || o === tvScreen) setTV(!tvOn)
  else if (o === motor) setFan(!fanOn)
  else if (o === bulbMesh) setLight(!lightOn)
})
document.getElementById('chip-tv').onclick = () => setTV(!tvOn)
document.getElementById('chip-fan').onclick = () => setFan(!fanOn)
document.getElementById('chip-light').onclick = () => setLight(!lightOn)
setTV(true, true)

/* ================================= loop ================================== */
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
})
const camStart = camera.position.clone(), camEnd = new THREE.Vector3(6.2, 4.8, 0.9)
let intro = 0
const clock = new THREE.Clock()
let firstFrame = true
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime
  if (intro < 1) {
    intro = Math.min(1, intro + dt / 2.4)
    const k = 1 - Math.pow(1 - intro, 3)
    camera.position.lerpVectors(camStart, camEnd, k)
  }
  const targetSpeed = fanOn ? 5.5 : 0
  fanSpeed += (targetSpeed - fanSpeed) * Math.min(1, dt * 2)
  blades.rotation.y += dt * fanSpeed
  blurDisc.material.opacity = THREE.MathUtils.clamp((fanSpeed - 1.5) * 0.05, 0, 0.22)
  const wind = THREE.MathUtils.clamp(fanSpeed / 5.5, 0, 1)
  waveCurtains(t, wind)
  curtains.forEach((c, i) => { c.rotation.y = Math.sin(t * 0.8 + i * 1.7) * (0.008 + wind * 0.01) })
  const dp = dust.geometry.attributes.position
  for (let i = 0; i < DUST; i++) {
    dp.array[i * 3 + 1] += Math.sin(t * 0.5 + dseed[i]) * 0.0006 + 0.0004
    dp.array[i * 3] += Math.cos(t * 0.3 + dseed[i]) * 0.0005 + wind * 0.0008
    if (dp.array[i * 3 + 1] > H) dp.array[i * 3 + 1] = 0
    if (dp.array[i * 3] > W / 2) dp.array[i * 3] = -W / 2
  }
  dp.needsUpdate = true
  dust.material.opacity = 0.22 + nightMix * 0.25
  if (tvOn) tvGlow.intensity = 5.4 + Math.sin(t * 9.3) * 0.5 + Math.sin(t * 23.7) * 0.25
  secH.rotation.z -= dt * (Math.PI * 2 / 60)
  controls.update()
  renderer.render(scene, camera)
  if (firstFrame) {
    firstFrame = false
    document.getElementById('loader').classList.add('done')
    canvas.classList.add('ready')
  }
})

/* safety net: never trap the user behind the loader even if the loop stalls */
requestAnimationFrame(() => requestAnimationFrame(() => {
  const l = document.getElementById('loader')
  const s = document.getElementById('scene')
  if (l) l.classList.add('done')
  if (s) s.classList.add('ready')
}))
