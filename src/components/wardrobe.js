import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

/* Honey-wood wardrobe/door unit: panelled doors, lever handles, hinges, keyhole */
export function buildWardrobe(scene, ctx) {
  const { M, box, rbox, aoBlob, W } = ctx
  const X = -W / 2 // -2.2, west wall inner region

  const wardG = new THREE.Group(); scene.add(wardG)
  function wpart(w, h, d, x, y, z, mat = M.woodMat, r = 0.015) {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), mat)
    m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; wardG.add(m); return m
  }
  /* carcass + pelmet + edge course + plinth (unchanged shell) */
  wpart(0.55, 2.0, 1.25, X + 0.34, 1.0, 0.9)
  wpart(0.6, 0.08, 1.3, X + 0.34, 2.03, 0.9, M.frameWoodMat, 0.02)
  /* end-grain strips on the pelmet sides */
  for (const z of [0.25, 1.55])
    box(0.5, 0.06, 0.012, M.edgeBandMat, X + 0.34, 2.03, z).castShadow = false
  wpart(0.62, 0.025, 1.32, X + 0.34, 1.985, 0.9, M.edgeBandMat, 0.008)
  wpart(0.58, 0.1, 1.28, X + 0.34, 0.05, 0.9, M.frameWoodMat, 0.02)
  /* recessed plinth cutout: dark inset + lip on the front face */
  box(0.006, 0.06, 0.4, new THREE.MeshStandardMaterial({ color: 0x140d07, roughness: 1 }), X + 0.629, 0.05, 0.9).castShadow = false
  box(0.008, 0.018, 0.44, M.edgeBandMat, X + 0.629, 0.088, 0.9).castShadow = false
  /* brass castor-cup glints on the plinth front corners */
  {
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xb08d3f, metalness: 0.9, roughness: 0.32 })
    for (const cz of [0.3, 1.5]) {
      const cup = new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 10), brassMat)
      cup.scale.set(0.5, 0.8, 1); cup.position.set(X + 0.632, 0.022, cz)
      cup.castShadow = true; wardG.add(cup)
    }
  }
  /* dust shadow where the pelmet meets the wall */
  {
    const dust = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.012, 1.3),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false })
    )
    dust.position.set(X + 0.15, 2.076, 0.9); wardG.add(dust)
  }
  /* two door slabs proud of the carcass face, subtly different tints */
  const doorMatB = M.woodMat.clone(); doorMatB.color.set(0xe9d4ba)
  const doorX = X + 0.627 // slab centre; front face ≈ X+0.637
  wpart(0.02, 1.8, 0.61, doorX, 1.0, 0.5875, M.woodMat, 0.006)
  wpart(0.02, 1.8, 0.61, doorX, 1.0, 1.2125, doorMatB, 0.006)
  box(0.02, 1.8, 0.035, M.edgeBandMat, X + 0.62, 1.0, 0.9).castShadow = false
  /* soft darkness gradient inside the door gap */
  {
    const gc = document.createElement('canvas'); gc.width = 8; gc.height = 64
    const gg = gc.getContext('2d')
    const grd = gg.createLinearGradient(0, 0, 8, 0)
    grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(0.5, 'rgba(0,0,0,0.85)'); grd.addColorStop(1, 'rgba(0,0,0,0)')
    gg.fillStyle = grd; gg.fillRect(0, 0, 8, 64)
    const gt = new THREE.CanvasTexture(gc)
    const gapShade = new THREE.Mesh(new THREE.PlaneGeometry(0.045, 1.78),
      new THREE.MeshBasicMaterial({ map: gt, transparent: true, depthWrite: false }))
    gapShade.rotation.y = Math.PI / 2; gapShade.position.set(X + 0.6385, 1.0, 0.9)
    wardG.add(gapShade)
  }
  /* recessed-panel moulding on each door front */
  for (const zc of [0.5875, 1.2125]) {
    for (const y of [0.35, 1.65])
      box(0.008, 0.03, 0.5, M.frameWoodMat, doorX + 0.013, y, zc).castShadow = false
    for (const z of [zc - 0.25, zc + 0.25])
      box(0.008, 1.33, 0.03, M.frameWoodMat, doorX + 0.013, 1.0, z).castShadow = false
  }
  /* finger-pull grooves under the top edge of each door */
  for (const zc of [0.5875, 1.2125])
    box(0.006, 0.025, 0.3, new THREE.MeshStandardMaterial({ color: 0x1c1008, roughness: 1 }), doorX + 0.01, 1.928, zc).castShadow = false
  /* edge banding on the outer door edges */
  for (const z of [0.2825, 1.5175])
    box(0.012, 1.8, 0.02, M.edgeBandMat, doorX + 0.008, 1.0, z).castShadow = false
  /* lever handles on rosettes, each rosette screwed top + bottom */
  for (const z of [0.62, 1.18]) {
    const rose = box(0.02, 0.07, 0.05, M.chromeMat, X + 0.625, 1.05, z - 0.08)
    rose.castShadow = true
    for (const sy of [1.028, 1.072]) {
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.01, 10), M.chromeMat)
      screw.rotation.z = Math.PI / 2
      screw.position.set(X + 0.638, sy, z - 0.08); wardG.add(screw)
    }
    const lever = rbox(0.03, 0.025, 0.17, 0.01, M.chromeMat, X + 0.645, 1.06, z, wardG)
    lever.castShadow = true
  }
  /* keyhole + escutcheon between the handles */
  box(0.014, 0.07, 0.035, M.chromeMat, X + 0.622, 0.92, 0.9).castShadow = false
  box(0.016, 0.022, 0.012, M.darkMetalMat, X + 0.621, 0.945, 0.9).castShadow = false
  for (const y of [0.5, 1.0, 1.5]) for (const z of [0.32, 1.48])
    box(0.02, 0.09, 0.035, M.darkMetalMat, X + 0.62, y, z).castShadow = false
  aoBlob(0.9, 1.6, X + 0.34, 0.9, 0.006, 0.9)
}
