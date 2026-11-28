import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { ROOM } from '../../RoomConstants.js'

export default class MediaWallAndShelf {
    constructor(shell, textures, interaction) {
        this.shell = shell
        this.textures = textures
        this.interaction = interaction

        this.tvChannel = 0
        this.tvChannelNames = ['Cosmic Lounge', 'Bouncing Logo', 'Retro Sunset', 'Standby Off']
        this.bouncingLogo = { x: 180, y: 120, vx: 2.3, vy: 1.7 }
        this.lastTvDraw = 0

        this.buildSmartTV()
        this.buildWallClock()
        this.buildShelfAndSwitchboards()
    }

    buildSmartTV() {
        const tvGroup = new THREE.Group()
        tvGroup.position.set(ROOM.W * 0.5 - 0.048, 1.46, 0.02)
        tvGroup.rotation.y = -Math.PI * 0.5
        this.shell.eastGroup.add(tvGroup)

        const tvW = 1.20
        const tvH = 0.70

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
            new THREE.MeshStandardMaterial({ color: '#14151a', roughness: 0.34, metalness: 0.28 })
        )
        frame.castShadow = true
        tvGroup.add(frame)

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

        // Cache reusable gradients so drawTvFrame avoids per-frame heap allocations!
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
            roughness: 0.84,
            metalness: 0.0
        })

        const screenMesh = new THREE.Mesh(
            new THREE.PlaneGeometry(tvW - 0.034, tvH - 0.036),
            this.tvScreenMat
        )
        screenMesh.position.z = 0.017
        tvGroup.add(screenMesh)

        // Wall-parallel soft glow wash behind the TV (PlaneGeometry prevents Sprite billboarding over screen)
        this.tvWallHaloMat = new THREE.MeshBasicMaterial({
            map: this.textures.items.glowHalo,
            color: '#38d9c0',
            transparent: true,
            opacity: 0.44,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        })
        const tvWallHalo = new THREE.Mesh(
            new THREE.PlaneGeometry(1.95, 1.25),
            this.tvWallHaloMat
        )
        tvWallHalo.position.set(0, 0, -0.044)
        tvGroup.add(tvWallHalo)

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
            new THREE.TubeGeometry(cableCurve, 22, 0.0052, 8, false),
            new THREE.MeshStandardMaterial({ color: '#e6e8ea', roughness: 0.55 })
        )
        this.shell.eastGroup.add(cable)

        this.interaction.register(tvGroup, {
            title: 'Smart TV',
            hint: () => `Channel: ${this.tvChannelNames[this.tvChannel]} (Click to switch)`,
            hitTarget: frame,
            onClick: () => {
                this.tvChannel = (this.tvChannel + 1) % this.tvChannelNames.length
                this.drawTvFrame(performance.now())
            }
        })
    }

    buildWallClock() {
        const clockGroup = new THREE.Group()
        clockGroup.position.set(ROOM.W * 0.5 - 0.026, 2.28, 0.00)
        clockGroup.rotation.y = -Math.PI * 0.5
        this.shell.eastGroup.add(clockGroup)

        const outerRim = new THREE.Mesh(
            new THREE.CylinderGeometry(0.206, 0.216, 0.044, 36),
            new THREE.MeshStandardMaterial({ color: '#1b1d23', roughness: 0.35, metalness: 0.35 })
        )
        outerRim.rotation.x = Math.PI * 0.5
        outerRim.castShadow = true
        clockGroup.add(outerRim)

        const innerMetallicRing = new THREE.Mesh(
            new THREE.TorusGeometry(0.184, 0.008, 10, 36),
            new THREE.MeshStandardMaterial({ color: '#b8bec6', metalness: 0.8, roughness: 0.26 })
        )
        innerMetallicRing.position.z = 0.024
        clockGroup.add(innerMetallicRing)

        const dial = new THREE.Mesh(
            new THREE.CircleGeometry(0.180, 36),
            new THREE.MeshStandardMaterial({ map: this.textures.items.clockDial, roughness: 0.54 })
        )
        dial.position.z = 0.025
        clockGroup.add(dial)

        const handMat = new THREE.MeshStandardMaterial({ color: '#191b20', roughness: 0.4 })
        const secMat = new THREE.MeshStandardMaterial({ color: '#de4538', roughness: 0.35 })

        this.hourPivot = new THREE.Group()
        this.hourPivot.position.z = 0.029
        const hourHand = new THREE.Mesh(new RoundedBoxGeometry(0.013, 0.092, 0.004, 1, 0.002), handMat)
        hourHand.position.y = 0.038
        this.hourPivot.add(hourHand)
        clockGroup.add(this.hourPivot)

        this.minPivot = new THREE.Group()
        this.minPivot.position.z = 0.032
        const minHand = new THREE.Mesh(new RoundedBoxGeometry(0.009, 0.132, 0.004, 1, 0.002), handMat)
        minHand.position.y = 0.056
        this.minPivot.add(minHand)
        clockGroup.add(this.minPivot)

        this.secPivot = new THREE.Group()
        this.secPivot.position.z = 0.035
        const secHand = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.150, 0.003), secMat)
        secHand.position.y = 0.054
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

        // Framed miniature gilded shrine plaque & turned LatheGeometry brass diya
        const ornamentGroup = new THREE.Group()
        ornamentGroup.position.set(0.02, 0.013, -0.02)
        ornamentGroup.rotation.y = 0.14
        shelfGroup.add(ornamentGroup)

        const goldMat = new THREE.MeshStandardMaterial({ color: '#c49644', metalness: 0.65, roughness: 0.34 })
        const darkWalnutMat = new THREE.MeshStandardMaterial({ color: '#472617', roughness: 0.45 })
        const parchmentMat = new THREE.MeshStandardMaterial({ color: '#ebd5a8', roughness: 0.64 })

        const miniFrame = new THREE.Mesh(new RoundedBoxGeometry(0.024, 0.145, 0.12, 2, 0.005), darkWalnutMat)
        miniFrame.position.set(0.03, 0.072, 0)
        miniFrame.rotation.z = -0.08
        miniFrame.castShadow = true
        const innerGold = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.115, 0.092), goldMat)
        innerGold.position.set(0.021, 0.072, 0)
        innerGold.rotation.z = -0.08
        const plaqueArt = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.095, 0.072), parchmentMat)
        plaqueArt.position.set(0.016, 0.072, 0)
        plaqueArt.rotation.z = -0.08
        ornamentGroup.add(miniFrame, innerGold, plaqueArt)

        // Turned LatheGeometry brass diya lamp profile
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
        const diyaMesh = new THREE.Mesh(new THREE.LatheGeometry(diyaPoints, 18), goldMat)
        diyaMesh.position.set(-0.04, 0, 0.01)
        diyaMesh.castShadow = true
        ornamentGroup.add(diyaMesh)

        // Detailed TV Remote Control with tactile button grid & power dot
        const remoteGroup = new THREE.Group()
        remoteGroup.position.set(-0.02, 0.02, 0.125)
        remoteGroup.rotation.y = -0.22
        shelfGroup.add(remoteGroup)

        const remoteBody = new THREE.Mesh(
            new RoundedBoxGeometry(0.036, 0.014, 0.125, 2, 0.004),
            new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.4 })
        )
        remoteGroup.add(remoteBody)

        const pwrBtn = new THREE.Mesh(
            new THREE.CylinderGeometry(0.003, 0.003, 0.003, 8),
            new THREE.MeshStandardMaterial({ color: '#d9483b', roughness: 0.45 })
        )
        pwrBtn.position.set(-0.008, 0.0075, -0.046)
        const dPad = new THREE.Mesh(
            new THREE.TorusGeometry(0.0085, 0.0022, 6, 12),
            new THREE.MeshStandardMaterial({ color: '#454a54', roughness: 0.45 })
        )
        dPad.rotation.x = Math.PI * 0.5
        dPad.position.set(0, 0.0078, -0.012)
        remoteGroup.add(pwrBtn, dPad)

        // Upper modular switchboard + USB adapter & pin holes
        const swMat = new THREE.MeshStandardMaterial({ color: '#f3f1ec', roughness: 0.4 })
        const pinHoleMat = new THREE.MeshStandardMaterial({ color: '#1a1c22', roughness: 0.65 })
        const redAccentMat = new THREE.MeshStandardMaterial({ color: '#d9483b', roughness: 0.42 })

        const swBoard = new THREE.Mesh(new RoundedBoxGeometry(0.022, 0.14, 0.165, 2, 0.005), swMat)
        swBoard.position.set(ex - 0.011, 1.12, 0.88)
        this.shell.eastGroup.add(swBoard)

        for (const sz of [0.82, 0.845]) {
            const sw = new THREE.Mesh(new RoundedBoxGeometry(0.012, 0.025, 0.016, 1, 0.002), swMat)
            sw.position.set(ex - 0.02, 1.12, sz)
            sw.rotation.z = -0.14
            const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.004, 0.012), redAccentMat)
            stripe.position.set(ex - 0.026, 1.13, sz)
            this.shell.eastGroup.add(sw, stripe)
        }
        for (const [dy, dz] of [[0.012, 0], [-0.008, -0.011], [-0.008, 0.011]]) {
            const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.006, 8), pinHoleMat)
            hole.rotation.z = Math.PI * 0.5
            hole.position.set(ex - 0.021, 1.12 + dy, 0.874 + dz)
            this.shell.eastGroup.add(hole)
        }

        const charger = new THREE.Mesh(
            new RoundedBoxGeometry(0.056, 0.052, 0.044, 2, 0.007),
            new THREE.MeshStandardMaterial({ color: '#17191e', roughness: 0.4 })
        )
        charger.position.set(ex - 0.038, 1.11, 0.905)
        charger.castShadow = true
        this.shell.eastGroup.add(charger)

        // Lower 3D beveled TV outlet box with crisp protrusion, rocker bezel & chunky 3-pin plug head
        const lowSocket = new THREE.Mesh(new RoundedBoxGeometry(0.030, 0.112, 0.146, 2, 0.006), swMat)
        lowSocket.position.set(ex - 0.015, 0.44, 0.82)
        lowSocket.castShadow = true
        this.shell.eastGroup.add(lowSocket)

        const lowSwitch = new THREE.Mesh(new RoundedBoxGeometry(0.014, 0.028, 0.018, 1, 0.002), swMat)
        lowSwitch.position.set(ex - 0.028, 0.44, 0.86)
        lowSwitch.rotation.z = -0.14
        const lowStripe = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.005, 0.014), redAccentMat)
        lowStripe.position.set(ex - 0.034, 0.452, 0.86)
        const tvPlug = new THREE.Mesh(
            new RoundedBoxGeometry(0.040, 0.044, 0.044, 2, 0.007),
            new THREE.MeshStandardMaterial({ color: '#eceee9', roughness: 0.38 })
        )
        tvPlug.position.set(ex - 0.035, 0.44, 0.802)
        const plugCollar = new THREE.Mesh(
            new THREE.CylinderGeometry(0.007, 0.009, 0.016, 10),
            new THREE.MeshStandardMaterial({ color: '#c4c7cc', roughness: 0.48 })
        )
        plugCollar.rotation.z = Math.PI * 0.5
        plugCollar.position.set(ex - 0.056, 0.44, 0.802)
        this.shell.eastGroup.add(lowSwitch, lowStripe, tvPlug, plugCollar)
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
            if (this.tvWallHaloMat) this.tvWallHaloMat.opacity = 0.02
            this.tvTexture.needsUpdate = true
            return
        }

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
                for (let x = 0; x <= w; x += 16) {
                    const y = 135 + b * 24 + Math.sin(x * 0.014 + t * (1.1 + b * 0.22) + b * 1.4) * 26
                    ctx.lineTo(x, y)
                }
                ctx.lineTo(w, h)
                ctx.closePath()
                ctx.fillStyle = ribbonColors[b]
                ctx.fill()
            }

            for (let p = 0; p < 16; p++) {
                const px = ((p * 89 + t * (12 + (p % 4) * 4)) % (w + 20)) - 10
                const py = ((p * 53 - t * (8 + (p % 3) * 3)) % h + h) % h
                ctx.fillStyle = `rgba(220, 242, 255, ${0.18 + 0.14 * Math.sin(t * 2 + p)})`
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

            for (let bar = 0; bar < 5; bar++) {
                const bh = 8 + (Math.sin(t * 4.2 + bar * 1.3) * 0.5 + 0.5) * 18
                ctx.fillStyle = `hsla(${hue + bar * 12}, 85%, 68%, 0.65)`
                ctx.fillRect(18 + bar * 9, h - 16 - bh, 5, bh)
            }

            this.tvBounceLight.color.setHSL(hue / 360, 0.78, 0.58)
            this.tvBounceLight.intensity = 0.72
            if (this.tvWallHaloMat) this.tvWallHaloMat.color.copy(this.tvBounceLight.color)
        } else if (this.tvChannel === 1) {
            ctx.fillStyle = '#090b16'
            ctx.fillRect(0, 0, w, h)

            this.bouncingLogo.x += this.bouncingLogo.vx
            this.bouncingLogo.y += this.bouncingLogo.vy
            if (this.bouncingLogo.x > w - 125 || this.bouncingLogo.x < 10) this.bouncingLogo.vx *= -1
            if (this.bouncingLogo.y > h - 50 || this.bouncingLogo.y < 10) this.bouncingLogo.vy *= -1

            const hue = (t * 45) % 360
            ctx.fillStyle = `hsl(${hue}, 82%, 54%)`
            ctx.beginPath()
            ctx.roundRect(this.bouncingLogo.x, this.bouncingLogo.y, 118, 42, 10)
            ctx.fill()

            ctx.fillStyle = '#ffffff'
            ctx.font = '700 18px Space Grotesk, sans-serif'
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.fillText('MY ROOM 3D', this.bouncingLogo.x + 59, this.bouncingLogo.y + 22)

            this.tvBounceLight.color.setHSL(hue / 360, 0.85, 0.6)
            this.tvBounceLight.intensity = 0.58
        } else {
            ctx.fillStyle = this.cachedGrads.sunsetBg
            ctx.fillRect(0, 0, w, h)

            const sunY = 122 + Math.sin(t * 0.7) * 6
            ctx.fillStyle = '#ff6b72'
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
            this.tvBounceLight.intensity = 0.58
        }

        ctx.fillStyle = this.cachedGrads.sheen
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

        if (elapsed - this.lastTvDraw > 45) {
            this.lastTvDraw = elapsed
            this.drawTvFrame(elapsed)
        }
    }
}
