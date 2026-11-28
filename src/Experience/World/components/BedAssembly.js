import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { ROOM } from '../../RoomConstants.js'

function createDetailedPillowGeo(w, h, d, tintHex = '#ffffff', shadowTintHex = '#b5ab9c') {
    // High-craft lofted plush pillow with vertex-baked seam AO, pinched corner dog-ears & soft crease folds
    const segX = 42
    const segY = 14
    const segZ = 42
    const geo = new THREE.BoxGeometry(w, h, d, segX, segY, segZ)
    const pos = geo.attributes.position
    const colors = new Float32Array(pos.count * 3)

    const cBase = new THREE.Color(tintHex)
    const cShad = new THREE.Color(shadowTintHex)
    const cTmp = new THREE.Color()

    const halfW = w * 0.5
    const halfD = d * 0.5
    const flangeStart = 0.83

    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i)
        const y = pos.getY(i)
        const z = pos.getZ(i)
        const nx = x / halfW
        const nz = z / halfD
        const ax = Math.abs(nx)
        const az = Math.abs(nz)
        const edgeDist = Math.max(ax, az)

        // Smooth bell cushion crown tapering cleanly into a 10mm pinched stitched welt edge
        let profile
        let seamAo = 1.0
        if (edgeDist > flangeStart) {
            const t = (edgeDist - flangeStart) / (1 - flangeStart)
            profile = Math.max(0.055, 0.20 * (1 - t * 0.72))
            seamAo = 0.80 + 0.16 * Math.abs(t - 0.5) * 2.0
        } else {
            const u = edgeDist / flangeStart
            const dome = Math.pow(Math.max(0, 1 - u * u), 0.65)
            profile = 0.20 + dome * 0.96
            seamAo = 0.88 + 0.12 * dome
        }

        // Soft anatomical central resting dip & radiating corner tuck creases
        const centerDip = -Math.exp(-(nx * nx * 3.8 + nz * nz * 2.5)) * h * 0.085
        const creaseWave = Math.sin(nx * 4.5 + nz * 3.2) * Math.exp(-edgeDist * edgeDist * 2.0)
        const diagFold = creaseWave * h * 0.028
        const earFlare = Math.pow(ax * az, 2.0) * 0.018

        const pullX = 1 - az * az * 0.06 + earFlare
        const pullZ = 1 - ax * ax * 0.06 + earFlare

        const signY = y >= 0 ? 1 : -0.45
        pos.setX(i, x * pullX)
        pos.setZ(i, z * pullZ)
        pos.setY(i, y * profile + signY * (centerDip + diagFold))

        // Subtle vertex-baked crease & bottom contact AO
        const foldAo = y >= 0 ? 0.96 + 0.04 * creaseWave : 0.78
        const aoFactor = Math.max(0.70, Math.min(1.0, seamAo * foldAo))
        cTmp.copy(cShad).lerp(cBase, (aoFactor - 0.70) / 0.30)
        colors[i * 3 + 0] = cTmp.r
        colors[i * 3 + 1] = cTmp.g
        colors[i * 3 + 2] = cTmp.b
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    geo.computeVertexNormals()
    return geo
}

function createPillowPipingLoop(w, d, h) {
    const hw = w * 0.452
    const hd = d * 0.452
    const cr = 0.022
    const yOff = h * 0.015
    const pts = [
        new THREE.Vector3(-hw + cr, yOff, -hd),
        new THREE.Vector3(0, yOff, -hd * 0.945),
        new THREE.Vector3(hw - cr, yOff, -hd),
        new THREE.Vector3(hw, yOff, -hd + cr),
        new THREE.Vector3(hw * 0.945, yOff, 0),
        new THREE.Vector3(hw, yOff, hd - cr),
        new THREE.Vector3(hw - cr, yOff, hd),
        new THREE.Vector3(0, yOff, hd * 0.945),
        new THREE.Vector3(-hw + cr, yOff, hd),
        new THREE.Vector3(-hw, yOff, hd - cr),
        new THREE.Vector3(-hw * 0.945, yOff, 0),
        new THREE.Vector3(-hw, yOff, -hd + cr)
    ]
    const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.45)
    return new THREE.TubeGeometry(curve, 64, 0.0052, 8, true)
}

function createFoldedQuiltLayerGeo(len, width, thickness = 0.044, seed = 0) {
    const r = thickness * 0.5
    const halfLen = len * 0.5
    const shape = new THREE.Shape()
    shape.moveTo(-halfLen, 0)
    shape.lineTo(halfLen - r, 0)
    shape.absarc(halfLen - r, thickness, r, -Math.PI * 0.5, Math.PI * 0.5, false)
    shape.lineTo(-halfLen + r * 0.5, thickness * 2.02)
    shape.absarc(-halfLen + r * 0.5, thickness * 2.02 - r * 0.65, r * 0.65, Math.PI * 0.5, Math.PI * 1.5, false)
    shape.lineTo(halfLen - r * 1.15, thickness * 1.06)
    shape.lineTo(halfLen - r * 1.15, thickness * 0.92)
    shape.lineTo(-halfLen, thickness * 0.92)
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
    const colors = new Float32Array(pos.count * 3)
    const cTop = new THREE.Color('#ffffff')
    const cCrease = new THREE.Color('#cfc4ba')
    const cTmp = new THREE.Color()

    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i)
        const y = pos.getY(i)
        const z = pos.getZ(i)
        const sag = Math.cos((z / (width * 0.55)) * 1.1) * 0.008
        const wrinkle = Math.sin(x * 15 + seed) * Math.cos(z * 11 + seed * 1.7) * 0.009
        const cornerLift = Math.max(0, (x / (halfLen + 0.01)) * (z / (width * 0.5))) * 0.014
        pos.setY(i, y + wrinkle + sag + cornerLift)

        // Subtle vertex-baked AO inside inner fold crease & underside
        const tY = THREE.MathUtils.clamp((y + thickness) / (thickness * 2.2), 0, 1)
        const innerFold = x > 0 && Math.abs(y) < thickness * 0.25 ? 0.72 : 1.0
        cTmp.copy(cCrease).lerp(cTop, Math.min(1, tY * 0.85 + 0.15) * innerFold)
        colors[i * 3 + 0] = cTmp.r
        colors[i * 3 + 1] = cTmp.g
        colors[i * 3 + 2] = cTmp.b
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    geo.computeVertexNormals()
    return geo
}

function createDrapedSheetSkirtGeo(len, width, dropH) {
    // Contoured fitted valance wrapping seamlessly inside mattress curve without a rigid box ledge (frame_020)
    const geo = new THREE.BoxGeometry(len, dropH, width, 32, 10, 30)
    const pos = geo.attributes.position
    const halfL = len * 0.5
    const halfW = width * 0.5
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i)
        const y = pos.getY(i)
        const z = pos.getZ(i)
        const vNorm = (dropH * 0.5 - y) / dropH
        // Top rim tucks smoothly inward under mattress bevel curve; middle wraps gently outward
        const topTuck = vNorm < 0.28 ? -0.026 * (1 - vNorm / 0.28) : 0
        const pleat = Math.sin(x * 16 + z * 6) * 0.004 * vNorm
        const flare = vNorm * 0.0045
        const cornerProx = Math.max(0, (x / halfL) * (z / halfW))
        const smoothDrop = cornerProx > 0.78 ? Math.sin(((cornerProx - 0.78) / 0.22) * Math.PI * 0.5) * 0.020 * vNorm : 0
        pos.setX(i, x + Math.sign(x) * (topTuck + flare + pleat))
        pos.setZ(i, z + Math.sign(z) * (topTuck + flare + pleat))
        pos.setY(i, y - smoothDrop)
    }
    geo.computeVertexNormals()
    return geo
}

export default class BedAssembly {
    constructor(shell, textures, interaction) {
        this.shell = shell
        this.textures = textures
        this.interaction = interaction

        this.group = new THREE.Group()
        // Authentic Indian Double Diwan proportions filling NW quadrant with 18cm North gap (frame_020, frame_028)
        this.bedW = 1.84
        this.bedL = 2.04
        const bedCenterX = -ROOM.W * 0.5 + this.bedL * 0.5 + 0.02
        const bedCenterZ = -ROOM.D * 0.5 + 0.18 + this.bedW * 0.5
        this.group.position.set(bedCenterX, 0, bedCenterZ)
        this.shell.floorItemsGroup.add(this.group)

        this.build()
    }

    build() {
        const { bedW, bedL } = this

        const darkWoodMat = new THREE.MeshStandardMaterial({
            map: this.textures.items.darkWoodColor,
            bumpMap: this.textures.items.darkWoodBump,
            bumpScale: 0.004,
            roughness: 0.44,
            metalness: 0.04
        })
        const drawerFaceMat = new THREE.MeshStandardMaterial({
            color: '#7a452e',
            map: this.textures.items.darkWoodColor,
            bumpMap: this.textures.items.darkWoodBump,
            bumpScale: 0.004,
            roughness: 0.40,
            metalness: 0.05
        })
        const moldingMat = new THREE.MeshStandardMaterial({ color: '#452215', roughness: 0.48 })
        const brassMat = new THREE.MeshStandardMaterial({ color: '#e6bc66', metalness: 0.72, roughness: 0.26 })

        // Baked soft floor contact shadow directly under bed footprint
        const floorShadow = new THREE.Mesh(
            new THREE.PlaneGeometry(bedL + 0.22, bedW + 0.22),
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
        floorShadow.position.set(0.02, 0.002, 0)
        this.group.add(floorShadow)

        // Storage diwan box plinth + visible raised drawer fronts & gleaming brass bar pulls
        const base = new THREE.Mesh(
            new RoundedBoxGeometry(bedL - 0.11, 0.27, bedW - 0.08, 3, 0.015),
            darkWoodMat
        )
        base.position.set(0.02, 0.195, 0)
        base.castShadow = true
        base.receiveShadow = true
        this.group.add(base)

        for (const gz of [-bedW * 0.25, 0, bedW * 0.25]) {
            const groove = new THREE.Mesh(new THREE.BoxGeometry(bedL - 0.095, 0.24, 0.008), moldingMat)
            groove.position.set(0.02, 0.195, gz)
            this.group.add(groove)
        }
        // Distinct raised storage drawer panels & brass bar pulls on visible South & East faces
        for (const dx of [-0.42, 0.46]) {
            const drawerPanel = new THREE.Mesh(
                new RoundedBoxGeometry(0.74, 0.175, 0.018, 2, 0.004),
                drawerFaceMat
            )
            drawerPanel.position.set(dx, 0.155, bedW * 0.5 - 0.036)
            const pullBackplate = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.024, 0.008, 2, 0.002), moldingMat)
            pullBackplate.position.set(dx, 0.195, bedW * 0.5 - 0.025)
            const pull = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.016, 0.018, 2, 0.004), brassMat)
            pull.position.set(dx, 0.195, bedW * 0.5 - 0.016)
            this.group.add(drawerPanel, pullBackplate, pull)
        }

        const sideRailGeo = new RoundedBoxGeometry(bedL - 0.08, 0.11, 0.032, 3, 0.008)
        for (const rz of [-bedW * 0.5 + 0.024, bedW * 0.5 - 0.024]) {
            const rail = new THREE.Mesh(sideRailGeo, darkWoodMat)
            rail.position.set(0.02, 0.255, rz)
            rail.castShadow = true
            this.group.add(rail)
        }
        const footRail = new THREE.Mesh(
            new RoundedBoxGeometry(0.036, 0.11, bedW - 0.02, 3, 0.008),
            darkWoodMat
        )
        footRail.position.set(bedL * 0.5 - 0.026, 0.255, 0)
        footRail.castShadow = true
        this.group.add(footRail)

        // 4 turned wood feet with brass ferrule tips
        const legGeo = new THREE.CylinderGeometry(0.038, 0.028, 0.06, 12)
        const ferruleGeo = new THREE.CylinderGeometry(0.029, 0.027, 0.014, 12)
        for (const fx of [-bedL * 0.43, bedL * 0.44]) {
            for (const fz of [-bedW * 0.44, bedW * 0.44]) {
                const foot = new THREE.Mesh(legGeo, darkWoodMat)
                foot.position.set(fx, 0.03, fz)
                const ferrule = new THREE.Mesh(ferruleGeo, brassMat)
                ferrule.position.set(fx, 0.007, fz)
                this.group.add(foot, ferrule)
            }
        }

        // Architectural 3-panel carved Mahogany Headboard + inner bolection beading + chamfered cap
        const hbX = -bedL * 0.5 + 0.044
        const hb = new THREE.Mesh(
            new RoundedBoxGeometry(0.09, 0.96, bedW + 0.05, 3, 0.014),
            darkWoodMat
        )
        hb.position.set(hbX, 0.48, 0)
        hb.castShadow = true
        hb.receiveShadow = true
        this.group.add(hb)

        const panelSpacing = bedW * 0.305
        const panelW = bedW * 0.255
        for (let p = -1; p <= 1; p++) {
            const border = new THREE.Mesh(
                new RoundedBoxGeometry(0.018, 0.38, panelW + 0.045, 2, 0.004),
                moldingMat
            )
            border.position.set(hbX + 0.045, 0.72, p * panelSpacing)

            const insetPanel = new THREE.Mesh(
                new RoundedBoxGeometry(0.022, 0.32, panelW - 0.01, 2, 0.005),
                darkWoodMat
            )
            insetPanel.position.set(hbX + 0.049, 0.72, p * panelSpacing)

            const innerBead = new THREE.Mesh(
                new RoundedBoxGeometry(0.016, 0.24, panelW - 0.08, 2, 0.004),
                moldingMat
            )
            innerBead.position.set(hbX + 0.054, 0.72, p * panelSpacing)
            this.group.add(border, insetPanel, innerBead)
        }

        const hbReveal = new THREE.Mesh(
            new THREE.BoxGeometry(0.11, 0.012, bedW + 0.055),
            moldingMat
        )
        hbReveal.position.set(hbX + 0.01, 0.955, 0)
        this.group.add(hbReveal)

        const hbCap = new THREE.Mesh(
            new RoundedBoxGeometry(0.142, 0.036, bedW + 0.088, 3, 0.008),
            darkWoodMat
        )
        hbCap.position.set(hbX + 0.014, 0.978, 0)
        hbCap.castShadow = true
        hbCap.receiveShadow = true
        this.group.add(hbCap)

        // Anchor helper on NW corner of headboard ledge for ClothesIron component
        this.ironAnchor = new THREE.Group()
        this.ironAnchor.position.set(hbX + 0.016, 0.996, -bedW * 0.38)
        this.group.add(this.ironAnchor)

        // Quilted mattress core + piped seam + smooth draped fitted cotton bedsheet
        const sheetMat = new THREE.MeshStandardMaterial({
            map: this.textures.items.bedsheetColor,
            bumpMap: this.textures.items.bedsheetBump,
            bumpScale: 0.0055,
            roughness: 0.88,
            metalness: 0.0
        })
        const pipingMat = new THREE.MeshStandardMaterial({ color: '#cfc7b8', roughness: 0.82 })

        const mattress = new THREE.Mesh(
            new RoundedBoxGeometry(bedL - 0.10, 0.175, bedW - 0.03, 7, 0.062),
            sheetMat
        )
        mattress.position.set(0.03, 0.452, 0)
        mattress.castShadow = true
        mattress.receiveShadow = true
        this.group.add(mattress)

        const skirtSide = new THREE.Mesh(
            createDrapedSheetSkirtGeo(bedL - 0.090, bedW - 0.020, 0.160),
            sheetMat
        )
        skirtSide.position.set(0.030, 0.398, 0)
        skirtSide.castShadow = true
        skirtSide.receiveShadow = true
        this.group.add(skirtSide)

        const seamUpper = new THREE.Mesh(
            new RoundedBoxGeometry(bedL - 0.095, 0.012, bedW - 0.022, 3, 0.005),
            pipingMat
        )
        seamUpper.position.set(0.03, 0.506, 0)
        this.group.add(seamUpper)

        // Plump, proud zero-blob Oxford pillows leaning naturally on top of the mattress
        const buildPillow = ({ w, h, d, bodyMat, pipingColor, tintHex, shadowHex, pos, rot, hasEnvelopeCuff = false }) => {
            const pGroup = new THREE.Group()
            pGroup.position.copy(pos)
            pGroup.rotation.set(rot[0], rot[1], rot[2])
            this.group.add(pGroup)

            const matWithVertexAo = bodyMat.clone()
            matWithVertexAo.vertexColors = true

            const body = new THREE.Mesh(createDetailedPillowGeo(w, h, d, tintHex, shadowHex), matWithVertexAo)
            body.castShadow = true
            body.receiveShadow = true
            pGroup.add(body)

            const piping = new THREE.Mesh(
                createPillowPipingLoop(w, d, h),
                new THREE.MeshStandardMaterial({ color: pipingColor, roughness: 0.78 })
            )
            pGroup.add(piping)

            if (hasEnvelopeCuff) {
                const cuff = new THREE.Mesh(
                    new RoundedBoxGeometry(w * 0.14, h * 0.22, d * 0.80, 3, 0.012),
                    new THREE.MeshStandardMaterial({ color: '#ddd6c8', roughness: 0.86 })
                )
                cuff.position.set(w * 0.26, h * 0.28, 0)
                cuff.rotation.z = -0.14
                pGroup.add(cuff)
            }
        }

        const yellowMat = new THREE.MeshStandardMaterial({
            map: this.textures.items.mustardPillowColor,
            bumpMap: this.textures.items.mustardPillowBump,
            bumpScale: 0.0045,
            roughness: 0.84
        })
        const ivoryMat = new THREE.MeshStandardMaterial({
            map: this.textures.items.ivoryPillowColor,
            bumpMap: this.textures.items.bedsheetBump,
            bumpScale: 0.0035,
            roughness: 0.85
        })

        // Plump Mustard Woven Pillow sitting proudly & tilted against NW headboard
        buildPillow({
            w: 0.42, h: 0.215, d: 0.58,
            bodyMat: yellowMat,
            pipingColor: '#f5d98e',
            tintHex: '#ffffff',
            shadowHex: '#b89448',
            pos: new THREE.Vector3(-bedL * 0.35, 0.644, -0.44),
            rot: [0.05, 0.16, 0.36]
        })

        // Plump Ivory Sleeping Pillow with envelope cuff sitting proudly beside mustard pillow
        buildPillow({
            w: 0.41, h: 0.205, d: 0.58,
            bodyMat: ivoryMat,
            pipingColor: '#9fb3b5',
            tintHex: '#ffffff',
            shadowHex: '#bdb5a8',
            pos: new THREE.Vector3(-bedL * 0.35, 0.622, 0.26),
            rot: [-0.05, -0.12, 0.25],
            hasEnvelopeCuff: true
        })

        // Back-tucked bolster pillow adding authentic layered bed composition
        buildPillow({
            w: 0.34, h: 0.17, d: 0.50,
            bodyMat: ivoryMat,
            pipingColor: '#b7aea0',
            tintHex: '#ffffff',
            shadowHex: '#b5ada0',
            pos: new THREE.Vector3(-bedL * 0.39, 0.675, -0.09),
            rot: [0.02, 0.04, 0.42]
        })

        // Multi-layer sculpted folded floral quilt matching frame_020 / frame_021
        const quiltMat = new THREE.MeshStandardMaterial({
            map: this.textures.items.quiltColor,
            bumpMap: this.textures.items.quiltBump,
            bumpScale: 0.006,
            vertexColors: true,
            roughness: 0.88,
            metalness: 0.0
        })
        const bindingMat = new THREE.MeshStandardMaterial({ color: '#9c5a5d', roughness: 0.85 })

        const quiltGroup = new THREE.Group()
        quiltGroup.position.set(-bedL * 0.14, 0.550, 0.05)
        this.group.add(quiltGroup)

        const qLayer1 = new THREE.Mesh(createFoldedQuiltLayerGeo(0.62, 0.66, 0.054, 0.5), quiltMat)
        qLayer1.position.set(0, 0.052, 0)
        qLayer1.rotation.set(0.02, 0.25, 0.03)
        qLayer1.castShadow = true
        qLayer1.receiveShadow = true
        quiltGroup.add(qLayer1)

        const qTrim = new THREE.Mesh(
            new RoundedBoxGeometry(0.016, 0.020, 0.65, 2, 0.005),
            bindingMat
        )
        qTrim.position.set(-0.27, 0.072, 0.05)
        qTrim.rotation.y = 0.25
        quiltGroup.add(qTrim)

        const qLayer2 = new THREE.Mesh(createFoldedQuiltLayerGeo(0.48, 0.50, 0.046, 2.2), quiltMat)
        qLayer2.position.set(-0.04, 0.132, 0.06)
        qLayer2.rotation.set(-0.04, -0.38, 0.05)
        qLayer2.castShadow = true
        qLayer2.receiveShadow = true
        quiltGroup.add(qLayer2)

        const qCornerFlap = new THREE.Mesh(createFoldedQuiltLayerGeo(0.32, 0.34, 0.034, 4.1), quiltMat)
        qCornerFlap.position.set(0.08, 0.178, -0.05)
        qCornerFlap.rotation.set(0.05, 0.68, -0.06)
        qCornerFlap.castShadow = true
        quiltGroup.add(qCornerFlap)
    }
}
