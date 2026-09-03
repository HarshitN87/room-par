import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { portraitTex } from './materials.js'

/* ------- lane-local detail assets (almirah lane owns this file only) ------- */
const doorBrushedRough = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256
  const g = c.getContext('2d')
  g.fillStyle = '#8c8c8c'; g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 256
    g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.10)'
    g.fillRect(x, 0, 1, 256)
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
})()

/* Rich repaint of the framed elder portrait (orange bg, white turban, beard, dark coat) */
const portraitRich = (() => {
  const W = 256, H = 320
  const c = document.createElement('canvas'); c.width = W; c.height = H
  const g = c.getContext('2d')
  const bg = g.createLinearGradient(0, 0, 0, H)
  bg.addColorStop(0, '#c66a35'); bg.addColorStop(0.55, '#a94e26'); bg.addColorStop(1, '#7e3517')
  g.fillStyle = bg; g.fillRect(0, 0, W, H)
  const halo = g.createRadialGradient(W / 2, 60, 8, W / 2, 60, 150)
  halo.addColorStop(0, 'rgba(255,225,180,0.5)'); halo.addColorStop(1, 'rgba(255,225,180,0)')
  g.fillStyle = halo; g.fillRect(0, 0, W, H)
  // coat with side shading + lapels
  g.fillStyle = '#26262e'; g.fillRect(52, 178, 152, 142)
  const cs = g.createLinearGradient(52, 0, 204, 0)
  cs.addColorStop(0, 'rgba(0,0,0,0.45)'); cs.addColorStop(0.35, 'rgba(0,0,0,0)'); cs.addColorStop(1, 'rgba(0,0,0,0.35)')
  g.fillStyle = cs; g.fillRect(52, 178, 152, 142)
  g.fillStyle = '#17171c'
  g.beginPath(); g.moveTo(96, 178); g.lineTo(128, 250); g.lineTo(112, 320); g.lineTo(80, 320); g.closePath(); g.fill()
  g.beginPath(); g.moveTo(160, 178); g.lineTo(128, 250); g.lineTo(144, 320); g.lineTo(176, 320); g.closePath(); g.fill()
  // white scarf with fold shadow
  g.fillStyle = '#f2ede2'; g.fillRect(112, 200, 32, 120)
  g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(112, 200, 8, 120)
  g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(136, 200, 3, 120)
  // coat buttons
  g.fillStyle = '#c9a24a'
  for (const by of [268, 290, 312]) { g.beginPath(); g.arc(170, by, 4, 0, Math.PI * 2); g.fill() }
  // neck + face with light modelling
  g.fillStyle = '#c08a5e'; g.fillRect(110, 160, 36, 26)
  g.fillStyle = '#d9a37e'
  g.beginPath(); g.ellipse(128, 133, 33, 38, 0, 0, Math.PI * 2); g.fill()
  const fl = g.createLinearGradient(95, 0, 161, 0)
  fl.addColorStop(0, 'rgba(255,240,220,0.20)'); fl.addColorStop(0.5, 'rgba(255,240,220,0)'); fl.addColorStop(1, 'rgba(60,20,5,0.22)')
  g.fillStyle = fl
  g.beginPath(); g.ellipse(128, 133, 33, 38, 0, 0, Math.PI * 2); g.fill()
  // brows + calm eyes
  g.strokeStyle = '#5a5a5e'; g.lineWidth = 4; g.lineCap = 'round'
  g.beginPath(); g.moveTo(102, 118); g.lineTo(122, 116); g.stroke()
  g.beginPath(); g.moveTo(134, 116); g.lineTo(154, 118); g.stroke()
  for (const ex of [112, 144]) {
    g.fillStyle = '#f6f2e8'; g.beginPath(); g.ellipse(ex, 128, 8, 5, 0, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#2b2320'; g.beginPath(); g.arc(ex, 129, 3.2, 0, Math.PI * 2); g.fill()
    g.strokeStyle = '#3a3330'; g.lineWidth = 2
    g.beginPath(); g.moveTo(ex - 8, 123); g.lineTo(ex + 8, 123); g.stroke()
  }
  // nose modelling
  g.strokeStyle = 'rgba(120,70,40,0.7)'; g.lineWidth = 2.5
  g.beginPath(); g.moveTo(128, 132); g.lineTo(124, 156); g.stroke()
  g.fillStyle = 'rgba(90,50,30,0.8)'
  g.beginPath(); g.arc(119, 158, 2.2, 0, Math.PI * 2); g.fill()
  g.beginPath(); g.arc(131, 158, 2.2, 0, Math.PI * 2); g.fill()
  // grey mustache + full white beard with strand strokes
  g.fillStyle = '#ddd8cc'
  g.beginPath(); g.ellipse(128, 168, 24, 8, 0, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#ece8df'
  g.beginPath()
  g.moveTo(100, 160); g.quadraticCurveTo(98, 210, 128, 232); g.quadraticCurveTo(158, 210, 156, 160)
  g.quadraticCurveTo(142, 172, 128, 172); g.quadraticCurveTo(114, 172, 100, 160)
  g.closePath(); g.fill()
  g.strokeStyle = 'rgba(140,135,125,0.55)'; g.lineWidth = 1.5
  for (let i = -3; i <= 3; i++) {
    g.beginPath(); g.moveTo(128 + i * 7, 176); g.quadraticCurveTo(128 + i * 8, 200, 128 + i * 6, 224); g.stroke()
  }
  // white turban dome with wrap folds
  g.fillStyle = '#f4f1e8'
  g.beginPath(); g.ellipse(128, 76, 53, 42, 0, Math.PI, 0); g.fill()
  g.fillRect(75, 72, 106, 26)
  g.strokeStyle = 'rgba(0,0,0,0.20)'; g.lineWidth = 2.5
  for (let i = -2; i <= 2; i++) { g.beginPath(); g.arc(128, 84, 34 + Math.abs(i) * 7, Math.PI * 1.12, Math.PI * 1.88); g.stroke() }
  g.fillStyle = 'rgba(255,255,255,0.55)'
  g.beginPath(); g.ellipse(108, 52, 22, 12, -0.4, 0, Math.PI * 2); g.fill()
  const tshadow = g.createLinearGradient(0, 88, 0, 108)
  tshadow.addColorStop(0, 'rgba(0,0,0,0)'); tshadow.addColorStop(1, 'rgba(0,0,0,0.35)')
  g.fillStyle = tshadow; g.fillRect(75, 88, 106, 20)
  // corner vignette
  const vg = g.createRadialGradient(W / 2, H / 2, 90, W / 2, H / 2, 210)
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.35)')
  g.fillStyle = vg; g.fillRect(0, 0, W, H)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return t
})()

const sheenTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128
  const g = c.getContext('2d')
  const gr = g.createLinearGradient(0, 0, 128, 128)
  gr.addColorStop(0.32, 'rgba(255,255,255,0)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.58, 'rgba(255,255,255,0)')
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(c)
})()

/* Grey 2-door steel almirah + framed portrait + storage box on top */
export function buildAlmirah(scene, ctx) {
  const { M, rbox, aoBlob, D } = ctx
  const doorMat = M.greyMetalMat.clone()
  doorMat.roughnessMap = doorBrushedRough; doorMat.roughness = 0.38; doorMat.needsUpdate = true
  const handleMat = M.chromeMat.clone()
  handleMat.roughness = 0.1

  const alm = new THREE.Group(); alm.position.set(1.45, 0, -1.45); scene.add(alm)
  function almPart(w, h, d, x, y, z, mat = M.greyMetalMat, r = 0.012) {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), mat)
    m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; alm.add(m); return m
  }
  almPart(1.02, 0.07, 0.56, 0, 1.9, 0, M.greyMetalMat, 0.02)
  almPart(1.04, 0.025, 0.58, 0, 1.855, 0, M.chromeMat, 0.008)
  /* white storage box atop the almirah (frame_01) */
  const boxMat = new THREE.MeshStandardMaterial({ color: 0xe9e6dd, roughness: 0.7 })
  almPart(0.34, 0.12, 0.3, 0.1, 2.0, 0, boxMat, 0.02)
  almPart(0.37, 0.035, 0.33, 0.1, 2.075, 0, boxMat, 0.012)
  const boxSeam = new THREE.Mesh(new THREE.BoxGeometry(0.345, 0.012, 0.305),
    new THREE.MeshStandardMaterial({ color: 0xb9b4a6, roughness: 0.8 }))
  boxSeam.position.set(0.1, 2.045, 0); alm.add(boxSeam)
  /* shipping label sticker on the storage box */
  const labelTex = (() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 64
    const g = c.getContext('2d')
    g.fillStyle = '#f7f5ef'; g.fillRect(0, 0, 128, 64)
    g.fillStyle = '#c65a1e'; g.fillRect(0, 0, 128, 14)
    g.fillStyle = '#9a978c'
    for (let i = 0; i < 4; i++) g.fillRect(10, 22 + i * 10, 108 - i * 18, 4)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  })()
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.06),
    new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.7 }))
  label.position.set(0.1, 2.0, 0.151); alm.add(label)
  almPart(0.95, 1.75, 0.5, 0, 1.0, 0, M.greyMetalMat, 0.015)
  almPart(0.9, 0.1, 0.46, 0, 0.17, 0, M.darkMetalMat, 0.015)
  almPart(0.88, 0.02, 0.44, 0, 0.23, 0, M.edgeBandMat, 0.005)
  almPart(0.9, 1.6, 0.02, 0, 1.02, 0.245, new THREE.MeshStandardMaterial({ color: 0x0a0b0d, roughness: 0.9 }), 0.005)
  for (const sx of [-0.235, 0.235])
    almPart(0.42, 1.55, 0.035, sx, 1.02, 0.255, doorMat, 0.012)
  for (const ex of [-0.448, 0.448]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.014, 1.5, 0.006),
      new THREE.MeshStandardMaterial({ color: 0xe8ecef, roughness: 0.25, metalness: 0.7 }))
    hl.position.set(ex, 1.02, 0.272); alm.add(hl)
  }
  almPart(0.025, 1.6, 0.02, 0, 1.0, 0.265, new THREE.MeshStandardMaterial({ color: 0x2c2e33, roughness: 0.6 }), 0.005)
  for (const gx of [-0.02, 0.02]) {
    const gap = new THREE.Mesh(new THREE.BoxGeometry(0.008, 1.55, 0.004),
      new THREE.MeshStandardMaterial({ color: 0x060708, roughness: 1 }))
    gap.position.set(gx, 1.0, 0.27); alm.add(gap)
  }
  /* folded sheet edges on the body sides + plinth kick shadow */
  for (const sx of [-0.476, 0.476]) {
    const hem = new THREE.Mesh(new THREE.BoxGeometry(0.006, 1.5, 0.025),
      new THREE.MeshStandardMaterial({ color: 0xdfe4e8, roughness: 0.3, metalness: 0.7 }))
    hem.position.set(sx, 1.02, 0.1); alm.add(hem)
  }
  const kick = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.03, 0.005),
    new THREE.MeshStandardMaterial({ color: 0x0b0c0e, roughness: 1 }))
  kick.position.set(0, 0.045, 0.228); alm.add(kick)
  /* ventilation slot rows near the top of each door */
  const ventMat = new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.9 })
  for (const sx of [-0.235, 0.235]) {
    for (let i = 0; i < 6; i++) {
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.01, 0.006), ventMat)
      slot.position.set(sx - 0.14 + i * 0.056, 1.68, 0.2735); alm.add(slot)
    }
  }
  /* maker brand plate above the handles */
  almPart(0.18, 0.045, 0.012, 0, 1.68, 0.278, handleMat, 0.005)
  for (const ly of [1.688, 1.672]) {
    const eng = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.006, 0.003),
      new THREE.MeshStandardMaterial({ color: 0x4a4d52, roughness: 0.5, metalness: 0.6 }))
    eng.position.set(0, ly, 0.2845); alm.add(eng)
  }
  /* sticker dots on the left door */
  for (const [dx, col] of [[-0.32, 0xc0392b], [-0.25, 0x2e7d32]]) {
    const ring = new THREE.Mesh(new THREE.CircleGeometry(0.025, 16),
      new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.6 }))
    ring.position.set(dx, 1.42, 0.273); alm.add(ring)
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.02, 16),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 }))
    dot.position.set(dx, 1.42, 0.2735); alm.add(dot)
  }
  for (const sx of [-0.12, 0.12]) {
    const plate = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.09, 0.012, 2, 0.005), handleMat)
    plate.position.set(sx + (sx < 0 ? 0.06 : -0.06), 1.05, 0.278); alm.add(plate)
    const arm = new THREE.Mesh(new RoundedBoxGeometry(0.13, 0.025, 0.03, 2, 0.01), handleMat)
    arm.position.set(sx, 1.05, 0.295); arm.castShadow = true; alm.add(arm)
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 12), handleMat)
    post.rotation.x = Math.PI / 2; post.position.set(sx + (sx < 0 ? 0.06 : -0.06), 1.05, 0.285); alm.add(post)
  }
  const escutcheon = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.012, 14), handleMat)
  escutcheon.rotation.x = Math.PI / 2; escutcheon.position.set(0.12, 0.93, 0.276); alm.add(escutcheon)
  const key = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.02, 10),
    new THREE.MeshStandardMaterial({ color: 0x111114, roughness: 0.5 }))
  key.rotation.x = Math.PI / 2; key.position.set(0.12, 0.93, 0.278); alm.add(key)
  /* key bow hanging from the lock */
  const bowStem = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.03, 8),
    new THREE.MeshStandardMaterial({ color: 0x8f9296, roughness: 0.35, metalness: 0.85 }))
  bowStem.rotation.x = Math.PI / 2; bowStem.position.set(0.12, 0.9, 0.29); alm.add(bowStem)
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.006, 8, 20),
    new THREE.MeshStandardMaterial({ color: 0x8f9296, roughness: 0.35, metalness: 0.85 }))
  bow.position.set(0.12, 0.872, 0.305); bow.castShadow = true; alm.add(bow)
  for (const [lx, lz] of [[-0.4, -0.18], [0.4, -0.18], [-0.4, 0.18], [0.4, 0.18]])
    almPart(0.09, 0.14, 0.09, lx, 0.07, lz, M.darkMetalMat, 0.015)
  for (const [fx, fz] of [[-0.4, -0.18], [0.4, -0.18], [-0.4, 0.18], [0.4, 0.18]]) {
    const lv = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.03, 12), M.darkMetalMat)
    lv.position.set(fx, 0.015, fz); alm.add(lv)
  }
  aoBlob(1.3, 0.9, 1.45, -1.45, 0.006, 0.95)
  const pf = new THREE.Group(); pf.position.set(1.45, 2.35, -D / 2 + 0.06); scene.add(pf)
  const mat1 = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.64),
    new THREE.MeshStandardMaterial({ color: 0xf5f1e6, roughness: 0.9 }))
  mat1.position.z = 0.012; pf.add(mat1)
  const pp = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.56),
    new THREE.MeshStandardMaterial({ map: portraitRich, roughness: 0.85 }))
  pp.position.z = 0.022; pf.add(pp)
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xa88d4a, roughness: 0.35, metalness: 0.8 })
  for (const [w, h, x, y] of [[0.47, 0.016, 0, 0.288], [0.47, 0.016, 0, -0.288], [0.016, 0.59, -0.228, 0], [0.016, 0.59, 0.228, 0]]) {
    const tr = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.008), trimMat)
    tr.position.set(x, y, 0.02); pf.add(tr)
  }
  const sheen = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.56),
    new THREE.MeshBasicMaterial({ map: sheenTex, transparent: true, opacity: 0.5, depthWrite: false }))
  sheen.position.z = 0.027; pf.add(sheen)
  for (const [w, h, x, y] of [[0.58, 0.05, 0, 0.335], [0.58, 0.05, 0, -0.335], [0.05, 0.72, -0.265, 0], [0.05, 0.72, 0.265, 0]])
    rbox(w, h, 0.045, 0.01, M.frameWoodMat, x, y, 0, pf)
  /* hanging nail + wire behind the portrait */
  const nail = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 8), M.darkMetalMat)
  nail.rotation.x = Math.PI / 2; nail.position.set(0, 0.44, -0.02); pf.add(nail)
  const wireCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.22, 0.33, -0.01),
    new THREE.Vector3(0, 0.415, -0.02),
    new THREE.Vector3(0.22, 0.33, -0.01)
  ])
  pf.add(new THREE.Mesh(new THREE.TubeGeometry(wireCurve, 16, 0.004, 6), M.darkMetalMat))
}
