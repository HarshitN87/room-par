import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import gsap from 'gsap'
import { mergeStaticMeshes } from '../../Utils/BuildHelpers.js'

/**
 * Museum-grade multi-part Steam Clothes Iron on the headboard ledge:
 * chamfered soleplate with steam vents, clear water gauge tank, dual spray buttons,
 * knurled temp dial ring, coiled cord + Velcro strap, and brass 3-pin Type-D plug.
 */
export default class ClothesIron {
    constructor(anchorGroup, textures, interaction, onAnimate) {
        this.anchor = anchorGroup
        this.textures = textures
        this.interaction = interaction
        this.onAnimate = onAnimate

        this.ironGroup = new THREE.Group()
        this.ironGroup.rotation.y = 0.34
        this.anchor.add(this.ironGroup)

        this.build()
        mergeStaticMeshes(this.ironGroup, { skipObjects: new Set([this.hitBox]) })
    }

    build() {
        const soleShape = new THREE.Shape()
        soleShape.moveTo(0, 0.125)
        soleShape.quadraticCurveTo(0.058, 0.035, 0.052, -0.10)
        soleShape.quadraticCurveTo(0, -0.114, -0.052, -0.10)
        soleShape.quadraticCurveTo(-0.058, 0.035, 0, 0.125)

        const soleGeo = new THREE.ExtrudeGeometry(soleShape, {
            depth: 0.009,
            bevelEnabled: true,
            bevelThickness: 0.0025,
            bevelSize: 0.0025,
            curveSegments: 18
        })
        soleGeo.rotateX(-Math.PI * 0.5)

        const steelMat = new THREE.MeshStandardMaterial({
            map: this.textures.items.brushedSteel,
            metalness: 0.50,
            roughness: 0.38
        })
        const tankMat = new THREE.MeshStandardMaterial({
            color: '#6e98aa',
            roughness: 0.34,
            metalness: 0.06
        })
        const whiteShellMat = new THREE.MeshStandardMaterial({ color: '#eceae4', roughness: 0.38 })
        const gripMat = new THREE.MeshStandardMaterial({ color: '#272b33', roughness: 0.60 })
        const accentMat = new THREE.MeshStandardMaterial({ color: '#d87638', roughness: 0.4 })
        const brassMat = new THREE.MeshStandardMaterial({ color: '#d8b45c', metalness: 0.78, roughness: 0.25 })

        const ironSole = new THREE.Mesh(soleGeo, steelMat)
        ironSole.castShadow = true
        this.ironGroup.add(ironSole)

        // Molded teal translucent water reservoir + MAX fill scale ticks along side flank
        const tankBody = new THREE.Mesh(
            new RoundedBoxGeometry(0.088, 0.042, 0.158, 3, 0.017),
            tankMat
        )
        tankBody.position.set(0, 0.030, 0.008)
        tankBody.castShadow = true
        this.ironGroup.add(tankBody)

        for (let m = 0; m < 3; m++) {
            const gaugeTick = new THREE.Mesh(new THREE.BoxGeometry(0.091, 0.0022, 0.014), whiteShellMat)
            gaugeTick.position.set(0, 0.022 + m * 0.008, 0.026)
            this.ironGroup.add(gaugeTick)
        }

        // Upper white fairing skirt, chrome trim band & nose spray cone + cap
        const upperSkirt = new THREE.Mesh(
            new RoundedBoxGeometry(0.092, 0.028, 0.146, 3, 0.012),
            whiteShellMat
        )
        upperSkirt.position.set(0, 0.054, -0.004)
        this.ironGroup.add(upperSkirt)

        const sprayNozzle = new THREE.Mesh(
            new THREE.CylinderGeometry(0.006, 0.009, 0.018, 12),
            gripMat
        )
        sprayNozzle.rotation.x = Math.PI * 0.42
        sprayNozzle.position.set(0, 0.058, 0.078)
        const nozzlePin = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.004, 8), steelMat)
        nozzlePin.rotation.x = Math.PI * 0.42
        nozzlePin.position.set(0, 0.060, 0.086)
        this.ironGroup.add(sprayNozzle, nozzlePin)

        // Open ergonomic swept arch handle (real hollow space!) + dual spray/steam trigger buttons
        const handleCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0.062, 0.056),
            new THREE.Vector3(0, 0.098, 0.038),
            new THREE.Vector3(0, 0.106, -0.014),
            new THREE.Vector3(0, 0.096, -0.064),
            new THREE.Vector3(0, 0.066, -0.088)
        ])
        const handleTube = new THREE.Mesh(
            new THREE.TubeGeometry(handleCurve, 20, 0.013, 8, false),
            whiteShellMat
        )
        handleTube.castShadow = true
        this.ironGroup.add(handleTube)

        const topGripCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0.103, 0.025),
            new THREE.Vector3(0, 0.111, -0.014),
            new THREE.Vector3(0, 0.100, -0.052)
        ])
        const gripPad = new THREE.Mesh(
            new THREE.TubeGeometry(topGripCurve, 12, 0.011, 8, false),
            gripMat
        )
        this.ironGroup.add(gripPad)

        // Twin thumb push-buttons for Spray Mist & Steam Shot
        for (const [bx, bz, colMat] of [[-0.008, 0.044, tankMat], [0.008, 0.044, accentMat]]) {
            const btn = new THREE.Mesh(new RoundedBoxGeometry(0.011, 0.012, 0.016, 1, 0.003), colMat)
            btn.position.set(bx, 0.095, bz)
            btn.rotation.x = 0.42
            this.ironGroup.add(btn)
        }

        const heelRest = new THREE.Mesh(
            new RoundedBoxGeometry(0.082, 0.016, 0.024, 2, 0.006),
            gripMat
        )
        heelRest.position.set(0, 0.018, -0.098)
        this.ironGroup.add(heelRest)

        // Knurled rotary thermostat dial + white index tick + amber power LED
        const dial = new THREE.Mesh(
            new THREE.CylinderGeometry(0.017, 0.019, 0.012, 16),
            gripMat
        )
        dial.position.set(0, 0.070, 0.015)
        dial.rotation.x = 0.2
        const dialIndex = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, 0.014), whiteShellMat)
        dialIndex.position.set(0, 0.076, 0.018)
        dialIndex.rotation.x = 0.2
        const jewelLed = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 8, 8), accentMat)
        jewelLed.position.set(0, 0.067, -0.022)
        this.ironGroup.add(dial, dialIndex, jewelLed)

        // Swivel cord strain-relief boot & neat double-coil cord + Velcro tie + Type-D 3-pin plug with brass pins
        const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.009, 0.028, 10), gripMat)
        boot.rotation.x = Math.PI * 0.35
        boot.position.set(0, 0.058, -0.104)
        this.ironGroup.add(boot)

        const cordOuterMat = new THREE.MeshStandardMaterial({ color: '#dcd8d0', roughness: 0.68 })
        const cordRing = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.0058, 8, 24), cordOuterMat)
        cordRing.rotation.x = Math.PI * 0.5
        cordRing.position.set(-0.010, 0.007, 0.155)
        cordRing.castShadow = true

        const cordInner = new THREE.Mesh(new THREE.TorusGeometry(0.041, 0.005, 8, 22), gripMat)
        cordInner.rotation.x = Math.PI * 0.5
        cordInner.position.set(0.004, 0.013, 0.168)

        const cordTie = new THREE.Mesh(new RoundedBoxGeometry(0.012, 0.016, 0.022, 1, 0.002), gripMat)
        cordTie.position.set(-0.048, 0.011, 0.145)
        this.ironGroup.add(cordRing, cordInner, cordTie)

        const plugHead = new THREE.Mesh(new RoundedBoxGeometry(0.024, 0.016, 0.030, 2, 0.004), whiteShellMat)
        plugHead.position.set(-0.048, 0.01, 0.184)
        this.ironGroup.add(plugHead)

        for (const [px, py] of [[0, 0.014], [-0.006, 0.006], [0.006, 0.006]]) {
            const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.014, 8), brassMat)
            pin.rotation.x = Math.PI * 0.5
            pin.position.set(-0.048 + px, py, 0.204)
            this.ironGroup.add(pin)
        }

        // Lightweight invisible box hit proxy for ultra-fast raycasting
        this.hitBox = new THREE.Mesh(
            new THREE.BoxGeometry(0.18, 0.16, 0.38),
            new THREE.MeshBasicMaterial({ visible: false })
        )
        this.hitBox.position.set(0, 0.07, 0.04)
        this.ironGroup.add(this.hitBox)

        this.interaction.register(this.ironGroup, {
            title: 'Steam Clothes Iron',
            hint: 'Click to turn on headboard ledge',
            hitTarget: this.hitBox,
            onClick: () => {
                if (this.onAnimate) this.onAnimate(500)
                gsap.to(this.ironGroup.rotation, {
                    y: this.ironGroup.rotation.y + Math.PI * 0.5,
                    duration: 0.45,
                    ease: 'back.out(1.7)'
                })
            }
        })
    }
}
