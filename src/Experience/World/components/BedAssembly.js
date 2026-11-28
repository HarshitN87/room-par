import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { ROOM } from '../../RoomConstants.js'
import { mergeStaticMeshes } from '../../Utils/BuildHelpers.js'

/**
 * Tailored zero-blob Oxford flanged pillow geometry:
 * Sharp flat stitched outer border rim (flange), pinched inner gusset valley
 * where the contrast piping sits, broad squircle lofted cushion face (not an oval sphere!),
 * diagonal corner tuck pleats, and vertex-baked seam AO.
 */
function createTailoredOxfordPillowGeo(w, h, d, tintHex = '#ffffff', shadowTintHex = '#aca293') {
    const segX = 28
    const segY = 10
    const segZ = 28
    const geo = new THREE.BoxGeometry(w, h, d, segX, segY, segZ)
    const pos = geo.attributes.position
    const colors = new Float32Array(pos.count * 3)

    const cBase = new THREE.Color(tintHex)
    const cShad = new THREE.Color(shadowTintHex)
    const cTmp = new THREE.Color()

    const halfW = w * 0.5
    const halfD = d * 0.5
    const innerEdge = 0.78

    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i)
        const y = pos.getY(i)
        const z = pos.getZ(i)
        const nx = x / halfW
        const nz = z / halfD
        const ax = Math.abs(nx)
        const az = Math.abs(nz)

        // Blend Chebyshev rectangle box distance + slight rounded chamfer so corners read tailored & rectangular
        const cheb = Math.max(ax, az)
        const minC = Math.min(ax, az)
        const edgeDist = cheb * 0.88 + Math.hypot(ax, az) * 0.12 * 0.7071

        let profile
        let seamAo = 1.0

        if (edgeDist >= innerEdge) {
            // Sharp crisp flat Oxford stitched perimeter flange (~2.2cm wide band)
            const ft = THREE.MathUtils.clamp((edgeDist - innerEdge) / (1.0 - innerEdge), 0, 1)
            const pinchDip = Math.exp(-ft * 6.0) * 0.028
            profile = 0.056 - ft * 0.018 - pinchDip
            seamAo = 0.72 + ft * 0.22
        } else {
            // Broad, shouldered squircle pillow cushion rising crisply out of pinched gusset seam
            const u = edgeDist / innerEdge
            const shoulder = Math.pow(Math.max(0, 1.0 - Math.pow(u, 3.1)), 0.55)
            profile = 0.056 + shoulder * 0.96
            seamAo = 0.81 + shoulder * 0.19
        }

        // Subtle anatomical sleeper hollow in middle + diagonal corner tuck crease lines
        const centerRestDip = -Math.exp(-(nx * nx * 4.2 + nz * nz * 2.8)) * h * 0.072
        const diagDart = Math.exp(-Math.pow((ax - az) * 5.2, 2.0)) * Math.max(0, edgeDist - 0.36) * 0.026
        const weaveRipple = Math.sin(nx * 5.2 + nz * 3.8) * Math.exp(-edgeDist * edgeDist * 2.4) * h * 0.018

        // Slight inward pull mid-side while letting flange corners point sharply (tailored Oxford ear tips!)
        const cornerTipPush = minC * cheb * 0.032
        const sidePull = 1.0 - (edgeDist < innerEdge ? (1.0 - cheb) * 0.016 : 0.0)
        const pullX = sidePull + (ax > 0.72 && az > 0.72 ? cornerTipPush : -az * az * 0.035)
        const pullZ = sidePull + (ax > 0.72 && az > 0.72 ? cornerTipPush : -ax * ax * 0.035)

        // Flange stays tightly aligned near median horizontal seam; cushion bulges above/below
        const signY = y >= 0 ? 1 : -0.52
        const baseY = y * profile
        const foldDelta = edgeDist < innerEdge ? signY * (centerRestDip + weaveRipple - diagDart) : -Math.sin(nx * 4.0 + nz * 3.5) * 0.002

        pos.setX(i, x * pullX)
        pos.setZ(i, z * pullZ)
        pos.setY(i, baseY + foldDelta)

        const bottomAo = y < 0 ? 0.80 : 1.0
        const aoFactor = THREE.MathUtils.clamp(seamAo * bottomAo - diagDart * 1.4, 0.68, 1.0)
        cTmp.copy(cShad).lerp(cBase, (aoFactor - 0.68) / 0.32)
        colors[i * 3 + 0] = cTmp.r
        colors[i * 3 + 1] = cTmp.g
        colors[i * 3 + 2] = cTmp.b
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    geo.computeVertexNormals()
    return geo
}

function createOxfordPipingSeamGeo(w, d, h) {
    // Sits crisply on upper edge of pinched Oxford gusset seam so contrasting piping reads cleanly
    const hw = w * 0.392
    const hd = d * 0.392
    const cr = 0.024
    const yOff = h * 0.044
    const pts = [
        new THREE.Vector3(-hw + cr, yOff, -hd),
        new THREE.Vector3(0, yOff + h * 0.010, -hd * 0.968),
        new THREE.Vector3(hw - cr, yOff, -hd),
        new THREE.Vector3(hw, yOff, -hd + cr),
        new THREE.Vector3(hw * 0.968, yOff + h * 0.010, 0),
        new THREE.Vector3(hw, yOff, hd - cr),
        new THREE.Vector3(hw - cr, yOff, hd),
        new THREE.Vector3(0, yOff + h * 0.010, hd * 0.968),
        new THREE.Vector3(-hw + cr, yOff, hd),
        new THREE.Vector3(-hw, yOff, hd - cr),
        new THREE.Vector3(-hw * 0.968, yOff + h * 0.010, 0),
        new THREE.Vector3(-hw, yOff, -hd + cr)
    ]
    const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.30)
    return new THREE.TubeGeometry(curve, 52, 0.0068, 7, true)
}

function createMattressPipingLoop(len, width, radius = 0.0048) {
    const hl = len * 0.5 - 0.012
    const hw = width * 0.5 - 0.012
    const c = 0.064
    const pts = [
        new THREE.Vector3(-hl + c, 0, -hw),
        new THREE.Vector3(hl - c, 0, -hw),
        new THREE.Vector3(hl, 0, -hw + c),
        new THREE.Vector3(hl, 0, hw - c),
        new THREE.Vector3(hl - c, 0, hw),
        new THREE.Vector3(-hl + c, 0, hw),
        new THREE.Vector3(-hl, 0, hw - c),
        new THREE.Vector3(-hl, 0, -hw + c)
    ]
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.25), 68, radius, 6, true)
}

function createFoldedQuiltLayerGeo(len, width, thickness = 0.046, seed = 0) {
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
        bevelThickness: 0.011,
        bevelSize: 0.011,
        bevelSegments: 3,
        curveSegments: 12
    })
    geo.center()

    const pos = geo.attributes.position
    const colors = new Float32Array(pos.count * 3)
    const cTop = new THREE.Color('#ffffff')
    const cCrease = new THREE.Color('#c7bbb0')
    const cTmp = new THREE.Color()

    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i)
        const y = pos.getY(i)
        const z = pos.getZ(i)
        const sag = Math.cos((z / (width * 0.55)) * 1.1) * 0.008
        const wrinkle = Math.sin(x * 15 + seed) * Math.cos(z * 11 + seed * 1.7) * 0.009
        const cornerLift = Math.max(0, (x / (halfLen + 0.01)) * (z / (width * 0.5))) * 0.014
        pos.setY(i, y + wrinkle + sag + cornerLift)

        const tY = THREE.MathUtils.clamp((y + thickness) / (thickness * 2.2), 0, 1)
        const innerFold = x > 0 && Math.abs(y) < thickness * 0.25 ? 0.70 : 1.0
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
    // Tucked fitted bedsheet skirt with realistic corner drape fold at SE corner matching frame_020
    const geo = new THREE.BoxGeometry(len, dropH, width, 24, 8, 22)
    const pos = geo.attributes.position
    const halfL = len * 0.5
    const halfW = width * 0.5
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i)
        const y = pos.getY(i)
        const z = pos.getZ(i)
        const vNorm = (dropH * 0.5 - y) / dropH
        const topTuck = vNorm < 0.28 ? -0.024 * (1 - vNorm / 0.28) : 0
        const pleat = Math.sin(x * 15 + z * 7) * 0.005 * vNorm
        const flare = vNorm * 0.006
        const seCorner = Math.max(0, (x / halfL) * (z / halfW))
        const tailHang = seCorner > 0.65 ? Math.pow((seCorner - 0.65) / 0.35, 1.3) * 0.075 * vNorm : 0
        pos.setX(i, x + Math.sign(x) * (topTuck + flare + pleat + tailHang * 0.15))
        pos.setZ(i, z + Math.sign(z) * (topTuck + flare + pleat + tailHang * 0.15))
        pos.setY(i, y - tailHang)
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
        // Batch all static wood, brass, trim, piping, and fabric detail parts cleanly
        mergeStaticMeshes(this.group)
    }

    build() {
        const { bedW, bedL } = this

        const darkWoodMat = new THREE.MeshStandardMaterial({
            map: this.textures.items.darkWoodColor,
            bumpMap: this.textures.items.darkWoodBump,
            bumpScale: 0.0038,
            roughness: 0.44,
            metalness: 0.04
        })
        const drawerFaceMat = new THREE.MeshStandardMaterial({
            color: '#7a452e',
            map: this.textures.items.darkWoodColor,
            bumpMap: this.textures.items.darkWoodBump,
            bumpScale: 0.0035,
            roughness: 0.40,
            metalness: 0.05
        })
        const moldingMat = new THREE.MeshStandardMaterial({ color: '#422013', roughness: 0.48 })
        const brassMat = new THREE.MeshStandardMaterial({ color: '#e6bc66', metalness: 0.72, roughness: 0.26 })
        const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#22242b', metalness: 0.5, roughness: 0.45 })

        // Baked floor contact shadow directly under bed footprint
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

        // Storage diwan box plinth + recessed drawer frames, shadow reveals, keyholes & brass bar pulls
        const base = new THREE.Mesh(
            new RoundedBoxGeometry(bedL - 0.11, 0.27, bedW - 0.08, 3, 0.014),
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

        // Storage drawers along South side with bevelled frame borders, lock keyholes & brass pulls
        for (const dx of [-0.42, 0.46]) {
            const frameOuter = new THREE.Mesh(
                new RoundedBoxGeometry(0.79, 0.195, 0.012, 2, 0.003),
                moldingMat
            )
            frameOuter.position.set(dx, 0.155, bedW * 0.5 - 0.041)

            const drawerPanel = new THREE.Mesh(
                new RoundedBoxGeometry(0.74, 0.168, 0.018, 2, 0.004),
                drawerFaceMat
            )
            drawerPanel.position.set(dx, 0.155, bedW * 0.5 - 0.035)

            const pullBackplate = new THREE.Mesh(new RoundedBoxGeometry(0.145, 0.026, 0.008, 2, 0.002), moldingMat)
            pullBackplate.position.set(dx, 0.192, bedW * 0.5 - 0.025)

            const pullBar = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.015, 0.018, 2, 0.004), brassMat)
            pullBar.position.set(dx, 0.192, bedW * 0.5 - 0.015)

            for (const px of [-0.048, 0.048]) {
                const post = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.012, 8), brassMat)
                post.rotation.x = Math.PI * 0.5
                post.position.set(dx + px, 0.192, bedW * 0.5 - 0.020)
                this.group.add(post)
            }

            const lockRosette = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.006, 10), brassMat)
            lockRosette.rotation.x = Math.PI * 0.5
            lockRosette.position.set(dx, 0.138, bedW * 0.5 - 0.025)
            const lockKeyway = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.008, 0.008), darkMetalMat)
            lockKeyway.position.set(dx, 0.138, bedW * 0.5 - 0.023)

            this.group.add(frameOuter, drawerPanel, pullBackplate, pullBar, lockRosette, lockKeyway)
        }

        const sideRailGeo = new RoundedBoxGeometry(bedL - 0.08, 0.11, 0.032, 2, 0.008)
        for (const rz of [-bedW * 0.5 + 0.024, bedW * 0.5 - 0.024]) {
            const rail = new THREE.Mesh(sideRailGeo, darkWoodMat)
            rail.position.set(0.02, 0.255, rz)
            rail.castShadow = true
            this.group.add(rail)
        }
        const footRail = new THREE.Mesh(
            new RoundedBoxGeometry(0.036, 0.11, bedW - 0.02, 2, 0.008),
            darkWoodMat
        )
        footRail.position.set(bedL * 0.5 - 0.026, 0.255, 0)
        footRail.castShadow = true
        this.group.add(footRail)

        // 4 Lathe-turned wooden bun feet + brushed brass ferrules + rubber pads
        const legGeo = new THREE.CylinderGeometry(0.038, 0.026, 0.056, 12)
        const ferruleGeo = new THREE.CylinderGeometry(0.028, 0.026, 0.014, 12)
        const padGeo = new THREE.CylinderGeometry(0.027, 0.027, 0.005, 10)
        for (const fx of [-bedL * 0.43, bedL * 0.44]) {
            for (const fz of [-bedW * 0.44, bedW * 0.44]) {
                const foot = new THREE.Mesh(legGeo, darkWoodMat)
                foot.position.set(fx, 0.032, fz)
                const ferrule = new THREE.Mesh(ferruleGeo, brassMat)
                ferrule.position.set(fx, 0.011, fz)
                const pad = new THREE.Mesh(padGeo, darkMetalMat)
                pad.position.set(fx, 0.0025, fz)
                this.group.add(foot, ferrule, pad)
            }
        }

        // Architectural 3-panel carved Mahogany Headboard + bolection beading + chamfered shelf tray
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
        const hbCap = new THREE.Mesh(
            new RoundedBoxGeometry(0.145, 0.036, bedW + 0.09, 3, 0.008),
            darkWoodMat
        )
        hbCap.position.set(hbX + 0.014, 0.978, 0)
        hbCap.castShadow = true
        hbCap.receiveShadow = true
        this.group.add(hbReveal, hbCap)

        // Anchor helper on NW corner of headboard ledge for ClothesIron component
        this.ironAnchor = new THREE.Group()
        this.ironAnchor.position.set(hbX + 0.016, 0.996, -bedW * 0.38)
        this.group.add(this.ironAnchor)

        // Quilted mattress core + dual corded piping loops + contoured draped sheet with SE drape fold
        const sheetMat = new THREE.MeshStandardMaterial({
            map: this.textures.items.bedsheetColor,
            bumpMap: this.textures.items.bedsheetBump,
            bumpScale: 0.005,
            roughness: 0.88,
            metalness: 0.0
        })
        const pipingMat = new THREE.MeshStandardMaterial({ color: '#c4baa8', roughness: 0.80 })

        const mattress = new THREE.Mesh(
            new RoundedBoxGeometry(bedL - 0.10, 0.175, bedW - 0.03, 5, 0.058),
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

        // Real 3D corded piping running cleanly around upper & lower mattress gusset edges
        for (const py of [0.515, 0.390]) {
            const mPipe = new THREE.Mesh(
                createMattressPipingLoop(bedL - 0.098, bedW - 0.026, 0.0055),
                pipingMat
            )
            mPipe.position.set(0.03, py, 0)
            this.group.add(mPipe)
        }

        // Baked soft mattress contact shadow underneath the pillow cluster
        const pillowClusterAo = new THREE.Mesh(
            new THREE.PlaneGeometry(0.68, 1.48),
            new THREE.MeshBasicMaterial({
                map: this.textures.items.contactRect,
                transparent: true,
                opacity: 0.42,
                depthWrite: false,
                polygonOffset: true,
                polygonOffsetFactor: -1
            })
        )
        pillowClusterAo.rotation.x = -Math.PI * 0.5
        pillowClusterAo.position.set(-bedL * 0.35, 0.541, -0.08)
        this.group.add(pillowClusterAo)

        // Tailored zero-blob Oxford Pillows (crisp flat flange rim, contrasting piping cord, sham cuff & tag)
        const yellowMat = new THREE.MeshStandardMaterial({
            map: this.textures.items.mustardPillowColor,
            bumpMap: this.textures.items.mustardPillowBump,
            bumpScale: 0.004,
            vertexColors: true,
            roughness: 0.84
        })
        const ivoryMat = new THREE.MeshStandardMaterial({
            map: this.textures.items.ivoryPillowColor,
            bumpMap: this.textures.items.bedsheetBump,
            bumpScale: 0.0032,
            vertexColors: true,
            roughness: 0.85
        })
        const cuffLinenMat = new THREE.MeshStandardMaterial({ color: '#dcd4c6', roughness: 0.86 })
        const tagMat = new THREE.MeshStandardMaterial({ color: '#b4483a', roughness: 0.72 })

        const buildOxfordPillow = ({ w, h, d, bodyMat, pipingColor, tintHex, shadowHex, pos, rot, hasCuff = false }) => {
            const pGroup = new THREE.Group()
            pGroup.position.copy(pos)
            pGroup.rotation.set(rot[0], rot[1], rot[2])
            this.group.add(pGroup)

            const body = new THREE.Mesh(
                createTailoredOxfordPillowGeo(w, h, d, tintHex, shadowHex),
                bodyMat
            )
            body.castShadow = true
            body.receiveShadow = true
            pGroup.add(body)

            const pipeMat = new THREE.MeshStandardMaterial({ color: pipingColor, roughness: 0.76 })
            const piping = new THREE.Mesh(createOxfordPipingSeamGeo(w, d, h), pipeMat)
            pGroup.add(piping)

            // Crisp miniature tailored linen care tag sewn into the side flange corner
            const seamTag = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.004, 0.016), tagMat)
            seamTag.position.set(w * 0.45, h * 0.015, d * 0.30)
            seamTag.rotation.y = 0.22
            pGroup.add(seamTag)

            if (hasCuff) {
                // Folded Oxford envelope sham hem flap sitting across the front opening of the pillow
                const cuff = new THREE.Mesh(
                    new RoundedBoxGeometry(w * 0.13, h * 0.16, d * 0.78, 2, 0.009),
                    cuffLinenMat
                )
                cuff.position.set(w * 0.25, h * 0.20, 0)
                cuff.rotation.z = -0.16
                pGroup.add(cuff)
            }
        }

        // Mustard Oxford Slub-Linen Pillow propped crisply against NW headboard
        buildOxfordPillow({
            w: 0.44, h: 0.165, d: 0.62,
            bodyMat: yellowMat,
            pipingColor: '#9c6718',
            tintHex: '#ffffff',
            shadowHex: '#9e7c36',
            pos: new THREE.Vector3(-bedL * 0.34, 0.628, -0.46),
            rot: [0.06, 0.14, 0.34]
        })

        // Foreground Ivory Oxford Sleeping Pillow with crisp contrasting slate-sage cord piping & sham cuff
        buildOxfordPillow({
            w: 0.43, h: 0.155, d: 0.62,
            bodyMat: ivoryMat,
            pipingColor: '#6d8a8e',
            tintHex: '#ffffff',
            shadowHex: '#aba396',
            pos: new THREE.Vector3(-bedL * 0.33, 0.606, 0.24),
            rot: [-0.04, -0.10, 0.21],
            hasCuff: true
        })

        // Back-tucked crisp bolster cushion adding authentic multi-pillow hotel depth
        buildOxfordPillow({
            w: 0.36, h: 0.145, d: 0.54,
            bodyMat: ivoryMat,
            pipingColor: '#8d8070',
            tintHex: '#ffffff',
            shadowHex: '#a49b8d',
            pos: new THREE.Vector3(-bedL * 0.39, 0.680, -0.10),
            rot: [0.02, 0.04, 0.42]
        })

        // Multi-layer sculpted folded floral quilt matching frame_020 / frame_021
        const quiltMat = new THREE.MeshStandardMaterial({
            map: this.textures.items.quiltColor,
            bumpMap: this.textures.items.quiltBump,
            bumpScale: 0.0055,
            vertexColors: true,
            roughness: 0.88,
            metalness: 0.0
        })
        const bindingMat = new THREE.MeshStandardMaterial({ color: '#9c5a5d', roughness: 0.85 })

        const quiltGroup = new THREE.Group()
        quiltGroup.position.set(-bedL * 0.12, 0.544, 0.06)
        this.group.add(quiltGroup)

        const qLayer1 = new THREE.Mesh(createFoldedQuiltLayerGeo(0.64, 0.68, 0.052, 0.5), quiltMat)
        qLayer1.position.set(0, 0.050, 0)
        qLayer1.rotation.set(0.02, 0.25, 0.03)
        qLayer1.castShadow = true
        qLayer1.receiveShadow = true
        quiltGroup.add(qLayer1)

        // Tailored bias-binding border frame strips tucked along front & side fold edges of lower quilt
        const qTrimFront = new THREE.Mesh(new RoundedBoxGeometry(0.014, 0.016, 0.68, 2, 0.004), bindingMat)
        qTrimFront.position.set(-0.29, 0.072, 0.07)
        qTrimFront.rotation.y = 0.25
        const qTrimSide = new THREE.Mesh(new RoundedBoxGeometry(0.60, 0.014, 0.014, 2, 0.004), bindingMat)
        qTrimSide.position.set(0.05, 0.074, 0.34)
        qTrimSide.rotation.y = 0.25
        quiltGroup.add(qTrimFront, qTrimSide)

        const qLayer2 = new THREE.Mesh(createFoldedQuiltLayerGeo(0.48, 0.52, 0.046, 2.2), quiltMat)
        qLayer2.position.set(-0.04, 0.128, 0.06)
        qLayer2.rotation.set(-0.04, -0.38, 0.05)
        qLayer2.castShadow = true
        qLayer2.receiveShadow = true
        quiltGroup.add(qLayer2)

        const qCornerFlap = new THREE.Mesh(createFoldedQuiltLayerGeo(0.32, 0.34, 0.034, 4.1), quiltMat)
        qCornerFlap.position.set(0.08, 0.174, -0.05)
        qCornerFlap.rotation.set(0.05, 0.68, -0.06)
        qCornerFlap.castShadow = true
        quiltGroup.add(qCornerFlap)
    }
}
