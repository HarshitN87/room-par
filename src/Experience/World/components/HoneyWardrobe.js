import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import gsap from 'gsap'
import { ROOM } from '../../RoomConstants.js'
import { mergeStaticMeshes } from '../../Utils/BuildHelpers.js'

export default class HoneyWardrobe {
    constructor(shell, textures, interaction, onAnimate) {
        this.shell = shell
        this.textures = textures
        this.interaction = interaction
        this.onAnimate = onAnimate
        this.wardrobeOpen = false

        this.build()
        mergeStaticMeshes(this.wGroup, { skipObjects: new Set([this.wardrobeDoorPivot, this.hitBox]) })
        mergeStaticMeshes(this.wardrobeDoorPivot)
    }

    build() {
        const wGroup = new THREE.Group()
        this.wGroup = wGroup
        const totalW = 2.12
        const depth = 0.54
        const totalH = 2.78
        wGroup.position.set(-ROOM.W * 0.5 + totalW * 0.5 + 0.02, 0, ROOM.D * 0.5 - depth * 0.5)
        this.shell.southGroup.add(wGroup)

        // Floor contact AO shadow strip along wardrobe plinth
        const floorShadow = new THREE.Mesh(
            new THREE.PlaneGeometry(totalW + 0.12, depth + 0.14),
            new THREE.MeshBasicMaterial({
                map: this.textures.items.contactRect,
                transparent: true,
                opacity: 0.62,
                depthWrite: false,
                polygonOffset: true,
                polygonOffsetFactor: -1
            })
        )
        floorShadow.rotation.x = -Math.PI * 0.5
        floorShadow.position.y = 0.002
        wGroup.add(floorShadow)

        const honeyWoodMat = new THREE.MeshStandardMaterial({
            map: this.textures.items.honeyWoodColor,
            bumpMap: this.textures.items.honeyWoodBump,
            bumpScale: 0.003,
            roughness: 0.44,
            metalness: 0.04
        })
        const trimWoodMat = new THREE.MeshStandardMaterial({ color: '#6b3e17', roughness: 0.56 })
        const innerWoodMat = new THREE.MeshStandardMaterial({ color: '#7a5228', roughness: 0.64 })
        const chromeMat = new THREE.MeshStandardMaterial({ color: '#d0d6de', metalness: 0.72, roughness: 0.30 })
        const brassMat = new THREE.MeshStandardMaterial({ color: '#c49d56', metalness: 0.62, roughness: 0.38 })
        const darkSlotMat = new THREE.MeshStandardMaterial({ color: '#2b1b0e', roughness: 0.65 })

        const carcassBack = new THREE.Mesh(new THREE.BoxGeometry(totalW, totalH, 0.04), innerWoodMat)
        carcassBack.position.set(0, totalH * 0.5, depth * 0.5 - 0.02)
        const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.032, totalH, depth), honeyWoodMat)
        sideL.position.set(-totalW * 0.5 + 0.016, totalH * 0.5, 0)
        const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.032, totalH, depth), honeyWoodMat)
        sideR.position.set(totalW * 0.5 - 0.016, totalH * 0.5, 0)

        const topGrainColor = this.textures.items.honeyWoodColor.clone()
        topGrainColor.needsUpdate = true
        topGrainColor.center.set(0.5, 0.5)
        topGrainColor.rotation = Math.PI * 0.5
        const topGrainBump = this.textures.items.honeyWoodBump.clone()
        topGrainBump.needsUpdate = true
        topGrainBump.center.set(0.5, 0.5)
        topGrainBump.rotation = Math.PI * 0.5

        const topCap = new THREE.Mesh(
            new RoundedBoxGeometry(totalW + 0.022, 0.044, depth + 0.02, 2, 0.010),
            new THREE.MeshStandardMaterial({
                map: topGrainColor,
                bumpMap: topGrainBump,
                bumpScale: 0.0025,
                roughness: 0.46,
                metalness: 0.04
            })
        )
        topCap.position.set(0, totalH - 0.018, 0)
        topCap.castShadow = true
        topCap.receiveShadow = true

        const topRevealTrim = new THREE.Mesh(
            new THREE.BoxGeometry(totalW + 0.004, 0.012, depth + 0.004),
            trimWoodMat
        )
        topRevealTrim.position.set(0, totalH - 0.044, 0)

        const kickplate = new THREE.Mesh(new THREE.BoxGeometry(totalW - 0.02, 0.048, depth - 0.04), trimWoodMat)
        kickplate.position.set(0, 0.024, 0.02)
        const midDivider = new THREE.Mesh(new THREE.BoxGeometry(totalW - 0.04, 0.028, depth - 0.02), trimWoodMat)
        midDivider.position.set(0, 1.86, 0)

        wGroup.add(carcassBack, sideL, sideR, topCap, topRevealTrim, kickplate, midDivider)

        // Internal partition bays, steel closet rod, shelves & stacked linens
        for (const sy of [0.46, 0.90, 1.35, 1.84]) {
            const shelf = new THREE.Mesh(new THREE.BoxGeometry(totalW - 0.08, 0.024, depth - 0.08), innerWoodMat)
            shelf.position.set(0, sy, 0.02)
            wGroup.add(shelf)
        }
        const vertPart = new THREE.Mesh(new THREE.BoxGeometry(0.024, totalH - 0.10, depth - 0.08), innerWoodMat)
        vertPart.position.set(0, totalH * 0.5, 0.02)
        wGroup.add(vertPart)

        const stackColors = ['#9bc4c6', '#d8b4be', '#ede7de']
        stackColors.forEach((col, i) => {
            const g = new THREE.Mesh(
                new RoundedBoxGeometry(0.30, 0.056, 0.26, 2, 0.014),
                new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 })
            )
            g.position.set(-0.62, 0.97 + i * 0.064, 0.04)
            wGroup.add(g)
        })

        const doorW = (totalW - 0.064) / 4
        const lowerH = 1.80
        const upperH = totalH - 1.92
        const frontZ = -depth * 0.5 + 0.014

        const addHardware = (parent, x, y, z, hasKeys = false) => {
            const plate = new THREE.Mesh(new RoundedBoxGeometry(0.028, 0.072, 0.008, 2, 0.003), chromeMat)
            plate.position.set(x, y - 0.012, z - 0.015)
            const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.026, 10), chromeMat)
            stem.rotation.x = Math.PI * 0.5
            stem.position.set(x, y + 0.006, z - 0.022)
            const grip = new THREE.Mesh(new RoundedBoxGeometry(0.094, 0.018, 0.018, 2, 0.005), chromeMat)
            grip.position.set(x + 0.032, y + 0.006, z - 0.036)
            const kh = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.007, 10), darkSlotMat)
            kh.rotation.x = Math.PI * 0.5
            kh.position.set(x, y - 0.026, z - 0.018)
            parent.add(plate, stem, grip, kh)

            if (hasKeys) {
                const keyRing = new THREE.Mesh(new THREE.TorusGeometry(0.013, 0.0026, 8, 16), chromeMat)
                keyRing.position.set(x + 0.004, y - 0.044, z - 0.027)
                const k1 = new THREE.Mesh(new RoundedBoxGeometry(0.010, 0.068, 0.0035, 1, 0.001), brassMat)
                k1.position.set(x - 0.004, y - 0.080, z - 0.029)
                k1.rotation.z = 0.1
                const k2 = new THREE.Mesh(new RoundedBoxGeometry(0.010, 0.060, 0.0035, 1, 0.001), chromeMat)
                k2.position.set(x + 0.009, y - 0.078, z - 0.026)
                k2.rotation.z = -0.14
                parent.add(keyRing, k1, k2)
            }
        }

        for (let col = 0; col < 4; col++) {
            const cx = -totalW * 0.5 + 0.032 + doorW * (col + 0.5)

            if (col === 1) {
                this.wardrobeDoorPivot = new THREE.Group()
                this.wardrobeDoorPivot.position.set(cx + doorW * 0.5 - 0.007, 0.05 + lowerH * 0.5, frontZ)
                wGroup.add(this.wardrobeDoorPivot)

                const dMesh = new THREE.Mesh(
                    new RoundedBoxGeometry(doorW - 0.014, lowerH, 0.024, 2, 0.005),
                    honeyWoodMat
                )
                dMesh.position.x = -(doorW - 0.014) * 0.5
                dMesh.castShadow = true
                dMesh.receiveShadow = true
                this.wardrobeDoorPivot.add(dMesh)

                for (const cupY of [-0.62, 0, 0.62]) {
                    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.010, 10), chromeMat)
                    cup.rotation.z = Math.PI * 0.5
                    cup.position.set(-0.025, cupY, 0.015)
                    this.wardrobeDoorPivot.add(cup)
                }

                addHardware(this.wardrobeDoorPivot, -doorW + 0.07, -0.02, 0)
            } else {
                const lDoor = new THREE.Mesh(
                    new RoundedBoxGeometry(doorW - 0.014, lowerH, 0.024, 2, 0.005),
                    honeyWoodMat
                )
                lDoor.position.set(cx, 0.05 + lowerH * 0.5, frontZ)
                lDoor.castShadow = true
                lDoor.receiveShadow = true
                wGroup.add(lDoor)

                if (col === 3) {
                    addHardware(wGroup, cx - doorW * 0.34, 0.93, frontZ)
                }
            }

            const uDoor = new THREE.Mesh(
                new RoundedBoxGeometry(doorW - 0.014, upperH, 0.024, 2, 0.005),
                honeyWoodMat
            )
            uDoor.position.set(cx, 1.885 + upperH * 0.5, frontZ)
            uDoor.castShadow = true
            uDoor.receiveShadow = true
            wGroup.add(uDoor)

            if (col === 1 || col === 3) {
                addHardware(wGroup, cx - doorW * 0.34, 2.22, frontZ, col === 3)
            }
        }

        this.hitBox = new THREE.Mesh(
            new THREE.BoxGeometry(totalW, totalH, depth + 0.06),
            new THREE.MeshBasicMaterial({ visible: false })
        )
        this.hitBox.position.set(0, totalH * 0.5, 0)
        wGroup.add(this.hitBox)

        this.interaction.register(wGroup, {
            title: 'Built-in Wooden Wardrobe',
            hint: () => (this.wardrobeOpen ? 'Click to close cabinet door' : 'Click to open cabinet door'),
            hitTarget: this.hitBox,
            onClick: () => {
                this.wardrobeOpen = !this.wardrobeOpen
                if (this.onAnimate) this.onAnimate(750)
                if (this.wardrobeDoorPivot) {
                    gsap.to(this.wardrobeDoorPivot.rotation, {
                        y: this.wardrobeOpen ? -Math.PI * 0.44 : 0,
                        duration: 0.7,
                        ease: 'power2.out'
                    })
                }
            }
        })
    }
}
