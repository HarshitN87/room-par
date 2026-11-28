import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import gsap from 'gsap'
import { ROOM } from '../../RoomConstants.js'
import { mergeStaticMeshes } from '../../Utils/BuildHelpers.js'

function createDrapedGarmentGeo(w, h, d, seed = 0) {
    const geo = new THREE.BoxGeometry(w, h, d, 14, 16, 4)
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i)
        const y = pos.getY(i)
        const z = pos.getZ(i)
        const vNorm = (h * 0.5 - y) / h
        const pleat = Math.sin(x * 28 + seed) * 0.015 * vNorm
        const shoulderCurve = vNorm < 0.16 ? (1 - vNorm / 0.16) * 0.30 : 0
        pos.setZ(i, z + pleat)
        pos.setX(i, x * (1 - shoulderCurve))
    }
    geo.computeVertexNormals()
    return geo
}

export default class DoorwayAndGarments {
    constructor(shell, textures, interaction, onAnimate) {
        this.shell = shell
        this.textures = textures
        this.interaction = interaction
        this.onAnimate = onAnimate
        this.doorOpen = true

        this.doorStaticGroup = new THREE.Group()
        this.shell.southGroup.add(this.doorStaticGroup)

        this.build()
        mergeStaticMeshes(this.doorStaticGroup)
        mergeStaticMeshes(this.roomDoorPivot, { skipObjects: new Set([this.doorHitBox]) })
    }

    build() {
        const doorCenterX = 1.06
        const doorW = 0.88
        const doorH = 2.08
        const zWall = ROOM.D * 0.5

        const frameMat = new THREE.MeshStandardMaterial({
            map: this.textures.items.darkWoodColor,
            roughness: 0.44
        })
        const doorMat = new THREE.MeshStandardMaterial({
            map: this.textures.items.honeyWoodColor,
            bumpMap: this.textures.items.honeyWoodBump,
            bumpScale: 0.003,
            roughness: 0.44
        })
        const chromeMat = new THREE.MeshStandardMaterial({ color: '#d8dde3', metalness: 0.80, roughness: 0.24 })
        const finialMat = new THREE.MeshStandardMaterial({ color: '#262930', metalness: 0.55, roughness: 0.35 })

        // Beveled door frame jambs
        const jambL = new THREE.Mesh(new RoundedBoxGeometry(0.056, doorH, ROOM.WALL_T + 0.026, 2, 0.005), frameMat)
        jambL.position.set(doorCenterX - doorW * 0.5, doorH * 0.5, zWall + ROOM.WALL_T * 0.5)
        const jambR = new THREE.Mesh(new RoundedBoxGeometry(0.056, doorH, ROOM.WALL_T + 0.026, 2, 0.005), frameMat)
        jambR.position.set(doorCenterX + doorW * 0.5, doorH * 0.5, zWall + ROOM.WALL_T * 0.5)
        const jambTop = new THREE.Mesh(new RoundedBoxGeometry(doorW + 0.08, 0.056, ROOM.WALL_T + 0.026, 2, 0.005), frameMat)
        jambTop.position.set(doorCenterX, doorH, zWall + ROOM.WALL_T * 0.5)
        this.doorStaticGroup.add(jambL, jambR, jambTop)

        // Doorway chrome rod + finials + brackets + gathered mint curtain
        const doorRodY = doorH + 0.16
        const doorRodZ = zWall - 0.068
        const doorRod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.18, 12), chromeMat)
        doorRod.rotation.z = Math.PI * 0.5
        doorRod.position.set(doorCenterX - 0.04, doorRodY, doorRodZ)
        this.doorStaticGroup.add(doorRod)

        for (const fx of [doorCenterX - 0.63, doorCenterX + 0.55]) {
            const finial = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), finialMat)
            finial.position.set(fx, doorRodY, doorRodZ)
            const brk = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.068, 8), chromeMat)
            brk.rotation.x = Math.PI * 0.5
            brk.position.set(fx * 0.96, doorRodY, doorRodZ + 0.034)
            this.doorStaticGroup.add(finial, brk)
        }

        const curtGeo = new THREE.PlaneGeometry(0.22, 2.00, 18, 10)
        const cPos = curtGeo.attributes.position
        for (let i = 0; i < cPos.count; i++) {
            const x = cPos.getX(i)
            const y = cPos.getY(i)
            const vNorm = (1.0 - y) / 2.00
            cPos.setZ(i, Math.sin(x * 42) * (0.020 + vNorm * 0.015))
        }
        curtGeo.computeVertexNormals()

        const doorwayCurtain = new THREE.Mesh(
            curtGeo,
            new THREE.MeshStandardMaterial({
                map: this.textures.items.curtainMint,
                roughness: 0.86,
                side: THREE.DoubleSide
            })
        )
        doorwayCurtain.position.set(doorCenterX - 0.31, doorRodY + 0.02 - 1.00, doorRodZ)
        this.doorStaticGroup.add(doorwayCurtain)

        const ringGeo = new THREE.TorusGeometry(0.015, 0.0038, 6, 12)
        for (let g = -1; g <= 1; g++) {
            const ring = new THREE.Mesh(ringGeo, chromeMat)
            ring.rotation.y = Math.PI * 0.5
            ring.position.set(doorCenterX - 0.31 + g * 0.06, doorRodY, doorRodZ)
            this.doorStaticGroup.add(ring)
        }

        // Hinged Honey Wood Bedroom Door + Mortise Escutcheon + Over-door hook rack + Contoured Clothes
        this.roomDoorPivot = new THREE.Group()
        this.roomDoorPivot.position.set(doorCenterX + doorW * 0.5 - 0.03, 0, zWall + 0.02)
        this.roomDoorPivot.rotation.y = Math.PI * 0.33
        this.shell.southGroup.add(this.roomDoorPivot)

        const doorLeaf = new THREE.Mesh(
            new RoundedBoxGeometry(doorW - 0.04, doorH - 0.03, 0.042, 2, 0.004),
            doorMat
        )
        doorLeaf.position.set(-(doorW - 0.04) * 0.5, (doorH - 0.03) * 0.5, 0)
        doorLeaf.castShadow = true
        doorLeaf.receiveShadow = true
        this.roomDoorPivot.add(doorLeaf)

        const lockBackplate = new THREE.Mesh(new RoundedBoxGeometry(0.038, 0.135, 0.050, 2, 0.003), chromeMat)
        lockBackplate.position.set(-(doorW - 0.13), 1.00, 0)
        const doorRosette = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.056, 12), chromeMat)
        doorRosette.rotation.x = Math.PI * 0.5
        doorRosette.position.set(-(doorW - 0.13), 1.03, 0)
        const doorHandle = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.018, 0.11, 2, 0.005), chromeMat)
        doorHandle.position.set(-(doorW - 0.16), 1.03, 0)
        this.roomDoorPivot.add(lockBackplate, doorRosette, doorHandle)

        for (const hy of [0.35, 1.04, 1.72]) {
            const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.065, 8), chromeMat)
            hinge.position.set(-0.004, hy, -0.02)
            this.roomDoorPivot.add(hinge)
        }

        // Over-door hook rail with vertical chrome drop-straps placing garments naturally mid-door height
        const railDrop = 0.26
        const rackY = doorH - 0.04 - railDrop
        for (const strapX of [-0.26, -0.62]) {
            const topClip = new THREE.Mesh(new RoundedBoxGeometry(0.024, 0.016, 0.056, 2, 0.003), chromeMat)
            topClip.position.set(strapX, doorH - 0.028, -0.022)
            const dropBar = new THREE.Mesh(new THREE.BoxGeometry(0.016, railDrop, 0.008), chromeMat)
            dropBar.position.set(strapX, doorH - 0.03 - railDrop * 0.5, -0.046)
            this.roomDoorPivot.add(topClip, dropBar)
        }

        const hookRail = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.024, 0.028, 2, 0.004), chromeMat)
        hookRail.position.set(-(doorW * 0.50), rackY, -0.044)
        this.roomDoorPivot.add(hookRail)

        const hangerMat = new THREE.MeshStandardMaterial({ color: '#5c4128', roughness: 0.52 })
        const garments = [
            { x: -0.22, color: '#9bc6ca', accent: '#7da8ac', btn: '#edf5f5', w: 0.17, h: 0.56, seed: 0.4 },
            { x: -0.43, color: '#f2ede4', accent: '#cbc3b6', btn: '#d9d2c5', w: 0.19, h: 0.60, seed: 1.9 },
            { x: -0.63, color: '#7d2f3d', accent: '#5e202c', btn: '#9e505e', w: 0.16, h: 0.52, seed: 3.4 }
        ]
        for (const g of garments) {
            const clothMat = new THREE.MeshStandardMaterial({ color: g.color, roughness: 0.87 })
            const accentMat = new THREE.MeshStandardMaterial({ color: g.accent, roughness: 0.84 })
            const btnMat = new THREE.MeshStandardMaterial({ color: g.btn, roughness: 0.45 })

            const hookKnob = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), chromeMat)
            hookKnob.position.set(g.x, rackY - 0.012, -0.056)

            const hangerNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.028, 6), chromeMat)
            hangerNeck.position.set(g.x, rackY - 0.042, -0.056)
            const hanger = new THREE.Mesh(new THREE.TorusGeometry(g.w * 0.38, 0.0055, 6, 12, Math.PI), hangerMat)
            hanger.position.set(g.x, rackY - 0.072, -0.056)
            this.roomDoorPivot.add(hookKnob, hangerNeck, hanger)

            const cloth = new THREE.Mesh(createDrapedGarmentGeo(g.w, g.h, 0.048, g.seed), clothMat)
            cloth.position.set(g.x, rackY - 0.068 - g.h * 0.5, -0.058)
            cloth.rotation.x = 0.04
            cloth.castShadow = true
            this.roomDoorPivot.add(cloth)

            const placket = new THREE.Mesh(new RoundedBoxGeometry(0.016, g.h * 0.72, 0.010, 1, 0.003), accentMat)
            placket.position.set(g.x, rackY - 0.12 - g.h * 0.42, -0.082)
            this.roomDoorPivot.add(placket)

            for (let b = 0; b < 3; b++) {
                const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.005, 6), btnMat)
                btn.rotation.x = Math.PI * 0.5
                btn.position.set(g.x, rackY - 0.14 - b * 0.10, -0.088)
                this.roomDoorPivot.add(btn)
            }

            const collar = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.0075, 8, 12), clothMat)
            collar.rotation.x = Math.PI * 0.5
            collar.position.set(g.x, rackY - 0.072, -0.058)
            this.roomDoorPivot.add(collar)

            for (const side of [-1, 1]) {
                const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.015, g.h * 0.46, 10), clothMat)
                sleeve.position.set(g.x + side * (g.w * 0.45), rackY - 0.21, -0.058)
                sleeve.rotation.z = side * 0.22
                sleeve.rotation.x = 0.05
                this.roomDoorPivot.add(sleeve)
            }
        }

        this.doorHitBox = new THREE.Mesh(
            new THREE.BoxGeometry(doorW, doorH, 0.20),
            new THREE.MeshBasicMaterial({ visible: false })
        )
        this.doorHitBox.position.set(-(doorW - 0.04) * 0.5, doorH * 0.5, 0)
        this.roomDoorPivot.add(this.doorHitBox)

        this.interaction.register(this.roomDoorPivot, {
            title: 'Bedroom Door',
            hint: () => (this.doorOpen ? 'Click to pull door partially closed' : 'Click to swing door open'),
            hitTarget: this.doorHitBox,
            onClick: () => {
                this.doorOpen = !this.doorOpen
                if (this.onAnimate) this.onAnimate(900)
                gsap.to(this.roomDoorPivot.rotation, {
                    y: this.doorOpen ? Math.PI * 0.33 : Math.PI * 0.08,
                    duration: 0.85,
                    ease: 'power2.inOut'
                })
            }
        })
    }
}
