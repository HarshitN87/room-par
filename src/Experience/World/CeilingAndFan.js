import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { ROOM } from '../RoomConstants.js'
import { mergeStaticMeshes } from '../Utils/BuildHelpers.js'

/**
 * Light-free matte POP architectural ceiling, stepped cornice & 4-petal scalloped
 * quatrefoil medallion (frame_016) with precision-modeled double-canopy fan.
 */
export default class CeilingAndFan {
    constructor(ceilingGroup, textures, interaction) {
        this.parent = ceilingGroup
        this.textures = textures
        this.interaction = interaction

        this.fanSpeedLevel = 2
        this.speedValues = [0, 0.0022, 0.0052, 0.0095]
        this.speedLabels = ['Off', 'Gentle Breeze', 'Medium', 'High']

        this.buildCeilingSlab()
        this.buildPopMedallionAndCornice()
        this.buildCeilingFan()

        // Collapse all static ceiling POP & downrod canopy meshes into 3-4 GPU draw calls
        mergeStaticMeshes(this.parent, {
            skipObjects: new Set([this.fanRotor, this.fanHitBox])
        })
        mergeStaticMeshes(this.fanRotor)
    }

    buildCeilingSlab() {
        const { W, D, H, WALL_T } = ROOM
        const slabGeo = new RoundedBoxGeometry(W + WALL_T * 2, 0.12, D + WALL_T * 2, 3, 0.032)
        const uv = slabGeo.attributes.uv
        if (uv) slabGeo.setAttribute('uv1', uv.clone())

        // Zero emissive — ceiling reads strictly via room bounce lighting & POP shadows
        const slab = new THREE.Mesh(
            slabGeo,
            new THREE.MeshStandardMaterial({
                color: '#ece8e0',
                map: this.textures.items.wallColor,
                aoMap: this.textures.items.floorAo,
                aoMapIntensity: 0.42,
                roughness: 0.92,
                metalness: 0.0
            })
        )
        slab.position.set(0, H + 0.06, 0)
        slab.receiveShadow = true
        this.parent.add(slab)
    }

    buildPopMedallionAndCornice() {
        const { W, D, H } = ROOM
        const y = H - 0.004

        // Two-tone natural matte off-white plaster gives crisp relief contrast with zero emissive glow
        const popMat = new THREE.MeshStandardMaterial({
            color: '#f4f1ea',
            roughness: 0.86,
            metalness: 0.0
        })
        const recessShadowMat = new THREE.MeshStandardMaterial({
            color: '#d4ccc0',
            roughness: 0.94,
            metalness: 0.0
        })

        // Subtle recessed backing disc & lobe pads behind the raised quatrefoil POP moldings (frame_016)
        const centerRecess = new THREE.Mesh(new THREE.CircleGeometry(0.285, 40), recessShadowMat)
        centerRecess.rotation.x = Math.PI * 0.5
        centerRecess.position.set(0, H - 0.001, 0)
        this.parent.add(centerRecess)

        // Central 4-step concentric POP plaster rose rings
        const ringRadii = [0.135, 0.172, 0.210, 0.248, 0.286]
        ringRadii.forEach((r, idx) => {
            const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0095, 8, 44), popMat)
            ring.rotation.x = Math.PI * 0.5
            ring.position.set(0, y - idx * 0.0018, 0)
            ring.castShadow = true
            ring.receiveShadow = true
            this.parent.add(ring)
        })

        // 4 Radial quatrefoil clover lobes with 4 stepped grooved ribs each (matching frame_016)
        const lobeCenters = [
            [0.48, 0],
            [-0.48, 0],
            [0, 0.48],
            [0, -0.48]
        ]
        for (const [cx, cz] of lobeCenters) {
            const lobePad = new THREE.Mesh(new THREE.CircleGeometry(0.455, 36), recessShadowMat)
            lobePad.rotation.x = Math.PI * 0.5
            lobePad.position.set(cx, H - 0.0006, cz)
            this.parent.add(lobePad)

            const lobeRadii = [0.345, 0.382, 0.420, 0.458]
            lobeRadii.forEach((subR, rIdx) => {
                const lobeRing = new THREE.Mesh(new THREE.TorusGeometry(subR, 0.009, 8, 44), popMat)
                lobeRing.rotation.x = Math.PI * 0.5
                lobeRing.position.set(cx, y - rIdx * 0.0014, cz)
                lobeRing.castShadow = true
                lobeRing.receiveShadow = true
                this.parent.add(lobeRing)
            })
        }

        // Stepped outer POP border rings framing the medallion zone
        for (const [outerR, tube] of [[0.96, 0.011], [1.01, 0.008]]) {
            const frameRing = new THREE.Mesh(new THREE.TorusGeometry(outerR, tube, 8, 56), popMat)
            frameRing.rotation.x = Math.PI * 0.5
            frameRing.position.set(0, y - 0.002, 0)
            frameRing.castShadow = true
            this.parent.add(frameRing)
        }

        // Stepped perimeter wall-to-ceiling cove cornice molding (strictly matte plaster — ZERO cove light!)
        for (const [inset, wBar, hBar, yOff] of [
            [0.02, 0.055, 0.036, 0.016],
            [0.065, 0.028, 0.020, 0.009],
            [0.24, 0.022, 0.016, 0.007]
        ]) {
            const bw = W - inset * 2
            const bd = D - inset * 2
            const bars = [
                [bw, wBar, 0, -bd * 0.5 + wBar * 0.5],
                [bw, wBar, 0, bd * 0.5 - wBar * 0.5],
                [wBar, bd - wBar * 2, -bw * 0.5 + wBar * 0.5, 0],
                [wBar, bd - wBar * 2, bw * 0.5 - wBar * 0.5, 0]
            ]
            for (const [sw, sd, bx, bz] of bars) {
                const strip = new THREE.Mesh(new RoundedBoxGeometry(sw, hBar, sd, 2, 0.003), popMat)
                strip.position.set(bx, H - yOff, bz)
                strip.receiveShadow = true
                this.parent.add(strip)
            }
        }
    }

    buildCeilingFan() {
        const { H } = ROOM
        this.fanRoot = new THREE.Group()
        this.fanRoot.position.set(0, H, 0)
        this.parent.add(this.fanRoot)

        const darkBrownMat = new THREE.MeshStandardMaterial({
            color: '#443027',
            roughness: 0.42,
            metalness: 0.24
        })
        const bronzeMat = new THREE.MeshStandardMaterial({
            color: '#a38354',
            roughness: 0.34,
            metalness: 0.70
        })
        const steelMat = new THREE.MeshStandardMaterial({
            color: '#251c18',
            roughness: 0.50,
            metalness: 0.35
        })

        // Fluted top canopy bell + grommet collar
        const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.092, 0.082, 24), darkBrownMat)
        canopy.position.y = -0.041
        this.fanRoot.add(canopy)

        const topTrimRing = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.0048, 8, 22), bronzeMat)
        topTrimRing.rotation.x = Math.PI * 0.5
        topTrimRing.position.y = -0.080
        this.fanRoot.add(topTrimRing)

        // Downrod + shackle pin collar + wire grommet
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.37, 14), darkBrownMat)
        rod.position.y = -0.225
        rod.castShadow = true
        this.fanRoot.add(rod)

        const shackle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.022, 12), bronzeMat)
        shackle.rotation.z = Math.PI * 0.5
        shackle.position.y = -0.345
        const motorCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.054, 0.048, 18), darkBrownMat)
        motorCollar.position.y = -0.365
        this.fanRoot.add(shackle, motorCollar)

        // Spinning Rotor Assembly (merged into 3 draw calls total: brown, bronze, dark slot!)
        this.fanRotor = new THREE.Group()
        this.fanRotor.position.y = -0.42
        this.fanRoot.add(this.fanRotor)

        const motorMain = new THREE.Mesh(new THREE.CylinderGeometry(0.146, 0.146, 0.072, 28), darkBrownMat)
        motorMain.castShadow = true
        this.fanRotor.add(motorMain)

        // Upper beveled vent crown + lower sculpted spinner dome & medallion emblem
        const upperCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.144, 0.016, 24), darkBrownMat)
        upperCrown.position.y = 0.042
        const bottomCap = new THREE.Mesh(
            new THREE.SphereGeometry(0.142, 24, 12, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
            darkBrownMat
        )
        bottomCap.scale.y = 0.28
        bottomCap.position.y = -0.034
        const centerEmblem = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.008, 20), bronzeMat)
        centerEmblem.position.y = -0.072
        this.fanRotor.add(upperCrown, bottomCap, centerEmblem)

        // Twin brushed bronze trim rings & radial cooling louver ribs
        for (const ry of [0.024, -0.022]) {
            const trimRing = new THREE.Mesh(new THREE.TorusGeometry(0.147, 0.0042, 8, 28), bronzeMat)
            trimRing.rotation.x = Math.PI * 0.5
            trimRing.position.y = ry
            this.fanRotor.add(trimRing)
        }
        for (let v = 0; v < 12; v++) {
            const va = (v * Math.PI * 2) / 12
            const vent = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.022, 0.010), steelMat)
            vent.position.set(Math.cos(va) * 0.145, 0.002, Math.sin(va) * 0.145)
            vent.rotation.y = -va
            this.fanRotor.add(vent)
        }

        // Tapered cambered airfoil blades with dual center-rib channels & stamped tip caps
        const bladeShape = new THREE.Shape()
        bladeShape.moveTo(0.18, -0.036)
        bladeShape.lineTo(0.76, -0.064)
        bladeShape.quadraticCurveTo(0.80, -0.064, 0.80, -0.046)
        bladeShape.lineTo(0.80, 0.046)
        bladeShape.quadraticCurveTo(0.80, 0.064, 0.76, 0.064)
        bladeShape.lineTo(0.18, 0.036)
        bladeShape.closePath()
        const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
            depth: 0.007,
            bevelEnabled: true,
            bevelThickness: 0.002,
            bevelSize: 0.002,
            bevelSegments: 2,
            curveSegments: 6
        })
        bladeGeo.rotateX(Math.PI * 0.5)

        for (let i = 0; i < 3; i++) {
            const angle = (i * Math.PI * 2) / 3
            const bladePivot = new THREE.Group()
            bladePivot.rotation.y = angle

            // Sculpted cast Y-bracket blade iron shank + pair of clamping rivets
            const shankNeck = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.012, 0.044, 2, 0.004), bronzeMat)
            shankNeck.position.set(0.175, 0.004, 0)
            const shankFlange = new THREE.Mesh(new RoundedBoxGeometry(0.055, 0.010, 0.088, 2, 0.003), bronzeMat)
            shankFlange.position.set(0.228, 0.005, 0)
            shankFlange.rotation.x = 0.14
            bladePivot.add(shankNeck, shankFlange)

            const blade = new THREE.Mesh(bladeGeo, darkBrownMat)
            blade.position.set(0.02, 0.008, 0)
            blade.rotation.x = 0.14
            bladePivot.add(blade)

            // Raised stiffness rib & antique bronze tip accent bar
            const rib = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.005, 0.014, 1, 0.002), bronzeMat)
            rib.position.set(0.50, 0.009, 0)
            rib.rotation.x = 0.14
            const tipAccent = new THREE.Mesh(new RoundedBoxGeometry(0.020, 0.006, 0.112, 1, 0.002), bronzeMat)
            tipAccent.position.set(0.77, 0.009, 0)
            tipAccent.rotation.x = 0.14
            bladePivot.add(rib, tipAccent)

            for (const sz of [-0.022, 0.022]) {
                const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.016, 8), steelMat)
                bolt.position.set(0.23, 0.006, sz)
                bolt.rotation.x = 0.14
                bladePivot.add(bolt)
            }

            this.fanRotor.add(bladePivot)
        }

        this.fanHitBox = new THREE.Mesh(
            new THREE.CylinderGeometry(0.80, 0.80, 0.26, 12),
            new THREE.MeshBasicMaterial({ visible: false })
        )
        this.fanHitBox.position.y = -0.42
        this.fanRoot.add(this.fanHitBox)

        this.interaction.register(this.fanRoot, {
            title: 'Ceiling Fan',
            hint: () => `Speed: ${this.speedLabels[this.fanSpeedLevel]} (Click to cycle)`,
            hitTarget: this.fanHitBox,
            onClick: () => {
                this.fanSpeedLevel = (this.fanSpeedLevel + 1) % this.speedValues.length
            }
        })
    }

    setSpeedLevel(level) {
        this.fanSpeedLevel = level
    }

    update(delta) {
        if (!this.fanRotor) return
        const target = this.speedValues[this.fanSpeedLevel]
        if (target > 0) {
            this.fanRotor.rotation.y += target * delta
        }
    }
}
