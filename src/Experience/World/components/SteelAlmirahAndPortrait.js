import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import gsap from 'gsap'
import { ROOM } from '../../RoomConstants.js'
import { mergeStaticMeshes } from '../../Utils/BuildHelpers.js'

export default class SteelAlmirahAndPortrait {
    constructor(shell, textures, interaction, onAnimate) {
        this.shell = shell
        this.textures = textures
        this.interaction = interaction
        this.onAnimate = onAnimate
        this.almirahOpen = false

        this.build()
        mergeStaticMeshes(this.almGroup, { skipObjects: new Set([this.almirahRightPivot, this.hitBox]) })
        mergeStaticMeshes(this.almirahRightPivot)
    }

    build() {
        const almGroup = new THREE.Group()
        this.almGroup = almGroup
        const almW = 0.90
        const almD = 0.46
        const almH = 1.88
        almGroup.position.set(ROOM.W * 0.5 - almW * 0.5 - 0.04, 0, -ROOM.D * 0.5 + almD * 0.5 + 0.02)
        this.shell.northGroup.add(almGroup)

        const steelMat = new THREE.MeshStandardMaterial({
            map: this.textures.items.steelColor,
            roughnessMap: this.textures.items.steelRoughness,
            roughness: 0.60,
            metalness: 0.24
        })
        const steelTrimMat = new THREE.MeshStandardMaterial({ color: '#8a9198', roughness: 0.52, metalness: 0.30 })
        const innerMat = new THREE.MeshStandardMaterial({ color: '#5b6268', roughness: 0.56, metalness: 0.28 })
        const chromeMat = new THREE.MeshStandardMaterial({ color: '#dce1e8', roughness: 0.22, metalness: 0.86 })
        const darkSlotMat = new THREE.MeshStandardMaterial({ color: '#1d2126', roughness: 0.65 })
        const mirrorMat = new THREE.MeshStandardMaterial({ color: '#c4ccd6', roughness: 0.10, metalness: 0.88 })

        // Baked floor contact shadow under almirah + crisp circular AO under each leg
        const floorShadow = new THREE.Mesh(
            new THREE.PlaneGeometry(almW + 0.18, almD + 0.18),
            new THREE.MeshBasicMaterial({
                map: this.textures.items.contactRect,
                transparent: true,
                opacity: 0.76,
                depthWrite: false,
                polygonOffset: true,
                polygonOffsetFactor: -1
            })
        )
        floorShadow.rotation.x = -Math.PI * 0.5
        floorShadow.position.y = 0.002
        almGroup.add(floorShadow)

        // 4 pressed-steel corner legs with leg-foot contact shadow discs
        const legH = 0.13
        const legGeo = new RoundedBoxGeometry(0.076, legH, 0.076, 2, 0.006)
        const legAoGeo = new THREE.PlaneGeometry(0.16, 0.16)
        const legAoMat = new THREE.MeshBasicMaterial({
            map: this.textures.items.contactCircle,
            transparent: true,
            opacity: 0.72,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -1
        })
        for (const lx of [-almW * 0.42, almW * 0.42]) {
            for (const lz of [-almD * 0.40, almD * 0.40]) {
                const leg = new THREE.Mesh(legGeo, steelMat)
                leg.position.set(lx, legH * 0.5, lz)
                leg.castShadow = true
                const lAo = new THREE.Mesh(legAoGeo, legAoMat)
                lAo.rotation.x = -Math.PI * 0.5
                lAo.position.set(lx, 0.003, lz)
                almGroup.add(leg, lAo)
            }
        }

        // Chamfered steel carcass + overhanging top crown lip
        const bodyH = almH - legH
        const backPanel = new THREE.Mesh(new RoundedBoxGeometry(almW, bodyH, 0.032, 2, 0.010), steelMat)
        backPanel.position.set(0, legH + bodyH * 0.5, -almD * 0.5 + 0.015)
        const leftPanel = new THREE.Mesh(new RoundedBoxGeometry(0.032, bodyH, almD, 2, 0.011), steelMat)
        leftPanel.position.set(-almW * 0.5 + 0.015, legH + bodyH * 0.5, 0)
        const rightPanel = new THREE.Mesh(new RoundedBoxGeometry(0.032, bodyH, almD, 2, 0.011), steelMat)
        rightPanel.position.set(almW * 0.5 - 0.015, legH + bodyH * 0.5, 0)
        const topPanel = new THREE.Mesh(new RoundedBoxGeometry(almW + 0.026, 0.042, almD + 0.024, 3, 0.011), steelMat)
        topPanel.position.set(0, almH - 0.014, 0)
        const bottomPanel = new THREE.Mesh(new RoundedBoxGeometry(almW + 0.016, 0.036, almD + 0.016, 2, 0.008), steelMat)
        bottomPanel.position.set(0, legH + 0.015, 0)

        for (const p of [backPanel, leftPanel, rightPanel, topPanel, bottomPanel]) {
            p.castShadow = true
            p.receiveShadow = true
            almGroup.add(p)
        }

        // Detailed Interior (shelves, hanging rod + hanging shirts, inner locker safe + stacked clothes)
        for (const sy of [0.50, 0.92, 1.34, 1.64]) {
            const shelf = new THREE.Mesh(new THREE.BoxGeometry(almW - 0.06, 0.02, almD - 0.06), innerMat)
            shelf.position.set(0, sy, -0.01)
            almGroup.add(shelf)
        }
        const rodRail = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, almW - 0.14, 10), chromeMat)
        rodRail.rotation.z = Math.PI * 0.5
        rodRail.position.set(0, 1.60, 0.02)
        almGroup.add(rodRail)

        const lockerBox = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.24, 0.32, 2, 0.005), steelMat)
        lockerBox.position.set(0.21, 1.05, -0.02)
        const lockerKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.016, 12), chromeMat)
        lockerKnob.rotation.x = Math.PI * 0.5
        lockerKnob.position.set(0.21, 1.05, 0.148)
        almGroup.add(lockerBox, lockerKnob)

        const foldedColors = ['#9fc5c6', '#d8b2bb', '#ece7de', '#546880']
        foldedColors.forEach((c, idx) => {
            const stack = new THREE.Mesh(
                new RoundedBoxGeometry(0.28, 0.048, 0.24, 2, 0.014),
                new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 })
            )
            stack.position.set(-0.20, 0.55 + idx * 0.056, -0.02)
            almGroup.add(stack)
        })

        // Pressed-steel Double Doors + perimeter stiffener ribs, badge, louvers & exposed barrel hinges
        const doorW = (almW - 0.022) * 0.5
        const leftDoor = new THREE.Mesh(new RoundedBoxGeometry(doorW, bodyH - 0.028, 0.028, 3, 0.009), steelMat)
        leftDoor.position.set(-doorW * 0.5 - 0.006, legH + bodyH * 0.5, almD * 0.5)
        leftDoor.castShadow = true
        leftDoor.receiveShadow = true
        almGroup.add(leftDoor)

        // Pressed oval crest badge top-left (classic Godrej steel almirah emblem)
        const makerBadge = new THREE.Mesh(new RoundedBoxGeometry(0.072, 0.018, 0.006, 2, 0.004), chromeMat)
        makerBadge.position.set(-almW * 0.32, almH - 0.14, almD * 0.5 + 0.015)
        almGroup.add(makerBadge)

        for (const hy of [0.36, 1.00, 1.62]) {
            const hingeL = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.052, 8), chromeMat)
            hingeL.position.set(-almW * 0.5 + 0.002, hy, almD * 0.5 + 0.006)
            almGroup.add(hingeL)
        }

        // Upper & lower stamped louver vent slots on left door
        for (const baseY of [0.24, 1.66]) {
            for (let lv = 0; lv < 3; lv++) {
                const slot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.006, 0.005), darkSlotMat)
                slot.position.set(-doorW * 0.5 - 0.006, baseY + lv * 0.017, almD * 0.5 + 0.014)
                const lip = new THREE.Mesh(new THREE.BoxGeometry(0.144, 0.003, 0.005), steelTrimMat)
                lip.position.set(-doorW * 0.5 - 0.006, baseY + lv * 0.017 - 0.004, almD * 0.5 + 0.015)
                almGroup.add(slot, lip)
            }
        }

        this.almirahRightPivot = new THREE.Group()
        this.almirahRightPivot.position.set(almW * 0.5 - 0.006, legH + bodyH * 0.5, almD * 0.5)
        almGroup.add(this.almirahRightPivot)

        const rightDoor = new THREE.Mesh(new RoundedBoxGeometry(doorW, bodyH - 0.028, 0.028, 3, 0.009), steelMat)
        rightDoor.position.set(-doorW * 0.5, 0, 0)
        rightDoor.castShadow = true
        rightDoor.receiveShadow = true
        this.almirahRightPivot.add(rightDoor)

        // Inner door mirror & cosmetic rack revealed when opening right door
        const innerMirror = new THREE.Mesh(new THREE.BoxGeometry(doorW * 0.62, 0.72, 0.006), mirrorMat)
        innerMirror.position.set(-doorW * 0.5, 0.16, -0.015)
        const pocketShelf = new THREE.Mesh(new RoundedBoxGeometry(doorW * 0.68, 0.04, 0.055, 2, 0.004), steelTrimMat)
        pocketShelf.position.set(-doorW * 0.5, -0.34, -0.042)
        this.almirahRightPivot.add(innerMirror, pocketShelf)

        for (const hy of [-0.62, 0, 0.62]) {
            const hingeR = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.052, 8), chromeMat)
            hingeR.position.set(0.004, hy, 0.006)
            this.almirahRightPivot.add(hingeR)
        }

        // Brushed chrome stepped handle + keyhole escutcheon plate
        const handleBase = new THREE.Mesh(new RoundedBoxGeometry(0.036, 0.080, 0.008, 2, 0.003), chromeMat)
        handleBase.position.set(-doorW + 0.068, -0.03, 0.015)
        const handleLever = new THREE.Mesh(new RoundedBoxGeometry(0.095, 0.018, 0.022, 2, 0.005), chromeMat)
        handleLever.position.set(-doorW + 0.102, -0.018, 0.024)
        const lockKeyhole = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.008, 10), darkSlotMat)
        lockKeyhole.rotation.x = Math.PI * 0.5
        lockKeyhole.position.set(-doorW + 0.068, -0.052, 0.017)
        this.almirahRightPivot.add(handleBase, handleLever, lockKeyhole)

        // Framed Portrait: True 4-piece mitered stepped walnut molding + gilt inner slip + specular glass cover
        const portraitGroup = new THREE.Group()
        portraitGroup.position.set(0.02, almH + 0.012, -0.05)
        portraitGroup.rotation.x = -0.09
        almGroup.add(portraitGroup)

        const frameMat = new THREE.MeshStandardMaterial({ color: '#472516', roughness: 0.42 })
        const giltMat = new THREE.MeshStandardMaterial({ color: '#c49642', metalness: 0.68, roughness: 0.30 })
        const pw = 0.56
        const ph = 0.72
        const railT = 0.042
        const topRail = new THREE.Mesh(new RoundedBoxGeometry(pw, railT, 0.038, 2, 0.006), frameMat)
        topRail.position.set(0, ph - railT * 0.5, 0)
        const botRail = new THREE.Mesh(new RoundedBoxGeometry(pw, railT, 0.038, 2, 0.006), frameMat)
        botRail.position.set(0, railT * 0.5, 0)
        const lRail = new THREE.Mesh(new RoundedBoxGeometry(railT, ph - railT * 2, 0.038, 2, 0.006), frameMat)
        lRail.position.set(-pw * 0.5 + railT * 0.5, ph * 0.5, 0)
        const rRail = new THREE.Mesh(new RoundedBoxGeometry(railT, ph - railT * 2, 0.038, 2, 0.006), frameMat)
        rRail.position.set(pw * 0.5 - railT * 0.5, ph * 0.5, 0)
        const backingBoard = new THREE.Mesh(new THREE.BoxGeometry(pw - 0.04, ph - 0.04, 0.012), frameMat)
        backingBoard.position.set(0, ph * 0.5, -0.01)
        backingBoard.castShadow = true
        portraitGroup.add(topRail, botRail, lRail, rRail, backingBoard)

        const gw = pw - railT * 1.85
        const gh = ph - railT * 1.85
        const giltSlip = new THREE.Mesh(new THREE.BoxGeometry(gw, gh, 0.018), giltMat)
        giltSlip.position.set(0, ph * 0.5, 0.005)
        const artMesh = new THREE.Mesh(
            new THREE.PlaneGeometry(gw - 0.034, gh - 0.034),
            new THREE.MeshStandardMaterial({ map: this.textures.items.portrait, roughness: 0.52 })
        )
        artMesh.position.set(0, ph * 0.5, 0.016)
        portraitGroup.add(giltSlip, artMesh)

        const easelStand = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.018), frameMat)
        easelStand.position.set(0, 0.21, -0.075)
        easelStand.rotation.x = 0.38
        portraitGroup.add(easelStand)

        // Detailed 3-Socket Extension / Decorative Power Strip Box on Almirah top (frame_001)
        const boxGroup = new THREE.Group()
        boxGroup.position.set(0.01, almH + 0.056, 0.145)
        almGroup.add(boxGroup)

        const casingMat = new THREE.MeshStandardMaterial({ color: '#d4d6da', roughness: 0.36, metalness: 0.20 })
        const bezelMat = new THREE.MeshStandardMaterial({ color: '#8f96a0', metalness: 0.72, roughness: 0.28 })
        const socketWellMat = new THREE.MeshStandardMaterial({ color: '#242830', roughness: 0.55 })
        const neonSwitchMat = new THREE.MeshStandardMaterial({ color: '#e04238', emissive: '#a82218', emissiveIntensity: 0.3, roughness: 0.35 })

        const silverBox = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.072, 0.074, 3, 0.008), casingMat)
        silverBox.castShadow = true
        const switchButton = new THREE.Mesh(new RoundedBoxGeometry(0.014, 0.016, 0.008, 1, 0.002), neonSwitchMat)
        switchButton.position.set(-0.098, 0.016, 0.038)
        boxGroup.add(silverBox, switchButton)

        for (const mx of [-0.062, 0, 0.062]) {
            const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.0032, 8, 16), bezelMat)
            bezel.position.set(mx, 0, 0.038)
            const well = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.006, 12), socketWellMat)
            well.rotation.x = Math.PI * 0.5
            well.position.set(mx, 0, 0.036)
            boxGroup.add(bezel, well)
        }

        this.hitBox = new THREE.Mesh(
            new THREE.BoxGeometry(almW + 0.04, almH + 0.75, almD + 0.06),
            new THREE.MeshBasicMaterial({ visible: false })
        )
        this.hitBox.position.set(0, (almH + 0.75) * 0.5, 0)
        almGroup.add(this.hitBox)

        this.interaction.register(almGroup, {
            title: 'Steel Almirah',
            hint: () => (this.almirahOpen ? 'Click to close almirah door' : 'Click to open almirah & inspect inside'),
            hitTarget: this.hitBox,
            onClick: () => {
                this.almirahOpen = !this.almirahOpen
                if (this.onAnimate) this.onAnimate(800)
                gsap.to(this.almirahRightPivot.rotation, {
                    y: this.almirahOpen ? Math.PI * 0.45 : 0,
                    duration: 0.75,
                    ease: 'power2.out'
                })
            }
        })
    }
}
