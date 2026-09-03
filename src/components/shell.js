import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { starTileTex, starTileRough } from './materials.js'

/* Room shell: plinth, star-tile floor, two walls, skirting, switch+plug, open dollhouse top */
export function buildShell(scene, ctx) {
  const { M, box, rbox, aoBlob, W, D, H } = ctx

  const ground = new THREE.Mesh(new THREE.CircleGeometry(14, 48),
    new THREE.MeshStandardMaterial({ color: 0x23252e, roughness: 1 }))
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.41; ground.receiveShadow = true
  scene.add(ground)

  const floor = new THREE.Mesh(new RoundedBoxGeometry(W, 0.12, D, 2, 0.02),
    new THREE.MeshPhysicalMaterial({ map: starTileTex, roughnessMap: starTileRough, roughness: 0.65, metalness: 0.04, clearcoat: 0.14, clearcoatRoughness: 0.55 }))
  floor.position.y = -0.06; floor.receiveShadow = true
  scene.add(floor)
  rbox(W + 0.5, 0.26, D + 0.5, 0.03, new THREE.MeshStandardMaterial({ color: 0x2b2e3a, roughness: 0.85 }), 0, -0.25, 0)
  box(W + 0.54, 0.04, D + 0.54, new THREE.MeshStandardMaterial({ color: 0x3d4152, roughness: 0.7 }), 0, -0.1, 0)
  const backWall = rbox(W, H, 0.12, 0.015, M.wallMat, 0, H / 2, -D / 2, scene); backWall.castShadow = false
  // West wall: solid behind wardrobe (-1.9..0.9), open at doorway (0.9..1.9), solid above door (y 2.1..2.9)
  const leftWallWard = rbox(0.12, H, 2.8, 0.015, M.wallMat, -W / 2, H / 2, -0.5, scene); leftWallWard.castShadow = false
  const leftWallDoorHead = rbox(0.12, H - 2.1, 1.0, 0.015, M.wallMat, -W / 2, 2.1 + (H - 2.1) / 2, 1.4, scene); leftWallDoorHead.castShadow = false
  rbox(W, 0.05, 0.16, 0.015, M.skirtMat, 0, 0.025, -D / 2 + 0.06, scene).castShadow = false
  rbox(W, 0.025, 0.19, 0.01, M.skirtMat, 0, 0.055, -D / 2 + 0.06, scene).castShadow = false // rounded cap bead
  /* wall switch + charger plug by the bed headboard (frame_20) */
  {
    const plate = new THREE.Mesh(new RoundedBoxGeometry(0.02, 0.13, 0.09, 2, 0.008), M.darkMetalMat)
    plate.position.set(-W / 2 + 0.07, 1.5, -0.55); plate.castShadow = true; scene.add(plate)
    const plug = new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.06, 0.045, 2, 0.008),
      new THREE.MeshStandardMaterial({ color: 0xf5f2ea, roughness: 0.5 }))
    plug.position.set(-W / 2 + 0.075, 1.41, -0.55); plug.castShadow = true; scene.add(plug)
    const cord = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(-W / 2 + 0.08, 1.38, -0.55),
      new THREE.Vector3(-W / 2 + 0.13, 1.1, -0.5),
      new THREE.Vector3(-W / 2 + 0.16, 0.8, -0.55)
    ]), 16, 0.008, 6), M.darkMetalMat)
    scene.add(cord)
  }
  // Skirting along west wall only behind the wardrobe
  rbox(0.16, 0.05, 2.8, 0.015, M.skirtMat, -W / 2 + 0.06, 0.025, -0.5, scene).castShadow = false
  rbox(0.19, 0.025, 2.8, 0.01, M.skirtMat, -W / 2 + 0.06, 0.055, -0.5, scene).castShadow = false // rounded cap bead
  /* soft contact-shadow gradient where walls meet the floor */
  {
    const c = document.createElement('canvas'); c.width = 4; c.height = 64
    const g2 = c.getContext('2d')
    const gr = g2.createLinearGradient(0, 0, 0, 64)
    gr.addColorStop(0, 'rgba(0,0,0,0.32)'); gr.addColorStop(1, 'rgba(0,0,0,0)')
    g2.fillStyle = gr; g2.fillRect(0, 0, 4, 64)
    const stripTex = new THREE.CanvasTexture(c)
    const stripMat = new THREE.MeshBasicMaterial({ map: stripTex, transparent: true, depthWrite: false, opacity: 0.5 })
    const s1 = new THREE.Mesh(new THREE.PlaneGeometry(W, 0.22), stripMat)
    s1.position.set(0, 0.11, -D / 2 + 0.145); scene.add(s1)
    const s2 = new THREE.Mesh(new THREE.PlaneGeometry(D, 0.22), stripMat)
    s2.rotation.y = Math.PI / 2; s2.position.set(-W / 2 + 0.145, 0.11, 0); scene.add(s2)
  }
  box(W, 0.06, 0.14, M.skirtMat, 0, H - 0.03, -D / 2, scene).castShadow = false
  box(0.14, 0.06, D, M.skirtMat, -W / 2, H - 0.03, 0, scene).castShadow = false
  /* highlight nosing along the top inner edge of both walls */
  rbox(W, 0.03, 0.03, 0.012, M.skirtMat, 0, H - 0.005, -D / 2 + 0.07, scene).castShadow = false
  rbox(0.03, 0.03, D, 0.012, M.skirtMat, -W / 2 + 0.07, H - 0.005, 0, scene).castShadow = false
  /* open dollhouse top like Bruno — no ceiling slab; floating rose mount for the fan rod */
  {
    const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.05, 28), M.ceilMat)
    rose.position.set(0, H + 0.1, 0.2); scene.add(rose)
    const roseTrim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.015, 8, 32), M.skirtMat)
    roseTrim.rotation.x = Math.PI / 2; roseTrim.position.set(0, H + 0.075, 0.2); scene.add(roseTrim)
    const cove = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.03, 28), M.ceilMat)
    cove.position.set(0, H + 0.055, 0.2); scene.add(cove)
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.012, 8, 40), M.skirtMat)
    ring2.rotation.x = Math.PI / 2; ring2.position.set(0, H + 0.04, 0.2); scene.add(ring2)
  }
  for (const [r, tube, y] of [[0.42, 0.045, H - 0.02], [0.58, 0.02, H - 0.015]]) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 12, 48), M.skirtMat)
    t.rotation.x = Math.PI / 2; t.position.set(0, y, 0.2); scene.add(t)
  }
}
