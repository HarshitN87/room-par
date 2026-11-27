import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import gsap from 'gsap'
import { ROOM } from '../RoomConstants.js'

function createSculptedPillowGeo(w, h, d) {
    const geo = new THREE.BoxGeometry(w, h, d, 24, 12, 24)
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i)
        const y = pos.getY(i)
        const z = pos.getZ(i)
        const nx = x / (w * 0.5)
        const nz = z / (d * 0.5)
        const edgePinch = Math.max(0.16, (1 - nx * nx * 0.78) * (1 - nz * nz * 0.78))
        const puff = Math.cos(nx * 1.18) * Math.cos(nz * 1.18) * 0.032
        const centerCrease = -Math.exp(-nx * nx * 6 - nz * nz * 3) * 0.009
        pos.setY(i, y * edgePinch + (y >= 0 ? puff + centerCrease : -puff * 0.35))
        pos.setX(i, x * (1 - nz * nz * 0.07))
        pos.setZ(i, z * (1 - nx * nx * 0.07))
    }
    geo.computeVertexNormals()
    return geo
}

function createFoldedLoopClothGeo(len, width, foldThickness = 0.042, seed = 0) {
    // True folded U-loop cloth profile (visibly loops back on itself from EVERY camera angle!)
    const r = foldThickness * 0.52
    const halfLen = len * 0.5
    const shape = new THREE.Shape()
    shape.moveTo(-halfLen, 0)
    shape.lineTo(halfLen - r, 0)
    shape.absarc(halfLen - r, foldThickness, r, -Math.PI * 0.5, Math.PI * 0.5, false)
    shape.lineTo(-halfLen + r * 0.4, foldThickness * 2)
    shape.absarc(-halfLen + r * 0.4, foldThickness * 2 - r * 0.65, r * 0.65, Math.PI * 0.5, Math.PI * 1.5, false)
    shape.lineTo(halfLen - r * 1.2, foldThickness * 1.05)
    shape.lineTo(halfLen - r * 1.2, foldThickness * 0.92)
    shape.lineTo(-halfLen, foldThickness * 0.92)
    shape.closePath()

    const geo = new THREE.ExtrudeGeometry(shape, {
        depth: width,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.012,
        bevelSegments: 4,
        curveSegments: 14
    })
    geo.center()

    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i)
        const y = pos.getY(i)
        const z = pos.getZ(i)
        const wrinkle = Math.sin(x * 16 + seed) * Math.cos(z * 14 + seed * 1.3) * 0.008
        pos.setY(i, y + wrinkle)
    }
    geo.computeVertexNormals()
    return geo
}

function createDrapedSheetSkirtGeo(len, width, dropH) {
    // Outward-only soft draped bedsheet skirt so inner bed rails NEVER clip through!
    const segX = 44
    const segZ = 38
    const geo = new THREE.BoxGeometry(len, dropH, width, segX, 8, segZ)
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i)
        const y = pos.getY(i)
        const z = pos.getZ(i)
        const vNorm = (dropH * 0.5 - y) / dropH
        const wave = Math.abs(Math.sin(x * 16 + z * 4)) * 0.005 * vNorm
        const flare = vNorm * 0.0045
        pos.setX(i, x + Math.sign(x) * (flare + wave))
        pos.setZ(i, z + Math.sign(z) * (flare + wave))
    }
    geo.computeVertexNormals()
    return geo
}

export default class FurnitureNorthWest {
    constructor(shell, textures, interaction) {
        this.shell = shell
        this.textures = textures
        this.interaction = interaction

        this.curtainMeshes = []
        this.breezeEnabled = true
        this.almirahOpen = false
        this.bulbOn = true
        this.speakerActive = false
        this.mood = 'cozy'

        this.buildBed()
        this.buildSuitcase()
        this.buildSteelAlmirahAndPortrait()
        this.buildCurtains()
        this.buildWestWallElectronics()
        this.buildWallBulb()
    }

    buildBed() {
        const bedGroup = new THREE.Group()
        const bedW = 1.62
        const bedL = 2.02
        const bedCenterX = -ROOM.W * 0.5 + bedL * 0.5 + 0.02
        const bedCenterZ = -ROOM.D * 0.5 + 0.44 + bedW * 0.5
        bedGroup.position.set(bedCenterX, 0, bedCenterZ)
        this.shell.floorItemsGroup.add(bedGroup)

        const darkWoodMat = new THREE.MeshStandardMaterial({
            map: this.textures.items.darkWoodColor,
            bumpMap: this.textures.items.darkWoodBump,
            bumpScale: 0.004,
            roughness: 0.46,
            metalness: 0.04
        })

        // Storage base plinth & recessed wood frame rails (safely beneath bedsheet skirt!)
        const base = new THREE.Mesh(
            new RoundedBoxGeometry(bedL - 0.10, 0.28, bedW - 0.08, 3, 0.016),
            darkWoodMat
        )
        base.position.set(0.02, 0.18, 0)
        base.castShadow = true
        base.receiveShadow = true
        bedGroup.add(base)

        const railGeoSide = new RoundedBoxGeometry(bedL - 0.08, 0.11, 0.032, 3, 0.008)
        for (const rz of [-bedW * 0.5 + 0.024, bedW * 0.5 - 0.024]) {
            const rail = new THREE.Mesh(railGeoSide, darkWoodMat)
            rail.position.set(0.02, 0.245, rz)
            rail.castShadow = true
            bedGroup.add(rail)
        }
        const footRail = new THREE.Mesh(
            new RoundedBoxGeometry(0.036, 0.11, bedW - 0.02, 3, 0.008),
            darkWoodMat
        )
        footRail.position.set(bedL * 0.5 - 0.028, 0.245, 0)
        footRail.castShadow = true
        bedGroup.add(footRail)

        const footGeo = new RoundedBoxGeometry(0.075, 0.06, 0.075, 2, 0.01)
        for (const fx of [-bedL * 0.43, bedL * 0.44]) {
            for (const fz of [-bedW * 0.44, bedW * 0.44]) {
                const foot = new THREE.Mesh(footGeo, darkWoodMat)
                foot.position.set(fx, 0.03, fz)
                bedGroup.add(foot)
            }
        }

        // Detailed 3-panel Dark Mahogany Headboard + top shelf cap
        const hbX = -bedL * 0.5 + 0.04
        const hb = new THREE.Mesh(
            new RoundedBoxGeometry(0.088, 0.96, bedW + 0.05, 3, 0.014),
            darkWoodMat
        )
        hb.position.set(hbX, 0.48, 0)
        hb.castShadow = true
        hb.receiveShadow = true
        bedGroup.add(hb)

        const insetMat = new THREE.MeshStandardMaterial({ color: '#3b1e12', roughness: 0.52 })
        for (let p = -1; p <= 1; p++) {
            const panelBorder = new THREE.Mesh(new RoundedBoxGeometry(0.016, 0.36, 0.44, 2, 0.004), insetMat)
            panelBorder.position.set(hbX + 0.044, 0.72, p * 0.51)
            bedGroup.add(panelBorder)

            const innerPanel = new THREE.Mesh(new RoundedBoxGeometry(0.02, 0.31, 0.39, 2, 0.004), darkWoodMat)
            innerPanel.position.set(hbX + 0.048, 0.72, p * 0.51)
            bedGroup.add(innerPanel)
        }

        const hbCap = new THREE.Mesh(
            new RoundedBoxGeometry(0.135, 0.038, bedW + 0.08, 3, 0.008),
            darkWoodMat
        )
        hbCap.position.set(hbX + 0.012, 0.975, 0)
        hbCap.castShadow = true
        bedGroup.add(hbCap)

        // Plump cushioned mattress + soft wavy draped bedsheet skirt
        const sheetMat = new THREE.MeshStandardMaterial({
            map: this.textures.items.bedsheetColor,
            bumpMap: this.textures.items.bedsheetBump,
            bumpScale: 0.006,
            roughness: 0.88,
            metalness: 0.0
        })

        const mattress = new THREE.Mesh(
            new RoundedBoxGeometry(bedL - 0.09, 0.172, bedW - 0.02, 7, 0.062),
            sheetMat
        )
        mattress.position.set(0.03, 0.45, 0)
        mattress.castShadow = true
        mattress.receiveShadow = true
        bedGroup.add(mattress)

        const skirtSide = new THREE.Mesh(
            createDrapedSheetSkirtGeo(bedL - 0.042, bedW + 0.022, 0.125),
            sheetMat
        )
        skirtSide.position.set(0.032, 0.356, 0)
        skirtSide.castShadow = true
        skirtSide.receiveShadow = true
        bedGroup.add(skirtSide)

        const piping = new THREE.Mesh(
            new RoundedBoxGeometry(bedL - 0.088, 0.012, bedW - 0.014, 3, 0.005),
            new THREE.MeshStandardMaterial({ color: '#cfc7b8', roughness: 0.85 })
        )
        piping.position.set(0.03, 0.498, 0)
        bedGroup.add(piping)

        // Plump pinched cushions (mustard accent pillow + ivory sleeping pillow)
        const yellowPillow = new THREE.Mesh(
            createSculptedPillowGeo(0.38, 0.178, 0.54),
            new THREE.MeshStandardMaterial({ color: '#d89d28', roughness: 0.84 })
        )
        yellowPillow.position.set(-bedL * 0.33, 0.568, -0.36)
        yellowPillow.rotation.set(0.08, 0.16, 0.19)
        yellowPillow.castShadow = true
        yellowPillow.receiveShadow = true
        bedGroup.add(yellowPillow)

        const whitePillow = new THREE.Mesh(
            createSculptedPillowGeo(0.37, 0.15, 0.52),
            sheetMat
        )
        whitePillow.position.set(-bedL * 0.34, 0.558, 0.28)
        whitePillow.rotation.set(-0.06, -0.14, 0.16)
        whitePillow.castShadow = true
        whitePillow.receiveShadow = true
        bedGroup.add(whitePillow)

        // Fluffy rounded folded floral blanket loops (thick rounded spine & soft pillowy folds)
        const quiltMat = new THREE.MeshStandardMaterial({
            map: this.textures.items.quiltColor,
            bumpMap: this.textures.items.quiltBump,
            bumpScale: 0.006,
            roughness: 0.9,
            metalness: 0.0
        })
        const quiltGroup = new THREE.Group()
        quiltGroup.position.set(-bedL * 0.20, 0.545, 0.08)
        bedGroup.add(quiltGroup)

        const loop1 = new THREE.Mesh(createFoldedLoopClothGeo(0.54, 0.56, 0.056, 0.5), quiltMat)
        loop1.position.set(0, 0.054, 0)
        loop1.rotation.set(0.02, 0.28, 0.04)
        loop1.castShadow = true
        loop1.receiveShadow = true
        quiltGroup.add(loop1)

        const loop2 = new THREE.Mesh(createFoldedLoopClothGeo(0.40, 0.42, 0.048, 2.2), quiltMat)
        loop2.position.set(-0.04, 0.132, 0.05)
        loop2.rotation.set(-0.04, -0.45, 0.06)
        loop2.castShadow = true
        loop2.receiveShadow = true
        quiltGroup.add(loop2)

        // Detailed Clothes Iron with satin brushed soleplate (zero cyan glare!) & coiled cord
        this.ironGroup = new THREE.Group()
        this.ironGroup.position.set(hbX + 0.015, 0.996, -bedW * 0.39)
        this.ironGroup.rotation.y = 0.35
        bedGroup.add(this.ironGroup)

        const soleShape = new THREE.Shape()
        soleShape.moveTo(0, 0.115)
        soleShape.quadraticCurveTo(0.055, 0.03, 0.05, -0.095)
        soleShape.quadraticCurveTo(0, -0.108, -0.05, -0.095)
        soleShape.quadraticCurveTo(-0.055, 0.03, 0, 0.115)
        const soleGeo = new THREE.ExtrudeGeometry(soleShape, {
            depth: 0.01,
            bevelEnabled: true,
            bevelThickness: 0.002,
            bevelSize: 0.002
        })
        soleGeo.rotateX(-Math.PI * 0.5)
        const ironSole = new THREE.Mesh(
            soleGeo,
            new THREE.MeshStandardMaterial({ color: '#9ca2aa', metalness: 0.38, roughness: 0.52 })
        )
        ironSole.castShadow = true
        this.ironGroup.add(ironSole)

        const ironTank = new THREE.Mesh(
            new RoundedBoxGeometry(0.086, 0.044, 0.155, 3, 0.016),
            new THREE.MeshStandardMaterial({ color: '#829eab', roughness: 0.45 })
        )
        ironTank.position.set(0, 0.031, 0.008)
        this.ironGroup.add(ironTank)

        const ironShell = new THREE.Mesh(
            new RoundedBoxGeometry(0.092, 0.036, 0.145, 3, 0.015),
            new THREE.MeshStandardMaterial({ color: '#ebe9e4', roughness: 0.4 })
        )
        ironShell.position.set(0, 0.056, -0.005)
        ironShell.castShadow = true
        this.ironGroup.add(ironShell)

        const handleArch = new THREE.Mesh(
            new RoundedBoxGeometry(0.03, 0.045, 0.125, 3, 0.012),
            new THREE.MeshStandardMaterial({ color: '#ebe9e4', roughness: 0.4 })
        )
        handleArch.position.set(0, 0.091, -0.012)
        handleArch.rotation.x = 0.14
        this.ironGroup.add(handleArch)

        const dial = new THREE.Mesh(
            new THREE.CylinderGeometry(0.014, 0.014, 0.012, 14),
            new THREE.MeshStandardMaterial({ color: '#3b4a57', roughness: 0.4 })
        )
        dial.position.set(0, 0.066, 0.032)
        this.ironGroup.add(dial)

        // Coiled white fabric cord sitting visibly beside the clothes iron on headboard shelf (frame_028)
        const cordRing = new THREE.Mesh(
            new THREE.TorusGeometry(0.054, 0.0065, 10, 28),
            new THREE.MeshStandardMaterial({ color: '#dcd9d2', roughness: 0.7 })
        )
        cordRing.rotation.x = Math.PI * 0.5
        cordRing.position.set(-0.012, 0.008, 0.155)
        cordRing.castShadow = true
        this.ironGroup.add(cordRing)

        const cordLoop2 = new THREE.Mesh(
            new THREE.TorusGeometry(0.042, 0.0055, 10, 24),
            new THREE.MeshStandardMaterial({ color: '#2b2e35', roughness: 0.68 })
        )
        cordLoop2.rotation.x = Math.PI * 0.5
        cordLoop2.position.set(0.004, 0.014, 0.168)
        this.ironGroup.add(cordLoop2)

        const cordPlugTip = new THREE.Mesh(
            new RoundedBoxGeometry(0.022, 0.016, 0.028, 2, 0.004),
            new THREE.MeshStandardMaterial({ color: '#e6e4de', roughness: 0.45 })
        )
        cordPlugTip.position.set(-0.048, 0.01, 0.185)
        this.ironGroup.add(cordPlugTip)

        this.interaction.register(this.ironGroup, {
            title: 'Clothes Iron',
            hint: 'Resting on headboard shelf (Click to turn)',
            onClick: () => {
                gsap.to(this.ironGroup.rotation, {
                    y: this.ironGroup.rotation.y + Math.PI * 0.5,
                    duration: 0.45,
                    ease: 'back.out(1.7)'
                })
            }
        })
    }

    buildSuitcase() {
        const suitGroup = new THREE.Group()
        suitGroup.position.set(-ROOM.W * 0.5 + 0.24, 0, 1.00)
        suitGroup.rotation.y = 0.06
        this.shell.floorItemsGroup.add(suitGroup)

        const navyMat = new THREE.MeshStandardMaterial({
            color: '#25386e',
            roughness: 0.48,
            metalness: 0.12
        })
        const darkTrimMat = new THREE.MeshStandardMaterial({ color: '#141926', roughness: 0.55 })
        const metalMat = new THREE.MeshStandardMaterial({ color: '#cfd5dc', metalness: 0.85, roughness: 0.25 })

        for (const wx of [-0.11, 0.11]) {
            for (const wz of [-0.16, 0.16]) {
                const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.035, 10), darkTrimMat)
                fork.position.set(wx, 0.042, wz)
                suitGroup.add(fork)
                for (const side of [-0.012, 0.012]) {
                    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.012, 14), darkTrimMat)
                    wheel.rotation.z = Math.PI * 0.5
                    wheel.position.set(wx + side, 0.025, wz)
                    suitGroup.add(wheel)
                }
            }
        }

        const body = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.60, 0.44, 5, 0.038), navyMat)
        body.position.set(0, 0.365, 0)
        body.castShadow = true
        body.receiveShadow = true
        suitGroup.add(body)

        const zipTrack = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.604, 0.444), darkTrimMat)
        zipTrack.position.set(0, 0.365, 0)
        suitGroup.add(zipTrack)

        for (const ry of [0.22, 0.36, 0.50]) {
            const rib = new THREE.Mesh(new RoundedBoxGeometry(0.328, 0.016, 0.446, 2, 0.006), navyMat)
            rib.position.set(0, ry, 0)
            suitGroup.add(rib)
        }

        for (const sz of [-0.025, 0.025]) {
            const pull = new THREE.Mesh(new RoundedBoxGeometry(0.008, 0.024, 0.012, 1, 0.002), metalMat)
            pull.position.set(0, 0.67, sz)
            suitGroup.add(pull)
        }

        for (const tz of [-0.065, 0.065]) {
            const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.14, 10), metalMat)
            tube.position.set(-0.08, 0.70, tz)
            suitGroup.add(tube)
        }
        const grip = new THREE.Mesh(new RoundedBoxGeometry(0.032, 0.028, 0.16, 2, 0.008), darkTrimMat)
        grip.position.set(-0.08, 0.77, 0)
        suitGroup.add(grip)

        const topHandle = new THREE.Mesh(new RoundedBoxGeometry(0.04, 0.024, 0.13, 2, 0.008), darkTrimMat)
        topHandle.position.set(0.03, 0.675, 0)
        suitGroup.add(topHandle)

        // True U-folded shirts stacked naturally on top of suitcase with shirt collar & placket crease
        const garments = [
            { color: '#2b323b', len: 0.28, w: 0.34, t: 0.026, y: 0.692, rot: 0.08, seed: 1.1 },
            { color: '#eae4db', len: 0.26, w: 0.31, t: 0.024, y: 0.742, rot: -0.06, seed: 2.8 },
            { color: '#9ac9c6', len: 0.24, w: 0.28, t: 0.022, y: 0.788, rot: 0.14, seed: 4.2 },
            { color: '#dcb4bf', len: 0.20, w: 0.23, t: 0.019, y: 0.828, rot: -0.16, seed: 5.7 }
        ]
        for (const item of garments) {
            const cloth = new THREE.Mesh(
                createFoldedLoopClothGeo(item.len, item.w, item.t, item.seed),
                new THREE.MeshStandardMaterial({ color: item.color, roughness: 0.88 })
            )
            cloth.position.set(0.01, item.y, 0)
            cloth.rotation.y = item.rot
            cloth.castShadow = true
            cloth.receiveShadow = true
            suitGroup.add(cloth)

            // Tailored folded placket seam / cuff edge ridge along stacked shirts
            const placket = new THREE.Mesh(
                new RoundedBoxGeometry(item.len * 0.74, 0.007, 0.018, 2, 0.003),
                new THREE.MeshStandardMaterial({ color: item.color, roughness: 0.82 })
            )
            placket.position.set(0.01, item.y + item.t * 0.58, 0)
            placket.rotation.y = item.rot
            suitGroup.add(placket)
        }
        // Subtle shirt collar fold on top pastel shirt
        const collar = new THREE.Mesh(
            new THREE.TorusGeometry(0.042, 0.009, 8, 16, Math.PI * 1.3),
            new THREE.MeshStandardMaterial({ color: '#d4a6b2', roughness: 0.86 })
        )
        collar.rotation.set(Math.PI * 0.5, 0, -0.4)
        collar.position.set(0.015, 0.848, 0.025)
        suitGroup.add(collar)
    }

    buildSteelAlmirahAndPortrait() {
        const almGroup = new THREE.Group()
        const almW = 0.92
        const almD = 0.48
        const almH = 1.92
        almGroup.position.set(ROOM.W * 0.5 - almW * 0.5 - 0.05, 0, -ROOM.D * 0.5 + almD * 0.5 + 0.02)
        this.shell.northGroup.add(almGroup)

        const steelMat = new THREE.MeshStandardMaterial({
            map: this.textures.items.steelColor,
            roughnessMap: this.textures.items.steelRoughness,
            roughness: 0.54,
            metalness: 0.3
        })
        const innerMat = new THREE.MeshStandardMaterial({ color: '#5c6268', roughness: 0.55, metalness: 0.3 })
        const chromeMat = new THREE.MeshStandardMaterial({ color: '#dce0e6', roughness: 0.22, metalness: 0.86 })

        const legH = 0.13
        for (const lx of [-almW * 0.42, almW * 0.42]) {
            for (const lz of [-almD * 0.40, almD * 0.40]) {
                const leg = new THREE.Mesh(new RoundedBoxGeometry(0.078, legH, 0.078, 2, 0.006), steelMat)
                leg.position.set(lx, legH * 0.5, lz)
                leg.castShadow = true
                almGroup.add(leg)
            }
        }

        const bodyH = almH - legH
        const backPanel = new THREE.Mesh(new RoundedBoxGeometry(almW, bodyH, 0.032, 3, 0.010), steelMat)
        backPanel.position.set(0, legH + bodyH * 0.5, -almD * 0.5 + 0.015)
        const leftPanel = new THREE.Mesh(new RoundedBoxGeometry(0.032, bodyH, almD, 3, 0.011), steelMat)
        leftPanel.position.set(-almW * 0.5 + 0.015, legH + bodyH * 0.5, 0)
        const rightPanel = new THREE.Mesh(new RoundedBoxGeometry(0.032, bodyH, almD, 3, 0.011), steelMat)
        rightPanel.position.set(almW * 0.5 - 0.015, legH + bodyH * 0.5, 0)
        const topPanel = new THREE.Mesh(new RoundedBoxGeometry(almW + 0.028, 0.042, almD + 0.026, 3, 0.011), steelMat)
        topPanel.position.set(0, almH - 0.014, 0)
        const bottomPanel = new THREE.Mesh(new RoundedBoxGeometry(almW + 0.016, 0.036, almD + 0.016, 3, 0.008), steelMat)
        bottomPanel.position.set(0, legH + 0.015, 0)

        for (const p of [backPanel, leftPanel, rightPanel, topPanel, bottomPanel]) {
            p.castShadow = true
            p.receiveShadow = true
            almGroup.add(p)
        }

        for (const sy of [0.52, 0.94, 1.36, 1.66]) {
            const shelf = new THREE.Mesh(new THREE.BoxGeometry(almW - 0.06, 0.02, almD - 0.06), innerMat)
            shelf.position.set(0, sy, -0.01)
            almGroup.add(shelf)
        }

        const lockerBox = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.24, 0.34, 2, 0.005), steelMat)
        lockerBox.position.set(0.22, 1.07, -0.02)
        almGroup.add(lockerBox)
        const lockerKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.016, 12), chromeMat)
        lockerKnob.rotation.x = Math.PI * 0.5
        lockerKnob.position.set(0.22, 1.07, 0.16)
        almGroup.add(lockerKnob)

        const foldedColors = ['#9fc5c6', '#d8b2bb', '#ece7de', '#546880']
        foldedColors.forEach((c, idx) => {
            const stack = new THREE.Mesh(
                createFoldedLoopClothGeo(0.26, 0.22, 0.026, idx),
                new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 })
            )
            stack.position.set(-0.20, 0.58 + idx * 0.065, -0.02)
            almGroup.add(stack)
        })

        // Chamfered double doors with recessed center shadow gap & slim steel hinges
        const doorW = (almW - 0.022) * 0.5
        const leftDoor = new THREE.Mesh(new RoundedBoxGeometry(doorW, bodyH - 0.028, 0.028, 3, 0.009), steelMat)
        leftDoor.position.set(-doorW * 0.5 - 0.006, legH + bodyH * 0.5, almD * 0.5)
        leftDoor.castShadow = true
        leftDoor.receiveShadow = true
        almGroup.add(leftDoor)

        for (const hy of [0.38, 1.02, 1.66]) {
            const hingeL = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.048, 10), steelMat)
            hingeL.position.set(-almW * 0.5 + 0.002, hy, almD * 0.5 + 0.006)
            almGroup.add(hingeL)
        }

        this.almirahRightPivot = new THREE.Group()
        this.almirahRightPivot.position.set(almW * 0.5 - 0.006, legH + bodyH * 0.5, almD * 0.5)
        almGroup.add(this.almirahRightPivot)

        const rightDoor = new THREE.Mesh(new RoundedBoxGeometry(doorW, bodyH - 0.028, 0.028, 3, 0.009), steelMat)
        rightDoor.position.set(-doorW * 0.5, 0, 0)
        rightDoor.castShadow = true
        rightDoor.receiveShadow = true
        this.almirahRightPivot.add(rightDoor)

        for (const hy of [-0.64, 0, 0.64]) {
            const hingeR = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.048, 10), steelMat)
            hingeR.position.set(0.001, hy, 0.006)
            this.almirahRightPivot.add(hingeR)
        }

        const handle = new THREE.Mesh(new RoundedBoxGeometry(0.115, 0.022, 0.032, 3, 0.007), chromeMat)
        handle.position.set(-doorW + 0.115, -0.045, 0.022)
        this.almirahRightPivot.add(handle)

        const keyhole = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.012, 12), new THREE.MeshStandardMaterial({ color: '#1b1d22' }))
        keyhole.rotation.x = Math.PI * 0.5
        keyhole.position.set(-doorW + 0.082, -0.105, 0.015)
        this.almirahRightPivot.add(keyhole)

        // Authentic larger Museum Framed Portrait atop Steel Almirah (matches frame_001 scale)
        const portraitGroup = new THREE.Group()
        portraitGroup.position.set(0.02, almH, -0.06)
        portraitGroup.rotation.x = -0.055
        almGroup.add(portraitGroup)

        const pW = 0.60
        const pH = 0.80
        const frameMat = new THREE.MeshStandardMaterial({ color: '#452818', roughness: 0.42 })
        const goldFilletMat = new THREE.MeshStandardMaterial({ color: '#c49d56', metalness: 0.72, roughness: 0.32 })

        const frameBack = new THREE.Mesh(new RoundedBoxGeometry(pW, pH, 0.034, 2, 0.006), frameMat)
        frameBack.position.set(0, pH * 0.5, 0)
        frameBack.castShadow = true
        portraitGroup.add(frameBack)

        const goldBorder = new THREE.Mesh(new THREE.BoxGeometry(pW - 0.046, pH - 0.046, 0.014), goldFilletMat)
        goldBorder.position.set(0, pH * 0.5, 0.013)
        portraitGroup.add(goldBorder)

        const canvasArt = new THREE.Mesh(
            new THREE.PlaneGeometry(pW - 0.072, pH - 0.072),
            new THREE.MeshStandardMaterial({ map: this.textures.items.portrait, roughness: 0.5 })
        )
        canvasArt.position.set(0, pH * 0.5, 0.022)
        portraitGroup.add(canvasArt)

        const silverMat = new THREE.MeshStandardMaterial({ color: '#c9cfd6', metalness: 0.75, roughness: 0.28 })
        const silverBase = new THREE.Mesh(new RoundedBoxGeometry(0.20, 0.064, 0.084, 3, 0.006), silverMat)
        silverBase.position.set(0, 0.032, 0.095)
        silverBase.castShadow = true
        portraitGroup.add(silverBase)

        const silverLid = new THREE.Mesh(new RoundedBoxGeometry(0.206, 0.014, 0.09, 2, 0.004), silverMat)
        silverLid.position.set(0, 0.068, 0.095)
        portraitGroup.add(silverLid)

        for (const sx of [-0.055, 0, 0.055]) {
            const emblem = new THREE.Mesh(
                new THREE.CylinderGeometry(0.015, 0.015, 0.008, 16),
                new THREE.MeshStandardMaterial({ color: '#5b6068', metalness: 0.55, roughness: 0.35 })
            )
            emblem.rotation.x = Math.PI * 0.5
            emblem.position.set(sx, 0.033, 0.138)
            portraitGroup.add(emblem)
        }

        this.interaction.register(almGroup, {
            title: 'Steel Almirah & Portrait',
            hint: () => (this.almirahOpen ? 'Click to close cupboard door' : 'Click to peek inside almirah'),
            onClick: () => {
                this.almirahOpen = !this.almirahOpen
                gsap.to(this.almirahRightPivot.rotation, {
                    y: this.almirahOpen ? Math.PI * 0.46 : 0,
                    duration: 0.7,
                    ease: 'power2.out'
                })
            }
        })
    }

    createCurtainPanel(width, height, material, phaseOffset, offsetX = 0) {
        const segX = 64
        const segY = 26
        const geo = new THREE.PlaneGeometry(width, height, segX, segY)
        const pos = geo.attributes.position
        const basePos = new Float32Array(pos.array.length)

        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i)
            const y = pos.getY(i)
            const vNorm = (height * 0.5 - y) / height
            // Global continuous X phase eliminates vertical seam artifacts between abutting mint/pink panels
            const worldX = offsetX + x
            const pleat = Math.sin(worldX * 20.0 + phaseOffset)
            const z = pleat * (0.022 + vNorm * 0.018)
            // Soft weighted organic hem undulation
            const hemWave = Math.sin(worldX * 14.0 + phaseOffset) * 0.01 * vNorm
            pos.setZ(i, z)
            pos.setY(i, y + hemWave)
        }
        geo.computeVertexNormals()
        basePos.set(pos.array)

        const mesh = new THREE.Mesh(geo, material)
        // Shadow handled cleanly by wall AO map so grazing keyLight never creates triangle terminator artifacts!
        mesh.castShadow = false
        mesh.receiveShadow = false
        mesh.userData.basePos = basePos
        mesh.userData.height = height
        mesh.userData.phase = phaseOffset
        mesh.userData.offsetX = offsetX
        this.curtainMeshes.push(mesh)
        return mesh
    }

    buildCurtains() {
        const mintMat = new THREE.MeshStandardMaterial({
            map: this.textures.items.curtainMint,
            bumpMap: this.textures.items.curtainBump,
            bumpScale: 0.0035,
            roughness: 0.86,
            metalness: 0.0,
            side: THREE.DoubleSide
        })
        const pinkMat = new THREE.MeshStandardMaterial({
            map: this.textures.items.curtainPink,
            bumpMap: this.textures.items.curtainBump,
            bumpScale: 0.0035,
            roughness: 0.86,
            metalness: 0.0,
            side: THREE.DoubleSide
        })
        const rodMat = new THREE.MeshStandardMaterial({ color: '#cfd4dc', metalness: 0.86, roughness: 0.22 })
        const finialMat = new THREE.MeshStandardMaterial({ color: '#262930', metalness: 0.55, roughness: 0.35 })

        const buildWindowCurtainSet = (parentGroup, { pos, rotY, width }) => {
            const set = new THREE.Group()
            set.position.copy(pos)
            set.rotation.y = rotY
            parentGroup.add(set)

            const rodY = 0.72
            const rodZ = 0.095
            const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, width + 0.34, 16), rodMat)
            rod.rotation.z = Math.PI * 0.5
            rod.position.set(0, rodY, rodZ)
            rod.castShadow = true
            set.add(rod)

            for (const fx of [-(width * 0.5 + 0.18), width * 0.5 + 0.18]) {
                const finialBall = new THREE.Mesh(new THREE.SphereGeometry(0.025, 14, 14), finialMat)
                finialBall.position.set(fx, rodY, rodZ)
                set.add(finialBall)

                const bracket = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.095, 10), rodMat)
                bracket.rotation.x = Math.PI * 0.5
                bracket.position.set(fx * 0.88, rodY, rodZ * 0.5)
                set.add(bracket)
            }

            const panelH = 1.42
            const configs = [
                { x: -width * 0.365, w: width * 0.25, mat: mintMat, phase: 0.2 },
                { x: -width * 0.115, w: width * 0.25, mat: pinkMat, phase: 0.2 },
                { x: width * 0.32, w: width * 0.34, mat: mintMat, phase: 0.2 }
            ]
            for (const c of configs) {
                const panel = this.createCurtainPanel(c.w, panelH, c.mat, c.phase, c.x)
                panel.position.set(c.x, rodY + 0.03 - panelH * 0.5, rodZ)
                set.add(panel)

                for (let g = -2; g <= 2; g++) {
                    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.004, 8, 16), rodMat)
                    ring.rotation.y = Math.PI * 0.5
                    ring.position.set(c.x + g * (c.w * 0.20), rodY, rodZ)
                    set.add(ring)
                }
            }

            this.interaction.register(set, {
                title: 'Window Curtains',
                hint: () => (this.breezeEnabled ? 'Gentle breeze ON (Click to pause)' : 'Breeze paused (Click for breeze)'),
                onClick: () => {
                    this.breezeEnabled = !this.breezeEnabled
                }
            })
        }

        buildWindowCurtainSet(this.shell.northGroup, {
            pos: new THREE.Vector3(-0.46, 1.66, -ROOM.D * 0.5),
            rotY: 0,
            width: 1.44
        })

        buildWindowCurtainSet(this.shell.westGroup, {
            pos: new THREE.Vector3(-ROOM.W * 0.5, 1.66, 0.34),
            rotY: Math.PI * 0.5,
            width: 1.42
        })
    }

    buildWestWallElectronics() {
        const wx = -ROOM.W * 0.5 + 0.01
        const speakerGroup = new THREE.Group()
        speakerGroup.position.set(wx, 2.38, -0.92)
        this.shell.westGroup.add(speakerGroup)

        const speakerBody = new THREE.Mesh(
            new RoundedBoxGeometry(0.105, 0.21, 0.21, 3, 0.016),
            new THREE.MeshStandardMaterial({ color: '#1b1d24', roughness: 0.48, metalness: 0.16 })
        )
        speakerBody.castShadow = true
        speakerGroup.add(speakerBody)

        const trimRing = new THREE.Mesh(
            new THREE.TorusGeometry(0.068, 0.005, 10, 28),
            new THREE.MeshStandardMaterial({ color: '#505662', metalness: 0.72, roughness: 0.32 })
        )
        trimRing.rotation.y = Math.PI * 0.5
        trimRing.position.x = 0.054
        speakerGroup.add(trimRing)

        const speakerCone = new THREE.Mesh(
            new THREE.CylinderGeometry(0.066, 0.048, 0.016, 24),
            new THREE.MeshStandardMaterial({ color: '#242830', roughness: 0.58 })
        )
        speakerCone.rotation.z = Math.PI * 0.5
        speakerCone.position.x = 0.048
        speakerGroup.add(speakerCone)

        const dustCap = new THREE.Mesh(
            new THREE.SphereGeometry(0.022, 16, 12),
            new THREE.MeshStandardMaterial({ color: '#14161a', roughness: 0.38 })
        )
        dustCap.scale.x = 0.45
        dustCap.position.x = 0.053
        speakerGroup.add(dustCap)

        this.speakerLedMat = new THREE.MeshBasicMaterial({ color: '#38e2ff' })
        const led = new THREE.Mesh(new THREE.SphereGeometry(0.007, 10, 10), this.speakerLedMat)
        led.position.set(0.054, -0.078, 0.072)
        speakerGroup.add(led)

        // Bevelled chime unit with speaker louver slats
        const chimeBox = new THREE.Mesh(
            new RoundedBoxGeometry(0.052, 0.11, 0.088, 3, 0.012),
            new THREE.MeshStandardMaterial({ color: '#efede8', roughness: 0.44 })
        )
        chimeBox.position.set(wx + 0.026, 2.58, -0.52)
        chimeBox.castShadow = true
        this.shell.westGroup.add(chimeBox)

        for (let l = -1; l <= 1; l++) {
            const louver = new THREE.Mesh(
                new THREE.BoxGeometry(0.008, 0.005, 0.052),
                new THREE.MeshStandardMaterial({ color: '#9ca0a4' })
            )
            louver.position.set(wx + 0.053, 2.58 + l * 0.016, -0.52)
            this.shell.westGroup.add(louver)
        }

        // Modular wall switchboard with 3D switches, red rocker indicator & socket pin holes
        const swMat = new THREE.MeshStandardMaterial({ color: '#f3f1ec', roughness: 0.4 })
        const pinHoleMat = new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.65 })
        const redStripeMat = new THREE.MeshStandardMaterial({ color: '#d9483b', roughness: 0.42 })
        const socketPlate = new THREE.Mesh(new RoundedBoxGeometry(0.022, 0.115, 0.16, 2, 0.005), swMat)
        socketPlate.position.set(wx + 0.01, 1.48, -0.96)
        this.shell.westGroup.add(socketPlate)

        for (const sz of [-1.01, -0.985]) {
            const rocker = new THREE.Mesh(new RoundedBoxGeometry(0.012, 0.026, 0.016, 1, 0.002), swMat)
            rocker.position.set(wx + 0.02, 1.48, sz)
            rocker.rotation.z = 0.15
            this.shell.westGroup.add(rocker)

            const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.004, 0.012), redStripeMat)
            stripe.position.set(wx + 0.026, 1.491, sz)
            this.shell.westGroup.add(stripe)
        }
        // Spare 3-pin socket holes beside the USB adapter
        for (const [dy, dz] of [[0.012, 0], [-0.008, -0.012], [-0.008, 0.012]]) {
            const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.006, 8), pinHoleMat)
            hole.rotation.z = Math.PI * 0.5
            hole.position.set(wx + 0.021, 1.48 + dy, -0.895 + dz)
            this.shell.westGroup.add(hole)
        }

        const adapter = new THREE.Mesh(
            new RoundedBoxGeometry(0.048, 0.048, 0.046, 2, 0.007),
            new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.4 })
        )
        adapter.position.set(wx + 0.038, 1.48, -0.925)
        adapter.castShadow = true
        this.shell.westGroup.add(adapter)

        const wireCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(wx + 0.02, 2.275, -0.92),
            new THREE.Vector3(wx + 0.022, 1.98, -0.84),
            new THREE.Vector3(wx + 0.02, 1.64, -0.89),
            new THREE.Vector3(wx + 0.038, 1.48, -0.925)
        ])
        const wire = new THREE.Mesh(
            new THREE.TubeGeometry(wireCurve, 26, 0.0045, 6, false),
            new THREE.MeshStandardMaterial({ color: '#26282e', roughness: 0.65 })
        )
        this.shell.westGroup.add(wire)

        this.interaction.register(speakerGroup, {
            title: 'Wall Speaker',
            hint: () => (this.speakerActive ? 'Playing soft ambient tone (Click to mute)' : 'Click to pulse chime & LED'),
            onClick: () => {
                this.speakerActive = !this.speakerActive
                this.playChime()
                gsap.fromTo(speakerGroup.scale, { x: 1.12, y: 1.12, z: 1.12 }, { x: 1, y: 1, z: 1, duration: 0.4 })
            }
        })
    }

    playChime() {
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext
            if (!AudioCtx) return
            const ctx = new AudioCtx()
            const notes = this.speakerActive ? [523.25, 659.25, 783.99] : [523.25, 392.0]
            notes.forEach((freq, i) => {
                const osc = ctx.createOscillator()
                const gain = ctx.createGain()
                osc.type = 'sine'
                osc.frequency.value = freq
                gain.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.08)
                gain.gain.exponentialRampToValueAtTime(0.045, ctx.currentTime + i * 0.08 + 0.02)
                gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.08 + 0.45)
                osc.connect(gain)
                gain.connect(ctx.destination)
                osc.start(ctx.currentTime + i * 0.08)
                osc.stop(ctx.currentTime + i * 0.08 + 0.5)
            })
        } catch {
            // Audio context unavailable
        }
    }

    buildWallBulb() {
        this.bulbGroup = new THREE.Group()
        this.bulbGroup.position.set(-ROOM.W * 0.5 + 0.02, 2.48, 1.20)
        this.shell.westGroup.add(this.bulbGroup)

        const holderPlate = new THREE.Mesh(
            new THREE.CylinderGeometry(0.052, 0.058, 0.025, 24),
            new THREE.MeshStandardMaterial({ color: '#eceee9', roughness: 0.38 })
        )
        holderPlate.rotation.z = -Math.PI * 0.5
        this.bulbGroup.add(holderPlate)

        const neck = new THREE.Mesh(
            new THREE.CylinderGeometry(0.032, 0.038, 0.055, 20),
            new THREE.MeshStandardMaterial({ color: '#e6e8ea', roughness: 0.35 })
        )
        neck.rotation.z = -Math.PI * 0.5
        neck.rotation.y = 0.25
        neck.position.set(0.032, -0.01, 0)
        this.bulbGroup.add(neck)

        // Detailed porcelain batten sconce + brass collar ring + frosted milk-glass bulb (readable hardware, no blown-out circle)
        this.bulbMat = new THREE.MeshStandardMaterial({
            color: '#fff3db',
            emissive: '#ffc275',
            emissiveIntensity: 0.68,
            roughness: 0.32
        })
        const collarRing = new THREE.Mesh(
            new THREE.TorusGeometry(0.036, 0.005, 8, 20),
            new THREE.MeshStandardMaterial({ color: '#cfa963', metalness: 0.78, roughness: 0.28 })
        )
        collarRing.rotation.y = Math.PI * 0.5
        collarRing.position.set(0.052, -0.015, 0)
        this.bulbGroup.add(collarRing)

        const bulbDome = new THREE.Mesh(new THREE.SphereGeometry(0.056, 24, 18), this.bulbMat)
        bulbDome.position.set(0.072, -0.022, 0)
        this.bulbGroup.add(bulbDome)

        this.bulbLight = new THREE.PointLight('#ffca88', 1.55, 9.5, 1.35)
        this.bulbLight.position.set(0.28, -0.08, 0)
        this.bulbLight.castShadow = true
        this.bulbLight.shadow.mapSize.set(1024, 1024)
        this.bulbLight.shadow.bias = -0.0008
        this.bulbLight.shadow.radius = 3.8
        this.bulbGroup.add(this.bulbLight)

        this.interaction.register(this.bulbGroup, {
            title: 'LED Wall Bulb',
            hint: () => (this.bulbOn ? 'ON — Click to turn off room bulb' : 'OFF — Click to switch on room bulb'),
            onClick: () => {
                this.setBulbState(!this.bulbOn)
            }
        })
    }

    setBulbState(on) {
        this.bulbOn = on
        const targetIntensity = on ? (this.mood === 'day' ? 0.45 : 1.55) : 0
        const targetEmissive = on ? (this.mood === 'day' ? 0.45 : 0.68) : 0.04
        gsap.to(this.bulbLight, { intensity: targetIntensity, duration: 0.35 })
        gsap.to(this.bulbMat, { emissiveIntensity: targetEmissive, duration: 0.35 })
    }

    setMood(mood) {
        this.mood = mood
        this.setBulbState(mood !== 'cinema')
    }

    update(elapsed) {
        if (this.breezeEnabled) {
            const t = elapsed * 0.0018
            for (const mesh of this.curtainMeshes) {
                const pos = mesh.geometry.attributes.position
                const base = mesh.userData.basePos
                const h = mesh.userData.height
                const ph = mesh.userData.phase
                const ox = mesh.userData.offsetX || 0

                for (let i = 0; i < pos.count; i++) {
                    const bx = base[i * 3 + 0]
                    const by = base[i * 3 + 1]
                    const bz = base[i * 3 + 2]
                    const vNorm = Math.max(0, (h * 0.5 - by) / h)
                    const worldX = ox + bx
                    const breeze = Math.sin(t + worldX * 4.5 + by * 2.2 + ph) * 0.015 * vNorm * vNorm
                    pos.setZ(i, bz + breeze)
                }
                pos.needsUpdate = true
                mesh.geometry.computeVertexNormals()
            }
        }

        if (this.speakerLedMat) {
            const pulse = this.speakerActive ? 0.7 + 0.3 * Math.sin(elapsed * 0.008) : 0.38
            this.speakerLedMat.color.setRGB(0.22 * pulse, 0.88 * pulse, 1.0 * pulse)
        }
    }
}
