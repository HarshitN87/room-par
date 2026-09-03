import * as THREE from 'three'

/* Window: frame, night glass, grills, sill + stain, rod, rings, wavy curtains, latch */
export function buildWindow(scene, ctx) {
  const { M, box, rbox, D } = ctx

  const winG = new THREE.Group(); winG.position.set(-0.7, 1.75, -D / 2); scene.add(winG)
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
  rbox(2.1, 0.06, 0.22, 0.015, M.skirtMat, 0, -0.62, 0.1, winG)
  box(2.1, 0.015, 0.02, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }), 0, -0.595, 0.2, winG).castShadow = false
  /* faint dust-stain strip on the sill */
  box(1.7, 0.006, 0.14, new THREE.MeshStandardMaterial({ color: 0xd9d2c2, roughness: 0.95 }), 0, -0.585, 0.1, winG).castShadow = false
  /* folded newspaper on the sill */
  {
    const news = new THREE.Group(); news.position.set(0.72, -0.572, 0.1); news.rotation.y = 0.15; winG.add(news)
    const paper = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.024, 0.22),
      new THREE.MeshStandardMaterial({ color: 0xf1ede2, roughness: 0.9 }))
    paper.castShadow = paper.receiveShadow = true; news.add(paper)
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.026, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x9a958a, roughness: 0.9 }))
    news.add(band)
    const foldLine = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.026, 0.22),
      new THREE.MeshStandardMaterial({ color: 0xcfc9bb, roughness: 0.9 }))
    foldLine.position.x = 0.05; news.add(foldLine)
  }
  /* window latch on the middle stile */
  {
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.04), M.darkMetalMat)
    latch.position.set(0, 0.05, 0.07); latch.castShadow = true; winG.add(latch)
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 10), M.chromeMat)
    screw.rotation.x = Math.PI / 2; screw.position.set(0, 0.09, 0.095); winG.add(screw)
  }
  const rodM = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 2.6, 12), M.darkMetalMat)
  rodM.rotation.z = Math.PI / 2; rodM.position.set(-0.7, 2.42, -D / 2 + 0.18); rodM.castShadow = true; scene.add(rodM)
  for (const e of [-1.32, 0.02]) {
    const bracket = box(0.04, 0.1, 0.12, M.darkMetalMat, -0.7 + e + 0.7, 2.42, -D / 2 + 0.12)
    bracket.castShadow = true
  }
  for (const x of [-2.0, 0.6]) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), M.darkMetalMat)
    f.position.set(-0.7 + x, 2.42, -D / 2 + 0.18); f.castShadow = true; scene.add(f)
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.008, 8, 16), M.chromeMat)
    collar.rotation.y = Math.PI / 2; collar.position.set(-0.7 + x + (x < -1 ? 0.08 : -0.08), 2.42, -D / 2 + 0.18); scene.add(collar)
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
  curtain(M.mintMat, -1.45, 0.62, 0); curtain(M.pinkMat, -0.72, 0.62, 2); curtain(M.mintMat, 0.02, 0.62, 4)
  /* fabric tie-back bands pinching the outer curtains + wall hooks */
  {
    const tie = (cx, mat, hookX) => {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 10, 28), mat)
      band.rotation.x = Math.PI / 2; band.scale.set(1.7, 0.75, 1)
      band.position.set(cx, 1.32, -D / 2 + 0.18); band.castShadow = true; scene.add(band)
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 10), M.darkMetalMat)
      stem.rotation.x = Math.PI / 2; stem.position.set(hookX, 1.32, -D / 2 + 0.09); scene.add(stem)
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.028, 14, 12), M.darkMetalMat)
      knob.position.set(hookX, 1.32, -D / 2 + 0.13); knob.castShadow = true; scene.add(knob)
      const dir = hookX < cx ? -1 : 1
      const inner = cx + dir * 0.21
      const strap = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(hookX - inner), 0.025, 0.015), mat)
      strap.position.set((hookX + inner) / 2, 1.32, -D / 2 + 0.16); scene.add(strap)
    }
    tie(-1.45, curtainMats[0], -1.86)
    tie(0.02, curtainMats[2], 0.44)
  }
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
  return { curtains, waveCurtains, nightGlass }
}
