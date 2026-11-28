import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { ROOM } from '../RoomConstants.js'

export default class RoomShell {
    constructor(scene, textures, renderer) {
        this.scene = scene
        this.textures = textures
        this.renderer = renderer

        this.autoCutaway = true
        this.forceShowCeiling = false

        this.root = new THREE.Group()
        this.scene.add(this.root)

        this.northGroup = new THREE.Group()
        this.southGroup = new THREE.Group()
        this.westGroup = new THREE.Group()
        this.eastGroup = new THREE.Group()
        this.ceilingGroup = new THREE.Group()
        this.floorGroup = new THREE.Group()
        this.floorItemsGroup = new THREE.Group()

        this.root.add(
            this.floorGroup,
            this.floorItemsGroup,
            this.northGroup,
            this.southGroup,
            this.westGroup,
            this.eastGroup,
            this.ceilingGroup
        )

        this.windowBackdrops = []
        this.buildMaterials()
        this.buildFloorPlinth()
        this.buildWalls()
        this.buildCorridor()
    }

    buildMaterials() {
        this.makeWallMat = (aoTex) =>
            new THREE.MeshStandardMaterial({
                color: '#f0ebe2',
                map: this.textures.items.wallColor,
                bumpMap: this.textures.items.wallBump,
                bumpScale: 0.003,
                aoMap: aoTex,
                aoMapIntensity: 0.78,
                roughness: 0.9,
                metalness: 0.01
            })

        this.cutEdgeMat = new THREE.MeshStandardMaterial({
            color: '#3c4358',
            roughness: 0.60,
            metalness: 0.10
        })

        this.plinthMat = new THREE.MeshStandardMaterial({
            color: '#2c3244',
            roughness: 0.56,
            metalness: 0.12
        })

        this.darkWoodMat = new THREE.MeshStandardMaterial({
            map: this.textures.items.darkWoodColor,
            bumpMap: this.textures.items.darkWoodBump,
            bumpScale: 0.004,
            roughness: 0.46,
            metalness: 0.04
        })

        this.grilleMat = new THREE.MeshStandardMaterial({
            color: '#1f222a',
            roughness: 0.45,
            metalness: 0.55
        })

        this.brassMat = new THREE.MeshStandardMaterial({
            color: '#cfa963',
            roughness: 0.28,
            metalness: 0.85
        })

        this.skirtingMat = new THREE.MeshStandardMaterial({
            color: '#5a4e42',
            roughness: 0.55,
            metalness: 0.04
        })
    }

    buildFloorPlinth() {
        const { W, D, WALL_T, SLAB_T } = ROOM

        const floorGeo = new THREE.BoxGeometry(W, 0.04, D)
        const uv = floorGeo.attributes.uv
        floorGeo.setAttribute('uv1', uv.clone())

        // Satin-glazed ceramic tile finish (prevents blinding glare puddles while keeping soft indoor sheen)
        const floorMat = new THREE.MeshStandardMaterial({
            map: this.textures.items.floorColor,
            roughnessMap: this.textures.items.floorRoughness,
            bumpMap: this.textures.items.floorBump,
            bumpScale: 0.005,
            aoMap: this.textures.items.floorAo,
            aoMapIntensity: 0.88,
            roughness: 0.78,
            metalness: 0.02
        })

        const floorMesh = new THREE.Mesh(floorGeo, floorMat)
        floorMesh.position.set(0, -0.02, 0)
        floorMesh.receiveShadow = true
        this.floorGroup.add(floorMesh)

        const plinthW = W + WALL_T * 2
        const plinthD = D + WALL_T * 2
        const plinthGeo = new RoundedBoxGeometry(plinthW, SLAB_T, plinthD, 2, 0.014)
        const plinthMesh = new THREE.Mesh(plinthGeo, this.plinthMat)
        plinthMesh.position.set(0, -SLAB_T * 0.5 - 0.04, 0)
        plinthMesh.receiveShadow = true
        this.floorGroup.add(plinthMesh)

        const lipGeo = new THREE.BoxGeometry(plinthW - 0.16, 0.065, plinthD - 0.16)
        const lipMesh = new THREE.Mesh(
            lipGeo,
            new THREE.MeshStandardMaterial({ color: '#0f1119', roughness: 0.85 })
        )
        lipMesh.position.set(0, -SLAB_T - 0.065, 0)
        this.floorGroup.add(lipMesh)
    }

    createExtrudedWall(width, height, depth, aoTex, holes = []) {
        const shape = new THREE.Shape()
        shape.moveTo(-width * 0.5, 0)
        shape.lineTo(width * 0.5, 0)
        shape.lineTo(width * 0.5, height)
        shape.lineTo(-width * 0.5, height)
        shape.closePath()

        for (const h of holes) {
            const holePath = new THREE.Path()
            holePath.moveTo(h.x - h.w * 0.5, h.y - h.h * 0.5)
            holePath.lineTo(h.x + h.w * 0.5, h.y - h.h * 0.5)
            holePath.lineTo(h.x + h.w * 0.5, h.y + h.h * 0.5)
            holePath.lineTo(h.x - h.w * 0.5, h.y + h.h * 0.5)
            holePath.closePath()
            shape.holes.push(holePath)
        }

        const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
        const pos = geo.attributes.position
        const uv = geo.attributes.uv
        const uv1Arr = new Float32Array(pos.count * 2)

        for (let i = 0; i < pos.count; i++) {
            const vx = pos.getX(i)
            const vy = pos.getY(i)
            const uNorm = (vx + width * 0.5) / width
            const vNorm = vy / height
            uv.setXY(i, uNorm, vNorm)
            uv1Arr[i * 2 + 0] = uNorm
            uv1Arr[i * 2 + 1] = vNorm
        }
        uv.needsUpdate = true
        geo.setAttribute('uv1', new THREE.BufferAttribute(uv1Arr, 2))

        const mesh = new THREE.Mesh(geo, [this.makeWallMat(aoTex), this.cutEdgeMat])
        mesh.castShadow = false
        mesh.receiveShadow = true
        return mesh
    }

    buildWindowAssembly(parentGroup, { width, height, position, rotationY }) {
        const winGroup = new THREE.Group()
        winGroup.position.copy(position)
        winGroup.rotation.y = rotationY
        parentGroup.add(winGroup)

        const frameT = 0.055
        const frameD = ROOM.WALL_T - 0.01

        // Outer mahogany window frame & projecting bevelled interior sill
        const topBar = new THREE.Mesh(new THREE.BoxGeometry(width + 0.02, frameT, frameD), this.darkWoodMat)
        topBar.position.set(0, height * 0.5 - frameT * 0.5, 0)
        const botBar = new THREE.Mesh(new RoundedBoxGeometry(width + 0.04, frameT, frameD + 0.016, 2, 0.005), this.darkWoodMat)
        botBar.position.set(0, -height * 0.5 + frameT * 0.5, 0.004)
        const leftBar = new THREE.Mesh(new THREE.BoxGeometry(frameT, height, frameD), this.darkWoodMat)
        leftBar.position.set(-width * 0.5 + frameT * 0.5, 0, 0)
        const rightBar = new THREE.Mesh(new THREE.BoxGeometry(frameT, height, frameD), this.darkWoodMat)
        rightBar.position.set(width * 0.5 - frameT * 0.5, 0, 0)

        const centerMullion = new THREE.Mesh(new THREE.BoxGeometry(0.044, height - frameT * 2, frameD * 0.6), this.darkWoodMat)
        const sashH = height - frameT * 2
        const sashW = (width - frameT * 2 - 0.044) * 0.5
        for (const sx of [-sashW * 0.5 - 0.022, sashW * 0.5 + 0.022]) {
            const topSash = new THREE.Mesh(new THREE.BoxGeometry(sashW, 0.028, 0.034), this.darkWoodMat)
            topSash.position.set(sx, sashH * 0.5 - 0.014, 0.012)
            const botSash = new THREE.Mesh(new THREE.BoxGeometry(sashW, 0.028, 0.034), this.darkWoodMat)
            botSash.position.set(sx, -sashH * 0.5 + 0.014, 0.012)
            winGroup.add(topSash, botSash)
        }

        const latch = new THREE.Mesh(new RoundedBoxGeometry(0.014, 0.055, 0.022, 2, 0.003), this.brassMat)
        latch.position.set(0, -0.05, 0.032)
        winGroup.add(latch)

        for (const bar of [topBar, botBar, leftBar, rightBar, centerMullion]) {
            bar.castShadow = true
            bar.receiveShadow = true
            winGroup.add(bar)
        }

        // Traditional wrought-iron security grille bars with forged horizontal-vertical collar joints
        const collarGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.018, 8)
        for (let r = -2; r <= 2; r++) {
            const vBar = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, height - frameT * 2, 8), this.grilleMat)
            vBar.position.set(r * 0.21, 0, -0.016)
            winGroup.add(vBar)
            for (let h = -1; h <= 1; h++) {
                const collar = new THREE.Mesh(collarGeo, this.grilleMat)
                collar.position.set(r * 0.21, h * 0.30, -0.016)
                winGroup.add(collar)
            }
        }
        for (let h = -1; h <= 1; h++) {
            const hBar = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, width - frameT * 2, 8), this.grilleMat)
            hBar.rotation.z = Math.PI * 0.5
            hBar.position.set(0, h * 0.30, -0.016)
            winGroup.add(hBar)
        }

        // Opaque dark reflective night/day window glass (subtle realistic glass without glowing blue neon!)
        const skyMat = new THREE.MeshStandardMaterial({
            color: '#070a14',
            roughness: 0.12,
            metalness: 0.32,
            emissive: '#060a16',
            emissiveIntensity: 0.08
        })
        const skyPlate = new THREE.Mesh(
            new THREE.PlaneGeometry(width - frameT * 1.4, height - frameT * 1.4),
            skyMat
        )
        skyPlate.position.z = -0.038
        winGroup.add(skyPlate)
        this.windowBackdrops.push(skyMat)
    }

    buildWalls() {
        const { W, D, H, WALL_T } = ROOM

        const northHole = { x: -0.46, y: 1.62, w: 1.32, h: 1.12 }
        const northWall = this.createExtrudedWall(W + WALL_T * 2, H, WALL_T, this.textures.items.aoNorth, [northHole])
        northWall.position.set(0, 0, -D * 0.5 - WALL_T)
        this.northGroup.add(northWall)

        this.buildWindowAssembly(this.northGroup, {
            width: northHole.w,
            height: northHole.h,
            position: new THREE.Vector3(northHole.x, northHole.y, -D * 0.5 - WALL_T * 0.5),
            rotationY: 0
        })

        const skirtN = new THREE.Mesh(new RoundedBoxGeometry(W, 0.082, 0.018, 2, 0.004), this.skirtingMat)
        skirtN.position.set(0, 0.041, -D * 0.5 + 0.008)
        skirtN.receiveShadow = true
        this.northGroup.add(skirtN)

        const doorHole = { x: 1.06, y: 1.04, w: 0.88, h: 2.08 }
        const southWall = this.createExtrudedWall(W + WALL_T * 2, H, WALL_T, this.textures.items.aoSouth, [doorHole])
        southWall.position.set(0, 0, D * 0.5)
        this.southGroup.add(southWall)

        const skirtSL = new THREE.Mesh(new RoundedBoxGeometry(2.37, 0.082, 0.018, 2, 0.004), this.skirtingMat)
        skirtSL.position.set(-0.565, 0.041, D * 0.5 - 0.008)
        const skirtSR = new THREE.Mesh(new RoundedBoxGeometry(0.25, 0.082, 0.018, 2, 0.004), this.skirtingMat)
        skirtSR.position.set(1.625, 0.041, D * 0.5 - 0.008)
        this.southGroup.add(skirtSL, skirtSR)

        const westHole = { x: -0.20, y: 1.62, w: 1.32, h: 1.12 }
        const westWall = this.createExtrudedWall(D, H, WALL_T, this.textures.items.aoWest, [westHole])
        westWall.rotation.y = Math.PI * 0.5
        westWall.position.set(-W * 0.5 - WALL_T, 0, 0)
        this.westGroup.add(westWall)

        this.buildWindowAssembly(this.westGroup, {
            width: westHole.w,
            height: westHole.h,
            position: new THREE.Vector3(-W * 0.5 - WALL_T * 0.5, westHole.y, 0.20),
            rotationY: Math.PI * 0.5
        })

        const skirtW = new THREE.Mesh(new RoundedBoxGeometry(0.018, 0.082, D, 2, 0.004), this.skirtingMat)
        skirtW.position.set(-W * 0.5 + 0.008, 0.041, 0)
        skirtW.receiveShadow = true
        this.westGroup.add(skirtW)

        const eastWall = this.createExtrudedWall(D, H, WALL_T, this.textures.items.aoEast, [])
        eastWall.rotation.y = Math.PI * 0.5
        eastWall.position.set(W * 0.5, 0, 0)
        this.eastGroup.add(eastWall)

        const skirtE = new THREE.Mesh(new RoundedBoxGeometry(0.018, 0.082, D, 2, 0.004), this.skirtingMat)
        skirtE.position.set(W * 0.5 - 0.008, 0.041, 0)
        skirtE.receiveShadow = true
        this.eastGroup.add(skirtE)
    }

    buildCorridor() {
        const { D, WALL_T } = ROOM
        const corrGroup = new THREE.Group()
        corrGroup.position.set(1.06, 0, D * 0.5 + WALL_T)
        this.southGroup.add(corrGroup)

        const corrW = 1.04
        const corrH = 2.22
        const corrLen = 0.60

        const corrFloor = new THREE.Mesh(
            new THREE.BoxGeometry(corrW + 0.14, 0.04, corrLen),
            new THREE.MeshStandardMaterial({ color: '#9e978b', roughness: 0.74 })
        )
        corrFloor.position.set(0, -0.02, corrLen * 0.5)
        corrFloor.receiveShadow = true
        corrGroup.add(corrFloor)

        const threshold = new THREE.Mesh(
            new RoundedBoxGeometry(0.90, 0.044, WALL_T + 0.024, 2, 0.005),
            new THREE.MeshStandardMaterial({ color: '#7d766b', roughness: 0.72 })
        )
        threshold.position.set(0, -0.019, -WALL_T * 0.5)
        threshold.receiveShadow = true
        corrGroup.add(threshold)

        const corrPlinth = new THREE.Mesh(
            new RoundedBoxGeometry(corrW + 0.20, ROOM.SLAB_T, corrLen + 0.06, 2, 0.012),
            this.plinthMat
        )
        corrPlinth.position.set(0, -ROOM.SLAB_T * 0.5 - 0.04, corrLen * 0.5 + 0.03)
        corrGroup.add(corrPlinth)

        const corrTileMat = new THREE.MeshStandardMaterial({
            map: this.textures.items.corridorTile,
            roughness: 0.6
        })
        const leftWall = new THREE.Mesh(
            new THREE.BoxGeometry(0.08, corrH, corrLen),
            [this.cutEdgeMat, corrTileMat, this.cutEdgeMat, this.cutEdgeMat, this.cutEdgeMat, this.cutEdgeMat]
        )
        leftWall.position.set(corrW * 0.5 + 0.04, corrH * 0.5, corrLen * 0.5)
        corrGroup.add(leftWall)

        const rightWall = new THREE.Mesh(
            new THREE.BoxGeometry(0.08, corrH, corrLen),
            [this.makeWallMat(null), this.cutEdgeMat, this.cutEdgeMat, this.cutEdgeMat, this.cutEdgeMat, this.cutEdgeMat]
        )
        rightWall.position.set(-corrW * 0.5 - 0.04, corrH * 0.5, corrLen * 0.5)
        corrGroup.add(rightWall)

        const corrCeil = new THREE.Mesh(
            new THREE.BoxGeometry(corrW + 0.16, 0.08, corrLen),
            this.cutEdgeMat
        )
        corrCeil.position.set(0, corrH - 0.04, corrLen * 0.5)
        corrGroup.add(corrCeil)

        const archShape = new THREE.Shape()
        const aw = corrW + 0.16
        archShape.moveTo(-aw * 0.5, 0)
        archShape.lineTo(aw * 0.5, 0)
        archShape.lineTo(aw * 0.5, corrH)
        archShape.lineTo(-aw * 0.5, corrH)
        archShape.closePath()

        const archHole = new THREE.Path()
        archHole.moveTo(-0.34, 0)
        archHole.lineTo(-0.34, 1.56)
        archHole.absarc(0, 1.56, 0.34, Math.PI, 0, true)
        archHole.lineTo(0.34, 0)
        archHole.closePath()
        archShape.holes.push(archHole)

        const archWall = new THREE.Mesh(
            new THREE.ExtrudeGeometry(archShape, { depth: 0.08, bevelEnabled: false }),
            [
                new THREE.MeshStandardMaterial({
                    map: this.textures.items.corridorTile,
                    color: '#e8e4dc',
                    roughness: 0.62
                }),
                this.cutEdgeMat
            ]
        )
        archWall.position.set(0, 0, corrLen - 0.08)
        corrGroup.add(archWall)

        // Bright patterned ceramic tiled corridor wall seen through the arched opening (frame_033)
        const backAlcoveMat = new THREE.MeshStandardMaterial({
            map: this.textures.items.corridorTile,
            color: '#ebe6dc',
            emissive: '#38342d',
            emissiveIntensity: 0.22,
            roughness: 0.65
        })
        const backAlcove = new THREE.Mesh(
            new THREE.BoxGeometry(corrW + 0.16, corrH, 0.06),
            [
                this.cutEdgeMat,
                this.cutEdgeMat,
                this.cutEdgeMat,
                this.cutEdgeMat,
                this.cutEdgeMat,
                backAlcoveMat
            ]
        )
        backAlcove.position.set(0, corrH * 0.5, corrLen + 0.03)
        corrGroup.add(backAlcove)

        // Warm hallway illumination showcasing the corridor archway & ceramic pattern
        this.hallwayLight = new THREE.PointLight('#ffe0ad', 0.85, 3.2, 1.5)
        this.hallwayLight.position.set(0, 1.85, corrLen * 0.48)
        corrGroup.add(this.hallwayLight)
    }

    setMood(mood) {
        for (const mat of this.windowBackdrops) {
            if (mood === 'day') {
                mat.color.set('#a8d8f8')
                mat.emissive.set('#6caee0')
                mat.emissiveIntensity = 0.42
            } else if (mood === 'cinema') {
                mat.color.set('#050811')
                mat.emissive.set('#050812')
                mat.emissiveIntensity = 0.05
            } else {
                mat.color.set('#080c18')
                mat.emissive.set('#070b18')
                mat.emissiveIntensity = 0.08
            }
        }
        if (this.hallwayLight) {
            this.hallwayLight.intensity = mood === 'cinema' ? 0.14 : mood === 'day' ? 0.48 : 0.36
        }
    }

    updateCutaway(cameraPos) {
        if (!this.autoCutaway) {
            this.northGroup.visible = true
            this.southGroup.visible = true
            this.westGroup.visible = true
            this.eastGroup.visible = true
            this.ceilingGroup.visible = this.forceShowCeiling
            return
        }

        const { W, D, H } = ROOM
        this.northGroup.visible = cameraPos.z > -D * 0.5 + 0.15
        this.southGroup.visible = cameraPos.z < D * 0.5 - 0.15
        this.westGroup.visible = cameraPos.x > -W * 0.5 + 0.15
        this.eastGroup.visible = cameraPos.x < W * 0.5 - 0.15
        this.ceilingGroup.visible = this.forceShowCeiling || cameraPos.y < H - 0.15
    }
}
