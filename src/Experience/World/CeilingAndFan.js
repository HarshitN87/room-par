import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { ROOM } from '../RoomConstants.js'

export default class CeilingAndFan {
    constructor(ceilingGroup, textures, interaction) {
        this.parent = ceilingGroup
        this.textures = textures
        this.interaction = interaction

        this.fanSpeedLevel = 2
        this.speedValues = [0, 0.0022, 0.0052, 0.0095]
        this.speedLabels = ['Off', 'Gentle Breeze', 'Medium', 'High']
        this.currentSpeed = this.speedValues[this.fanSpeedLevel]

        this.buildCeilingSlab()
        this.buildPopMedallion()
        this.buildCeilingFan()
    }

    buildCeilingSlab() {
        const { W, D, H, WALL_T } = ROOM
        const slab = new THREE.Mesh(
            new RoundedBoxGeometry(W + WALL_T * 2, 0.12, D + WALL_T * 2, 5, 0.036),
            new THREE.MeshStandardMaterial({
                color: '#f7f3ec',
                emissive: '#f2e6d6',
                emissiveIntensity: 0.34,
                roughness: 0.86,
                metalness: 0.01
            })
        )
        slab.position.set(0, H + 0.06, 0)
        slab.receiveShadow = true
        this.parent.add(slab)
    }

    buildPopMedallion() {
        const { W, D, H } = ROOM
        const y = H - 0.006
        const popMat = new THREE.MeshStandardMaterial({
            color: '#fcf9f4',
            emissive: '#ece0cf',
            emissiveIntensity: 0.24,
            roughness: 0.76,
            metalness: 0.01
        })

        // Crisp subtle relief shadow ring backing central quatrefoil medallion
        const reliefShadow = new THREE.Mesh(
            new THREE.CircleGeometry(1.13, 64),
            new THREE.MeshStandardMaterial({
                color: '#eee7dc',
                emissive: '#dfd2c0',
                emissiveIntensity: 0.22,
                roughness: 0.90
            })
        )
        reliefShadow.rotation.x = Math.PI * 0.5
        reliefShadow.position.set(0, H - 0.001, 0)
        this.parent.add(reliefShadow)

        const ringRadii = [0.16, 0.21, 0.26, 0.31, 0.36]
        ringRadii.forEach((r, idx) => {
            const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.013, 12, 56), popMat)
            ring.rotation.x = Math.PI * 0.5
            ring.position.set(0, y - idx * 0.002, 0)
            ring.castShadow = true
            ring.receiveShadow = true
            this.parent.add(ring)
        })

        const lobeCenters = [
            [0.54, 0],
            [-0.54, 0],
            [0, 0.54],
            [0, -0.54]
        ]
        for (const [cx, cz] of lobeCenters) {
            for (const subR of [0.46, 0.50, 0.54]) {
                const circle = new THREE.Mesh(new THREE.TorusGeometry(subR, 0.013, 12, 56), popMat)
                circle.rotation.x = Math.PI * 0.5
                circle.position.set(cx, y - 0.002, cz)
                circle.castShadow = true
                circle.receiveShadow = true
                this.parent.add(circle)
            }
        }

        for (const outerR of [1.08, 1.12]) {
            const frameRing = new THREE.Mesh(new THREE.TorusGeometry(outerR, 0.0135, 12, 72), popMat)
            frameRing.rotation.x = Math.PI * 0.5
            frameRing.position.set(0, y - 0.003, 0)
            frameRing.castShadow = true
            this.parent.add(frameRing)
        }

        const coveGlowMat = new THREE.MeshStandardMaterial({
            color: '#fff0d4',
            emissive: '#ffd59c',
            emissiveIntensity: 0.48,
            roughness: 0.8
        })
        for (const [inset, thick] of [[0.26, 0.022], [0.32, 0.014]]) {
            const bw = W - inset * 2
            const bd = D - inset * 2
            // Clean flush mitered perimeter bars (side bars sit strictly inside front/back bars with zero step/overhang)
            const bars = [
                [bw, thick, 0, -bd * 0.5 + thick * 0.5],
                [bw, thick, 0, bd * 0.5 - thick * 0.5],
                [thick, bd - thick * 2, -bw * 0.5 + thick * 0.5, 0],
                [thick, bd - thick * 2, bw * 0.5 - thick * 0.5, 0]
            ]
            for (const [sw, sd, bx, bz] of bars) {
                const strip = new THREE.Mesh(new RoundedBoxGeometry(sw, 0.022, sd, 2, 0.004), popMat)
                strip.position.set(bx, y - 0.008, bz)
                strip.castShadow = true
                strip.receiveShadow = true
                this.parent.add(strip)
            }
        }
        const cw = W - 0.58
        const cd = D - 0.58
        for (const [sw, sd, bx, bz] of [
            [cw, 0.014, 0, -cd * 0.5],
            [cw, 0.014, 0, cd * 0.5],
            [0.014, cd - 0.02, -cw * 0.5, 0],
            [0.014, cd - 0.02, cw * 0.5, 0]
        ]) {
            const cove = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.006, sd), coveGlowMat)
            cove.position.set(bx, y - 0.002, bz)
            this.parent.add(cove)
        }
    }

    buildCeilingFan() {
        const { H } = ROOM
        this.fanRoot = new THREE.Group()
        this.fanRoot.position.set(0, H, 0)
        this.parent.add(this.fanRoot)

        const darkBrownMat = new THREE.MeshStandardMaterial({
            color: '#47332a',
            roughness: 0.44,
            metalness: 0.22
        })
        const bronzeMat = new THREE.MeshStandardMaterial({
            color: '#9e7f52',
            roughness: 0.36,
            metalness: 0.68
        })

        const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.095, 0.085, 28), darkBrownMat)
        canopy.position.y = -0.042
        this.fanRoot.add(canopy)

        const topCollar = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.005, 8, 24), bronzeMat)
        topCollar.rotation.x = Math.PI * 0.5
        topCollar.position.y = -0.082
        this.fanRoot.add(topCollar)

        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.38, 16), darkBrownMat)
        rod.position.y = -0.23
        rod.castShadow = true
        this.fanRoot.add(rod)

        const motorCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.052, 0.045, 20), darkBrownMat)
        motorCollar.position.y = -0.36
        this.fanRoot.add(motorCollar)

        this.fanRotor = new THREE.Group()
        this.fanRotor.position.y = -0.42
        this.fanRoot.add(this.fanRotor)

        const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.08, 32), darkBrownMat)
        motor.castShadow = true
        this.fanRotor.add(motor)

        const bottomCap = new THREE.Mesh(
            new THREE.SphereGeometry(0.142, 24, 14, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
            darkBrownMat
        )
        bottomCap.scale.y = 0.26
        bottomCap.position.y = -0.038
        this.fanRotor.add(bottomCap)

        // Understated brushed antique-bronze rings
        for (const ry of [0.024, -0.024]) {
            const trimRing = new THREE.Mesh(new THREE.TorusGeometry(0.146, 0.0045, 10, 32), bronzeMat)
            trimRing.rotation.x = Math.PI * 0.5
            trimRing.position.y = ry
            this.fanRotor.add(trimRing)
        }

        // Tapered aerodynamic 3-blade rotor with bolted root brackets
        for (let i = 0; i < 3; i++) {
            const bladePivot = new THREE.Group()
            bladePivot.rotation.y = (i * Math.PI * 2) / 3

            const shank = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.011, 0.05, 2, 0.003), bronzeMat)
            shank.position.set(0.175, 0.004, 0)
            bladePivot.add(shank)

            const blade = new THREE.Mesh(new RoundedBoxGeometry(0.58, 0.01, 0.135, 3, 0.004), darkBrownMat)
            blade.position.set(0.49, 0.008, 0)
            blade.rotation.x = 0.14
            bladePivot.add(blade)

            // Tiny screw rivets on shank
            for (const sz of [-0.014, 0.014]) {
                const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.014, 8), bronzeMat)
                bolt.position.set(0.22, 0.006, sz)
                bladePivot.add(bolt)
            }

            this.fanRotor.add(bladePivot)
        }

        const hitBox = new THREE.Mesh(
            new THREE.CylinderGeometry(0.76, 0.76, 0.25, 12),
            new THREE.MeshBasicMaterial({ visible: false })
        )
        hitBox.position.y = -0.42
        this.fanRoot.add(hitBox)

        this.interaction.register(this.fanRoot, {
            title: 'Ceiling Fan',
            hint: () => `Speed: ${this.speedLabels[this.fanSpeedLevel]} (Click to cycle)`,
            hitTarget: hitBox,
            onClick: () => {
                this.fanSpeedLevel = (this.fanSpeedLevel + 1) % this.speedValues.length
            }
        })
    }

    setSpeedLevel(level) {
        this.fanSpeedLevel = level
    }

    update(delta) {
        const targetSpeed = this.speedValues[this.fanSpeedLevel]
        this.currentSpeed += (targetSpeed - this.currentSpeed) * Math.min(delta * 0.005, 0.12)
        if (this.fanRotor) {
            this.fanRotor.rotation.y -= this.currentSpeed * delta
        }
    }
}
