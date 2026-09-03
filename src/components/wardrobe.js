import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

/* West-wall built-in: brown wardrobe (north part) + door opening (south end).
   Layout (W=4.4, D=3.8): west wall x=-W/2. Door opening z +0.9..+1.9
   (1.0m wide, 2.1m high, empty plaster above to ceiling). Wardrobe
   z -1.9..+0.9 (2.8m long, 0.6m deep, 2.4m high), faces east (+X). */
export function buildWardrobe(scene, ctx) {
  const { M, box, rbox, aoBlob, W } = ctx
  const XW = -W / 2 // -2.2 west wall centre

  const wardG = new THREE.Group()
  wardG.name = 'brownWardrobe'
  scene.add(wardG)
  function wpart(w, h, d, x, y, z, mat = M.woodMat, r = 0.015) {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), mat)
    m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; wardG.add(m); return m
  }

  // ---- Full-wall 2-door wardrobe carcass: x -2.14..-1.54 (centre -1.84), z -1.9..+0.9 (centre -0.50) ----
  const cx = -1.84, cz = -0.50, wardLen = 2.80
  wpart(0.60, 2.4, wardLen, cx, 1.2, cz) // main carcass (extends up to doorway at z=0.9)
  wpart(0.66, 0.09, wardLen + 0.06, cx, 2.445, cz, M.frameWoodMat, 0.02) // pelmet/cornice
  wpart(0.68, 0.025, wardLen + 0.08, cx, 2.385, cz, M.edgeBandMat, 0.008) // edge course under pelmet
  wpart(0.62, 0.1, wardLen + 0.02, cx, 0.05, cz, M.frameWoodMat, 0.02) // plinth
  // recessed plinth cutout (dark inset on front face)
  box(0.006, 0.06, 1.2, new THREE.MeshStandardMaterial({ color: 0x140d07, roughness: 1 }), -1.535, 0.05, cz).castShadow = false
  // dust shadow where pelmet meets ceiling/wall
  {
    const dust = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.012, wardLen),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false })
    )
    dust.position.set(-1.95, 2.49, cz); wardG.add(dust)
  }

  // ---- Exactly 2 doors along Z (each 1.38m wide) facing East ----
  const doorW = 1.38
  const frontX = -1.535 // slab centre; front face ≈ -1.525
  const doorMatB = M.woodMat.clone(); doorMatB.color.set(0xe9d4ba)
  const doorCenters = [cz - doorW / 2, cz + doorW / 2] // Door 1: -1.19, Door 2: +0.19

  doorCenters.forEach((zc, idx) => {
    const mat = idx === 0 ? M.woodMat : doorMatB
    wpart(0.02, 2.25, doorW - 0.02, frontX, 1.225, zc, mat, 0.006)

    // Single clean perimeter border moulding for each door (one panel per door)
    const margin = 0.08
    const innerW = doorW - margin * 2
    box(0.008, 2.05, 0.035, M.frameWoodMat, frontX + 0.013, 1.225, zc - innerW / 2).castShadow = false
    box(0.008, 2.05, 0.035, M.frameWoodMat, frontX + 0.013, 1.225, zc + innerW / 2).castShadow = false
    box(0.008, 0.035, innerW, M.frameWoodMat, frontX + 0.013, 0.22, zc).castShadow = false
    box(0.008, 0.035, innerW, M.frameWoodMat, frontX + 0.013, 2.23, zc).castShadow = false

    // Exactly one lever handle per door, positioned near the center split (cz = -0.50)
    const hOffset = idx === 0 ? (doorW / 2 - 0.12) : -(doorW / 2 - 0.12)
    const hx = zc + hOffset
    const rose = box(0.02, 0.07, 0.05, M.chromeMat, -1.545, 1.05, hx)
    rose.castShadow = true
    const lever = rbox(0.03, 0.025, 0.16, 0.01, M.chromeMat, -1.525, 1.06, hx + (idx === 0 ? -0.06 : 0.06), wardG)
    lever.castShadow = true
  })

  // Distinct center gap bead dividing the 2 doors
  box(0.022, 2.25, 0.025, M.edgeBandMat, -1.545, 1.225, cz).castShadow = false
  // Keyhole + escutcheon between the two handles at the center split
  box(0.014, 0.07, 0.035, M.chromeMat, -1.54, 0.95, cz).castShadow = false
  box(0.016, 0.022, 0.012, M.darkMetalMat, -1.538, 0.975, cz).castShadow = false

  // Hinges only on the outer vertical edges (far left and far right)
  for (const y of [0.5, 1.2, 1.9]) {
    for (const z of [cz - wardLen / 2 + 0.02, cz + wardLen / 2 - 0.02])
      box(0.02, 0.09, 0.035, M.darkMetalMat, -1.545, y, z).castShadow = false
  }

  aoBlob(1.0, 3.0, cx, cz, 0.006, 0.9)

  // ---- door opening: south end of west wall, z +0.9..+1.9, h 0..2.1 ----
  const doorG = new THREE.Group()
  doorG.name = 'westDoor'
  scene.add(doorG)
  const jambMat = M.frameWoodMat
  // jambs + head (architrave). Wall face x ≈ -2.14.
  for (const z of [0.9, 1.9]) {
    const j = new THREE.Mesh(new RoundedBoxGeometry(0.1, 2.1, 0.1, 2, 0.015), jambMat)
    j.position.set(-2.12, 1.05, z); j.castShadow = j.receiveShadow = true; doorG.add(j)
    const arch = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.14, 0.14), jambMat)
    arch.position.set(-2.08, 1.07, z); arch.castShadow = true; doorG.add(arch)
  }
  const head = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.1, 1.1, 2, 0.015), jambMat)
  head.position.set(-2.12, 2.13, 1.4); head.castShadow = true; doorG.add(head)

  // Dark brown door shutter: 1.0 x 2.1, hinged at north jamb (-2.12, 1.05, 0.9), half-closed (~40°)
  const darkBrownDoorMat = new THREE.MeshStandardMaterial({ color: 0x382012, roughness: 0.55, metalness: 0.08 })
  const darkBrownPanelMat = new THREE.MeshStandardMaterial({ color: 0x26140a, roughness: 0.65 })

  const shutterG = new THREE.Group()
  shutterG.position.set(-2.12, 1.05, 0.9)
  shutterG.rotation.y = Math.PI * 0.22 // half closed
  doorG.add(shutterG)

  const shutter = new THREE.Mesh(new RoundedBoxGeometry(0.05, 2.06, 1.0, 2, 0.01), darkBrownDoorMat)
  shutter.position.set(0, 0, 0.5); shutter.castShadow = shutter.receiveShadow = true; shutterG.add(shutter)
  box(0.012, 1.7, 0.7, darkBrownPanelMat, 0.028, 0, 0.5, shutterG).castShadow = false
  box(0.012, 1.7, 0.7, darkBrownPanelMat, -0.028, 0, 0.5, shutterG).castShadow = false
  const dlever = new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.03, 0.16, 2, 0.01), M.chromeMat)
  dlever.position.set(0.045, 0, 0.85); dlever.castShadow = true; shutterG.add(dlever)
  const drose = new THREE.Mesh(new RoundedBoxGeometry(0.02, 0.09, 0.05, 2, 0.005), M.chromeMat)
  drose.position.set(0.032, 0, 0.85); shutterG.add(drose)
  // curtain rod above door (as in frames) with finials
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.5, 12), M.darkMetalMat)
  rod.rotation.x = Math.PI / 2; rod.position.set(-2.0, 2.38, 1.4); rod.castShadow = true; doorG.add(rod)
  for (const z of [0.65, 2.15]) {
    const fin = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 12), M.darkMetalMat)
    fin.position.set(-2.0, 2.38, z); fin.castShadow = true; doorG.add(fin)
  }
  // above-door empty plaster: nothing built y 2.18..2.9 over z 0.9..1.9 (shell wall shows)
}
