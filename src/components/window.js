import * as THREE from 'three'
import { glowTex } from './materials.js'

/* Window: frame, night glass, grills, sill + stain, rod, rings, wavy curtains, latch */
export function buildWindow(scene, ctx) {
  const { M, box, rbox, D } = ctx

  const WX = 0.25 // Shifted further right to leave generous gap to the wardrobe
  const winG = new THREE.Group(); winG.position.set(WX, 1.75, -D / 2); scene.add(winG)
  const winDark = rbox(1.9, 1.05, 0.06, 0.015, new THREE.MeshStandardMaterial({ color: 0x14161d, roughness: 0.9 }), 0, 0, 0.02, winG)
  winDark.castShadow = false
  const nightGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 0.9),
    new THREE.MeshPhysicalMaterial({ color: 0x1a2b45, roughness: 0.05, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.85 }))
  nightGlass.position.z = 0.055; winG.add(nightGlass)
  /* moonlight streak on the glass */
  const streakCv = document.createElement('canvas'); streakCv.width = 128; streakCv.height = 128
  const sg = streakCv.getContext('2d')
  const lg = sg.createLinearGradient(0, 128, 128, 0)
  lg.addColorStop(0.35, 'rgba(180,210,255,0)'); lg.addColorStop(0.5, 'rgba(180,210,255,0.35)'); lg.addColorStop(0.65, 'rgba(180,210,255,0)')
  sg.fillStyle = lg; sg.fillRect(0, 0, 128, 128)
  /* two distant lit windows outside */
  sg.shadowColor = 'rgba(255,200,110,0.9)'; sg.shadowBlur = 6
  sg.fillStyle = '#ffd98a'
  sg.beginPath(); sg.arc(30, 42, 3, 0, Math.PI * 2); sg.fill()
  sg.beginPath(); sg.arc(96, 74, 2.5, 0, Math.PI * 2); sg.fill()
  const streakT = new THREE.CanvasTexture(streakCv)
  const streak = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 0.9),
    new THREE.MeshBasicMaterial({ map: streakT, transparent: true, opacity: 0.5, depthWrite: false }))
  streak.position.z = 0.058; winG.add(streak)
  for (const [w, h, x, y] of [[2.02, 0.08, 0, 0.56], [2.02, 0.08, 0, -0.56], [0.08, 1.2, -0.97, 0], [0.08, 1.2, 0.97, 0]])
    rbox(w, h, 0.1, 0.015, M.skirtMat, x, y, 0.03, winG)
  for (const x of [-0.32, 0, 0.32]) rbox(0.035, 1.05, 0.05, 0.012, M.skirtMat, x, 0, 0.04, winG).castShadow = false
  /* putty bevel strips flanking each grill bar + frame inner edges */
  {
    const putty = new THREE.MeshStandardMaterial({ color: 0xe8e2d4, roughness: 0.8 })
    for (const x of [-0.32, 0, 0.32]) for (const s of [-1, 1])
      box(0.016, 1.0, 0.02, putty, x + s * 0.028, 0, 0.045, winG).castShadow = false
    box(1.86, 0.02, 0.02, putty, 0, 0.5, 0.045, winG).castShadow = false
    box(1.86, 0.02, 0.02, putty, 0, -0.5, 0.045, winG).castShadow = false
  }
  /* window latch on the middle stile */
  {
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.04), M.darkMetalMat)
    latch.position.set(0, 0.05, 0.07); latch.castShadow = true; winG.add(latch)
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 10), M.chromeMat)
    screw.rotation.x = Math.PI / 2; screw.position.set(0, 0.09, 0.095); winG.add(screw)
  }
  const rodM = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 2.6, 12), M.darkMetalMat)
  rodM.rotation.z = Math.PI / 2; rodM.position.set(WX, 2.42, -D / 2 + 0.18); rodM.castShadow = true; scene.add(rodM)
  for (const e of [-0.62, 0.72]) {
    const bracket = box(0.04, 0.1, 0.12, M.darkMetalMat, WX + e, 2.42, -D / 2 + 0.12)
    bracket.castShadow = true
  }
  for (const x of [-1.3, 1.3]) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), M.darkMetalMat)
    f.position.set(WX + x, 2.42, -D / 2 + 0.18); f.castShadow = true; scene.add(f)
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.008, 8, 16), M.chromeMat)
    collar.rotation.y = Math.PI / 2; collar.position.set(WX + x + (x < 0 ? 0.08 : -0.08), 2.42, -D / 2 + 0.18); scene.add(collar)
  }
  const curtains = []
  const curtainMats = []
  function curtain(mat, x, w = 0.62, phase = 0) {
    const m = mat.clone()
    const geo = new THREE.PlaneGeometry(w, 1.55, 48, 6)
    geo.userData.base = geo.attributes.position.array.slice()
    geo.userData.phase = phase
    const mesh = new THREE.Mesh(geo, m)
    mesh.position.set(x, 1.62, -D / 2 + 0.18); mesh.castShadow = mesh.receiveShadow = true
    scene.add(mesh); curtains.push(mesh); curtainMats.push(m)
    const hem = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, 0.03, 0.02), m)
    hem.position.set(x, 0.86, -D / 2 + 0.2); scene.add(hem)
    const tape = new THREE.Mesh(new THREE.BoxGeometry(w * 0.98, 0.07, 0.025), m)
    tape.position.set(x, 2.35, -D / 2 + 0.18); tape.castShadow = true; scene.add(tape)
    for (let r = 0; r < 4; r++) {
      const ringM = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.01, 8, 16), M.chromeMat)
      ringM.position.set(x - w / 2 + 0.08 + r * (w - 0.16) / 3, 2.4, -D / 2 + 0.18)
      ringM.castShadow = true
      scene.add(ringM)
    }
    return mesh
  }
  curtain(M.mintMat, WX - 0.75, 0.62, 0); curtain(M.pinkMat, WX - 0.02, 0.62, 2); curtain(M.mintMat, WX + 0.72, 0.62, 4)

  /* Lightbulb fixture mounted on the wall directly above the curtains */
  const bulbG = new THREE.Group()
  bulbG.name = 'curtainLightbulb'
  bulbG.position.set(WX, 2.62, -D / 2)
  scene.add(bulbG)

  const bBase = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.02, 16), M.chromeMat)
  bBase.rotation.x = Math.PI / 2; bBase.position.set(0, 0, 0.01); bulbG.add(bBase)

  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0.02),
    new THREE.Vector3(0, 0.03, 0.12),
    new THREE.Vector3(0, -0.01, 0.20),
    new THREE.Vector3(0, -0.04, 0.20)
  ])
  const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 16, 0.009, 8), M.chromeMat)
  bulbG.add(arm)

  const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.045, 16), M.darkMetalMat)
  socket.position.set(0, -0.06, 0.20); bulbG.add(socket)

  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff6dd,
    emissive: 0xffda88,
    emissiveIntensity: 2.2,
    roughness: 0.15,
    metalness: 0.05
  })
  const bulbGeo = new THREE.SphereGeometry(0.048, 20, 16)
  bulbGeo.scale(1, 1.25, 1)
  const bulbMesh = new THREE.Mesh(bulbGeo, bulbMat)
  bulbMesh.position.set(0, -0.11, 0.20); bulbMesh.castShadow = true; bulbG.add(bulbMesh)

  const filament = new THREE.Mesh(
    new THREE.TorusGeometry(0.015, 0.004, 6, 12),
    new THREE.MeshBasicMaterial({ color: 0xfff4c2 })
  )
  filament.rotation.x = Math.PI / 2; filament.position.set(0, -0.10, 0.20); bulbG.add(filament)

  const bulbGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glowTex, color: 0xffcf7a, transparent: true, opacity: 0.45, depthWrite: false })
  )
  bulbGlow.scale.set(1.1, 1.1, 1); bulbGlow.position.set(0, -0.11, 0.20); bulbG.add(bulbGlow)

  function waveCurtains(t, wind) {
    for (const c of curtains) {
      const pos = c.geometry.attributes.position
      const base = c.geometry.userData.base
      const ph = c.geometry.userData.phase
      for (let i = 0; i < pos.count; i++) {
        const bx = base[i * 3], by = base[i * 3 + 1]
        const v = (0.775 - by) / 1.55
        const sway = Math.sin(t * (0.8 + wind * 2.2) + ph + by * 2.0) * (0.012 + wind * 0.05) * (0.3 + v)
        const fold = Math.sin(bx * 22 + ph) * 0.045 + Math.sin(bx * 7 + ph) * 0.03
        pos.setZ(i, fold * (1 + wind * 0.4) + sway)
        pos.setX(i, bx + Math.sin(t * 0.6 + ph + by) * wind * 0.03 * v)
      }
      pos.needsUpdate = true
      c.geometry.computeVertexNormals()
    }
  }
  return {
    curtains,
    waveCurtains,
    nightGlass,
    bulbMesh,
    bulbGlow,
    bulbMat,
    bulbPos: new THREE.Vector3(WX, 2.51, -D / 2 + 0.20)
  }
}
