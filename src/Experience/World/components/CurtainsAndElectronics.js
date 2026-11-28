import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import gsap from 'gsap'
import { ROOM } from '../../RoomConstants.js'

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

        this.buildCurtains()
        this.buildWestWallElectronics()
        this.buildWallBulb()
    }

    makeWindMaterial(baseMat, offsetX, phaseOffset, height) {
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
                    float worldX = ${offsetX.toFixed(4)} + position.x;
                    transformed.z += sin(uTime + worldX * 4.5 + position.y * 2.2 + ${phaseOffset.toFixed(3)}) * 0.015 * vDrop * vDrop * uAmp;`
                )
        }
        return mat
    }

    createCurtainPanel(width, height, baseMat, phaseOffset, offsetX = 0) {
        const geo = new THREE.PlaneGeometry(width, height, 28, 14)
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

        const mat = this.makeWindMaterial(baseMat, offsetX, phaseOffset, height)
        const mesh = new THREE.Mesh(geo, mat)
        mesh.castShadow = false
        mesh.receiveShadow = false
        return mesh
    }

    buildCurtains() {
        const mintMat = new THREE.MeshStandardMaterial({
            map: this.textures.items.curtainMint,
            bumpMap: this.textures.items.curtainBump,
            bumpScale: 0.0035,
            roughness: 0.86,
            side: THREE.DoubleSide
        })
        const pinkMat = new THREE.MeshStandardMaterial({
            map: this.textures.items.curtainPink,
            bumpMap: this.textures.items.curtainBump,
            bumpScale: 0.0035,
            roughness: 0.86,
            side: THREE.DoubleSide
        })
        const rodMat = new THREE.MeshStandardMaterial({ color: '#cfd4dc', metalness: 0.85, roughness: 0.22 })
        const finialMat = new THREE.MeshStandardMaterial({ color: '#262930', metalness: 0.55, roughness: 0.35 })

        const ringGeo = new THREE.TorusGeometry(0.017, 0.0042, 8, 14)

        const buildWindowSet = (parentGroup, { pos, rotY, width }) => {
            const set = new THREE.Group()
            set.position.copy(pos)
            set.rotation.y = rotY
            parentGroup.add(set)

            const rodY = 0.69
            const rodZ = 0.095
            const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, width + 0.34, 14), rodMat)
            rod.rotation.z = Math.PI * 0.5
            rod.position.set(0, rodY, rodZ)
            set.add(rod)

            for (const fx of [-(width * 0.5 + 0.18), width * 0.5 + 0.18]) {
                const finialBall = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 12), finialMat)
                finialBall.position.set(fx, rodY, rodZ)
                const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.012, 10), rodMat)
                collar.rotation.z = Math.PI * 0.5
                collar.position.set(fx * 0.94, rodY, rodZ)
                const bracket = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.095, 10), rodMat)
                bracket.rotation.x = Math.PI * 0.5
                bracket.position.set(fx * 0.88, rodY, rodZ * 0.5)
                set.add(finialBall, collar, bracket)
            }

            const panelH = 1.38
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

            this.interaction.register(set, {
                title: 'Window Curtains',
                hint: () => (this.breezeEnabled ? 'Gentle breeze ON (Click to pause)' : 'Breeze paused (Click for breeze)'),
                hitTarget: hitBox,
                onClick: () => {
                    this.breezeEnabled = !this.breezeEnabled
                }
            })
        }

        // North Window (-0.46) & West Window (+0.20)
        buildWindowSet(this.shell.northGroup, {
            pos: new THREE.Vector3(-0.46, 1.62, -ROOM.D * 0.5),
            rotY: 0,
            width: 1.34
        })
        buildWindowSet(this.shell.westGroup, {
            pos: new THREE.Vector3(-ROOM.W * 0.5, 1.62, 0.20),
            rotY: Math.PI * 0.5,
            width: 1.36
        })
    }

    buildWestWallElectronics() {
        const wx = -ROOM.W * 0.5 + 0.01
        const speakerGroup = new THREE.Group()
        speakerGroup.position.set(wx, 2.30, -0.96)
        this.shell.westGroup.add(speakerGroup)

        const speakerBody = new THREE.Mesh(
            new RoundedBoxGeometry(0.105, 0.21, 0.21, 3, 0.016),
            new THREE.MeshStandardMaterial({ color: '#1b1d24', roughness: 0.46, metalness: 0.16 })
        )
        speakerBody.castShadow = true
        speakerGroup.add(speakerBody)

        const trimRing = new THREE.Mesh(
            new THREE.TorusGeometry(0.068, 0.005, 10, 28),
            new THREE.MeshStandardMaterial({ color: '#585e6a', metalness: 0.72, roughness: 0.30 })
        )
        trimRing.rotation.y = Math.PI * 0.5
        trimRing.position.x = 0.054
        speakerGroup.add(trimRing)

        const speakerCone = new THREE.Mesh(
            new THREE.CylinderGeometry(0.066, 0.048, 0.016, 22),
            new THREE.MeshStandardMaterial({ color: '#242830', roughness: 0.58 })
        )
        speakerCone.rotation.z = Math.PI * 0.5
        speakerCone.position.x = 0.048
        speakerGroup.add(speakerCone)

        const dustCap = new THREE.Mesh(
            new THREE.SphereGeometry(0.022, 14, 10),
            new THREE.MeshStandardMaterial({ color: '#14161a', roughness: 0.36 })
        )
        dustCap.scale.x = 0.45
        dustCap.position.x = 0.053
        speakerGroup.add(dustCap)

        this.speakerLedMat = new THREE.MeshBasicMaterial({ color: '#38e2ff' })
        const led = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 8, 8), this.speakerLedMat)
        led.position.set(0.054, -0.078, 0.072)
        speakerGroup.add(led)

        // Chime Unit above speaker-switchboard column
        const chimeBox = new THREE.Mesh(
            new RoundedBoxGeometry(0.052, 0.11, 0.088, 3, 0.012),
            new THREE.MeshStandardMaterial({ color: '#efede8', roughness: 0.42 })
        )
        chimeBox.position.set(wx + 0.026, 2.48, -0.68)
        chimeBox.castShadow = true
        this.shell.westGroup.add(chimeBox)

        for (let l = -1; l <= 1; l++) {
            const louver = new THREE.Mesh(
                new THREE.BoxGeometry(0.008, 0.005, 0.052),
                new THREE.MeshStandardMaterial({ color: '#8f949a' })
            )
            louver.position.set(wx + 0.053, 2.48 + l * 0.016, -0.68)
            this.shell.westGroup.add(louver)
        }

        // Modular bedside wall switchboard with 3D rockers, red indicator tabs, 3-pin holes & USB brick
        const swMat = new THREE.MeshStandardMaterial({ color: '#f3f1ec', roughness: 0.4 })
        const pinHoleMat = new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.65 })
        const redStripeMat = new THREE.MeshStandardMaterial({ color: '#d9483b', roughness: 0.42 })

        const socketPlate = new THREE.Mesh(new RoundedBoxGeometry(0.022, 0.115, 0.16, 2, 0.005), swMat)
        socketPlate.position.set(wx + 0.01, 1.44, -1.02)
        this.shell.westGroup.add(socketPlate)

        for (const sz of [-1.07, -1.045]) {
            const rocker = new THREE.Mesh(new RoundedBoxGeometry(0.012, 0.026, 0.016, 1, 0.002), swMat)
            rocker.position.set(wx + 0.02, 1.44, sz)
            rocker.rotation.z = 0.15
            const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.004, 0.012), redStripeMat)
            stripe.position.set(wx + 0.026, 1.451, sz)
            this.shell.westGroup.add(rocker, stripe)
        }
        for (const [dy, dz] of [[0.012, 0], [-0.008, -0.012], [-0.008, 0.012]]) {
            const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.006, 8), pinHoleMat)
            hole.rotation.z = Math.PI * 0.5
            hole.position.set(wx + 0.021, 1.44 + dy, -0.955 + dz)
            this.shell.westGroup.add(hole)
        }

        const adapter = new THREE.Mesh(
            new RoundedBoxGeometry(0.048, 0.048, 0.046, 2, 0.007),
            new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.4 })
        )
        adapter.position.set(wx + 0.038, 1.44, -0.985)
        adapter.castShadow = true
        this.shell.westGroup.add(adapter)

        const wireCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(wx + 0.02, 2.195, -0.96),
            new THREE.Vector3(wx + 0.022, 1.92, -0.88),
            new THREE.Vector3(wx + 0.02, 1.60, -0.94),
            new THREE.Vector3(wx + 0.038, 1.44, -0.985)
        ])
        const wire = new THREE.Mesh(
            new THREE.TubeGeometry(wireCurve, 20, 0.0045, 6, false),
            new THREE.MeshStandardMaterial({ color: '#26282e', roughness: 0.65 })
        )
        this.shell.westGroup.add(wire)

        this.interaction.register(speakerGroup, {
            title: 'Wall Speaker',
            hint: () => (this.speakerActive ? 'Playing soft chime (Click to mute)' : 'Click to pulse chime & LED'),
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
        this.bulbGroup.position.set(-ROOM.W * 0.5 + 0.02, 2.40, 1.06)
        this.shell.westGroup.add(this.bulbGroup)

        const holderPlate = new THREE.Mesh(
            new THREE.CylinderGeometry(0.052, 0.058, 0.024, 20),
            new THREE.MeshStandardMaterial({ color: '#eceee9', roughness: 0.38 })
        )
        holderPlate.rotation.z = -Math.PI * 0.5
        this.bulbGroup.add(holderPlate)

        const neck = new THREE.Mesh(
            new THREE.CylinderGeometry(0.032, 0.038, 0.054, 16),
            new THREE.MeshStandardMaterial({ color: '#e6e8ea', roughness: 0.35 })
        )
        neck.rotation.z = -Math.PI * 0.5
        neck.rotation.y = 0.25
        neck.position.set(0.032, -0.01, 0)
        this.bulbGroup.add(neck)

        const collarRing = new THREE.Mesh(
            new THREE.TorusGeometry(0.036, 0.005, 8, 18),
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
        const bulbDome = new THREE.Mesh(new THREE.SphereGeometry(0.056, 20, 16), this.bulbMat)
        bulbDome.position.set(0.072, -0.022, 0)
        this.bulbGroup.add(bulbDome)

        // Lightweight additive soft glow halo sprite (replaces expensive bloom/PointLight cube shadows!)
        this.bulbHaloMat = new THREE.SpriteMaterial({
            map: this.textures.items.glowHalo,
            color: '#ffd294',
            transparent: true,
            opacity: 0.52,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        })
        const halo = new THREE.Sprite(this.bulbHaloMat)
        halo.position.set(0.085, -0.024, 0)
        halo.scale.set(0.62, 0.62, 1)
        this.bulbGroup.add(halo)

        // Non-shadow PointLight gives instant warm wall illumination at ~0.02ms GPU cost
        this.bulbLight = new THREE.PointLight('#ffca88', 1.45, 7.5, 1.45)
        this.bulbLight.position.set(0.24, -0.06, 0)
        this.bulbGroup.add(this.bulbLight)

        const hitBox = new THREE.Mesh(
            new THREE.BoxGeometry(0.22, 0.22, 0.22),
            new THREE.MeshBasicMaterial({ visible: false })
        )
        hitBox.position.set(0.06, -0.01, 0)
        this.bulbGroup.add(hitBox)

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
        const t = elapsed * 0.0018
        const amp = this.breezeEnabled ? 1.0 : 0.0
        for (const u of this.windUniforms) {
            u.uTime.value = t
            u.uAmp.value = amp
        }

        if (this.speakerLedMat) {
            const pulse = this.speakerActive ? 0.7 + 0.3 * Math.sin(elapsed * 0.008) : 0.38
            this.speakerLedMat.color.setRGB(0.22 * pulse, 0.88 * pulse, 1.0 * pulse)
        }
    }
}
