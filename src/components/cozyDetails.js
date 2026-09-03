import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { glowTex } from './materials.js'

/* Bruno-style cozy clutter: rug, plant, books, mug, LED accents, phone.
   All flat uniform colors — no noisy textures. Returns live refs. */
export function buildCozyDetails(scene, ctx) {
  const { M, box, rbox, aoBlob, W, D } = ctx

  /* ---- warm bordered rug in the open floor area ---- */
  const rug = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.025, 1.45, 2, 0.012), M.rugMat)
  rug.position.set(0.35, 0.013, 0.55)
  rug.rotation.y = -0.06
  rug.receiveShadow = true
  scene.add(rug)
  aoBlob(2.1, 1.55, 0.35, 0.55, 0.004, 0.5)

  /* ---- corner plant near the window (pot + soil + leaves) ---- */
  {
    const g = new THREE.Group()
    g.position.set(1.15, 0, -1.35)
    scene.add(g)
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.22, 20), M.terracottaMat)
    pot.position.y = 0.11; pot.castShadow = pot.receiveShadow = true; g.add(pot)
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.02, 10, 24), M.terracottaMat)
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.22; g.add(rim)
    const soil = new THREE.Mesh(new THREE.CircleGeometry(0.125, 20), M.soilMat)
    soil.rotation.x = -Math.PI / 2; soil.position.y = 0.221; g.add(soil)
    for (let i = 0; i < 8; i++) {
      const leafMat = i % 2 ? M.leafMat : M.leafMat2
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.4 + (i % 3) * 0.12, 6), leafMat)
      const a = (i / 8) * Math.PI * 2
      stem.position.set(Math.cos(a) * 0.04, 0.42, Math.sin(a) * 0.04)
      stem.rotation.set(Math.sin(a) * 0.35, 0, Math.cos(a) * 0.35)
      g.add(stem)
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), leafMat)
      leaf.scale.set(1, 0.35, 0.55)
      leaf.position.set(Math.cos(a) * 0.16, 0.62 + (i % 3) * 0.09, Math.sin(a) * 0.16)
      leaf.rotation.y = -a
      leaf.castShadow = true
      g.add(leaf)
    }
    aoBlob(0.5, 0.5, 1.15, -1.35, 0.005, 0.8)
  }

  /* ---- book stack on the wardrobe top ---- */
  {
    const cols = [0x2e4a6b, 0xb3552e, 0x3f6b4f, 0xd9a441]
    let y = 2.09
    cols.forEach((c, i) => {
      const b = rbox(0.34 - i * 0.02, 0.045, 0.26 - i * 0.012, 0.008,
        new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }),
        -1.86, y, 0.9 - i * 0.008)
      b.rotation.y = (i % 2 ? -1 : 1) * 0.08
      y += 0.047
    })
    // tiny plant on the books
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.08, 14), M.creamCeramicMat)
    pot.position.set(-1.86, y + 0.04, 0.88); pot.castShadow = true; scene.add(pot)
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), M.leafMat2)
    puff.scale.set(1, 0.8, 1); puff.position.set(-1.86, y + 0.12, 0.88)
    puff.castShadow = true; scene.add(puff)
  }

  /* ---- mug on the window sill ---- */
  {
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.09, 18, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x2e4a6b, roughness: 0.6, side: THREE.DoubleSide }))
    mug.position.set(-1.25, -0.53 + 1.75 + 0.62 - 0.62 + 0.045, -D / 2 + 0.1)
    // sill top ≈ winG(y=1.75) + local(-0.62+0.03) → ≈1.16; place mug there:
    mug.position.set(-1.25, 1.205, -D / 2 + 0.1)
    mug.castShadow = true
    scene.add(mug)
    const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.036, 18),
      new THREE.MeshStandardMaterial({ color: 0x2a170c, roughness: 0.4 }))
    coffee.rotation.x = -Math.PI / 2; coffee.position.set(-1.25, 1.245, -D / 2 + 0.1)
    scene.add(coffee)
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.008, 8, 18),
      new THREE.MeshStandardMaterial({ color: 0x2e4a6b, roughness: 0.6 }))
    handle.position.set(-1.205, 1.21, -D / 2 + 0.1)
    scene.add(handle)
  }

  /* ---- phone lying on the bed (emissive screen = cozy tech glow) ---- */
  const phoneScreenMat = new THREE.MeshStandardMaterial({
    color: 0x0a0a0e, emissive: 0x9fd4ff, emissiveIntensity: 0.9, roughness: 0.3
  })
  {
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.075, 0.012, 0.155, 2, 0.005), M.blackPlasticMat)
    body.position.set(-0.62, 0.735, -0.72); body.rotation.y = 0.5
    body.castShadow = true; scene.add(body)
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.065, 0.14), phoneScreenMat)
    scr.rotation.x = -Math.PI / 2; scr.rotation.z = -0.5
    scr.position.set(-0.62, 0.742, -0.72)
    scene.add(scr)
    // charging cable trailing off the bed
    const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.58, 0.73, -0.66),
      new THREE.Vector3(-0.4, 0.72, -0.5),
      new THREE.Vector3(-0.25, 0.6, -0.35),
      new THREE.Vector3(-0.22, 0.3, -0.3)
    ]), 24, 0.006, 6), M.blackPlasticMat)
    scene.add(cable)
  }

  /* ---- LED strip behind the TV (pink/cyan Bruno glow, follows TV state) ---- */
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0x1a1a20, emissive: 0xff4d8d, emissiveIntensity: 2.2, roughness: 0.6
  })
  const ledGlowMat = new THREE.MeshBasicMaterial({
    map: glowTex, transparent: true, opacity: 0.5,
    color: 0xff6aa5, depthWrite: false, blending: THREE.AdditiveBlending
  })
  {
    // thin vertical strips hugging the back wall behind the TV zone
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.5, 0.03), ledMat)
    strip.position.set(1.62, 1.55, -1.78)
    scene.add(strip)
    const strip2 = strip.clone()
    strip2.position.set(2.12 - 1.7 + 1.62 + 0.55, 1.55, -1.78) // right side of TV zone
    strip2.position.x = 2.35
    scene.add(strip2)
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, transparent: true, opacity: 0.35,
      color: 0xff5c9a, depthWrite: false, blending: THREE.AdditiveBlending
    }))
    halo.scale.set(2.2, 1.8, 1)
    halo.position.set(2.0, 1.6, -1.75)
    scene.add(halo)
    halo.name = 'tvLedHalo'
  }

  /* ---- warm under-bed glow strip (signature Bruno under-furniture light) ---- */
  const underBedMat = new THREE.MeshStandardMaterial({
    color: 0x1a1a20, emissive: 0xffb36b, emissiveIntensity: 1.4, roughness: 0.7
  })
  {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.02, 0.02), underBedMat)
    strip.position.set(-0.85, 0.16, -0.16)
    scene.add(strip)
    const glowPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.5),
      new THREE.MeshBasicMaterial({
        map: glowTex, transparent: true, opacity: 0.22, color: 0xff9a4d,
        depthWrite: false, blending: THREE.AdditiveBlending
      }))
    glowPlane.rotation.x = -Math.PI / 2
    glowPlane.position.set(-0.85, 0.008, 0.05)
    scene.add(glowPlane)
  }

  /* ---- fairy bulbs along the curtain rod (tiny warm points, no extra lights) ---- */
  const fairyMat = new THREE.MeshStandardMaterial({
    color: 0x443311, emissive: 0xffc46a, emissiveIntensity: 2.5, roughness: 0.5
  })
  const fairies = []
  {
    for (let i = 0; i < 9; i++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), fairyMat)
      const x = -1.75 + i * 0.27
      b.position.set(x, 2.36 - Math.sin((i / 8) * Math.PI) * 0.07, -D / 2 + 0.2)
      scene.add(b)
      fairies.push(b)
      if (i > 0) {
        const prev = new THREE.Vector3(-1.75 + (i - 1) * 0.27, 2.36 - Math.sin(((i - 1) / 8) * Math.PI) * 0.07, -D / 2 + 0.2)
        const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
          prev, b.position.clone()
        ]), 6, 0.003, 5), M.blackPlasticMat)
        scene.add(wire)
      }
    }
  }

  /* ---- navy suitcase with straps in the open corner ---- */
  {
    const g = new THREE.Group()
    g.position.set(0.4, 0, 1.35)
    g.rotation.y = -0.35
    scene.add(g)
    const navy = new THREE.MeshStandardMaterial({ color: 0x232c4e, roughness: 0.65 })
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.55, 0.4, 0.22, 3, 0.03), navy)
    body.position.y = 0.2; body.castShadow = body.receiveShadow = true; g.add(body)
    for (const sx of [-0.15, 0.15]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.41, 0.225),
        new THREE.MeshStandardMaterial({ color: 0x8a6f4d, roughness: 0.8 }))
      strap.position.set(sx, 0.2, 0); g.add(strap)
    }
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.012, 8, 18, Math.PI), M.blackPlasticMat)
    handle.position.set(0, 0.4, 0); g.add(handle)
    // travel stickers
    for (const [sx, c] of [[-0.1, 0xc0392b], [0.08, 0xd9a441]]) {
      const st = new THREE.Mesh(new THREE.CircleGeometry(0.035, 16),
        new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 }))
      st.position.set(sx, 0.24, 0.111); g.add(st)
    }
    aoBlob(0.7, 0.4, 0.4, 1.35, 0.005, 0.8)
  }

  return { ledMat, ledGlowMat, phoneScreenMat, underBedMat, fairyMat, fairies }
}
