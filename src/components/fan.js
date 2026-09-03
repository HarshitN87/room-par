import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { glowTex, canvasTex } from './materials.js'

/* Radial motion-streak texture for the spin blur disc (loop still drives opacity). */
const streakTex = canvasTex(256, (g, s) => {
  g.clearRect(0, 0, s, s)
  const cx = s / 2, cy = s / 2
  for (let i = 0; i < 70; i++) {
    const r = s * (0.14 + Math.random() * 0.34)
    const a0 = Math.random() * Math.PI * 2
    const a1 = a0 + 0.25 + Math.random() * 0.9
    g.strokeStyle = `rgba(233,226,210,${0.05 + Math.random() * 0.12})`
    g.lineWidth = 2 + Math.random() * 7
    g.beginPath(); g.arc(cx, cy, r, a0, a1); g.stroke()
  }
})

/* Ceiling fan + opal lamp + pull-cord. Returns live refs for the loop + picking. */
export function buildFan(scene, ctx) {
  const { M, H } = ctx

  const fan = new THREE.Group(); fan.position.set(0, H - 0.05, 0.2); scene.add(fan)
  const rod1 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.3, 12), M.skirtMat)
  rod1.position.y = -0.12; rod1.castShadow = true; fan.add(rod1)
  const rod2 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.26, 12), M.skirtMat)
  rod2.position.y = 0.03; fan.add(rod2)
  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.06, 20), M.skirtMat)
  canopy.position.y = -0.02; fan.add(canopy)
  /* downrod coupling + set-screw */
  const coupling = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.07, 16), M.chromeMat)
  coupling.position.y = -0.08; coupling.castShadow = true; fan.add(coupling)
  const setScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.03, 10), M.darkMetalMat)
  setScrew.rotation.z = Math.PI / 2; setScrew.position.set(0.04, -0.08, 0); fan.add(setScrew)
  const screwKnob = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 10), M.darkMetalMat)
  screwKnob.position.set(0.056, -0.08, 0); fan.add(screwKnob)
  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.14, 24), M.skirtMat)
  motor.position.y = -0.32; motor.castShadow = true; fan.add(motor)
  /* motor cooling-vent rings */
  for (const vy of [-0.295, -0.345]) {
    const vent = new THREE.Mesh(new THREE.TorusGeometry(0.122, 0.008, 8, 28), M.darkMetalMat)
    vent.rotation.x = Math.PI / 2; vent.position.y = vy; fan.add(vent)
  }
  const motorCap = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), M.chromeMat)
  motorCap.position.y = -0.4; fan.add(motorCap)
  const washer = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 8, 20), M.darkMetalMat)
  washer.rotation.x = Math.PI / 2; washer.position.y = -0.385; fan.add(washer)
  const blades = new THREE.Group(); blades.position.y = -0.36; fan.add(blades)
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xe9e2d2, roughness: 0.6 })
  const bladeUnderMat = new THREE.MeshStandardMaterial({ color: 0xcfc4ae, roughness: 0.75 })
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(new RoundedBoxGeometry(0.85, 0.022, 0.16, 2, 0.01), bladeMat)
    b.position.x = 0.55; b.castShadow = true
    /* darker underside veneer → two-tone blade */
    const under = new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.008, 0.14, 2, 0.004), bladeUnderMat)
    under.position.set(0.55, -0.014, 0); under.rotation.x = 0.09
    const pivot = new THREE.Group(); pivot.rotation.y = (i / 3) * Math.PI * 2
    b.rotation.x = 0.09; pivot.add(b); pivot.add(under); blades.add(pivot)
    const iron = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.015, 0.05), M.chromeMat)
    iron.position.x = 0.16; iron.castShadow = true; pivot.add(iron)
    /* iron-arm bolts (shaft + hex head) */
    for (const bx of [0.14, 0.18]) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.02, 10), M.darkMetalMat)
      bolt.position.set(bx, 0.016, 0); pivot.add(bolt)
      const boltHead = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.006, 6), M.darkMetalMat)
      boltHead.position.set(bx, 0.028, 0); pivot.add(boltHead)
    }
    /* balancing weight under the blade tip */
    const tipWeight = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.06), M.darkMetalMat)
    tipWeight.position.set(0.88, -0.024, 0); tipWeight.rotation.x = 0.09; pivot.add(tipWeight)
  }
  const blurDisc = new THREE.Mesh(new THREE.CircleGeometry(0.98, 40),
    new THREE.MeshBasicMaterial({ map: streakTex, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }))
  blurDisc.rotation.x = -Math.PI / 2; blurDisc.position.y = -0.365; fan.add(blurDisc)
  const lampDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.07, 24),
    new THREE.MeshStandardMaterial({ color: 0xfff3d6, emissive: 0xffdf9e, emissiveIntensity: 1.6 }))
  lampDisc.position.y = -0.46; lampDisc.castShadow = true; fan.add(lampDisc)
  /* decorative gallery ring around the light-kit cup */
  const gallery = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.01, 10, 32), M.chromeMat)
  gallery.rotation.x = Math.PI / 2; gallery.position.y = -0.44; fan.add(gallery)
  const opalMat = new THREE.MeshStandardMaterial({ color: 0xfff6dd, emissive: 0xffe2a8, emissiveIntensity: 1.2, roughness: 0.4 })
  const opal = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 14), opalMat)
  opal.position.y = -0.52; opal.scale.y = 0.8; fan.add(opal)
  /* pressed-glass ribs around the opal shade */
  const ribMat = new THREE.MeshStandardMaterial({ color: 0xf7ecd2, emissive: 0xd9b878, emissiveIntensity: 0.5, roughness: 0.45 })
  for (const ry of [-0.535, -0.505]) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.005, 8, 28), ribMat)
    rib.rotation.x = Math.PI / 2; rib.position.y = ry; fan.add(rib)
  }
  /* pull-cord with bob; sways on its own render hook so the main loop stays frozen */
  const pullCord = new THREE.Group(); pullCord.position.set(0.08, -0.38, 0); fan.add(pullCord)
  const cordF = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.24, 8), M.skirtMat)
  cordF.position.y = -0.12; pullCord.add(cordF)
  const bob = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 10), M.chromeMat)
  bob.position.y = -0.25; pullCord.add(bob)
  pullCord.onBeforeRender = () => {
    const t = performance.now() * 0.001
    pullCord.rotation.x = Math.sin(t * 1.1) * 0.05
    pullCord.rotation.z = Math.cos(t * 0.9) * 0.05
  }
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0.38, depthWrite: false }))
  glow.scale.set(0.9, 0.9, 1); glow.position.y = -0.52; fan.add(glow)
  /* finial ball capping the globe */
  const finialStem = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.02, 8), M.chromeMat)
  finialStem.position.y = -0.578; fan.add(finialStem)
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.014, 14, 12), M.chromeMat)
  finial.position.y = -0.59; fan.add(finial)
  /* warm filament core inside the globe + hot-center halo that tracks the lamp state */
  const filament = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0x443311, emissive: 0xffc46a, emissiveIntensity: 3, roughness: 0.6 }))
  filament.position.y = -0.52; fan.add(filament)
  const coreGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0.22, depthWrite: false, depthTest: false }))
  coreGlow.scale.set(0.4, 0.4, 1); coreGlow.position.y = -0.52; coreGlow.renderOrder = 5; fan.add(coreGlow)
  coreGlow.onBeforeRender = () => {
    coreGlow.material.opacity = glow.material.opacity * 0.6
    filament.material.emissiveIntensity = opal.material.emissiveIntensity > 0.5 ? 3 : 0.05
  }

  return { fan, motor, blades, blurDisc, lampDisc, opal, glow, pullCord }
}
