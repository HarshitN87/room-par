import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import gsap from 'gsap'
import { ROOM } from '../../RoomConstants.js'
import { mergeStaticMeshes } from '../../Utils/BuildHelpers.js'

export default class CurtainsAndElectronics {
    constructor(shell, textures, interaction, onAnimate) {
        this.shell = shell
        this.textures = textures
        this.interaction = interaction
        this.onAnimate = onAnimate

        this.breezeEnabled = true
        this.bulbOn = true
        this.speakerActive = false
        this.mood = 'cozy'
        this.windUniforms = []

        this.northCurtainGroup = new THREE.Group()
        this.westCurtainGroup = new THREE.Group()
        this.shell.northGroup.add(this.northCurtainGroup)
        this.shell.westGroup.add(this.westCurtainGroup)

        this.curtainWindMeshes = new Set()
        this.hitProxies = new Set()

        this.buildCurtains()
        this.buildWestWallElectronics()
        this.buildWallBulb()

        mergeStaticMeshes(this.northCurtainGroup, {
            skipObjects: new Set([...this.curtainWindMeshes, ...this.hitProxies])
        })
        mergeStaticMeshes(this.westCurtainGroup, {
            skipObjects: new Set([...this.curtainWindMeshes, ...this.hitProxies, this.speakerGroup, this.bulbGroup])
        })
        mergeStaticMeshes(this.speakerGroup)
        mergeStaticMeshes(this.bulbGroup, {
            skipObjects: new Set([...this.hitProxies, this.bulbHalo, this.bulbLight])
        })
    }

    makeWindMaterial(baseMat, height) {
        const mat = baseMat.clone()
        const u = {
            uTime: { value: 0 },
            uAmp: { value: 1 }
        }
        this.windUniforms.push(u)

        mat.onBeforeCompile = (shader) => {
            shader.uniforms.uTime = u.uTime
            shader.uniforms.uAmp = u.uAmp
            shader.vertexShader =
                `uniform float uTime;\nuniform float uAmp;\n` +
                shader.vertexShader.replace(
                    '#include <begin_vertex>',
                    `#include <begin_vertex>
                    float vDrop = clamp((${(height * 0.5).toFixed(4)} - position.y) / ${height.toFixed(4)}, 0.0, 1.0);
                    vec4 wpTmp = modelMatrix * vec4(transformed, 1.0);
                    transformed.z += sin(uTime + (wpTmp.x + wpTmp.z) * 4.2 + position.y * 2.2) * 0.015 * vDrop * vDrop * uAmp;`
                )
        }
        return mat
    }

    createCurtainPanel(width, height, windMat, phaseOffset, offsetX = 0) {
        const geo = new THREE.PlaneGeometry(width, height, 22, 12)
        const pos = geo.attributes.position
        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i)
            const y = pos.getY(i)
            const vNorm = (height * 0.5 - y) / height
            const worldX = offsetX + x
            const pleat = Math.sin(worldX * 20.0 + phaseOffset)
            const z = pleat * (0.022 + vNorm * 0.017)
            const hemWave = Math.sin(worldX * 14.0 + phaseOffset) * 0.009 * vNorm
            pos.setZ(i, z)
            pos.setY(i, y + hemWave)
        }
        geo.computeVertexNormals()

        const mesh = new THREE.Mesh(geo, windMat)
        mesh.castShadow = false
        mesh.receiveShadow = false
        this.curtainWindMeshes.add(mesh)
        return mesh
    }

    buildCurtains() {
        const panelH = 1.38
        const mintMat = this.makeWindMaterial(
            new THREE.MeshStandardMaterial({
                map: this.textures.items.curtainMint,
                bumpMap: this.textures.items.curtainBump,
                bumpScale: 0.0032,
                roughness: 0.86,
                side: THREE.DoubleSide
            }),
            panelH
        )
        const pinkMat = this.makeWindMaterial(
            new THREE.MeshStandardMaterial({
                map: this.textures.items.curtainPink,
                bumpMap: this.textures.items.curtainBump,
                bumpScale: 0.0032,
                roughness: 0.86,
                side: THREE.DoubleSide
            }),
            panelH
        )
        const rodMat = new THREE.MeshStandardMaterial({ color: '#cfd4dc', metalness: 0.85, roughness: 0.22 })
        const finialMat = new THREE.MeshStandardMaterial({ color: '#262930', metalness: 0.55, roughness: 0.35 })

        const ringGeo = new THREE.TorusGeometry(0.017, 0.0042, 6, 12)

        const buildWindowSet = (parentGroup, { pos, rotY, width }) => {
            const set = new THREE.Group()
            set.position.copy(pos)
            set.rotation.y = rotY
            parentGroup.add(set)

            const rodY = 0.69
            const rodZ = 0.095
            const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, width + 0.34, 12), rodMat)
            rod.rotation.z = Math.PI * 0.5
            rod.position.set(0, rodY, rodZ)
            set.add(rod)

            for (const fx of [-(width * 0.5 + 0.18), width * 0.5 + 0.18]) {
                const finialBall = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 10), finialMat)
                finialBall.position.set(fx, rodY, rodZ)
                const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.012, 8), rodMat)
                collar.rotation.z = Math.PI * 0.5
                collar.position.set(fx * 0.94, rodY, rodZ)
                const bracket = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.095, 8), rodMat)
                bracket.rotation.x = Math.PI * 0.5
                bracket.position.set(fx * 0.88, rodY, rodZ * 0.5)
                const wallRosette = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.010, 10), finialMat)
                wallRosette.rotation.x = Math.PI * 0.5
                wallRosette.position.set(fx * 0.88, rodY, 0.005)
                set.add(finialBall, collar, bracket, wallRosette)
            }

            const configs = [
                { x: -width * 0.365, w: width * 0.25, mat: mintMat, phase: 0.2 },
                { x: -width * 0.115, w: width * 0.25, mat: pinkMat, phase: 0.2 },
                { x: width * 0.32, w: width * 0.34, mat: mintMat, phase: 0.2 }
            ]
            const wallAoMat = new THREE.MeshBasicMaterial({
                map: this.textures.items.contactRect,
                transparent: true,
                opacity: 0.28,
                depthWrite: false
            })
            for (const c of configs) {
                const wallShadow = new THREE.Mesh(new THREE.PlaneGeometry(c.w * 1.18, panelH * 1.06), wallAoMat)
                wallShadow.position.set(c.x, rodY + 0.01 - panelH * 0.5, 0.014)
                set.add(wallShadow)

                const panel = this.createCurtainPanel(c.w, panelH, c.mat, c.phase, c.x)
                panel.position.set(c.x, rodY + 0.03 - panelH * 0.5, rodZ)
                set.add(panel)

                for (let g = -2; g <= 2; g++) {
                    const ring = new THREE.Mesh(ringGeo, rodMat)
                    ring.rotation.y = Math.PI * 0.5
                    ring.position.set(c.x + g * (c.w * 0.20), rodY, rodZ)
                    set.add(ring)
                }
            }

            const hitBox = new THREE.Mesh(
                new THREE.BoxGeometry(width + 0.36, panelH + 0.14, 0.22),
                new THREE.MeshBasicMaterial({ visible: false })
            )
            hitBox.position.set(0, rodY - panelH * 0.45, rodZ)
            set.add(hitBox)
            this.hitProxies.add(hitBox)

            this.interaction.register(set, {
                title: 'Window Curtains',
                hint: () => (this.breezeEnabled ? 'Gentle breeze ON (Click to pause)' : 'Breeze paused (Click for breeze)'),
                hitTarget: hitBox,
                onClick: () => {
                    this.breezeEnabled = !this.breezeEnabled
                }
            })
        }

        buildWindowSet(this.northCurtainGroup, {
            pos: new THREE.Vector3(-0.46, 1.62, -ROOM.D * 0.5),
            rotY: 0,
            width: 1.34
        })
        buildWindowSet(this.westCurtainGroup, {
            pos: new THREE.Vector3(-ROOM.W * 0.5, 1.62, 0.20),
            rotY: Math.PI * 0.5,
            width: 1.36
        })
    }

    buildWestWallElectronics() {
        const wx = -ROOM.W * 0.5 + 0.01
        this.speakerGroup = new THREE.Group()
        this.speakerGroup.position.set(wx, 2.30, -0.96)
        this.westCurtainGroup.add(this.speakerGroup)

        const speakerBodyMat = new THREE.MeshStandardMaterial({ color: '#1b1d24', roughness: 0.46, metalness: 0.16 })
        const driverRimMat = new THREE.MeshStandardMaterial({ color: '#585e6a', metalness: 0.72, roughness: 0.30 })
        const coneMat = new THREE.MeshStandardMaterial({ color: '#242830', roughness: 0.58 })
        const dustCapMat = new THREE.MeshStandardMaterial({ color: '#14161a', roughness: 0.34 })

        const speakerBody = new THREE.Mesh(
            new RoundedBoxGeometry(0.108, 0.21, 0.21, 3, 0.016),
            speakerBodyMat
        )
        speakerBody.castShadow = true
        this.speakerGroup.add(speakerBody)

        // Woofer bezel ring, driver cone, rubber surround roll, dust cap + upper tweeter + bass port
        const trimRing = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.0055, 8, 24), driverRimMat)
        trimRing.rotation.y = Math.PI * 0.5
        trimRing.position.set(0.054, -0.01, 0)

        const speakerCone = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.048, 0.016, 20), coneMat)
        speakerCone.rotation.z = Math.PI * 0.5
        speakerCone.position.set(0.048, -0.01, 0)

        const dustCap = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 8), dustCapMat)
        dustCap.scale.x = 0.45
        dustCap.position.set(0.053, -0.01, 0)

        const tweeter = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), driverRimMat)
        tweeter.scale.x = 0.45
        tweeter.position.set(0.055, 0.068, 0)

        const bassPort = new THREE.Mesh(new RoundedBoxGeometry(0.012, 0.012, 0.058, 1, 0.003), dustCapMat)
        bassPort.position.set(0.052, -0.082, -0.02)

        this.speakerGroup.add(trimRing, speakerCone, dustCap, tweeter, bassPort)

        this.speakerLedMat = new THREE.MeshBasicMaterial({ color: '#38e2ff' })
        const led = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 8, 8), this.speakerLedMat)
        led.position.set(0.055, -0.078, 0.072)
        this.speakerGroup.add(led)

        // Chime Unit above speaker-switchboard column
        const chimeBox = new THREE.Mesh(
            new RoundedBoxGeometry(0.052, 0.11, 0.088, 3, 0.012),
            new THREE.MeshStandardMaterial({ color: '#efede8', roughness: 0.42 })
        )
        chimeBox.position.set(wx + 0.026, 2.48, -0.68)
        chimeBox.castShadow = true
        this.westCurtainGroup.add(chimeBox)

        const chimeLouverMat = new THREE.MeshStandardMaterial({ color: '#8f949a' })
        for (let l = -1; l <= 1; l++) {
            const louver = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.005, 0.052), chimeLouverMat)
            louver.position.set(wx + 0.053, 2.48 + l * 0.016, -0.68)
            this.westCurtainGroup.add(louver)
        }

        // Modular bedside wall switchboard
        const swMat = new THREE.MeshStandardMaterial({ color: '#f3f1ec', roughness: 0.4 })
        const pinHoleMat = new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.65 })
        const redStripeMat = new THREE.MeshStandardMaterial({ color: '#d9483b', roughness: 0.42 })

        const socketPlate = new THREE.Mesh(new RoundedBoxGeometry(0.022, 0.115, 0.16, 2, 0.005), swMat)
        socketPlate.position.set(wx + 0.01, 1.44, -1.02)
        this.westCurtainGroup.add(socketPlate)

        for (const sz of [-1.07, -1.045]) {
            const rocker = new THREE.Mesh(new RoundedBoxGeometry(0.012, 0.026, 0.016, 1, 0.002), swMat)
            rocker.position.set(wx + 0.02, 1.44, sz)
            rocker.rotation.z = 0.15
            const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.004, 0.012), redStripeMat)
            stripe.position.set(wx + 0.026, 1.451, sz)
            this.westCurtainGroup.add(rocker, stripe)
        }
        for (const [dy, dz] of [[0.012, 0], [-0.008, -0.012], [-0.008, 0.012]]) {
            const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.006, 8), pinHoleMat)
            hole.rotation.z = Math.PI * 0.5
            hole.position.set(wx + 0.021, 1.44 + dy, -0.955 + dz)
            this.westCurtainGroup.add(hole)
        }

        const adapter = new THREE.Mesh(new RoundedBoxGeometry(0.048, 0.048, 0.046, 2, 0.007), coneMat)
        adapter.position.set(wx + 0.038, 1.44, -0.985)
        adapter.castShadow = true
        this.westCurtainGroup.add(adapter)

        const wireCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(wx + 0.02, 2.195, -0.96),
            new THREE.Vector3(wx + 0.022, 1.92, -0.88),
            new THREE.Vector3(wx + 0.02, 1.60, -0.94),
            new THREE.Vector3(wx + 0.038, 1.44, -0.985)
        ])
        const wire = new THREE.Mesh(
            new THREE.TubeGeometry(wireCurve, 18, 0.0045, 6, false),
            new THREE.MeshStandardMaterial({ color: '#26282e', roughness: 0.65 })
        )
        this.westCurtainGroup.add(wire)

        this.interaction.register(this.speakerGroup, {
            title: 'Wall Speaker',
            hint: () => (this.speakerActive ? 'Playing soft chime (Click to mute)' : 'Click to pulse chime & LED'),
            onClick: () => {
                this.speakerActive = !this.speakerActive
                this.playChime()
                gsap.fromTo(this.speakerGroup.scale, { x: 1.12, y: 1.12, z: 1.12 }, { x: 1, y: 1, z: 1, duration: 0.4 })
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
        this.bulbGroup.position.set(-ROOM.W * 0.5 + 0.02, 2.40, 1.06)
        this.westCurtainGroup.add(this.bulbGroup)

        const porcelainMat = new THREE.MeshStandardMaterial({ color: '#eceee9', roughness: 0.36 })
        const holderPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.024, 18), porcelainMat)
        holderPlate.rotation.z = -Math.PI * 0.5
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.054, 14), porcelainMat)
        neck.rotation.z = -Math.PI * 0.5
        neck.rotation.y = 0.25
        neck.position.set(0.032, -0.01, 0)
        this.bulbGroup.add(holderPlate, neck)

        const collarRing = new THREE.Mesh(
            new THREE.TorusGeometry(0.036, 0.005, 8, 16),
            new THREE.MeshStandardMaterial({ color: '#cfa963', metalness: 0.78, roughness: 0.28 })
        )
        collarRing.rotation.y = Math.PI * 0.5
        collarRing.position.set(0.052, -0.015, 0)
        this.bulbGroup.add(collarRing)

        this.bulbMat = new THREE.MeshStandardMaterial({
            color: '#fff3db',
            emissive: '#ffc275',
            emissiveIntensity: 0.72,
            roughness: 0.30
        })
        const bulbDome = new THREE.Mesh(new THREE.SphereGeometry(0.056, 18, 14), this.bulbMat)
        bulbDome.position.set(0.072, -0.022, 0)
        this.bulbGroup.add(bulbDome)

        this.bulbHaloMat = new THREE.SpriteMaterial({
            map: this.textures.items.glowHalo,
            color: '#ffd294',
            transparent: true,
            opacity: 0.52,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        })
        this.bulbHalo = new THREE.Sprite(this.bulbHaloMat)
        this.bulbHalo.position.set(0.085, -0.024, 0)
        this.bulbHalo.scale.set(0.62, 0.62, 1)
        this.bulbGroup.add(this.bulbHalo)

        this.bulbLight = new THREE.PointLight('#ffca88', 1.45, 7.5, 1.45)
        this.bulbLight.position.set(0.24, -0.06, 0)
        this.bulbGroup.add(this.bulbLight)

        const hitBox = new THREE.Mesh(
            new THREE.BoxGeometry(0.22, 0.22, 0.22),
            new THREE.MeshBasicMaterial({ visible: false })
        )
        hitBox.position.set(0.06, -0.01, 0)
        this.bulbGroup.add(hitBox)
        this.hitProxies.add(hitBox)

        this.interaction.register(this.bulbGroup, {
            title: 'LED Wall Bulb',
            hint: () => (this.bulbOn ? 'ON — Click to turn off room bulb' : 'OFF — Click to switch on room bulb'),
            hitTarget: hitBox,
            onClick: () => {
                this.setBulbState(!this.bulbOn)
            }
        })
    }

    setBulbState(on) {
        this.bulbOn = on
        const targetIntensity = on ? (this.mood === 'day' ? 0.42 : 1.45) : 0
        const targetEmissive = on ? (this.mood === 'day' ? 0.45 : 0.72) : 0.04
        const targetHalo = on ? (this.mood === 'day' ? 0.18 : 0.52) : 0.0
        gsap.to(this.bulbLight, { intensity: targetIntensity, duration: 0.35 })
        gsap.to(this.bulbMat, { emissiveIntensity: targetEmissive, duration: 0.35 })
        gsap.to(this.bulbHaloMat, { opacity: targetHalo, duration: 0.35 })
    }

    setMood(mood) {
        this.mood = mood
        this.setBulbState(mood !== 'cinema')
    }

    update(elapsed) {
        if (this.breezeEnabled) {
            const t = elapsed * 0.0018
            for (const u of this.windUniforms) {
                u.uTime.value = t
                u.uAmp.value = 1.0
            }
        } else {
            for (const u of this.windUniforms) {
                u.uAmp.value = 0.0
            }
        }

        if (this.speakerLedMat) {
            const pulse = this.speakerActive ? 0.7 + 0.3 * Math.sin(elapsed * 0.008) : 0.38
            this.speakerLedMat.color.setRGB(0.22 * pulse, 0.88 * pulse, 1.0 * pulse)
        }
    }
}
