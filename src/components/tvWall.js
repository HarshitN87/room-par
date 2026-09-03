import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { tvScreenTex } from './materials.js'

/* TV wall SOUTH: TV centre of south edge facing north into the room.
   South edge z=+D/2 is open dollhouse side, so a slim wall panel
   (1.8m wide) implies the wall; rest stays open for viewing.
   TV faces -Z (rotation.y = PI). Clock above, cable + socket below. */
export function buildTvWall(scene, ctx) {
  const { M, box, rbox, W, D, H } = ctx
  const SZ = D / 2 // +1.9 south edge

  // remote on bed (unchanged)
  {
    const rg = new THREE.Group(); rg.position.set(0.25, 0.79, -0.10); rg.rotation.y = 0.4; scene.add(rg)
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.07, 0.025, 0.17, 2, 0.012), M.darkMetalMat)
    body.castShadow = true; rg.add(body)
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.008, 10),
        new THREE.MeshStandardMaterial({ color: 0x70767e, roughness: 0.5 }))
      b.position.set(-0.024 + c * 0.024, 0.016, -0.058 + r * 0.028); rg.add(b)
    }
    const power = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.008, 10),
      new THREE.MeshStandardMaterial({ color: 0x0d2812, emissive: 0x2eff6a, emissiveIntensity: 1.4 }))
    power.position.set(0.024, 0.016, 0.062); rg.add(power)
    const irEye = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.006, 0.012),
      new THREE.MeshStandardMaterial({ color: 0x0a0a0e, roughness: 0.2 }))
    irEye.position.set(0, 0.012, -0.082); rg.add(irEye)
  }

  // full south TV wall covering the whole wall (width W = 4.4, height H = 2.9)
  {
    const panel = new THREE.Mesh(new RoundedBoxGeometry(W, H, 0.12, 2, 0.015), M.wallMat)
    panel.position.set(0, H / 2, SZ); panel.castShadow = false; panel.receiveShadow = true
    panel.name = 'tvSouthPanel'
    scene.add(panel)
    // skirting + top cornice on panel inner face across the whole wall
    rbox(W, 0.05, 0.03, 0.012, M.skirtMat, 0, 0.025, SZ - 0.06, scene).castShadow = false
    box(W, 0.06, 0.04, M.skirtMat, 0, H - 0.03, SZ - 0.06, scene).castShadow = false
  }

  const tvGroup = new THREE.Group()
  tvGroup.name = 'tvSouth'
  tvGroup.position.set(-0.3, 1.62, SZ - 0.22)
  tvGroup.rotation.y = Math.PI // face north (-Z) into room
  scene.add(tvGroup)
  const tvBody = new THREE.Mesh(new RoundedBoxGeometry(1.3, 0.76, 0.055, 2, 0.015), M.darkMetalMat)
  tvBody.castShadow = true; tvGroup.add(tvBody)
  const bezel = new THREE.Mesh(new RoundedBoxGeometry(1.34, 0.8, 0.03, 2, 0.012),
    new THREE.MeshStandardMaterial({ color: 0x0c0d12, roughness: 0.35 }))
  bezel.position.z = -0.015; tvGroup.add(bezel)
  const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.68),
    new THREE.MeshPhysicalMaterial({ map: tvScreenTex(false), roughness: 0.12, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08 }))
  tvScreen.position.z = 0.032; tvGroup.add(tvScreen)
  const glareC = document.createElement('canvas'); glareC.width = glareC.height = 128
  const gg = glareC.getContext('2d')
  const grd = gg.createLinearGradient(0, 0, 128, 128)
  grd.addColorStop(0, 'rgba(255,255,255,0.14)'); grd.addColorStop(0.35, 'rgba(255,255,255,0.02)'); grd.addColorStop(0.6, 'rgba(255,255,255,0)')
  gg.fillStyle = grd; gg.fillRect(0, 0, 128, 128)
  const glare = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.68),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(glareC), transparent: true, depthWrite: false }))
  glare.position.z = 0.034; tvGroup.add(glare)
  const tvGlow = new THREE.PointLight(0x7fd4ff, 0, 4.5, 1.6)
  tvGlow.position.set(0, 0, 0.7); tvGroup.add(tvGlow)
  const vesa = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.03), M.darkMetalMat)
  vesa.position.set(0, 0, -0.055); tvGroup.add(vesa)
  const armA = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.24), M.darkMetalMat)
  armA.position.set(0, -0.1, -0.18); armA.rotation.x = -0.25; tvGroup.add(armA)
  box(0.08, 0.42, 0.08, M.darkMetalMat, 0, -0.55, -0.14, tvGroup)
  for (let i = 0; i < 5; i++) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.014, 0.006),
      new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.7 }))
    vent.position.set(0, 0.14 + i * 0.035, -0.028); tvGroup.add(vent)
  }
  const sideBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 10), M.darkMetalMat)
  sideBtn.rotation.z = Math.PI / 2; sideBtn.position.set(0.655, -0.15, 0); tvGroup.add(sideBtn)
  const brandLed = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.012, 0.005),
    new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xff3333, emissiveIntensity: 1.6 }))
  brandLed.position.set(0, -0.365, 0.032); tvGroup.add(brandLed)

  // clock above TV on south panel, facing north
  const clockG = new THREE.Group()
  clockG.name = 'clockSouth'
  clockG.position.set(-0.3, 2.42, SZ - 0.07)
  clockG.rotation.y = Math.PI
  scene.add(clockG)
  const rimT = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.028, 12, 40), M.chromeMat); rimT.castShadow = true; clockG.add(rimT)
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.168, 40),
    new THREE.MeshStandardMaterial({ color: 0xf6f4ee, roughness: 0.55 })); face.position.z = 0.005; clockG.add(face)
  for (let i = 0; i < 12; i++) {
    const big = i % 3 === 0
    const tick = new THREE.Mesh(new THREE.BoxGeometry(big ? 0.014 : 0.008, big ? 0.03 : 0.018, 0.004),
      new THREE.MeshStandardMaterial({ color: 0x2b2e36, roughness: 0.6 }))
    const a = (i / 12) * Math.PI * 2
    tick.position.set(Math.sin(a) * 0.14, Math.cos(a) * 0.14, 0.008)
    tick.rotation.z = -a
    clockG.add(tick)
  }
  const hourH = box(0.022, 0.08, 0.01, M.darkMetalMat, 0, 0.03, 0.012, clockG)
  hourH.geometry.translate(0, 0.02, 0); hourH.rotation.z = -1.1
  const minH = box(0.015, 0.12, 0.01, M.darkMetalMat, 0, 0.045, 0.014, clockG)
  minH.geometry.translate(0, 0.035, 0); minH.rotation.z = 0.5
  const secH = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.15, 0.006),
    new THREE.MeshStandardMaterial({ color: 0xc0392b, roughness: 0.5 }))
  secH.geometry.translate(0, 0.03, 0); secH.position.z = 0.016; secH.rotation.z = 2.2; clockG.add(secH)
  const secTail = new THREE.Mesh(new THREE.CircleGeometry(0.014, 16),
    new THREE.MeshStandardMaterial({ color: 0xc0392b, roughness: 0.5 }))
  secTail.position.set(0, -0.045, 0); secH.add(secTail)
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 12), M.chromeMat)
  pin.rotation.x = Math.PI / 2; pin.position.z = 0.016; clockG.add(pin)
  const clockGlass = new THREE.Mesh(new THREE.CircleGeometry(0.165, 40),
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, roughness: 0.05, clearcoat: 1 }))
  clockGlass.position.z = 0.02; clockG.add(clockGlass)

  // cable down the south panel to socket near floor
  const cablePts = [
    new THREE.Vector3(-0.3, 1.3, SZ - 0.12),
    new THREE.Vector3(-0.22, 0.9, SZ - 0.1),
    new THREE.Vector3(-0.18, 0.45, SZ - 0.1),
    new THREE.Vector3(-0.15, 0.16, SZ - 0.09)
  ]
  const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cablePts), 32, 0.014, 8), M.darkMetalMat)
  cable.castShadow = true; scene.add(cable)
  for (const y of [0.9, 0.7, 0.5]) {
    const clip = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.007, 8, 14), M.skirtMat)
    clip.position.set(-0.21, y, SZ - 0.09); scene.add(clip)
  }
  rbox(0.17, 0.13, 0.05, 0.01, M.skirtMat, -0.15, 0.1, SZ - 0.07)
  box(0.05, 0.035, 0.012, new THREE.MeshStandardMaterial({ color: 0xe8e2d2, roughness: 0.6 }), -0.185, 0.12, SZ - 0.1).castShadow = false
  box(0.05, 0.035, 0.012, new THREE.MeshStandardMaterial({ color: 0xe8e2d2, roughness: 0.6 }), -0.115, 0.12, SZ - 0.1).castShadow = false
  const sockLed = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.008),
    new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xff2222, emissiveIntensity: 1.8 }))
  sockLed.position.set(-0.15, 0.045, SZ - 0.095); scene.add(sockLed)

  return { tvBody, tvScreen, tvGlow, brandLed, secH }
}
