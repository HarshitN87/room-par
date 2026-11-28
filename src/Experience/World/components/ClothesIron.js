import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import gsap from 'gsap'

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
    }

    build() {
        // Lofted teardrop stainless-steel soleplate with bevelled edge & gliding recess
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
            curveSegments: 20
        })
        soleGeo.rotateX(-Math.PI * 0.5)

        const steelMat = new THREE.MeshStandardMaterial({
            map: this.textures.items.brushedSteel,
            metalness: 0.45,
            roughness: 0.42
        })
        const tankMat = new THREE.MeshStandardMaterial({
            color: '#6e98aa',
            roughness: 0.36,
            metalness: 0.06
        })
        const whiteShellMat = new THREE.MeshStandardMaterial({ color: '#eceae4', roughness: 0.38 })
        const gripMat = new THREE.MeshStandardMaterial({ color: '#272b33', roughness: 0.62 })
        const accentMat = new THREE.MeshStandardMaterial({ color: '#d87638', roughness: 0.4 })

        const ironSole = new THREE.Mesh(soleGeo, steelMat)
        ironSole.castShadow = true
        this.ironGroup.add(ironSole)

        // Molded teal translucent water reservoir tank
        const tankBody = new THREE.Mesh(
            new RoundedBoxGeometry(0.088, 0.042, 0.158, 4, 0.018),
            tankMat
        )
        tankBody.position.set(0, 0.030, 0.008)
        tankBody.castShadow = true
        this.ironGroup.add(tankBody)

        // Upper white fairing skirt & nose spray nozzle cone
        const upperSkirt = new THREE.Mesh(
            new RoundedBoxGeometry(0.092, 0.030, 0.145, 4, 0.013),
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
        this.ironGroup.add(sprayNozzle)

        // Open ergonomic swept arch handle (real hollow space through the grip!)
        const handleCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0.062, 0.056),
            new THREE.Vector3(0, 0.098, 0.038),
            new THREE.Vector3(0, 0.106, -0.014),
            new THREE.Vector3(0, 0.096, -0.064),
            new THREE.Vector3(0, 0.066, -0.088)
        ])
        const handleTube = new THREE.Mesh(
            new THREE.TubeGeometry(handleCurve, 22, 0.013, 10, false),
            whiteShellMat
        )
        handleTube.castShadow = true
        this.ironGroup.add(handleTube)

        // Charcoal soft-touch handle top grip & heel bumper rest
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

        const heelRest = new THREE.Mesh(
            new RoundedBoxGeometry(0.082, 0.016, 0.024, 2, 0.006),
            gripMat
        )
        heelRest.position.set(0, 0.018, -0.098)
        this.ironGroup.add(heelRest)

        // Knurled rotary temperature dial & orange heat-status jewel light
        const dial = new THREE.Mesh(
            new THREE.CylinderGeometry(0.016, 0.018, 0.012, 16),
            gripMat
        )
        dial.position.set(0, 0.070, 0.015)
        dial.rotation.x = 0.2
        this.ironGroup.add(dial)

        const jewelLed = new THREE.Mesh(
            new THREE.SphereGeometry(0.0045, 8, 8),
            accentMat
        )
        jewelLed.position.set(0, 0.067, -0.022)
        this.ironGroup.add(jewelLed)

        // Flexible cord boot & neat double-coil cord + 3-pin molded plug resting beside iron
        const boot = new THREE.Mesh(
            new THREE.CylinderGeometry(0.006, 0.009, 0.028, 10),
            gripMat
        )
        boot.rotation.x = Math.PI * 0.35
        boot.position.set(0, 0.058, -0.104)
        this.ironGroup.add(boot)

        const cordRing = new THREE.Mesh(
            new THREE.TorusGeometry(0.052, 0.006, 10, 28),
            new THREE.MeshStandardMaterial({ color: '#dcd8d0', roughness: 0.68 })
        )
        cordRing.rotation.x = Math.PI * 0.5
        cordRing.position.set(-0.010, 0.007, 0.155)
        cordRing.castShadow = true
        this.ironGroup.add(cordRing)

        const cordInner = new THREE.Mesh(
            new THREE.TorusGeometry(0.041, 0.0052, 10, 24),
            gripMat
        )
        cordInner.rotation.x = Math.PI * 0.5
        cordInner.position.set(0.004, 0.013, 0.168)
        this.ironGroup.add(cordInner)

        const plugHead = new THREE.Mesh(
            new RoundedBoxGeometry(0.024, 0.016, 0.030, 2, 0.004),
            whiteShellMat
        )
        plugHead.position.set(-0.048, 0.01, 0.184)
        this.ironGroup.add(plugHead)

        // Lightweight invisible box hit proxy for ultra-fast raycasting
        const hitBox = new THREE.Mesh(
            new THREE.BoxGeometry(0.18, 0.16, 0.38),
            new THREE.MeshBasicMaterial({ visible: false })
        )
        hitBox.position.set(0, 0.07, 0.04)
        this.ironGroup.add(hitBox)

        this.interaction.register(this.ironGroup, {
            title: 'Steam Clothes Iron',
            hint: 'Click to turn on headboard ledge',
            hitTarget: hitBox,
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
