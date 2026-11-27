import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import gsap from 'gsap'
import { ROOM } from '../RoomConstants.js'

function createDrapedGarmentGeo(w, h, d, seed = 0) {
    const geo = new THREE.BoxGeometry(w, h, d, 14, 16, 4)
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i)
        const y = pos.getY(i)
        const z = pos.getZ(i)
        const vNorm = (h * 0.5 - y) / h
        const pleat = Math.sin(x * 28 + seed) * 0.016 * vNorm
        const shoulderCurve = vNorm < 0.16 ? (1 - vNorm / 0.16) * 0.32 : 0
        pos.setZ(i, z + pleat)
        pos.setX(i, x * (1 - shoulderCurve))
    }
    geo.computeVertexNormals()
    return geo
}

export default class FurnitureSouthEast {
    constructor(shell, textures, interaction) {
        this.shell = shell
        this.textures = textures
        this.interaction = interaction

        this.wardrobeOpen = false
        this.doorOpen = true
        this.tvChannel = 0
        this.tvChannelNames = ['Cosmic Lounge', 'Bouncing Logo', 'Retro Sunset', 'Standby Off']

        this.bouncingLogo = { x: 180, y: 120, vx: 2.3, vy: 1.7 }
        this.lastTvDraw = 0

        this.buildWoodenWardrobe()
        this.buildDoorwayAndClothes()
        this.buildSmartTV()
        this.buildWallClock()
        this.buildShelfAndSwitchboards()
    }

    buildWoodenWardrobe() {
        const wGroup = new THREE.Group()
        const totalW = 2.32
        const depth = 0.56
        const totalH = 2.86
        wGroup.position.set(-ROOM.W * 0.5 + totalW * 0.5 + 0.02, 0, ROOM.D * 0.5 - depth * 0.5)
        this.shell.southGroup.add(wGroup)

        const honeyWoodMat = new THREE.MeshStandardMaterial({
            map: this.textures.items.honeyWoodColor,
            bumpMap: this.textures.items.honeyWoodBump,
            bumpScale: 0.003,
            roughness: 0.46,
            metalness: 0.04
        })
        const trimWoodMat = new THREE.MeshStandardMaterial({ color: '#6b3e17', roughness: 0.58 })
        const innerWoodMat = new THREE.MeshStandardMaterial({ color: '#7a5228', roughness: 0.65 })
        const chromeMat = new THREE.MeshStandardMaterial({ color: '#cfd5dc', metalness: 0.55, roughness: 0.42 })
        const brassMat = new THREE.MeshStandardMaterial({ color: '#9c804e', metalness: 0.38, roughness: 0.56 })

        const carcassBack = new THREE.Mesh(new THREE.BoxGeometry(totalW, totalH, 0.04), innerWoodMat)
        carcassBack.position.set(0, totalH * 0.5, depth * 0.5 - 0.02)
        const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.032, totalH, depth), honeyWoodMat)
        sideL.position.set(-totalW * 0.5 + 0.016, totalH * 0.5, 0)
        const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.032, totalH, depth), honeyWoodMat)
        sideR.position.set(totalW * 0.5 - 0.016, totalH * 0.5, 0)

        // Top cap clones wood grain rotated horizontally with chamfered crown bevel + subtle reveal shadow strip
        const topGrainColor = this.textures.items.honeyWoodColor.clone()
        topGrainColor.needsUpdate = true
        topGrainColor.center.set(0.5, 0.5)
        topGrainColor.rotation = Math.PI * 0.5
        const topGrainBump = this.textures.items.honeyWoodBump.clone()
        topGrainBump.needsUpdate = true
        topGrainBump.center.set(0.5, 0.5)
        topGrainBump.rotation = Math.PI * 0.5

        const topCap = new THREE.Mesh(
            new RoundedBoxGeometry(totalW + 0.022, 0.044, depth + 0.02, 3, 0.010),
            new THREE.MeshStandardMaterial({
                map: topGrainColor,
                bumpMap: topGrainBump,
                bumpScale: 0.0025,
                roughness: 0.48,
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
        midDivider.position.set(0, 1.90, 0)

        wGroup.add(carcassBack, sideL, sideR, topCap, topRevealTrim, kickplate, midDivider)

        for (const sy of [0.48, 0.92, 1.38, 1.88]) {
            const shelf = new THREE.Mesh(new THREE.BoxGeometry(totalW - 0.08, 0.024, depth - 0.08), innerWoodMat)
            shelf.position.set(0, sy, 0.02)
            wGroup.add(shelf)
        }
        const foldedInWardrobe = ['#9bc4c6', '#d8b4be', '#ede7de']
        foldedInWardrobe.forEach((col, i) => {
            const g = new THREE.Mesh(
                new RoundedBoxGeometry(0.32, 0.06, 0.28, 3, 0.015),
                new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 })
            )
            g.position.set(0.28, 0.97 + i * 0.062, 0.02)
            wGroup.add(g)
        })

        const addDoorHardware = (parent, hx, hy, hz, withKeys = false) => {
            const plate = new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.105, 0.008, 2, 0.003), chromeMat)
            plate.position.set(hx, hy - 0.022, hz - 0.012)
            parent.add(plate)

            const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.024, 10), chromeMat)
            neck.rotation.x = Math.PI * 0.5
            neck.position.set(hx, hy, hz - 0.022)
            parent.add(neck)

            const lever = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.017, 0.016, 2, 0.005), chromeMat)
            lever.position.set(hx + 0.032, hy, hz - 0.034)
            parent.add(lever)

            const cylLock = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.012, 12), chromeMat)
            cylLock.rotation.x = Math.PI * 0.5
            cylLock.position.set(hx, hy - 0.05, hz - 0.015)
            parent.add(cylLock)

            if (withKeys) {
                const ring = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.003, 8, 16), chromeMat)
                ring.position.set(hx, hy - 0.072, hz - 0.022)
                parent.add(ring)

                for (let k = -1; k <= 1; k += 2) {
                    const keyShaft = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.07, 0.004), k < 0 ? chromeMat : brassMat)
                    keyShaft.position.set(hx + k * 0.01, hy - 0.118, hz - 0.025)
                    keyShaft.rotation.z = k * 0.12
                    parent.add(keyShaft)

                    const keyBit = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.016, 0.004), k < 0 ? chromeMat : brassMat)
                    keyBit.position.set(hx + k * 0.013, hy - 0.145, hz - 0.025)
                    parent.add(keyBit)
                }
            }
        }

        const doorW = (totalW - 0.06) / 4
        const lowerH = 1.83
        const upperH = 0.92
        const frontZ = -depth * 0.5 + 0.012

        this.wardrobeDoorPivot = null

        // Authentic handle layout matching frame_008: handles ONLY on col 1 & col 3!
        for (let col = 0; col < 4; col++) {
            const cx = -totalW * 0.5 + 0.03 + doorW * (col + 0.5)

            if (col === 1) {
                // Interactive lower door on col 1 (has real handle!)
                this.wardrobeDoorPivot = new THREE.Group()
                this.wardrobeDoorPivot.position.set(cx + doorW * 0.5, 0.05 + lowerH * 0.5, frontZ)
                wGroup.add(this.wardrobeDoorPivot)

                const dMesh = new THREE.Mesh(
                    new RoundedBoxGeometry(doorW - 0.014, lowerH, 0.024, 3, 0.005),
                    honeyWoodMat
                )
                dMesh.position.set(-doorW * 0.5, 0, 0)
                dMesh.castShadow = true
                dMesh.receiveShadow = true
                this.wardrobeDoorPivot.add(dMesh)

                addDoorHardware(this.wardrobeDoorPivot, -doorW + 0.07, -0.02, 0)
            } else {
                const lDoor = new THREE.Mesh(
                    new RoundedBoxGeometry(doorW - 0.014, lowerH, 0.024, 3, 0.005),
                    honeyWoodMat
                )
                lDoor.position.set(cx, 0.05 + lowerH * 0.5, frontZ)
                lDoor.castShadow = true
                lDoor.receiveShadow = true
                wGroup.add(lDoor)

                if (col === 3) {
                    addDoorHardware(wGroup, cx - doorW * 0.34, 0.94, frontZ)
                }
            }

            const uDoor = new THREE.Mesh(
                new RoundedBoxGeometry(doorW - 0.014, upperH, 0.024, 3, 0.005),
                honeyWoodMat
            )
            uDoor.position.set(cx, 1.925 + upperH * 0.5, frontZ)
            uDoor.castShadow = true
            uDoor.receiveShadow = true
            wGroup.add(uDoor)

            if (col === 1 || col === 3) {
                addDoorHardware(wGroup, cx - doorW * 0.34, 2.28, frontZ, col === 3)
            }
        }

        this.interaction.register(wGroup, {
            title: 'Built-in Wooden Wardrobe',
            hint: () => (this.wardrobeOpen ? 'Click to close cabinet door' : 'Click to open cabinet door'),
            onClick: () => {
                this.wardrobeOpen = !this.wardrobeOpen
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

    buildDoorwayAndClothes() {
        const doorCenterX = 1.15
        const doorW = 0.90
        const doorH = 2.10
        const zWall = ROOM.D * 0.5

        const frameMat = new THREE.MeshStandardMaterial({
            map: this.textures.items.darkWoodColor,
            roughness: 0.46
        })
        const doorMat = new THREE.MeshStandardMaterial({
            map: this.textures.items.honeyWoodColor,
            bumpMap: this.textures.items.honeyWoodBump,
            bumpScale: 0.003,
            roughness: 0.46
        })
        const chromeMat = new THREE.MeshStandardMaterial({ color: '#d8dde3', metalness: 0.8, roughness: 0.25 })
        const finialMat = new THREE.MeshStandardMaterial({ color: '#262930', metalness: 0.55, roughness: 0.35 })

        const jambL = new THREE.Mesh(new RoundedBoxGeometry(0.055, doorH, ROOM.WALL_T + 0.024, 2, 0.005), frameMat)
        jambL.position.set(doorCenterX - doorW * 0.5, doorH * 0.5, zWall + ROOM.WALL_T * 0.5)
        const jambR = new THREE.Mesh(new RoundedBoxGeometry(0.055, doorH, ROOM.WALL_T + 0.024, 2, 0.005), frameMat)
        jambR.position.set(doorCenterX + doorW * 0.5, doorH * 0.5, zWall + ROOM.WALL_T * 0.5)
        const jambTop = new THREE.Mesh(new RoundedBoxGeometry(doorW + 0.08, 0.055, ROOM.WALL_T + 0.024, 2, 0.005), frameMat)
        jambTop.position.set(doorCenterX, doorH, zWall + ROOM.WALL_T * 0.5)
        this.shell.southGroup.add(jambL, jambR, jambTop)

        // Silver doorway curtain rod + gathered pleated woven cloth panel tucked cleanly at the left jamb (doorCenterX - 0.34, clear of hanging clothes!)
        const doorRodY = doorH + 0.16
        const doorRodZ = zWall - 0.068
        const doorRod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.24, 14), chromeMat)
        doorRod.rotation.z = Math.PI * 0.5
        doorRod.position.set(doorCenterX - 0.05, doorRodY, doorRodZ)
        this.shell.southGroup.add(doorRod)

        for (const fx of [doorCenterX - 0.67, doorCenterX + 0.57]) {
            const finial = new THREE.Mesh(new THREE.SphereGeometry(0.023, 12, 12), finialMat)
            finial.position.set(fx, doorRodY, doorRodZ)
            this.shell.southGroup.add(finial)
        }

        const curtGeo = new THREE.PlaneGeometry(0.32, 2.02, 30, 18)
        const cPos = curtGeo.attributes.position
        for (let i = 0; i < cPos.count; i++) {
            const x = cPos.getX(i)
            const y = cPos.getY(i)
            const vNorm = (1.01 - y) / 2.02
            cPos.setZ(i, Math.sin(x * 38) * (0.022 + vNorm * 0.018))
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
        // Positioned clearly inside the room along the doorway jamb (fully visible in Wardrobe & Door view!)
        doorwayCurtain.position.set(doorCenterX - 0.27, doorRodY + 0.02 - 1.01, doorRodZ)
        doorwayCurtain.castShadow = true
        this.shell.southGroup.add(doorwayCurtain)

        for (let g = -1; g <= 2; g++) {
            const ring = new THREE.Mesh(new THREE.TorusGeometry(0.015, 0.0038, 8, 14), chromeMat)
            ring.rotation.y = Math.PI * 0.5
            ring.position.set(doorCenterX - 0.30 + g * 0.07, doorRodY, doorRodZ)
            this.shell.southGroup.add(ring)
        }

        // Hinged honey-wood bedroom door swung open (~60 deg) so full hook rack & all 3 draped shirts read clearly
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

        const doorRosette = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.056, 16), chromeMat)
        doorRosette.rotation.x = Math.PI * 0.5
        doorRosette.position.set(-(doorW - 0.13), 1.02, 0)
        this.roomDoorPivot.add(doorRosette)

        const doorHandle = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.018, 0.11, 2, 0.005), chromeMat)
        doorHandle.position.set(-(doorW - 0.16), 1.02, 0)
        this.roomDoorPivot.add(doorHandle)

        for (const hy of [0.35, 1.05, 1.75]) {
            const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.065, 10), chromeMat)
            hinge.position.set(-0.004, hy, -0.02)
            this.roomDoorPivot.add(hinge)
        }

        const hookRail = new THREE.Mesh(new RoundedBoxGeometry(0.54, 0.024, 0.055, 2, 0.004), chromeMat)
        hookRail.position.set(-(doorW * 0.52), doorH - 0.03, -0.02)
        this.roomDoorPivot.add(hookRail)

        // Sculpted draped shirts & collar/sleeve silhouettes cleanly visible on the open door hook rail (frame_011, 012)
        const garments = [
            { x: -0.25, color: '#9bc6ca', w: 0.17, h: 0.58, seed: 0.4 },
            { x: -0.44, color: '#eeeae2', w: 0.18, h: 0.64, seed: 1.9 },
            { x: -0.62, color: '#752b38', w: 0.16, h: 0.54, seed: 3.4 }
        ]
        for (const g of garments) {
            const clothMat = new THREE.MeshStandardMaterial({ color: g.color, roughness: 0.88 })
            const hookKnob = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), chromeMat)
            hookKnob.position.set(g.x, doorH - 0.048, -0.042)
            this.roomDoorPivot.add(hookKnob)

            // Curved coat hanger bar
            const hanger = new THREE.Mesh(
                new THREE.TorusGeometry(g.w * 0.36, 0.0042, 6, 12, Math.PI),
                new THREE.MeshStandardMaterial({ color: '#5c4128', roughness: 0.55 })
            )
            hanger.position.set(g.x, doorH - 0.105, -0.046)
            this.roomDoorPivot.add(hanger)

            const cloth = new THREE.Mesh(
                createDrapedGarmentGeo(g.w, g.h, 0.046, g.seed),
                clothMat
            )
            cloth.position.set(g.x, doorH - 0.10 - g.h * 0.5, -0.048)
            cloth.rotation.x = 0.035
            cloth.castShadow = true
            this.roomDoorPivot.add(cloth)

            // Shirt collar rim & draped left/right hanging sleeves so each reads unmistakably as a garment
            const collar = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.007, 8, 16), clothMat)
            collar.rotation.x = Math.PI * 0.5
            collar.position.set(g.x, doorH - 0.105, -0.048)
            this.roomDoorPivot.add(collar)

            for (const side of [-1, 1]) {
                const sleeve = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.018, 0.014, g.h * 0.44, 10),
                    clothMat
                )
                sleeve.position.set(g.x + side * (g.w * 0.44), doorH - 0.24, -0.048)
                sleeve.rotation.z = side * 0.18
                sleeve.castShadow = true
                this.roomDoorPivot.add(sleeve)
            }
        }

        this.interaction.register(this.roomDoorPivot, {
            title: 'Bedroom Door',
            hint: () => (this.doorOpen ? 'Click to pull door partially closed' : 'Click to swing door open'),
            onClick: () => {
                this.doorOpen = !this.doorOpen
                gsap.to(this.roomDoorPivot.rotation, {
                    y: this.doorOpen ? Math.PI * 0.33 : Math.PI * 0.08,
                    duration: 0.85,
                    ease: 'power2.inOut'
                })
            }
        })
    }

    buildSmartTV() {
        const tvGroup = new THREE.Group()
        tvGroup.position.set(ROOM.W * 0.5 - 0.048, 1.48, 0.08)
        tvGroup.rotation.y = -Math.PI * 0.5
        this.shell.eastGroup.add(tvGroup)

        const tvW = 1.24
        const tvH = 0.72

        const wallPlate = new THREE.Mesh(
            new THREE.BoxGeometry(0.26, 0.18, 0.016),
            new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.5, metalness: 0.35 })
        )
        wallPlate.position.set(0, 0, -0.042)
        const mountArm = new THREE.Mesh(
            new THREE.BoxGeometry(0.14, 0.12, 0.032),
            new THREE.MeshStandardMaterial({ color: '#16181c', roughness: 0.5, metalness: 0.35 })
        )
        mountArm.position.set(0, 0, -0.025)
        tvGroup.add(wallPlate, mountArm)

        const frame = new THREE.Mesh(
            new RoundedBoxGeometry(tvW, tvH, 0.032, 3, 0.008),
            new THREE.MeshStandardMaterial({ color: '#14151a', roughness: 0.35, metalness: 0.28 })
        )
        frame.castShadow = true
        tvGroup.add(frame)

        // Subtle stepped dark chamfered inner display trim framing the OLED panel
        const innerBezel = new THREE.Mesh(
            new RoundedBoxGeometry(tvW - 0.02, tvH - 0.022, 0.012, 2, 0.003),
            new THREE.MeshStandardMaterial({ color: '#0c0d11', roughness: 0.28, metalness: 0.2 })
        )
        innerBezel.position.z = 0.011
        tvGroup.add(innerBezel)

        const irChin = new THREE.Mesh(
            new RoundedBoxGeometry(0.10, 0.016, 0.016, 2, 0.004),
            new THREE.MeshStandardMaterial({ color: '#1f222a', roughness: 0.35 })
        )
        irChin.position.set(0, -tvH * 0.5 - 0.006, 0.006)
        tvGroup.add(irChin)

        const topSticker = new THREE.Mesh(
            new THREE.PlaneGeometry(0.105, 0.05),
            new THREE.MeshBasicMaterial({ map: this.textures.items.energySticker })
        )
        topSticker.position.set(-tvW * 0.43, tvH * 0.415, 0.018)
        tvGroup.add(topSticker)

        const yellowTag = new THREE.Mesh(
            new THREE.PlaneGeometry(0.042, 0.024),
            new THREE.MeshBasicMaterial({ color: '#ebd934' })
        )
        yellowTag.position.set(tvW * 0.46, -tvH * 0.445, 0.018)
        tvGroup.add(yellowTag)

        this.tvCanvas = document.createElement('canvas')
        this.tvCanvas.width = 512
        this.tvCanvas.height = 288
        this.tvCtx = this.tvCanvas.getContext('2d')

        this.tvTexture = new THREE.CanvasTexture(this.tvCanvas)
        this.tvTexture.colorSpace = THREE.SRGBColorSpace
        this.tvTexture.minFilter = THREE.LinearFilter

        // High roughness matte-satin screen eliminates ugly circular bulbLight specular orb on TV glass!
        this.tvScreenMat = new THREE.MeshStandardMaterial({
            map: this.tvTexture,
            emissiveMap: this.tvTexture,
            emissive: new THREE.Color('#ffffff'),
            emissiveIntensity: 0.94,
            roughness: 0.85,
            metalness: 0.0
        })

        const screenMesh = new THREE.Mesh(
            new THREE.PlaneGeometry(tvW - 0.034, tvH - 0.036),
            this.tvScreenMat
        )
        screenMesh.position.z = 0.017
        tvGroup.add(screenMesh)

        this.tvBounceLight = new THREE.PointLight('#ff6e99', 0.45, 2.35, 2.0)
        this.tvBounceLight.position.set(0, 0, 0.28)
        tvGroup.add(this.tvBounceLight)

        const ex = ROOM.W * 0.5 - 0.01
        const cableCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(ex - 0.024, 1.13, 0.25),
            new THREE.Vector3(ex - 0.008, 0.72, 0.44),
            new THREE.Vector3(ex - 0.006, 0.46, 0.64),
            new THREE.Vector3(ex - 0.024, 0.46, 0.875)
        ])
        const cable = new THREE.Mesh(
            new THREE.TubeGeometry(cableCurve, 30, 0.0052, 8, false),
            new THREE.MeshStandardMaterial({ color: '#e6e8ea', roughness: 0.55 })
        )
        this.shell.eastGroup.add(cable)

        this.interaction.register(tvGroup, {
            title: 'Smart TV',
            hint: () => `Channel: ${this.tvChannelNames[this.tvChannel]} (Click to switch)`,
            onClick: () => {
                this.tvChannel = (this.tvChannel + 1) % this.tvChannelNames.length
                this.drawTvFrame(performance.now())
            }
        })
    }

    buildWallClock() {
        const clockGroup = new THREE.Group()
        clockGroup.position.set(ROOM.W * 0.5 - 0.026, 2.34, 0.06)
        clockGroup.rotation.y = -Math.PI * 0.5
        this.shell.eastGroup.add(clockGroup)

        const outerRim = new THREE.Mesh(
            new THREE.CylinderGeometry(0.212, 0.222, 0.044, 40),
            new THREE.MeshStandardMaterial({ color: '#1b1d23', roughness: 0.35, metalness: 0.35 })
        )
        outerRim.rotation.x = Math.PI * 0.5
        outerRim.castShadow = true
        clockGroup.add(outerRim)

        const innerMetallicRing = new THREE.Mesh(
            new THREE.TorusGeometry(0.188, 0.008, 10, 40),
            new THREE.MeshStandardMaterial({ color: '#b4bac2', metalness: 0.8, roughness: 0.26 })
        )
        innerMetallicRing.position.z = 0.024
        clockGroup.add(innerMetallicRing)

        const dial = new THREE.Mesh(
            new THREE.CircleGeometry(0.185, 40),
            new THREE.MeshStandardMaterial({ map: this.textures.items.clockDial, roughness: 0.55 })
        )
        dial.position.z = 0.025
        clockGroup.add(dial)

        const handMat = new THREE.MeshStandardMaterial({ color: '#191b20', roughness: 0.4 })
        const secMat = new THREE.MeshStandardMaterial({ color: '#de4538', roughness: 0.35 })

        this.hourPivot = new THREE.Group()
        this.hourPivot.position.z = 0.029
        const hourHand = new THREE.Mesh(new RoundedBoxGeometry(0.013, 0.095, 0.004, 1, 0.002), handMat)
        hourHand.position.y = 0.04
        this.hourPivot.add(hourHand)
        clockGroup.add(this.hourPivot)

        this.minPivot = new THREE.Group()
        this.minPivot.position.z = 0.032
        const minHand = new THREE.Mesh(new RoundedBoxGeometry(0.009, 0.135, 0.004, 1, 0.002), handMat)
        minHand.position.y = 0.058
        this.minPivot.add(minHand)
        clockGroup.add(this.minPivot)

        this.secPivot = new THREE.Group()
        this.secPivot.position.z = 0.035
        const secHand = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.155, 0.003), secMat)
        secHand.position.y = 0.056
        this.secPivot.add(secHand)
        clockGroup.add(this.secPivot)

        const centerCap = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 12), secMat)
        centerCap.position.z = 0.037
        clockGroup.add(centerCap)
    }

    buildShelfAndSwitchboards() {
        const ex = ROOM.W * 0.5
        const shelfGroup = new THREE.Group()
        shelfGroup.position.set(ex - 0.12, 1.54, 0.94)
        this.shell.eastGroup.add(shelfGroup)

        const bracketMat = new THREE.MeshStandardMaterial({ color: '#1d2026', roughness: 0.45, metalness: 0.4 })
        const shelfBoard = new THREE.Mesh(
            new RoundedBoxGeometry(0.24, 0.026, 0.36, 2, 0.005),
            bracketMat
        )
        shelfBoard.castShadow = true
        shelfBoard.receiveShadow = true
        shelfGroup.add(shelfBoard)

        for (const bz of [-0.12, 0.12]) {
            const brV = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.075, 0.02), bracketMat)
            brV.position.set(0.105, -0.048, bz)
            const brH = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.014, 0.02), bracketMat)
            brH.position.set(0.035, -0.018, bz)
            shelfGroup.add(brV, brH)
        }

        // Framed miniature gilded keepsake plaque & sculpted brass diya/lamp (frame_012)
        const ornamentGroup = new THREE.Group()
        ornamentGroup.position.set(0.02, 0.013, -0.02)
        ornamentGroup.rotation.y = 0.14
        shelfGroup.add(ornamentGroup)

        const goldMat = new THREE.MeshStandardMaterial({ color: '#c49644', metalness: 0.62, roughness: 0.36 })
        const darkWalnutMat = new THREE.MeshStandardMaterial({ color: '#472617', roughness: 0.46 })
        const parchmentMat = new THREE.MeshStandardMaterial({ color: '#ebd5a8', roughness: 0.65 })

        // Framed miniature shrine plaque leaning slightly back against wall
        const miniFrame = new THREE.Mesh(new RoundedBoxGeometry(0.024, 0.145, 0.12, 2, 0.005), darkWalnutMat)
        miniFrame.position.set(0.03, 0.072, 0)
        miniFrame.rotation.z = -0.08
        miniFrame.castShadow = true
        ornamentGroup.add(miniFrame)

        const innerGold = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.115, 0.092), goldMat)
        innerGold.position.set(0.021, 0.072, 0)
        innerGold.rotation.z = -0.08
        ornamentGroup.add(innerGold)

        const plaqueArt = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.095, 0.072), parchmentMat)
        plaqueArt.position.set(0.016, 0.072, 0)
        plaqueArt.rotation.z = -0.08
        ornamentGroup.add(plaqueArt)

        // Small sculpted brass diya / ornamental stand in front
        const diyaBase = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.018, 16), goldMat)
        diyaBase.position.set(-0.04, 0.009, 0.01)
        diyaBase.castShadow = true
        ornamentGroup.add(diyaBase)

        const diyaCup = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.012, 0.018, 16), goldMat)
        diyaCup.position.set(-0.04, 0.024, 0.01)
        ornamentGroup.add(diyaCup)

        const remote = new THREE.Mesh(
            new RoundedBoxGeometry(0.036, 0.014, 0.125, 2, 0.004),
            new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.4 })
        )
        remote.position.set(-0.02, 0.02, 0.125)
        remote.rotation.y = -0.22
        shelfGroup.add(remote)

        // Modular multi-switch plate + neat self-contained adapter & pin hole details
        const swMat = new THREE.MeshStandardMaterial({ color: '#f3f1ec', roughness: 0.4 })
        const pinHoleMat = new THREE.MeshStandardMaterial({ color: '#1a1c22', roughness: 0.65 })
        const redAccentMat = new THREE.MeshStandardMaterial({ color: '#d9483b', roughness: 0.42 })
        const swBoard = new THREE.Mesh(new RoundedBoxGeometry(0.022, 0.14, 0.165, 2, 0.005), swMat)
        swBoard.position.set(ex - 0.011, 1.16, 0.96)
        this.shell.eastGroup.add(swBoard)

        for (const sz of [0.90, 0.925]) {
            const sw = new THREE.Mesh(new RoundedBoxGeometry(0.012, 0.025, 0.016, 1, 0.002), swMat)
            sw.position.set(ex - 0.02, 1.16, sz)
            sw.rotation.z = -0.14
            this.shell.eastGroup.add(sw)

            const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.004, 0.012), redAccentMat)
            stripe.position.set(ex - 0.026, 1.17, sz)
            this.shell.eastGroup.add(stripe)
        }
        for (const [dy, dz] of [[0.012, 0], [-0.008, -0.011], [-0.008, 0.011]]) {
            const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.006, 8), pinHoleMat)
            hole.rotation.z = Math.PI * 0.5
            hole.position.set(ex - 0.021, 1.16 + dy, 0.954 + dz)
            this.shell.eastGroup.add(hole)
        }

        const charger = new THREE.Mesh(
            new RoundedBoxGeometry(0.056, 0.052, 0.044, 2, 0.007),
            new THREE.MeshStandardMaterial({ color: '#17191e', roughness: 0.4 })
        )
        charger.position.set(ex - 0.038, 1.15, 0.985)
        charger.castShadow = true
        this.shell.eastGroup.add(charger)

        // Lower 3D beveled TV outlet box with rocker switch, red accent & 3-pin plug head
        const lowSocket = new THREE.Mesh(new RoundedBoxGeometry(0.024, 0.098, 0.125, 2, 0.005), swMat)
        lowSocket.position.set(ex - 0.012, 0.46, 0.89)
        lowSocket.castShadow = true
        this.shell.eastGroup.add(lowSocket)

        const lowSwitch = new THREE.Mesh(new RoundedBoxGeometry(0.012, 0.024, 0.016, 1, 0.002), swMat)
        lowSwitch.position.set(ex - 0.023, 0.46, 0.922)
        lowSwitch.rotation.z = -0.14
        this.shell.eastGroup.add(lowSwitch)

        const lowStripe = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.004, 0.012), redAccentMat)
        lowStripe.position.set(ex - 0.028, 0.47, 0.922)
        this.shell.eastGroup.add(lowStripe)

        const tvPlug = new THREE.Mesh(
            new RoundedBoxGeometry(0.028, 0.036, 0.036, 2, 0.006),
            new THREE.MeshStandardMaterial({ color: '#e6e8ea', roughness: 0.42 })
        )
        tvPlug.position.set(ex - 0.026, 0.46, 0.875)
        this.shell.eastGroup.add(tvPlug)
    }

    drawTvFrame(elapsed) {
        const ctx = this.tvCtx
        const w = this.tvCanvas.width
        const h = this.tvCanvas.height
        const t = elapsed * 0.001

        if (this.tvChannel === 3) {
            ctx.fillStyle = '#07080c'
            ctx.fillRect(0, 0, w, h)
            ctx.fillStyle = '#ef3c4d'
            ctx.beginPath()
            ctx.arc(w - 18, h - 14, 3.5, 0, Math.PI * 2)
            ctx.fill()
            this.tvScreenMat.emissiveIntensity = 0.08
            this.tvBounceLight.intensity = 0.02
            this.tvTexture.needsUpdate = true
            return
        }

        this.tvScreenMat.emissiveIntensity = 0.94

        if (this.tvChannel === 0) {
            // Sleek Cosmic Lounge screensaver: deep OLED gradient, flowing aurora ribbons, drifting dust & bouncing studio badge
            const bgGrad = ctx.createLinearGradient(0, 0, w, h)
            bgGrad.addColorStop(0, '#050814')
            bgGrad.addColorStop(0.55, '#0b1428')
            bgGrad.addColorStop(1, '#070b18')
            ctx.fillStyle = bgGrad
            ctx.fillRect(0, 0, w, h)

            const ribbonColors = [
                'rgba(45, 212, 191, 0.24)',
                'rgba(129, 140, 248, 0.22)',
                'rgba(251, 146, 60, 0.16)'
            ]
            for (let b = 0; b < ribbonColors.length; b++) {
                ctx.beginPath()
                ctx.moveTo(0, h)
                for (let x = 0; x <= w; x += 14) {
                    const y = 135 + b * 24 + Math.sin(x * 0.014 + t * (1.1 + b * 0.22) + b * 1.4) * 26
                    ctx.lineTo(x, y)
                }
                ctx.lineTo(w, h)
                ctx.closePath()
                ctx.fillStyle = ribbonColors[b]
                ctx.fill()
            }

            for (let p = 0; p < 18; p++) {
                const px = ((p * 89 + t * (12 + (p % 4) * 4)) % (w + 20)) - 10
                const py = ((p * 53 - t * (8 + (p % 3) * 3)) % h + h) % h
                ctx.fillStyle = `rgba(220, 242, 255, ${0.18 + 0.15 * Math.sin(t * 2 + p)})`
                ctx.beginPath()
                ctx.arc(px, py, 1.4 + (p % 2), 0, Math.PI * 2)
                ctx.fill()
            }

            this.bouncingLogo.x += this.bouncingLogo.vx * 0.85
            this.bouncingLogo.y += this.bouncingLogo.vy * 0.85
            if (this.bouncingLogo.x > w - 134 || this.bouncingLogo.x < 12) this.bouncingLogo.vx *= -1
            if (this.bouncingLogo.y > h - 54 || this.bouncingLogo.y < 12) this.bouncingLogo.vy *= -1

            const hue = (186 + Math.sin(t * 0.55) * 38) % 360
            ctx.fillStyle = `hsla(${hue}, 78%, 46%, 0.24)`
            ctx.beginPath()
            ctx.roundRect(this.bouncingLogo.x - 4, this.bouncingLogo.y - 4, 130, 48, 12)
            ctx.fill()

            ctx.fillStyle = `hsl(${hue}, 78%, 48%)`
            ctx.beginPath()
            ctx.roundRect(this.bouncingLogo.x, this.bouncingLogo.y, 122, 40, 10)
            ctx.fill()

            ctx.fillStyle = '#ffffff'
            ctx.font = '700 16px Space Grotesk, sans-serif'
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.fillText('MY ROOM 3D', this.bouncingLogo.x + 61, this.bouncingLogo.y + 21)

            // Subtle corner ambient visualizer bars
            for (let bar = 0; bar < 5; bar++) {
                const bh = 8 + (Math.sin(t * 4.2 + bar * 1.3) * 0.5 + 0.5) * 18
                ctx.fillStyle = `hsla(${hue + bar * 12}, 85%, 68%, 0.65)`
                ctx.fillRect(18 + bar * 9, h - 16 - bh, 5, bh)
            }

            this.tvBounceLight.color.setHSL(hue / 360, 0.78, 0.58)
            this.tvBounceLight.intensity = 0.56
        } else if (this.tvChannel === 1) {
            ctx.fillStyle = '#090b16'
            ctx.fillRect(0, 0, w, h)

            this.bouncingLogo.x += this.bouncingLogo.vx
            this.bouncingLogo.y += this.bouncingLogo.vy
            if (this.bouncingLogo.x > w - 125 || this.bouncingLogo.x < 10) this.bouncingLogo.vx *= -1
            if (this.bouncingLogo.y > h - 50 || this.bouncingLogo.y < 10) this.bouncingLogo.vy *= -1

            const hue = (t * 45) % 360
            ctx.fillStyle = `hsl(${hue}, 85%, 65%)`
            ctx.beginPath()
            ctx.roundRect(this.bouncingLogo.x, this.bouncingLogo.y, 118, 42, 10)
            ctx.fill()

            ctx.fillStyle = '#090b16'
            ctx.font = '700 18px Space Grotesk, sans-serif'
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.fillText('MY ROOM 3D', this.bouncingLogo.x + 59, this.bouncingLogo.y + 22)

            this.tvBounceLight.color.setHSL(hue / 360, 0.85, 0.6)
            this.tvBounceLight.intensity = 0.62
        } else {
            const grad = ctx.createLinearGradient(0, 0, 0, h)
            grad.addColorStop(0, '#140f33')
            grad.addColorStop(0.55, '#6e2760')
            grad.addColorStop(1, '#ff7750')
            ctx.fillStyle = grad
            ctx.fillRect(0, 0, w, h)

            const sunY = 122 + Math.sin(t * 0.7) * 6
            const sunGrad = ctx.createLinearGradient(0, sunY - 56, 0, sunY + 56)
            sunGrad.addColorStop(0, '#ffe378')
            sunGrad.addColorStop(1, '#ff3f7f')
            ctx.fillStyle = sunGrad
            ctx.beginPath()
            ctx.arc(w * 0.5, sunY, 54, 0, Math.PI * 2)
            ctx.fill()

            ctx.fillStyle = '#25103d'
            ctx.fillRect(0, 172, w, h - 172)
            ctx.strokeStyle = 'rgba(255, 110, 190, 0.44)'
            ctx.lineWidth = 2
            for (let y = 180; y < h; y += 16) {
                ctx.beginPath()
                ctx.moveTo(0, y + ((t * 18) % 16))
                ctx.lineTo(w, y + ((t * 18) % 16))
                ctx.stroke()
            }

            this.tvBounceLight.color.set('#ff6b98')
            this.tvBounceLight.intensity = 0.62 + Math.sin(t * 1.5) * 0.05
        }

        // Subtle diagonal satin-glass reflection sheen painted safely in canvas (avoids PointLight specular blobs!)
        const sheen = ctx.createLinearGradient(0, 0, w * 0.65, h)
        sheen.addColorStop(0, 'rgba(255, 255, 255, 0.085)')
        sheen.addColorStop(0.45, 'rgba(255, 255, 255, 0.018)')
        sheen.addColorStop(1, 'rgba(255, 255, 255, 0.0)')
        ctx.fillStyle = sheen
        ctx.fillRect(0, 0, w, h)

        this.tvTexture.needsUpdate = true
    }

    update(elapsed) {
        const now = new Date()
        const secs = now.getSeconds() + now.getMilliseconds() / 1000
        const mins = now.getMinutes() + secs / 60
        const hrs = (now.getHours() % 12) + mins / 60

        if (this.secPivot) this.secPivot.rotation.z = -(secs / 60) * Math.PI * 2
        if (this.minPivot) this.minPivot.rotation.z = -(mins / 60) * Math.PI * 2
        if (this.hourPivot) this.hourPivot.rotation.z = -(hrs / 12) * Math.PI * 2

        if (elapsed - this.lastTvDraw > 32) {
            this.lastTvDraw = elapsed
            this.drawTvFrame(elapsed)
        }
    }
}
