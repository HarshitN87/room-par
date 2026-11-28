import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { ROOM } from '../../RoomConstants.js'
import { mergeStaticMeshes } from '../../Utils/BuildHelpers.js'

export default class MediaWallAndShelf {
    constructor(shell, textures, interaction) {
        this.shell = shell
        this.textures = textures
        this.interaction = interaction

        this.tvChannel = 0
        this.tvChannelNames = ['Cosmic Lounge', 'Bouncing Logo', 'Retro Sunset', 'Standby Off']
        this.bouncingLogo = { x: 135, y: 90, vx: 1.85, vy: 1.35 }
        this.lastTvDraw = -999
        this.standbyDrawn = false
        this.lastClockSec = -1

        this.staticEastGroup = new THREE.Group()
        this.shell.eastGroup.add(this.staticEastGroup)

        this.buildSmartTV()
        this.buildWallClock()
        this.buildShelfAndSwitchboards()

        // Batch all static frames, vents, outlets, clock hour batons, remote keys & brackets
        mergeStaticMeshes(this.staticEastGroup, {
            skipObjects: new Set([
                this.tvHitTarget,
                this.screenMesh,
                this.tvWallHalo,
                this.hourPivot,
                this.minPivot,
                this.secPivot
            ])
        })
    }

    buildSmartTV() {
        const tvGroup = new THREE.Group()
        tvGroup.position.set(ROOM.W * 0.5 - 0.048, 1.46, 0.02)
        tvGroup.rotation.y = -Math.PI * 0.5
        this.staticEastGroup.add(tvGroup)

        const tvW = 1.20
        const tvH = 0.70
        const chassisMat = new THREE.MeshStandardMaterial({ color: '#14151a', roughness: 0.34, metalness: 0.28 })
        const mountMat = new THREE.MeshStandardMaterial({ color: '#1c1f25', roughness: 0.48, metalness: 0.40 })
        const bezelInnerMat = new THREE.MeshStandardMaterial({ color: '#0c0d11', roughness: 0.28, metalness: 0.2 })

        // Heavy steel VESA wall plate, articulated arm, rear electronics box & top vent slots
        const wallPlate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.20, 0.016), mountMat)
        wallPlate.position.set(0, 0, -0.042)
        const mountArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.032), mountMat)
        mountArm.position.set(0, 0, -0.025)
        const rearElectronics = new THREE.Mesh(
            new RoundedBoxGeometry(tvW * 0.72, tvH * 0.56, 0.024, 2, 0.005),
            chassisMat
        )
        rearElectronics.position.set(0, -tvH * 0.12, -0.014)
        tvGroup.add(wallPlate, mountArm, rearElectronics)

        const frame = new THREE.Mesh(new RoundedBoxGeometry(tvW, tvH, 0.032, 3, 0.008), chassisMat)
        frame.castShadow = true
        this.tvHitTarget = frame
        tvGroup.add(frame)

        const innerBezel = new THREE.Mesh(
            new RoundedBoxGeometry(tvW - 0.02, tvH - 0.022, 0.012, 2, 0.003),
            bezelInnerMat
        )
        innerBezel.position.z = 0.011
        tvGroup.add(innerBezel)

        const irChin = new THREE.Mesh(
            new RoundedBoxGeometry(0.11, 0.016, 0.016, 2, 0.004),
            mountMat
        )
        irChin.position.set(0, -tvH * 0.5 - 0.006, 0.006)
        const irLed = new THREE.Mesh(
            new THREE.SphereGeometry(0.0032, 6, 6),
            new THREE.MeshBasicMaterial({ color: '#2bd4a8' })
        )
        irLed.position.set(0.022, -tvH * 0.5 - 0.007, 0.014)
        tvGroup.add(irChin, irLed)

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

        // Optimized 384x216 CanvasTexture reduces per-update CPU raster & GPU texture upload ~44%
        this.tvCanvas = document.createElement('canvas')
        this.tvCanvas.width = 384
        this.tvCanvas.height = 216
        this.tvCtx = this.tvCanvas.getContext('2d')

        this.cachedGrads = {}
        const w = this.tvCanvas.width
        const h = this.tvCanvas.height
        const cosmicBg = this.tvCtx.createLinearGradient(0, 0, w, h)
        cosmicBg.addColorStop(0, '#050814')
        cosmicBg.addColorStop(0.55, '#0b1428')
        cosmicBg.addColorStop(1, '#070b18')
        this.cachedGrads.cosmicBg = cosmicBg

        const sunsetBg = this.tvCtx.createLinearGradient(0, 0, 0, h)
        sunsetBg.addColorStop(0, '#140f33')
        sunsetBg.addColorStop(0.55, '#6e2760')
        sunsetBg.addColorStop(1, '#ff7750')
        this.cachedGrads.sunsetBg = sunsetBg

        const sheen = this.tvCtx.createLinearGradient(0, 0, w * 0.65, h)
        sheen.addColorStop(0, 'rgba(255, 255, 255, 0.08)')
        sheen.addColorStop(0.45, 'rgba(255, 255, 255, 0.018)')
        sheen.addColorStop(1, 'rgba(255, 255, 255, 0.0)')
        this.cachedGrads.sheen = sheen

        this.tvTexture = new THREE.CanvasTexture(this.tvCanvas)
        this.tvTexture.colorSpace = THREE.SRGBColorSpace
        this.tvTexture.minFilter = THREE.LinearFilter

        this.tvScreenMat = new THREE.MeshStandardMaterial({
            map: this.tvTexture,
            emissiveMap: this.tvTexture,
            emissive: new THREE.Color('#ffffff'),
            emissiveIntensity: 0.92,
            roughness: 0.38,
            metalness: 0.04
        })

        this.screenMesh = new THREE.Mesh(
            new THREE.PlaneGeometry(tvW - 0.034, tvH - 0.036),
            this.tvScreenMat
        )
        this.screenMesh.position.z = 0.017
        tvGroup.add(this.screenMesh)

        // Wall-parallel soft glow wash behind the TV
        this.tvWallHaloMat = new THREE.MeshBasicMaterial({
            map: this.textures.items.glowHalo,
            color: '#38d9c0',
            transparent: true,
            opacity: 0.44,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        })
        this.tvWallHalo = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 1.25), this.tvWallHaloMat)
        this.tvWallHalo.position.set(0, 0, -0.044)
        tvGroup.add(this.tvWallHalo)

        this.tvBounceLight = new THREE.PointLight('#38d9c0', 0.72, 2.8, 1.6)
        this.tvBounceLight.position.set(0, 0, 0.14)
        tvGroup.add(this.tvBounceLight)

        const ex = ROOM.W * 0.5 - 0.01
        const cableCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(ex - 0.024, 1.11, 0.19),
            new THREE.Vector3(ex - 0.008, 0.70, 0.38),
            new THREE.Vector3(ex - 0.006, 0.44, 0.58),
            new THREE.Vector3(ex - 0.024, 0.44, 0.805)
        ])
        const cable = new THREE.Mesh(
            new THREE.TubeGeometry(cableCurve, 20, 0.0052, 7, false),
            new THREE.MeshStandardMaterial({ color: '#e6e8ea', roughness: 0.55 })
        )
        this.staticEastGroup.add(cable)

        this.interaction.register(tvGroup, {
            title: 'Smart TV',
            hint: () => `Channel: ${this.tvChannelNames[this.tvChannel]} (Click to switch)`,
            hitTarget: frame,
            onClick: () => {
                this.tvChannel = (this.tvChannel + 1) % this.tvChannelNames.length
                this.standbyDrawn = false
                this.drawTvFrame(performance.now())
            }
        })
    }

    buildWallClock() {
        const clockGroup = new THREE.Group()
        clockGroup.position.set(ROOM.W * 0.5 - 0.026, 2.28, 0.00)
        clockGroup.rotation.y = -Math.PI * 0.5
        this.staticEastGroup.add(clockGroup)

        const outerMat = new THREE.MeshStandardMaterial({ color: '#1b1d23', roughness: 0.35, metalness: 0.35 })
        const chromeRingMat = new THREE.MeshStandardMaterial({ color: '#c4cad2', metalness: 0.82, roughness: 0.24 })

        const outerRim = new THREE.Mesh(new THREE.CylinderGeometry(0.208, 0.218, 0.044, 32), outerMat)
        outerRim.rotation.x = Math.PI * 0.5
        outerRim.castShadow = true
        clockGroup.add(outerRim)

        const innerMetallicRing = new THREE.Mesh(new THREE.TorusGeometry(0.184, 0.008, 8, 32), chromeRingMat)
        innerMetallicRing.position.z = 0.024
        clockGroup.add(innerMetallicRing)

        const dial = new THREE.Mesh(
            new THREE.CircleGeometry(0.180, 32),
            new THREE.MeshStandardMaterial({ map: this.textures.items.clockDial, roughness: 0.54 })
        )
        dial.position.z = 0.025
        clockGroup.add(dial)

        // 12 3D raised hour baton markers around the clock dial
        for (let h = 0; h < 12; h++) {
            const angle = (h * Math.PI * 2) / 12
            const isMajor = h % 3 === 0
            const baton = new THREE.Mesh(
                new THREE.BoxGeometry(isMajor ? 0.008 : 0.0045, isMajor ? 0.024 : 0.014, 0.003),
                isMajor ? outerMat : chromeRingMat
            )
            baton.position.set(Math.sin(angle) * 0.156, Math.cos(angle) * 0.156, 0.027)
            baton.rotation.z = -angle
            clockGroup.add(baton)
        }

        const handMat = new THREE.MeshStandardMaterial({ color: '#191b20', roughness: 0.4 })
        const secMat = new THREE.MeshStandardMaterial({ color: '#de4538', roughness: 0.35 })

        this.hourPivot = new THREE.Group()
        this.hourPivot.position.z = 0.029
        const hourHand = new THREE.Mesh(new RoundedBoxGeometry(0.013, 0.092, 0.004, 1, 0.002), handMat)
        hourHand.position.y = 0.036
        this.hourPivot.add(hourHand)
        clockGroup.add(this.hourPivot)

        this.minPivot = new THREE.Group()
        this.minPivot.position.z = 0.032
        const minHand = new THREE.Mesh(new RoundedBoxGeometry(0.009, 0.132, 0.004, 1, 0.002), handMat)
        minHand.position.y = 0.054
        this.minPivot.add(minHand)
        clockGroup.add(this.minPivot)

        this.secPivot = new THREE.Group()
        this.secPivot.position.z = 0.035
        const secHand = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.154, 0.003), secMat)
        secHand.position.y = 0.046
        this.secPivot.add(secHand)
        clockGroup.add(this.secPivot)

        const centerCap = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 10), secMat)
        centerCap.position.z = 0.037
        clockGroup.add(centerCap)
    }

    buildShelfAndSwitchboards() {
        const ex = ROOM.W * 0.5
        const shelfGroup = new THREE.Group()
        shelfGroup.position.set(ex - 0.12, 1.48, 0.86)
        this.staticEastGroup.add(shelfGroup)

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

        // Framed carved miniature temple shrine plaque + ornate Lathe brass diya with wick & flame bead
        const ornamentGroup = new THREE.Group()
        ornamentGroup.position.set(0.02, 0.013, -0.02)
        ornamentGroup.rotation.y = 0.14
        shelfGroup.add(ornamentGroup)

        const goldMat = new THREE.MeshStandardMaterial({ color: '#c49644', metalness: 0.65, roughness: 0.34 })
        const darkWalnutMat = new THREE.MeshStandardMaterial({ color: '#472617', roughness: 0.45 })
        const parchmentMat = new THREE.MeshStandardMaterial({ color: '#ebd5a8', roughness: 0.64 })
        const flameMat = new THREE.MeshBasicMaterial({ color: '#ffaa38' })

        const miniFrame = new THREE.Mesh(new RoundedBoxGeometry(0.024, 0.145, 0.12, 2, 0.005), darkWalnutMat)
        miniFrame.position.set(0.03, 0.072, 0)
        miniFrame.rotation.z = -0.08
        miniFrame.castShadow = true
        const templeCrest = new THREE.Mesh(new RoundedBoxGeometry(0.020, 0.022, 0.076, 2, 0.006), goldMat)
        templeCrest.position.set(0.026, 0.148, 0)
        templeCrest.rotation.z = -0.08
        const innerGold = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.115, 0.092), goldMat)
        innerGold.position.set(0.021, 0.072, 0)
        innerGold.rotation.z = -0.08
        const plaqueArt = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.095, 0.072), parchmentMat)
        plaqueArt.position.set(0.016, 0.072, 0)
        plaqueArt.rotation.z = -0.08
        ornamentGroup.add(miniFrame, templeCrest, innerGold, plaqueArt)

        const diyaPoints = [
            new THREE.Vector2(0.001, 0.0),
            new THREE.Vector2(0.024, 0.0),
            new THREE.Vector2(0.020, 0.006),
            new THREE.Vector2(0.010, 0.014),
            new THREE.Vector2(0.012, 0.019),
            new THREE.Vector2(0.026, 0.032),
            new THREE.Vector2(0.022, 0.034),
            new THREE.Vector2(0.008, 0.024),
            new THREE.Vector2(0.001, 0.024)
        ]
        const diyaMesh = new THREE.Mesh(new THREE.LatheGeometry(diyaPoints, 16), goldMat)
        diyaMesh.position.set(-0.04, 0, 0.01)
        diyaMesh.castShadow = true
        const diyaFlame = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 6, 6), flameMat)
        diyaFlame.scale.y = 1.6
        diyaFlame.position.set(-0.056, 0.036, 0.01)
        ornamentGroup.add(diyaMesh, diyaFlame)

        // Detailed TV Remote Control (D-pad ring, power button, color buttons & key rows)
        const remoteGroup = new THREE.Group()
        remoteGroup.position.set(-0.02, 0.02, 0.125)
        remoteGroup.rotation.y = -0.22
        shelfGroup.add(remoteGroup)

        const remoteBody = new THREE.Mesh(
            new RoundedBoxGeometry(0.036, 0.014, 0.125, 2, 0.004),
            bracketMat
        )
        remoteGroup.add(remoteBody)

        const redMat = new THREE.MeshStandardMaterial({ color: '#d9483b', roughness: 0.45 })
        const keyGreyMat = new THREE.MeshStandardMaterial({ color: '#505662', roughness: 0.45 })
        const pwrBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.003, 8), redMat)
        pwrBtn.position.set(-0.008, 0.0075, -0.046)
        const dPad = new THREE.Mesh(new THREE.TorusGeometry(0.0085, 0.0022, 6, 12), keyGreyMat)
        dPad.rotation.x = Math.PI * 0.5
        dPad.position.set(0, 0.0078, -0.014)
        remoteGroup.add(pwrBtn, dPad)
        for (let r = 0; r < 3; r++) {
            const kBar = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.0025, 0.006), keyGreyMat)
            kBar.position.set(0, 0.0075, 0.012 + r * 0.014)
            remoteGroup.add(kBar)
        }

        // Upper modular switchboard + USB adapter & pin holes
        const swMat = new THREE.MeshStandardMaterial({ color: '#f3f1ec', roughness: 0.4 })
        const pinHoleMat = new THREE.MeshStandardMaterial({ color: '#1a1c22', roughness: 0.65 })

        const swBoard = new THREE.Mesh(new RoundedBoxGeometry(0.022, 0.14, 0.165, 2, 0.005), swMat)
        swBoard.position.set(ex - 0.011, 1.12, 0.88)
        this.staticEastGroup.add(swBoard)

        for (const sz of [0.82, 0.845]) {
            const sw = new THREE.Mesh(new RoundedBoxGeometry(0.012, 0.025, 0.016, 1, 0.002), swMat)
            sw.position.set(ex - 0.02, 1.12, sz)
            sw.rotation.z = -0.14
            const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.004, 0.012), redMat)
            stripe.position.set(ex - 0.026, 1.13, sz)
            this.staticEastGroup.add(sw, stripe)
        }
        for (const [dy, dz] of [[0.012, 0], [-0.008, -0.011], [-0.008, 0.011]]) {
            const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.006, 8), pinHoleMat)
            hole.rotation.z = Math.PI * 0.5
            hole.position.set(ex - 0.021, 1.12 + dy, 0.874 + dz)
            this.staticEastGroup.add(hole)
        }

        const charger = new THREE.Mesh(new RoundedBoxGeometry(0.056, 0.052, 0.044, 2, 0.007), bracketMat)
        charger.position.set(ex - 0.038, 1.11, 0.905)
        charger.castShadow = true
        this.staticEastGroup.add(charger)

        // Lower 3D beveled TV outlet box with crisp protrusion, rocker bezel & chunky 3-pin plug head
        const lowSocket = new THREE.Mesh(new RoundedBoxGeometry(0.030, 0.112, 0.146, 2, 0.006), swMat)
        lowSocket.position.set(ex - 0.015, 0.44, 0.82)
        lowSocket.castShadow = true
        const lowSwitch = new THREE.Mesh(new RoundedBoxGeometry(0.014, 0.028, 0.018, 1, 0.002), swMat)
        lowSwitch.position.set(ex - 0.028, 0.44, 0.86)
        lowSwitch.rotation.z = -0.14
        const lowStripe = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.005, 0.014), redMat)
        lowStripe.position.set(ex - 0.034, 0.452, 0.86)
        const tvPlug = new THREE.Mesh(new RoundedBoxGeometry(0.040, 0.044, 0.044, 2, 0.007), swMat)
        tvPlug.position.set(ex - 0.035, 0.44, 0.802)
        const plugCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.009, 0.016, 10), keyGreyMat)
        plugCollar.rotation.z = Math.PI * 0.5
        plugCollar.position.set(ex - 0.056, 0.44, 0.802)
        this.staticEastGroup.add(lowSocket, lowSwitch, lowStripe, tvPlug, plugCollar)
    }

    drawTvFrame(elapsed) {
        const ctx = this.tvCtx
        const w = this.tvCanvas.width
        const h = this.tvCanvas.height
        const t = elapsed * 0.001

        if (this.tvChannel === 3) {
            if (this.standbyDrawn) return
            ctx.fillStyle = '#07080c'
            ctx.fillRect(0, 0, w, h)
            ctx.fillStyle = '#ef3c4d'
            ctx.beginPath()
            ctx.arc(w - 14, h - 11, 2.8, 0, Math.PI * 2)
            ctx.fill()
            this.tvScreenMat.emissiveIntensity = 0.08
            this.tvBounceLight.intensity = 0.02
            if (this.tvWallHaloMat) this.tvWallHaloMat.opacity = 0.02
            this.tvTexture.needsUpdate = true
            this.standbyDrawn = true
            return
        }

        this.standbyDrawn = false
        this.tvScreenMat.emissiveIntensity = 0.92
        if (this.tvWallHaloMat) this.tvWallHaloMat.opacity = 0.44

        if (this.tvChannel === 0) {
            ctx.fillStyle = this.cachedGrads.cosmicBg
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
                    const y = 102 + b * 18 + Math.sin(x * 0.018 + t * (1.1 + b * 0.22) + b * 1.4) * 20
                    ctx.lineTo(x, y)
                }
                ctx.lineTo(w, h)
                ctx.closePath()
                ctx.fillStyle = ribbonColors[b]
                ctx.fill()
            }

            for (let p = 0; p < 12; p++) {
                const px = ((p * 67 + t * (9 + (p % 4) * 3)) % (w + 16)) - 8
                const py = ((p * 41 - t * (6 + (p % 3) * 2)) % h + h) % h
                ctx.fillStyle = `rgba(220, 242, 255, ${0.18 + 0.14 * Math.sin(t * 2 + p)})`
                ctx.beginPath()
                ctx.arc(px, py, 1.1 + (p % 2) * 0.8, 0, Math.PI * 2)
                ctx.fill()
            }

            this.bouncingLogo.x += this.bouncingLogo.vx * 0.85
            this.bouncingLogo.y += this.bouncingLogo.vy * 0.85
            if (this.bouncingLogo.x > w - 102 || this.bouncingLogo.x < 10) this.bouncingLogo.vx *= -1
            if (this.bouncingLogo.y > h - 42 || this.bouncingLogo.y < 10) this.bouncingLogo.vy *= -1

            const hue = (186 + Math.sin(t * 0.55) * 38) % 360
            ctx.fillStyle = `hsla(${hue}, 78%, 46%, 0.24)`
            ctx.beginPath()
            ctx.roundRect(this.bouncingLogo.x - 3, this.bouncingLogo.y - 3, 98, 36, 9)
            ctx.fill()

            ctx.fillStyle = `hsl(${hue}, 78%, 48%)`
            ctx.beginPath()
            ctx.roundRect(this.bouncingLogo.x, this.bouncingLogo.y, 92, 30, 8)
            ctx.fill()

            ctx.fillStyle = '#ffffff'
            ctx.font = '700 12px Space Grotesk, sans-serif'
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.fillText('MY ROOM 3D', this.bouncingLogo.x + 46, this.bouncingLogo.y + 16)

            for (let bar = 0; bar < 5; bar++) {
                const bh = 6 + (Math.sin(t * 4.2 + bar * 1.3) * 0.5 + 0.5) * 14
                ctx.fillStyle = `hsla(${hue + bar * 12}, 85%, 68%, 0.65)`
                ctx.fillRect(14 + bar * 7, h - 12 - bh, 4, bh)
            }

            this.tvBounceLight.color.setHSL(hue / 360, 0.78, 0.58)
            this.tvBounceLight.intensity = 0.72
            if (this.tvWallHaloMat) this.tvWallHaloMat.color.copy(this.tvBounceLight.color)
        } else if (this.tvChannel === 1) {
            ctx.fillStyle = '#090b16'
            ctx.fillRect(0, 0, w, h)

            this.bouncingLogo.x += this.bouncingLogo.vx
            this.bouncingLogo.y += this.bouncingLogo.vy
            if (this.bouncingLogo.x > w - 96 || this.bouncingLogo.x < 8) this.bouncingLogo.vx *= -1
            if (this.bouncingLogo.y > h - 38 || this.bouncingLogo.y < 8) this.bouncingLogo.vy *= -1

            const hue = (t * 45) % 360
            ctx.fillStyle = `hsl(${hue}, 82%, 54%)`
            ctx.beginPath()
            ctx.roundRect(this.bouncingLogo.x, this.bouncingLogo.y, 88, 32, 8)
            ctx.fill()

            ctx.fillStyle = '#ffffff'
            ctx.font = '700 13px Space Grotesk, sans-serif'
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.fillText('MY ROOM 3D', this.bouncingLogo.x + 44, this.bouncingLogo.y + 17)

            this.tvBounceLight.color.setHSL(hue / 360, 0.85, 0.6)
            this.tvBounceLight.intensity = 0.58
        } else {
            ctx.fillStyle = this.cachedGrads.sunsetBg
            ctx.fillRect(0, 0, w, h)

            const sunY = 92 + Math.sin(t * 0.7) * 4.5
            ctx.fillStyle = '#ff6b72'
            ctx.beginPath()
            ctx.arc(w * 0.5, sunY, 40, 0, Math.PI * 2)
            ctx.fill()

            ctx.fillStyle = '#25103d'
            ctx.fillRect(0, 129, w, h - 129)
            ctx.strokeStyle = 'rgba(255, 110, 190, 0.44)'
            ctx.lineWidth = 1.5
            for (let y = 135; y < h; y += 12) {
                ctx.beginPath()
                ctx.moveTo(0, y + ((t * 14) % 12))
                ctx.lineTo(w, y + ((t * 14) % 12))
                ctx.stroke()
            }

            this.tvBounceLight.color.set('#ff6b98')
            this.tvBounceLight.intensity = 0.58
        }

        ctx.fillStyle = this.cachedGrads.sheen
        ctx.fillRect(0, 0, w, h)
        this.tvTexture.needsUpdate = true
    }

    update(elapsed) {
        const now = new Date()
        const s = now.getSeconds()
        if (s !== this.lastClockSec) {
            this.lastClockSec = s
            const mins = now.getMinutes() + s / 60
            const hrs = (now.getHours() % 12) + mins / 60
            if (this.secPivot) this.secPivot.rotation.z = -(s / 60) * Math.PI * 2
            if (this.minPivot) this.minPivot.rotation.z = -(mins / 60) * Math.PI * 2
            if (this.hourPivot) this.hourPivot.rotation.z = -(hrs / 12) * Math.PI * 2
        }

        if (elapsed - this.lastTvDraw > 65) {
            this.lastTvDraw = elapsed
            this.drawTvFrame(elapsed)
        }
    }
}
