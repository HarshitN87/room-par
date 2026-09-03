import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { sheetTex } from './materials.js'

/* Double bed: frame, mattress, blanket, sculpted pillows, clothes heap, slippers */
export function buildBed(scene, ctx) {
  const { M, box, rbox, aoBlob } = ctx

  for (const [lx, lz] of [[-1.75, -1.6], [-0.05, -1.6], [-1.75, -0.35], [-0.05, -0.35]])
    rbox(0.09, 0.18, 0.09, 0.015, M.bedFrameMat, lx, 0.09, lz)
  /* bed-leg floor protectors */
  for (const [px, pz] of [[-1.75, -1.6], [-0.05, -1.6], [-1.75, -0.35], [-0.05, -0.35]]) {
    const pd = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.075, 0.018, 16), M.darkMetalMat)
    pd.position.set(px, 0.009, pz); pd.receiveShadow = true; scene.add(pd)
  }
  rbox(2.0, 0.3, 1.55, 0.03, M.bedFrameMat, -0.85, 0.3, -0.95)
  rbox(1.95, 0.2, 1.5, 0.04, M.sheetMat, -0.85, 0.55, -0.95)
  rbox(1.96, 0.035, 1.51, 0.012, new THREE.MeshStandardMaterial({ color: 0xd8d2c2, roughness: 0.9 }), -0.85, 0.665, -0.95).castShadow = false
  /* woven fabric relief on sheet + quilted relief on blanket (shared only by bed meshes) */
  M.sheetMat.bumpMap = sheetTex; M.sheetMat.bumpScale = 0.5
  M.blanketMat.bumpMap = sheetTex; M.blanketMat.bumpScale = 0.6
  /* mattress side grab-handles (fabric loops) */
  for (const hz of [-1.25, -0.65]) {
    const hgrip = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.012, 8, 18), M.bedFrameMat)
    hgrip.rotation.y = Math.PI / 2; hgrip.position.set(0.13, 0.55, hz)
    hgrip.castShadow = true; scene.add(hgrip)
    box(0.05, 0.03, 0.03, M.sheetMat, 0.105, 0.55, hz).castShadow = false // fabric anchor strap
  }
  /* quilted diamond side-walls on the visible mattress faces */
  const quiltSide = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.16), M.sheetMat)
  quiltSide.rotation.y = Math.PI / 2; quiltSide.position.set(0.126, 0.55, -0.95)
  quiltSide.receiveShadow = true; scene.add(quiltSide)
  const quiltFoot = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.16), M.sheetMat)
  quiltFoot.position.set(-0.85, 0.55, -0.199); quiltFoot.receiveShadow = true; scene.add(quiltFoot)
  const quiltBtnMat = new THREE.MeshStandardMaterial({ color: 0xd8d2c2, roughness: 0.9 })
  for (let i = 0; i < 8; i++) {
    const qb = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), quiltBtnMat)
    qb.scale.set(0.5, 1, 1); qb.position.set(0.134, 0.55, -1.6 + i * 0.19); scene.add(qb)
    const qb2 = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), quiltBtnMat)
    qb2.scale.set(1, 1, 0.5); qb2.position.set(-1.7 + i * 0.24, 0.55, -0.191); scene.add(qb2)
  }
  {
    const bg = new THREE.PlaneGeometry(1.1, 1.5, 20, 20)
    const p = bg.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i)
      p.setZ(i, Math.sin(x * 9) * 0.012 + Math.cos(y * 7 + x * 4) * 0.014 + Math.sin(x * 23 + y * 17) * 0.005)
    }
    bg.computeVertexNormals()
    const blanket = new THREE.Mesh(bg, M.blanketMat)
    blanket.rotation.x = -Math.PI / 2; blanket.position.set(-0.5, 0.715, -0.95)
    blanket.castShadow = blanket.receiveShadow = true
    scene.add(blanket)
    const skirt = rbox(1.1, 0.07, 1.5, 0.02, M.blanketMat, -0.5, 0.68, -0.95)
    skirt.castShadow = true
    /* blanket foot-end stitch line */
    box(1.0, 0.006, 0.02, new THREE.MeshStandardMaterial({ color: 0x8a7458, roughness: 1 }), -0.5, 0.724, -0.26).castShadow = false
    box(1.0, 0.006, 0.02, new THREE.MeshStandardMaterial({ color: 0x8a7458, roughness: 1 }), -0.5, 0.724, -0.31).castShadow = false // double-needle row
  }
  const fold = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 1.4, 6, 12), M.blanketMat)
  fold.rotation.x = Math.PI / 2; fold.position.set(-1.05, 0.73, -0.95); fold.castShadow = true; scene.add(fold)
  /* blanket fringe tassels + knots at the foot edge */
  for (let i = 0; i < 13; i++) {
    const tx = -1.0 + i * 0.083
    const tas = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.009, 0.07, 8), M.blanketMat)
    tas.position.set(tx, 0.69, -0.19); tas.rotation.x = 0.25; tas.rotation.z = Math.sin(i * 2.3) * 0.12
    tas.castShadow = true; scene.add(tas)
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), M.blanketMat)
    knot.position.set(tx, 0.722, -0.2); scene.add(knot)
  }
  rbox(0.12, 1.0, 1.55, 0.025, M.bedFrameMat, -1.9, 0.7, -0.95)
  /* wrinkled sheet strip beside the blanket */
  {
    const sh = new THREE.PlaneGeometry(0.8, 1.45, 14, 14)
    const pa2 = sh.attributes.position
    for (let i = 0; i < pa2.count; i++) {
      const px = pa2.getX(i), py = pa2.getY(i)
      pa2.setZ(i, Math.sin(px * 14) * 0.008 + Math.cos(py * 10 + px * 6) * 0.009)
    }
    sh.computeVertexNormals()
    const sheet2 = new THREE.Mesh(sh, M.sheetMat)
    sheet2.rotation.x = -Math.PI / 2; sheet2.position.set(-1.42, 0.686, -0.95)
    sheet2.receiveShadow = true; scene.add(sheet2)
  }
  for (const z of [-1.45, -0.95, -0.45]) rbox(0.04, 0.8, 0.1, 0.01, M.frameWoodMat, -1.83, 0.72, z)
  /* headboard vertical groove battens + top rail cap */
  for (let bi = 0; bi < 5; bi++)
    rbox(0.02, 0.9, 0.055, 0.008, M.frameWoodMat, -1.835, 0.68, -1.6 + bi * 0.325)
  rbox(0.16, 0.05, 1.6, 0.015, M.frameWoodMat, -1.9, 1.22, -0.95)
  for (const z of [-1.45, -0.45]) {
    const cushion = rbox(0.05, 0.3, 0.34, 0.02, M.accentMat, -1.82, 0.5, z)
    cushion.castShadow = true
  }
  function pillow(mat, x, z, ry = 0, tilt = 0.28, y = 0.76) {
    // Proper flat pillow: puffed rounded-box + thin flange border,
    // resting on the mattress and leaning gently against the headboard.
    const grp = new THREE.Group()
    grp.position.set(x, y, z); grp.rotation.y = ry; grp.rotation.z = -tilt
    const geo = new RoundedBoxGeometry(0.4, 0.16, 0.6, 5, 0.07)
    const pp = geo.attributes.position
    const v = new THREE.Vector3()
    for (let i = 0; i < pp.count; i++) {
      v.fromBufferAttribute(pp, i)
      const nx = THREE.MathUtils.clamp(v.x / 0.2, -1, 1)
      const nz = THREE.MathUtils.clamp(v.z / 0.3, -1, 1)
      const bulge = Math.cos(nx * Math.PI * 0.5) * Math.cos(nz * Math.PI * 0.5) // 1 center, 0 edge
      const wrinkle = Math.sin(v.x * 28 + x * 5) * 0.003 + Math.sin(v.z * 24 + z * 3) * 0.003
      v.y += Math.sign(v.y) * bulge * 0.035 + wrinkle * bulge
      // gently pinch the four corners so it reads as fabric, not a ball
      if (Math.abs(nx) > 0.8 && Math.abs(nz) > 0.8) { v.x *= 0.94; v.z *= 0.94 }
      pp.setXYZ(i, v.x, v.y, v.z)
    }
    geo.computeVertexNormals()
    const pmat = mat.clone()
    pmat.bumpMap = sheetTex; pmat.bumpScale = 0.25; pmat.roughness = 0.95
    const pm = new THREE.Mesh(geo, pmat)
    pm.castShadow = pm.receiveShadow = true
    grp.add(pm)
    // flat flange / piping border real pillows have
    const flange = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.035, 0.66, 2, 0.015), pmat)
    flange.position.y = -0.055
    flange.castShadow = flange.receiveShadow = true
    grp.add(flange)
    scene.add(grp)
  }
  pillow(M.sheetMat, -1.58, -1.3, 0.05, 0.28, 0.76); pillow(M.sheetMat, -1.58, -0.58, -0.05, 0.24, 0.76)
  /* contact shadow under pillows (right on the mattress top) */
  aoBlob(0.6, 0.45, -1.56, -1.3, 0.69, 0.4); aoBlob(0.6, 0.45, -1.56, -0.58, 0.69, 0.4)
  aoBlob(2.3, 1.9, -0.85, -0.95, 0.005, 0.9)
  /* slippers by the bed */
  {
    const slipMat = new THREE.MeshStandardMaterial({ color: 0x4a3220, roughness: 0.9 })
    const s1 = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.05, 0.28, 2, 0.02), slipMat)
    s1.position.set(0.2, 0.025, 0.1); s1.rotation.y = 0.15; s1.castShadow = s1.receiveShadow = true; scene.add(s1)
    const s2 = s1.clone(); s2.position.set(0.34, 0.025, 0.13); s2.rotation.y = -0.1; scene.add(s2)
  }
}
