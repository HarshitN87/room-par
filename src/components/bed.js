import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { sheetTex } from './materials.js'

/* Double bed: frame, mattress, blanket, sculpted pillows, slippers.
   Rotated so pillows and headboard are on the NORTH side (-Z). */
export function buildBed(scene, ctx) {
  const { M, box, rbox, aoBlob } = ctx

  const bedG = new THREE.Group()
  bedG.name = 'doubleBed'
  // Shifted further right to x = 0.25 leaving a generous gap to the wardrobe
  bedG.position.set(0.25, 0, -0.40)
  bedG.rotation.y = -Math.PI / 2
  // Increased size of the bed (King size: width ~1.94m, length ~2.2m)
  bedG.scale.set(1.10, 1.05, 1.25)
  scene.add(bedG)

  function bbox(w, h, d, mat, x, y, z) {
    return box(w, h, d, mat, x, y, z, bedG)
  }
  function brbox(w, h, d, r, mat, x, y, z) {
    return rbox(w, h, d, r, mat, x, y, z, bedG)
  }

  // ---- 4 bed legs + floor protectors ----
  for (const [lx, lz] of [[-0.9, -0.65], [0.8, -0.65], [-0.9, 0.6], [0.8, 0.6]]) {
    brbox(0.09, 0.18, 0.09, 0.015, M.bedFrameMat, lx, 0.09, lz)
    const pd = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.075, 0.018, 16), M.darkMetalMat)
    pd.position.set(lx, 0.009, lz); pd.receiveShadow = true; bedG.add(pd)
  }

  // ---- bed frame & mattress (2.0m long along local X, 1.55m wide along local Z) ----
  brbox(2.0, 0.3, 1.55, 0.03, M.bedFrameMat, 0, 0.3, 0)
  brbox(1.95, 0.2, 1.5, 0.04, M.sheetMat, 0, 0.55, 0)
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd8d2c2, roughness: 0.9 })
  brbox(1.96, 0.035, 1.51, 0.012, rimMat, 0, 0.665, 0).castShadow = false

  M.sheetMat.bumpMap = sheetTex; M.sheetMat.bumpScale = 0.5
  M.blanketMat.bumpMap = sheetTex; M.blanketMat.bumpScale = 0.6

  // mattress side grab-handles
  for (const hz of [-0.3, 0.3]) {
    const hgrip = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.012, 8, 18), M.bedFrameMat)
    hgrip.rotation.y = Math.PI / 2; hgrip.position.set(0.98, 0.55, hz); hgrip.castShadow = true; bedG.add(hgrip)
    bbox(0.05, 0.03, 0.03, M.sheetMat, 0.96, 0.55, hz).castShadow = false
  }

  // quilted side-walls on the visible mattress faces
  const quiltSide = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.16), M.sheetMat)
  quiltSide.rotation.y = Math.PI / 2; quiltSide.position.set(0.976, 0.55, 0); quiltSide.receiveShadow = true; bedG.add(quiltSide)
  const quiltFoot = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.16), M.sheetMat)
  quiltFoot.position.set(0, 0.55, 0.751); quiltFoot.receiveShadow = true; bedG.add(quiltFoot)
  const quiltBtnMat = new THREE.MeshStandardMaterial({ color: 0xd8d2c2, roughness: 0.9 })
  for (let i = 0; i < 8; i++) {
    const qb = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), quiltBtnMat)
    qb.scale.set(0.5, 1, 1); qb.position.set(0.984, 0.55, -0.65 + i * 0.19); bedG.add(qb)
  }
  for (let i = 0; i < 6; i++) {
    const qb2 = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), quiltBtnMat)
    qb2.scale.set(1, 1, 0.5); qb2.position.set(-0.6 + i * 0.24, 0.55, 0.758); bedG.add(qb2)
  }

  // ---- blanket over the foot half of the bed ----
  {
    const bg = new THREE.PlaneGeometry(1.1, 1.5, 20, 20)
    const p = bg.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i)
      p.setZ(i, Math.sin(x * 9) * 0.012 + Math.cos(y * 7 + x * 4) * 0.014 + Math.sin(x * 23 + y * 17) * 0.005)
    }
    bg.computeVertexNormals()
    const blanket = new THREE.Mesh(bg, M.blanketMat)
    blanket.rotation.x = -Math.PI / 2; blanket.position.set(0.35, 0.715, 0)
    blanket.castShadow = blanket.receiveShadow = true
    bedG.add(blanket)
    const skirt = brbox(1.1, 0.07, 1.5, 0.02, M.blanketMat, 0.35, 0.68, 0)
    skirt.castShadow = true
    // blanket foot-end stitch line
    bbox(1.0, 0.006, 0.02, new THREE.MeshStandardMaterial({ color: 0x8a7458, roughness: 1 }), 0.35, 0.724, 0.69).castShadow = false
    bbox(1.0, 0.006, 0.02, new THREE.MeshStandardMaterial({ color: 0x8a7458, roughness: 1 }), 0.35, 0.724, 0.64).castShadow = false
  }
  const fold = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 1.4, 6, 12), M.blanketMat)
  fold.rotation.x = Math.PI / 2; fold.position.set(-0.2, 0.73, 0); fold.castShadow = true; bedG.add(fold)

  // blanket fringe tassels + knots at the foot edge
  for (let i = 0; i < 13; i++) {
    const tz = -0.6 + i * 0.1
    const tas = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.009, 0.07, 8), M.blanketMat)
    tas.position.set(0.9, 0.69, tz); tas.rotation.z = -0.25; tas.rotation.x = Math.sin(i * 2.3) * 0.12
    tas.castShadow = true; bedG.add(tas)
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), M.blanketMat)
    knot.position.set(0.89, 0.722, tz); bedG.add(knot)
  }

  // ---- headboard at local -X (which faces North in world) ----
  brbox(0.12, 1.0, 1.55, 0.025, M.bedFrameMat, -1.05, 0.7, 0)
  // wrinkled sheet strip beside the blanket
  {
    const sh = new THREE.PlaneGeometry(0.8, 1.45, 14, 14)
    const pa2 = sh.attributes.position
    for (let i = 0; i < pa2.count; i++) {
      const px = pa2.getX(i), py = pa2.getY(i)
      pa2.setZ(i, Math.sin(px * 14) * 0.008 + Math.cos(py * 10 + px * 6) * 0.009)
    }
    sh.computeVertexNormals()
    const sheet2 = new THREE.Mesh(sh, M.sheetMat)
    sheet2.rotation.x = -Math.PI / 2; sheet2.position.set(-0.57, 0.686, 0)
    sheet2.receiveShadow = true; bedG.add(sheet2)
  }
  for (const z of [-0.5, 0, 0.5]) brbox(0.04, 0.8, 0.1, 0.01, M.frameWoodMat, -0.98, 0.72, z)
  for (let bi = 0; bi < 5; bi++)
    brbox(0.02, 0.9, 0.055, 0.008, M.frameWoodMat, -0.985, 0.68, -0.65 + bi * 0.325)
  brbox(0.16, 0.05, 1.6, 0.015, M.frameWoodMat, -1.05, 1.22, 0)
  for (const z of [-0.5, 0.5]) {
    const cushion = brbox(0.05, 0.3, 0.34, 0.02, M.accentMat, -0.97, 0.5, z)
    cushion.castShadow = true
  }

  // ---- sculpted pillows leaning on the headboard ----
  function pillow(mat, x, z, ry = 0, tilt = 0.28, y = 0.76) {
    const grp = new THREE.Group()
    grp.position.set(x, y, z); grp.rotation.y = ry; grp.rotation.z = -tilt
    const geo = new RoundedBoxGeometry(0.4, 0.16, 0.6, 5, 0.07)
    const pp = geo.attributes.position
    const v = new THREE.Vector3()
    for (let i = 0; i < pp.count; i++) {
      v.fromBufferAttribute(pp, i)
      const nx = THREE.MathUtils.clamp(v.x / 0.2, -1, 1)
      const nz = THREE.MathUtils.clamp(v.z / 0.3, -1, 1)
      const bulge = Math.cos(nx * Math.PI * 0.5) * Math.cos(nz * Math.PI * 0.5)
      const wrinkle = Math.sin(v.x * 28 + x * 5) * 0.003 + Math.sin(v.z * 24 + z * 3) * 0.003
      v.y += Math.sign(v.y) * bulge * 0.035 + wrinkle * bulge
      if (Math.abs(nx) > 0.8 && Math.abs(nz) > 0.8) { v.x *= 0.94; v.z *= 0.94 }
      pp.setXYZ(i, v.x, v.y, v.z)
    }
    geo.computeVertexNormals()
    const pmat = mat.clone()
    pmat.bumpMap = sheetTex; pmat.bumpScale = 0.25; pmat.roughness = 0.95
    const pm = new THREE.Mesh(geo, pmat)
    pm.castShadow = pm.receiveShadow = true
    grp.add(pm)
    const flange = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.035, 0.66, 2, 0.015), pmat)
    flange.position.y = -0.055; flange.castShadow = flange.receiveShadow = true
    grp.add(flange)
    bedG.add(grp)
  }

  // Pillows at local -X (leaning against North headboard)
  pillow(M.sheetMat, -0.73, -0.36, 0.05, 0.28, 0.76)
  pillow(M.sheetMat, -0.73, 0.36, -0.05, 0.24, 0.76)

  // Floor contact shadow under enlarged rotated bed
  aoBlob(2.2, 2.5, 0.25, -0.40, 0.005, 0.9)

  // Slippers by the bed on the floor (foot-side)
  {
    const slipMat = new THREE.MeshStandardMaterial({ color: 0x4a3220, roughness: 0.9 })
    const s1 = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.05, 0.28, 2, 0.02), slipMat)
    s1.position.set(1.30, 0.025, 0.55); s1.rotation.y = 0.35; s1.castShadow = s1.receiveShadow = true; scene.add(s1)
    const s2 = s1.clone(); s2.position.set(1.37, 0.025, 0.70); s2.rotation.y = 0.15; scene.add(s2)
  }
}
