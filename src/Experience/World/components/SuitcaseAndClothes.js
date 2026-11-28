import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { ROOM } from '../../RoomConstants.js'
import { mergeStaticMeshes } from '../../Utils/BuildHelpers.js'

function createTailoredShirtGeo(len, width, thickness, seed) {
    const r = thickness * 0.52
    const halfLen = len * 0.5
    const shape = new THREE.Shape()
    shape.moveTo(-halfLen, 0)
    shape.lineTo(halfLen - r, 0)
    shape.absarc(halfLen - r, thickness, r, -Math.PI * 0.5, Math.PI * 0.5, false)
    shape.lineTo(-halfLen + r * 0.4, thickness * 2.02)
    shape.absarc(-halfLen + r * 0.4, thickness * 2.02 - r * 0.65, r * 0.65, Math.PI * 0.5, Math.PI * 1.5, false)
    shape.lineTo(halfLen - r * 1.15, thickness * 1.05)
    shape.lineTo(halfLen - r * 1.15, thickness * 0.92)
    shape.lineTo(-halfLen, thickness * 0.92)
    shape.closePath()

    const geo = new THREE.ExtrudeGeometry(shape, {
        depth: width,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.01,
        bevelSegments: 2,
        curveSegments: 10
    })
    geo.center()

    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i)
        const y = pos.getY(i)
        const z = pos.getZ(i)
        const wrinkle = Math.sin(x * 16 + seed) * Math.cos(z * 14 + seed * 1.3) * 0.006
        pos.setY(i, y + wrinkle)
    }
    geo.computeVertexNormals()
    return geo
}

export default class SuitcaseAndClothes {
    constructor(shell, textures) {
        this.shell = shell
        this.textures = textures

        this.group = new THREE.Group()
        // Tucked neatly into SW wall gap between Honey Wardrobe & Bed South edge (frame_005, frame_025)
        this.group.position.set(-ROOM.W * 0.5 + 0.21, 0, 0.74)
        this.group.rotation.y = 0.05
        this.shell.floorItemsGroup.add(this.group)

        this.build()
        mergeStaticMeshes(this.group)
    }

    build() {
        const navyMat = new THREE.MeshStandardMaterial({ color: '#3756a6', roughness: 0.40, metalness: 0.12 })
        const navyRibMat = new THREE.MeshStandardMaterial({ color: '#4264ba', roughness: 0.36, metalness: 0.14 })
        const trimMat = new THREE.MeshStandardMaterial({ color: '#272f40', roughness: 0.46 })
        const chromeMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.72, roughness: 0.24 })
        const redLockMat = new THREE.MeshStandardMaterial({ color: '#c43e38', roughness: 0.42 })

        // Floor contact shadow + 4 circular caster contact shadows
        const floorShadow = new THREE.Mesh(
            new THREE.PlaneGeometry(0.50, 0.60),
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
        this.group.add(floorShadow)

        const wheelAoMat = new THREE.MeshBasicMaterial({
            map: this.textures.items.contactCircle,
            transparent: true,
            opacity: 0.75,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -1
        })
        const wheelAoGeo = new THREE.PlaneGeometry(0.11, 0.11)
        for (const wx of [-0.105, 0.105]) {
            for (const wz of [-0.155, 0.155]) {
                const wAo = new THREE.Mesh(wheelAoGeo, wheelAoMat)
                wAo.rotation.x = -Math.PI * 0.5
                wAo.position.set(wx, 0.003, wz)
                this.group.add(wAo)
            }
        }

        // 4 Dual-wheel 360deg spinner casters + swivel housing + hub caps
        const forkGeo = new THREE.CylinderGeometry(0.015, 0.020, 0.036, 10)
        const wheelGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.011, 14)
        const hubGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.013, 10)
        for (const wx of [-0.105, 0.105]) {
            for (const wz of [-0.155, 0.155]) {
                const fork = new THREE.Mesh(forkGeo, trimMat)
                fork.position.set(wx, 0.042, wz)
                this.group.add(fork)
                for (const side of [-0.011, 0.011]) {
                    const wheel = new THREE.Mesh(wheelGeo, trimMat)
                    wheel.rotation.z = Math.PI * 0.5
                    wheel.position.set(wx + side, 0.025, wz)
                    const hub = new THREE.Mesh(hubGeo, chromeMat)
                    hub.rotation.z = Math.PI * 0.5
                    hub.position.set(wx + side * 1.1, 0.025, wz)
                    this.group.add(wheel, hub)
                }
            }
        }

        // Ribbed polycarbonate hard-shell body + zipper gusset + chevron ribs
        const body = new THREE.Mesh(new RoundedBoxGeometry(0.31, 0.58, 0.42, 4, 0.034), navyMat)
        body.position.set(0, 0.355, 0)
        body.castShadow = true
        body.receiveShadow = true
        this.group.add(body)

        const zipGusset = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.584, 0.424), trimMat)
        zipGusset.position.set(0, 0.355, 0)
        const zipBead = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.586, 0.426), chromeMat)
        zipBead.position.set(0, 0.355, 0)
        this.group.add(zipGusset, zipBead)

        for (const ry of [0.18, 0.29, 0.40, 0.51]) {
            const rib = new THREE.Mesh(new RoundedBoxGeometry(0.320, 0.013, 0.430, 2, 0.005), navyRibMat)
            rib.position.set(0, ry, 0)
            this.group.add(rib)
        }

        // 3-Dial TSA Lock Plate (lock body, chrome combo dials, red TSA emblem) + twin zipper sliders
        const lockPlate = new THREE.Mesh(new RoundedBoxGeometry(0.014, 0.046, 0.072, 2, 0.004), trimMat)
        lockPlate.position.set(0.156, 0.445, 0)
        const brandBadge = new THREE.Mesh(new RoundedBoxGeometry(0.008, 0.022, 0.072, 2, 0.003), chromeMat)
        brandBadge.position.set(0.156, 0.56, 0)
        const tsaCrest = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.010, 0.012), redLockMat)
        tsaCrest.position.set(0.163, 0.456, -0.022)
        this.group.add(lockPlate, brandBadge, tsaCrest)

        for (const dz of [-0.008, 0.006, 0.020]) {
            const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.008, 8), chromeMat)
            dial.rotation.z = Math.PI * 0.5
            dial.position.set(0.162, 0.440, dz)
            this.group.add(dial)
        }

        // 8 Molded corner bumper guards
        const guardGeo = new RoundedBoxGeometry(0.052, 0.044, 0.052, 2, 0.012)
        for (const gx of [-0.135, 0.135]) {
            for (const gz of [-0.19, 0.19]) {
                const gTop = new THREE.Mesh(guardGeo, trimMat)
                gTop.position.set(gx, 0.625, gz)
                const gBot = new THREE.Mesh(guardGeo, trimMat)
                gBot.position.set(gx, 0.085, gz)
                this.group.add(gTop, gBot)
            }
        }

        for (const sz of [-0.024, 0.024]) {
            const pull = new THREE.Mesh(new RoundedBoxGeometry(0.008, 0.024, 0.012, 1, 0.002), chromeMat)
            pull.position.set(0, 0.652, sz)
            this.group.add(pull)
        }

        const sideHandle = new THREE.Mesh(new RoundedBoxGeometry(0.022, 0.13, 0.026, 2, 0.006), trimMat)
        sideHandle.position.set(0.03, 0.355, 0.214)
        this.group.add(sideHandle)

        // Two-stage telescoping handle tubes + push-button release + rubber carry handle
        for (const tz of [-0.062, 0.062]) {
            const tubeOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.14, 10), chromeMat)
            tubeOuter.position.set(-0.075, 0.68, tz)
            this.group.add(tubeOuter)
        }
        const grip = new THREE.Mesh(new RoundedBoxGeometry(0.032, 0.028, 0.155, 2, 0.008), trimMat)
        grip.position.set(-0.075, 0.75, 0)
        const gripTrigger = new THREE.Mesh(new RoundedBoxGeometry(0.020, 0.008, 0.046, 1, 0.002), redLockMat)
        gripTrigger.position.set(-0.075, 0.762, 0)
        const topHandle = new THREE.Mesh(new RoundedBoxGeometry(0.038, 0.024, 0.125, 2, 0.008), trimMat)
        topHandle.position.set(0.032, 0.656, 0)
        this.group.add(grip, gripTrigger, topHandle)

        // 4 tailored folded shirts (placket strip, pearl buttons, folded cuff edges, shirt collar + draped top scarf)
        const garments = [
            { color: '#2b323b', btnCol: '#697280', len: 0.27, w: 0.33, t: 0.025, y: 0.674, rot: 0.08, seed: 1.1 },
            { color: '#ebe5dc', btnCol: '#c6bfb2', len: 0.25, w: 0.30, t: 0.023, y: 0.722, rot: -0.06, seed: 2.8 },
            { color: '#9ac8c6', btnCol: '#eef5f5', len: 0.23, w: 0.27, t: 0.021, y: 0.766, rot: 0.14, seed: 4.2 },
            { color: '#dcb4bf', btnCol: '#f6edf0', len: 0.20, w: 0.23, t: 0.019, y: 0.805, rot: -0.15, seed: 5.7 }
        ]
        garments.forEach((item, idx) => {
            const sGroup = new THREE.Group()
            sGroup.position.set(0.01, item.y, 0)
            sGroup.rotation.y = item.rot
            this.group.add(sGroup)

            const clothMat = new THREE.MeshStandardMaterial({ color: item.color, roughness: 0.87 })
            const cloth = new THREE.Mesh(createTailoredShirtGeo(item.len, item.w, item.t, item.seed), clothMat)
            cloth.castShadow = true
            cloth.receiveShadow = true
            sGroup.add(cloth)

            // Tucked rear sleeve cuffs & center front folded placket + 3 pearl buttons
            for (const cz of [-item.w * 0.42, item.w * 0.42]) {
                const sleeveFold = new THREE.Mesh(
                    new RoundedBoxGeometry(item.len * 0.66, item.t * 0.65, 0.024, 1, 0.004),
                    clothMat
                )
                sleeveFold.position.set(-0.01, -item.t * 0.18, cz)
                sGroup.add(sleeveFold)
            }

            const placket = new THREE.Mesh(
                new RoundedBoxGeometry(item.len * 0.72, 0.007, 0.022, 1, 0.002),
                clothMat
            )
            placket.position.y = item.t * 0.56
            sGroup.add(placket)

            const btnMat = new THREE.MeshStandardMaterial({ color: item.btnCol, roughness: 0.35 })
            for (let b = -1; b <= 1; b++) {
                const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.004, 8), btnMat)
                btn.position.set(b * 0.048, item.t * 0.65, 0)
                sGroup.add(btn)
            }

            // Turned-down 2-piece collar stand + tips on top garment
            if (idx === garments.length - 1) {
                const collarBand = new THREE.Mesh(
                    new THREE.TorusGeometry(0.042, 0.0085, 8, 16, Math.PI * 1.35),
                    new THREE.MeshStandardMaterial({ color: '#d09fab', roughness: 0.85 })
                )
                collarBand.rotation.set(Math.PI * 0.5, 0, -0.45)
                collarBand.position.set(0.02, item.t * 0.9, 0.02)
                sGroup.add(collarBand)

                for (const tipZ of [-0.026, 0.026]) {
                    const tip = new THREE.Mesh(new RoundedBoxGeometry(0.036, 0.007, 0.024, 1, 0.002), clothMat)
                    tip.position.set(0.036, item.t * 0.88, tipZ)
                    tip.rotation.y = tipZ > 0 ? -0.35 : 0.35
                    sGroup.add(tip)
                }
            }
        })
    }
}
