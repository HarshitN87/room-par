import * as THREE from 'three'
import { ROOM } from './RoomConstants.js'

export default class Textures {
    constructor(renderer) {
        this.maxAnisotropy = renderer ? Math.min(renderer.capabilities.getMaxAnisotropy(), 4) : 4
        this.items = {}
        this.generateAll()
    }

    createCanvas(width, height) {
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        return { canvas, ctx: canvas.getContext('2d') }
    }

    toTexture(canvas, { srgb = true, repeat = [1, 1], wrap = THREE.RepeatWrapping, channel = 0 } = {}) {
        const tex = new THREE.CanvasTexture(canvas)
        tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
        tex.wrapS = wrap
        tex.wrapT = wrap
        tex.repeat.set(repeat[0], repeat[1])
        tex.anisotropy = this.maxAnisotropy
        tex.channel = channel
        tex.needsUpdate = true
        return tex
    }

    hash(n) {
        const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123
        return x - Math.floor(x)
    }

    generateAll() {
        this.generateFloorTiles()
        this.generateFloorAo()
        this.generateHoneyWood()
        this.generateDarkWood()
        this.generateSteelAlmirah()
        this.generateBedsheet()
        this.generateQuilt()
        this.generateCurtains()
        this.generatePortrait()
        this.generateWallPlaster()
        this.generateWallAoMaps()
        this.generateCorridorTiles()
        this.generateClockDial()
        this.generateGiftBox()
        this.generateEnergySticker()
        this.generateContactAndGlowMaps()
        this.generatePillowTextures()
        this.generateIronSoleplate()
    }

    generateFloorTiles() {
        const size = 1024
        const half = size / 2
        const { canvas: cCol, ctx } = this.createCanvas(size, size)
        const { canvas: cRough, ctx: rCtx } = this.createCanvas(size, size)
        const { canvas: cBump, ctx: bCtx } = this.createCanvas(size, size)

        ctx.fillStyle = '#cbb99d'
        ctx.fillRect(0, 0, size, size)
        // High matte-satin glaze (~0.76 roughness map) keeps floor tiles warm & vibrant without directional specular glare!
        rCtx.fillStyle = '#c4c4c4'
        rCtx.fillRect(0, 0, size, size)
        bCtx.fillStyle = '#bababa'
        bCtx.fillRect(0, 0, size, size)

        // Authentic single-motif 600mm geometric 3D-bevel pinwheel tile matching video frames (frame_001, frame_033):
        // Four tiles meet at corners to form the 3D faceted 4-point cross-star between every cluster of pinwheels.
        const drawTile = (ox, oy, s, rotStep = 0) => {
            const cx = ox + s * 0.5
            const cy = oy + s * 0.5
            const h = s * 0.5
            const m = s * 0.145
            const mInner = s * 0.188

            ctx.fillStyle = '#c4b194'
            ctx.fillRect(ox, oy, s, s)

            // 1. 8 outer mitered 3D bevel triangles (2 per corner meeting on corner-to-center diagonals)
            // Pairs across 4 adjacent tiles form the raised/chiseled 4-point cross star between pinwheels.
            const cornerFacets = [
                // Top-left corner (0,0) -> (h,0) & (0,h)
                [[ox, oy], [ox + h, oy], [cx, cy], '#745a40'],
                [[ox, oy], [ox, oy + h], [cx, cy], '#cab99e'],
                // Top-right corner (s,0) -> (h,0) & (s,h)
                [[ox + s, oy], [ox + h, oy], [cx, cy], '#9b815f'],
                [[ox + s, oy], [ox + s, oy + h], [cx, cy], '#58422f'],
                // Bottom-right corner (s,s) -> (s,h) & (h,s)
                [[ox + s, oy + s], [ox + s, oy + h], [cx, cy], '#947856'],
                [[ox + s, oy + s], [ox + h, oy + s], [cx, cy], '#725941'],
                // Bottom-left corner (0,s) -> (h,s) & (0,h)
                [[ox, oy + s], [ox + h, oy + s], [cx, cy], '#8f7453'],
                [[ox, oy + s], [ox, oy + h], [cx, cy], '#b9a68b']
            ]
            for (const [p1, p2, p3, col] of cornerFacets) {
                ctx.beginPath()
                ctx.moveTo(p1[0], p1[1])
                ctx.lineTo(p2[0], p2[1])
                ctx.lineTo(p3[0], p3[1])
                ctx.closePath()
                ctx.fillStyle = col
                ctx.fill()
            }

            // 2. Inset square framing step matching beveled mosaic tile border
            ctx.save()
            ctx.strokeStyle = 'rgba(218, 206, 186, 0.48)'
            ctx.lineWidth = s * 0.018
            ctx.strokeRect(ox + m, oy + m, s - m * 2, s - m * 2)
            ctx.restore()

            ctx.fillStyle = '#b19f82'
            ctx.fillRect(ox + mInner, oy + mInner, s - mInner * 2, s - mInner * 2)

            const spandrels = [
                [[ox + mInner, oy + mInner], [cx, oy + mInner], [ox + mInner, cy], '#856e53'],
                [[ox + s - mInner, oy + mInner], [cx, oy + mInner], [ox + s - mInner, cy], '#a28d70'],
                [[ox + s - mInner, oy + s - mInner], [cx, oy + s - mInner], [ox + s - mInner, cy], '#6e5740'],
                [[ox + mInner, oy + s - mInner], [cx, oy + s - mInner], [ox + mInner, cy], '#7b644a']
            ]
            for (const [p1, p2, p3, col] of spandrels) {
                ctx.beginPath()
                ctx.moveTo(p1[0], p1[1])
                ctx.lineTo(p2[0], p2[1])
                ctx.lineTo(p3[0], p3[1])
                ctx.closePath()
                ctx.fillStyle = col
                ctx.fill()
            }

            // 3. Continuous 45-degree diagonal limestone ribbon diamond touching edge midpoints (frame_001)
            ctx.save()
            ctx.beginPath()
            ctx.rect(ox, oy, s, s)
            ctx.clip()

            ctx.beginPath()
            ctx.moveTo(cx, oy)
            ctx.lineTo(ox + s, cy)
            ctx.lineTo(cx, oy + s)
            ctx.lineTo(ox, cy)
            ctx.closePath()
            ctx.fillStyle = '#97846a'
            ctx.fill()
            ctx.lineWidth = s * 0.044
            ctx.strokeStyle = '#c9bda6'
            ctx.stroke()
            ctx.restore()

            // 4. Inner circular starburst pinwheel (Dark / Cream / Soft-Stone wedges)
            const rad = s * 0.345
            ctx.beginPath()
            ctx.arc(cx, cy, rad * 1.03, 0, Math.PI * 2)
            ctx.fillStyle = '#c4b69e'
            ctx.fill()

            const wedgeShades = [
                '#3d332a', '#ded5c2', '#a6947c',
                '#4d4136', '#d8cdb8', '#98866f',
                '#3d332a', '#ded5c2', '#a4927a',
                '#4d4035', '#dbd0bc', '#9c8a72'
            ]
            const numWedges = wedgeShades.length
            const baseRot = rotStep * (Math.PI * 0.5) - Math.PI / numWedges
            for (let i = 0; i < numWedges; i++) {
                const a0 = baseRot + (i / numWedges) * Math.PI * 2
                const a1 = baseRot + ((i + 1) / numWedges) * Math.PI * 2
                ctx.beginPath()
                ctx.moveTo(cx, cy)
                ctx.arc(cx, cy, rad, a0, a1)
                ctx.closePath()
                ctx.fillStyle = wedgeShades[i]
                ctx.fill()
            }

            // Faint micro-bevel shading in bump map for crisp grazing indoor light response
            bCtx.save()
            bCtx.strokeStyle = '#d4d4d4'
            bCtx.lineWidth = s * 0.036
            bCtx.beginPath()
            bCtx.moveTo(cx, oy)
            bCtx.lineTo(ox + s, cy)
            bCtx.lineTo(cx, oy + s)
            bCtx.lineTo(ox, cy)
            bCtx.closePath()
            bCtx.stroke()
            bCtx.restore()
        }

        // 2x2 grid of 600mm tiles per texture unit (with subtle 90deg alternation like laid floor tiles)
        drawTile(0, 0, half, 0)
        drawTile(half, 0, half, 1)
        drawTile(0, half, half, 2)
        drawTile(half, half, half, 3)

        for (let i = 0; i < 4000; i++) {
            const x = this.hash(i) * size
            const y = this.hash(i + 999) * size
            ctx.fillStyle = this.hash(i + 1999) > 0.5 ? 'rgba(255,250,240,0.028)' : 'rgba(40,30,20,0.028)'
            ctx.fillRect(x, y, 3, 3)
        }

        const drawGrout = (context, color, width) => {
            context.strokeStyle = color
            context.lineWidth = width
            for (const pos of [0, half, size]) {
                context.beginPath(); context.moveTo(pos, 0); context.lineTo(pos, size); context.stroke()
                context.beginPath(); context.moveTo(0, pos); context.lineTo(size, pos); context.stroke()
            }
        }

        drawGrout(ctx, '#685948', 5)
        drawGrout(rCtx, '#e2e2e2', 7)
        drawGrout(bCtx, '#323232', 7)

        // Authentic room scale: ~75cm x 75cm square tiles across 3.50m x 3.35m room (~2.33 x 2.23 2x2 repeats => ~4.66 x 4.46 tiles)
        const repeat = [ROOM.W / 1.50, ROOM.D / 1.50]
        this.items.floorColor = this.toTexture(cCol, { srgb: true, repeat })
        this.items.floorRoughness = this.toTexture(cRough, { srgb: false, repeat })
        this.items.floorBump = this.toTexture(cBump, { srgb: false, repeat })
    }

    generateFloorAo() {
        const s = 256
        const { canvas, ctx } = this.createCanvas(s, s)
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, s, s)

        const toU = (x) => ((x + ROOM.W * 0.5) / ROOM.W) * s
        const toV = (z) => ((z + ROOM.D * 0.5) / ROOM.D) * s

        const softRectAo = (x0, z0, x1, z1, blur, alpha) => {
            ctx.save()
            ctx.filter = `blur(${blur}px)`
            ctx.fillStyle = `rgba(0,0,0,${alpha})`
            ctx.fillRect(toU(x0), toV(z0), toU(x1) - toU(x0), toV(z1) - toV(z0))
            ctx.restore()
        }

        // Baked wall-floor skirting & corner ambient occlusion
        ctx.save()
        ctx.filter = 'blur(16px)'
        ctx.strokeStyle = 'rgba(0,0,0,0.88)'
        ctx.lineWidth = 24
        ctx.strokeRect(0, 0, s, s)
        ctx.restore()

        softRectAo(-1.74, -1.52, 0.32, 0.38, 16, 0.94)  // Proportional Double Diwan Bed
        softRectAo(0.74, -1.66, 1.72, -1.14, 12, 0.92)  // Steel Almirah
        softRectAo(-1.74, 0.48, -1.30, 1.00, 11, 0.92)  // Navy Suitcase
        softRectAo(-1.74, 1.10, 0.42, 1.66, 15, 0.94)   // Honey Wardrobe

        this.items.floorAo = this.toTexture(canvas, {
            srgb: false,
            wrap: THREE.ClampToEdgeWrapping,
            channel: 1
        })
    }

    generateHoneyWood() {
        const w = 512
        const h = 512
        const { canvas, ctx } = this.createCanvas(w, h)
        const { canvas: cBump, ctx: bCtx } = this.createCanvas(w, h)

        const grad = ctx.createLinearGradient(0, 0, w, h)
        grad.addColorStop(0, '#b5742c')
        grad.addColorStop(0.5, '#c78738')
        grad.addColorStop(1, '#a06522')
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, w, h)

        bCtx.fillStyle = '#808080'
        bCtx.fillRect(0, 0, w, h)

        for (let i = 0; i < 420; i++) {
            const x = this.hash(i * 3.1) * w
            const width = 1 + this.hash(i * 7.7) * 4
            const alpha = 0.05 + this.hash(i * 2.3) * 0.09
            ctx.fillStyle = i % 2 === 0 ? `rgba(74, 40, 10, ${alpha})` : `rgba(235, 182, 95, ${alpha * 0.85})`
            ctx.beginPath()
            ctx.moveTo(x, 0)
            const wave = (this.hash(i) - 0.5) * 18
            ctx.bezierCurveTo(x + wave, h * 0.33, x - wave, h * 0.66, x + wave * 0.5, h)
            ctx.lineTo(x + wave * 0.5 + width, h)
            ctx.bezierCurveTo(x - wave + width, h * 0.66, x + wave + width, h * 0.33, x + width, 0)
            ctx.closePath()
            ctx.fill()

            bCtx.fillStyle = i % 2 === 0 ? 'rgba(92,92,92,0.14)' : 'rgba(168,168,168,0.14)'
            bCtx.fillRect(x, 0, width, h)
        }

        for (let k = 0; k < 6; k++) {
            const kx = 55 + this.hash(k * 19.3) * (w - 110)
            const ky = 45 + this.hash(k * 31.7) * (h - 90)
            for (let r = 24; r > 3; r -= 4) {
                ctx.strokeStyle = `rgba(92, 50, 14, ${0.07 + (24 - r) * 0.004})`
                ctx.lineWidth = 1.5
                ctx.beginPath()
                ctx.ellipse(kx, ky, r * 0.45, r * 1.4, 0.08, 0, Math.PI * 2)
                ctx.stroke()
            }
        }

        this.items.honeyWoodColor = this.toTexture(canvas, { srgb: true })
        this.items.honeyWoodBump = this.toTexture(cBump, { srgb: false })
    }

    generateDarkWood() {
        // Rich warm mahogany grain (visible in shadow without crushing to flat black)
        const w = 512
        const h = 512
        const { canvas, ctx } = this.createCanvas(w, h)
        const { canvas: cBump, ctx: bCtx } = this.createCanvas(w, h)

        ctx.fillStyle = '#6e3d28'
        ctx.fillRect(0, 0, w, h)
        bCtx.fillStyle = '#808080'
        bCtx.fillRect(0, 0, w, h)

        for (let i = 0; i < 360; i++) {
            const y = this.hash(i * 4.3) * h
            const thick = 1 + this.hash(i * 1.7) * 3.5
            ctx.fillStyle = i % 2 === 0 ? 'rgba(46, 20, 12, 0.32)' : 'rgba(148, 92, 65, 0.24)'
            ctx.fillRect(0, y, w, thick)
            bCtx.fillStyle = i % 2 === 0 ? 'rgba(102,102,102,0.2)' : 'rgba(154,154,154,0.2)'
            bCtx.fillRect(0, y, w, thick)
        }

        this.items.darkWoodColor = this.toTexture(canvas, { srgb: true })
        this.items.darkWoodBump = this.toTexture(cBump, { srgb: false })
    }

    generateSteelAlmirah() {
        const w = 512
        const h = 512
        const { canvas, ctx } = this.createCanvas(w, h)
        const { canvas: cRough, ctx: rCtx } = this.createCanvas(w, h)

        const grad = ctx.createLinearGradient(0, 0, w, h)
        grad.addColorStop(0, '#969ea2')
        grad.addColorStop(0.5, '#899195')
        grad.addColorStop(1, '#7a8185')
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, w, h)

        rCtx.fillStyle = '#a2a2a2'
        rCtx.fillRect(0, 0, w, h)

        for (let i = 0; i < 900; i++) {
            const x = this.hash(i) * w
            const y = this.hash(i + 500) * h
            ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.025)'
            ctx.fillRect(x, y, 2, 16)
        }

        this.items.steelColor = this.toTexture(canvas, { srgb: true })
        this.items.steelRoughness = this.toTexture(cRough, { srgb: false })
    }

    generateBedsheet() {
        const s = 512
        const { canvas, ctx } = this.createCanvas(s, s)
        const { canvas: cBump, ctx: bCtx } = this.createCanvas(s, s)

        // Warm linen ivory so it never washes out under Daylight
        ctx.fillStyle = '#ded8cb'
        ctx.fillRect(0, 0, s, s)
        bCtx.fillStyle = '#808080'
        bCtx.fillRect(0, 0, s, s)

        bCtx.fillStyle = 'rgba(155,155,155,0.25)'
        for (let y = 0; y < s; y += 3) bCtx.fillRect(0, y, s, 1)
        for (let x = 0; x < s; x += 3) bCtx.fillRect(x, 0, 1, s)

        const step = 64
        for (let gx = 0; gx < s; gx += step) {
            for (let gy = 0; gy < s; gy += step) {
                const cx = gx + step * 0.5
                const cy = gy + step * 0.5
                ctx.save()
                ctx.translate(cx, cy)
                ctx.fillStyle = 'rgba(110, 128, 128, 0.34)'
                for (let a = 0; a < 4; a++) {
                    ctx.rotate(Math.PI / 2)
                    ctx.beginPath()
                    ctx.ellipse(0, 8, 4.2, 8.5, 0, 0, Math.PI * 2)
                    ctx.fill()
                }
                ctx.fillStyle = 'rgba(140, 152, 146, 0.38)'
                ctx.beginPath()
                ctx.arc(0, 0, 3.2, 0, Math.PI * 2)
                ctx.fill()
                ctx.restore()
            }
        }

        this.items.bedsheetColor = this.toTexture(canvas, { srgb: true, repeat: [2.4, 3.0] })
        this.items.bedsheetBump = this.toTexture(cBump, { srgb: false, repeat: [2.4, 3.0] })
    }

    generateQuilt() {
        const s = 512
        const { canvas, ctx } = this.createCanvas(s, s)
        const { canvas: cBump, ctx: bCtx } = this.createCanvas(s, s)
        ctx.fillStyle = '#cfc2b8'
        ctx.fillRect(0, 0, s, s)
        bCtx.fillStyle = '#808080'
        bCtx.fillRect(0, 0, s, s)

        const colors = ['#bd686d', '#8e6261', '#e2d7ce', '#728270', '#c95c48', '#b58a54']
        for (let i = 0; i < 180; i++) {
            const x = this.hash(i * 1.9) * s
            const y = this.hash(i * 5.3) * s
            const r = 9 + this.hash(i * 8.1) * 24
            ctx.fillStyle = colors[i % colors.length]
            ctx.globalAlpha = 0.62
            ctx.beginPath()
            ctx.ellipse(x, y, r, r * 0.66, this.hash(i) * Math.PI, 0, Math.PI * 2)
            ctx.fill()
        }
        ctx.globalAlpha = 1

        ctx.strokeStyle = 'rgba(105, 86, 80, 0.16)'
        ctx.lineWidth = 1.5
        bCtx.strokeStyle = '#606060'
        bCtx.lineWidth = 2
        for (let i = -s; i < s * 2; i += 44) {
            ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + s, s); ctx.stroke()
            ctx.beginPath(); ctx.moveTo(i + s, 0); ctx.lineTo(i, s); ctx.stroke()
            bCtx.beginPath(); bCtx.moveTo(i, 0); bCtx.lineTo(i + s, s); bCtx.stroke()
            bCtx.beginPath(); bCtx.moveTo(i + s, 0); bCtx.lineTo(i, s); bCtx.stroke()
        }

        this.items.quiltColor = this.toTexture(canvas, { srgb: true, repeat: [1.6, 1.6] })
        this.items.quiltBump = this.toTexture(cBump, { srgb: false, repeat: [1.6, 1.6] })
    }

    generateCurtains() {
        // Woven seafoam-sage & dusty rose-blush damask drapes (no bright polka-dots)
        const makeCurtain = (baseHex, threadHex, damaskHex) => {
            const s = 512
            const { canvas, ctx } = this.createCanvas(s, s)
            ctx.fillStyle = baseHex
            ctx.fillRect(0, 0, s, s)

            for (let x = 0; x < s; x += 2) {
                ctx.fillStyle = x % 4 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.03)'
                ctx.fillRect(x, 0, 1, s)
            }
            for (let y = 0; y < s; y += 3) {
                ctx.fillStyle = threadHex
                ctx.fillRect(0, y, s, 1)
            }

            const step = 72
            for (let gx = 0; gx < s; gx += step) {
                for (let gy = 0; gy < s; gy += step) {
                    const offset = (gy / step) % 2 === 0 ? 0 : step * 0.5
                    const cx = (gx + offset) % s
                    const cy = gy + step * 0.5
                    ctx.save()
                    ctx.translate(cx, cy)
                    ctx.fillStyle = damaskHex
                    for (let p = 0; p < 4; p++) {
                        ctx.rotate(Math.PI / 2)
                        ctx.beginPath()
                        ctx.moveTo(0, 0)
                        ctx.quadraticCurveTo(8, -10, 0, -22)
                        ctx.quadraticCurveTo(-8, -10, 0, 0)
                        ctx.fill()
                    }
                    ctx.restore()
                }
            }
            return this.toTexture(canvas, { srgb: true, repeat: [1.2, 2.5] })
        }

        this.items.curtainMint = makeCurtain('#93babc', 'rgba(255,255,255,0.03)', 'rgba(255,255,255,0.11)')
        this.items.curtainPink = makeCurtain('#d4aeb6', 'rgba(255,255,255,0.03)', 'rgba(255,255,255,0.12)')

        const { canvas: bCan, ctx: bCtx } = this.createCanvas(256, 256)
        bCtx.fillStyle = '#808080'
        bCtx.fillRect(0, 0, 256, 256)
        bCtx.fillStyle = 'rgba(205,205,205,0.22)'
        for (let y = 0; y < 256; y += 3) bCtx.fillRect(0, y, 256, 1)
        this.items.curtainBump = this.toTexture(bCan, { srgb: false, repeat: [3, 4] })
    }

    generatePortrait() {
        // Rich painterly oil canvas portrait matching frame_001.png (organic brushstrokes, realistic head/turban proportions)
        const w = 384
        const h = 512
        const { canvas, ctx } = this.createCanvas(w, h)

        const bg = ctx.createRadialGradient(w * 0.5, h * 0.34, 18, w * 0.5, h * 0.5, w * 0.85)
        bg.addColorStop(0, '#c86e3d')
        bg.addColorStop(0.55, '#914222')
        bg.addColorStop(1, '#542211')
        ctx.fillStyle = bg
        ctx.fillRect(0, 0, w, h)

        // Painterly canvas grain & soft backdrop bokeh variation
        for (let i = 0; i < 650; i++) {
            const bx = this.hash(i * 3.7) * w
            const by = this.hash(i * 9.1) * h
            const br = 8 + this.hash(i * 2.1) * 18
            ctx.fillStyle = i % 2 === 0 ? 'rgba(255,190,140,0.025)' : 'rgba(40,12,6,0.03)'
            ctx.beginPath()
            ctx.arc(bx, by, br, 0, Math.PI * 2)
            ctx.fill()
        }

        // Dark tailored coat shoulders with organic lapel curve
        const coatGrad = ctx.createLinearGradient(0, 240, w, h)
        coatGrad.addColorStop(0, '#3a3432')
        coatGrad.addColorStop(0.5, '#25201f')
        coatGrad.addColorStop(1, '#161313')
        ctx.fillStyle = coatGrad
        ctx.beginPath()
        ctx.moveTo(32, h)
        ctx.bezierCurveTo(44, 320, 88, 258, 142, 246)
        ctx.lineTo(242, 246)
        ctx.bezierCurveTo(296, 258, 340, 320, 352, h)
        ctx.closePath()
        ctx.fill()

        // Inner vest + tie + shirt V
        ctx.fillStyle = '#151315'
        ctx.beginPath()
        ctx.moveTo(156, 248); ctx.lineTo(228, 248); ctx.lineTo(208, h); ctx.lineTo(176, h)
        ctx.closePath(); ctx.fill()

        ctx.fillStyle = '#dcd5cc'
        ctx.beginPath()
        ctx.moveTo(175, 246); ctx.lineTo(209, 246); ctx.lineTo(192, 294)
        ctx.closePath(); ctx.fill()

        ctx.fillStyle = '#222023'
        ctx.beginPath()
        ctx.moveTo(188, 258); ctx.lineTo(196, 258); ctx.lineTo(200, 412); ctx.lineTo(192, 426); ctx.lineTo(184, 412)
        ctx.closePath(); ctx.fill()

        // Draped ivory wool shawl with soft fold lighting
        const drawShawlSide = (dir) => {
            const sx = 192 + dir * 44
            const grad = ctx.createLinearGradient(sx - 30, 250, sx + 30, 460)
            grad.addColorStop(0, '#ede4d8')
            grad.addColorStop(0.5, '#d6cabd')
            grad.addColorStop(1, '#b8aa98')
            ctx.fillStyle = grad
            ctx.beginPath()
            ctx.moveTo(192 + dir * 34, 244)
            ctx.bezierCurveTo(192 + dir * 82, 290, 192 + dir * 84, 390, 192 + dir * 70, 480)
            ctx.lineTo(192 + dir * 24, 480)
            ctx.bezierCurveTo(192 + dir * 32, 390, 192 + dir * 28, 295, 192 + dir * 18, 250)
            ctx.closePath(); ctx.fill()

            ctx.strokeStyle = 'rgba(115, 95, 78, 0.34)'
            ctx.lineWidth = 2.5
            ctx.beginPath()
            ctx.moveTo(192 + dir * 42, 266)
            ctx.quadraticCurveTo(192 + dir * 64, 350, 192 + dir * 50, 462)
            ctx.stroke()
        }
        drawShawlSide(-1)
        drawShawlSide(1)

        // Warm shaded face & neck
        ctx.fillStyle = '#8d5b3f'
        ctx.fillRect(172, 204, 40, 48)

        const skinGrad = ctx.createRadialGradient(184, 158, 8, 192, 168, 52)
        skinGrad.addColorStop(0, '#cf9773')
        skinGrad.addColorStop(0.65, '#ad7453')
        skinGrad.addColorStop(1, '#794a32')
        ctx.fillStyle = skinGrad
        ctx.beginPath()
        ctx.ellipse(192, 168, 37, 46, 0, 0, Math.PI * 2)
        ctx.fill()

        // Cheek & forehead warm oil highlights
        ctx.fillStyle = 'rgba(240, 195, 165, 0.16)'
        ctx.beginPath()
        ctx.ellipse(177, 166, 10, 8, 0, 0, Math.PI * 2)
        ctx.ellipse(207, 166, 10, 8, 0, 0, Math.PI * 2)
        ctx.fill()

        // Natural soft silver-grey beard with tapered bristles
        const beardGrad = ctx.createLinearGradient(156, 174, 228, 246)
        beardGrad.addColorStop(0, '#ebe7e0')
        beardGrad.addColorStop(0.6, '#cfcac1')
        beardGrad.addColorStop(1, '#a9a298')
        ctx.fillStyle = beardGrad
        ctx.beginPath()
        ctx.moveTo(156, 170)
        ctx.bezierCurveTo(154, 214, 172, 240, 192, 246)
        ctx.bezierCurveTo(212, 240, 230, 214, 228, 170)
        ctx.quadraticCurveTo(212, 194, 192, 191)
        ctx.quadraticCurveTo(172, 194, 156, 170)
        ctx.closePath(); ctx.fill()

        ctx.strokeStyle = 'rgba(130, 124, 115, 0.42)'
        ctx.lineWidth = 1.4
        for (let b = -24; b <= 24; b += 5) {
            ctx.beginPath()
            ctx.moveTo(192 + b, 188)
            ctx.quadraticCurveTo(192 + b * 0.8, 218, 192 + b * 0.35, 242)
            ctx.stroke()
        }

        // Nose & eyes with realistic shadow modeling
        ctx.fillStyle = 'rgba(105, 58, 36, 0.44)'
        ctx.beginPath()
        ctx.moveTo(192, 148); ctx.lineTo(197, 174); ctx.lineTo(187, 174)
        ctx.closePath(); ctx.fill()

        ctx.fillStyle = '#2d1a11'
        ctx.beginPath()
        ctx.ellipse(176, 157, 4.6, 2.7, 0, 0, Math.PI * 2)
        ctx.ellipse(208, 157, 4.6, 2.7, 0, 0, Math.PI * 2)
        ctx.fill()

        ctx.fillStyle = 'rgba(255,255,255,0.65)'
        ctx.beginPath()
        ctx.arc(177, 156, 1.1, 0, Math.PI * 2)
        ctx.arc(209, 156, 1.1, 0, Math.PI * 2)
        ctx.fill()

        // Traditional Sikh Patiala Pagri (turban) with crisp V-apex and layered folds
        const turbanGrad = ctx.createRadialGradient(184, 96, 10, 192, 108, 56)
        turbanGrad.addColorStop(0, '#fcfaf6')
        turbanGrad.addColorStop(0.75, '#e7e2d9')
        turbanGrad.addColorStop(1, '#c2bbb0')
        ctx.fillStyle = turbanGrad
        ctx.beginPath()
        ctx.moveTo(148, 138)
        ctx.bezierCurveTo(142, 92, 166, 68, 192, 66)
        ctx.bezierCurveTo(218, 68, 242, 92, 236, 138)
        ctx.lineTo(192, 124)
        ctx.closePath(); ctx.fill()

        ctx.strokeStyle = 'rgba(135, 126, 116, 0.55)'
        ctx.lineWidth = 2.4
        ctx.beginPath()
        ctx.moveTo(149, 134); ctx.lineTo(218, 90)
        ctx.moveTo(235, 134); ctx.lineTo(166, 90)
        ctx.moveTo(152, 120); ctx.lineTo(212, 80)
        ctx.moveTo(232, 120); ctx.lineTo(172, 80)
        ctx.stroke()

        // Folded hands
        ctx.fillStyle = '#ba8362'
        ctx.beginPath()
        ctx.ellipse(192, 474, 34, 18, 0, 0, Math.PI * 2)
        ctx.fill()

        // Subtle framed glass diagonal specular sheen & canvas micro-weave
        const glassSheen = ctx.createLinearGradient(0, 0, w, h)
        glassSheen.addColorStop(0, 'rgba(255,255,255,0.0)')
        glassSheen.addColorStop(0.32, 'rgba(255,255,255,0.09)')
        glassSheen.addColorStop(0.42, 'rgba(255,255,255,0.02)')
        glassSheen.addColorStop(1, 'rgba(255,255,255,0.0)')
        ctx.fillStyle = glassSheen
        ctx.fillRect(0, 0, w, h)

        this.items.portrait = this.toTexture(canvas, { srgb: true, wrap: THREE.ClampToEdgeWrapping })
    }

    generateWallPlaster() {
        const s = 512
        const { canvas, ctx } = this.createCanvas(s, s)
        const { canvas: cBump, ctx: bCtx } = this.createCanvas(s, s)

        // Warm creamy eggshell plaster instead of stark cold white
        ctx.fillStyle = '#ebe5da'
        ctx.fillRect(0, 0, s, s)
        bCtx.fillStyle = '#808080'
        bCtx.fillRect(0, 0, s, s)

        for (let i = 0; i < 2800; i++) {
            const x = this.hash(i * 1.3) * s
            const y = this.hash(i * 2.7) * s
            const r = 1 + this.hash(i) * 3
            ctx.fillStyle = i % 2 === 0 ? 'rgba(255,250,242,0.04)' : 'rgba(120,115,108,0.035)'
            ctx.fillRect(x, y, r, r)
            bCtx.fillStyle = i % 2 === 0 ? 'rgba(145,145,145,0.2)' : 'rgba(110,110,110,0.2)'
            bCtx.fillRect(x, y, r, r)
        }

        this.items.wallColor = this.toTexture(canvas, { srgb: true, repeat: [2, 2] })
        this.items.wallBump = this.toTexture(cBump, { srgb: false, repeat: [2, 2] })
    }

    generateWallAoMaps() {
        const buildWallAo = (patches) => {
            const s = 256
            const { canvas, ctx } = this.createCanvas(s, s)
            ctx.fillStyle = '#ffffff'
            ctx.fillRect(0, 0, s, s)

            // Wide soft corner, floor, and ceiling AO gradient
            ctx.save()
            ctx.filter = 'blur(18px)'
            ctx.strokeStyle = 'rgba(0,0,0,0.74)'
            ctx.lineWidth = 24
            ctx.strokeRect(0, 0, s, s)
            ctx.restore()

            for (const p of patches) {
                ctx.save()
                ctx.filter = `blur(${Math.max(4, Math.round((p.blur || 22) * 0.5))}px)`
                ctx.fillStyle = `rgba(0,0,0,${p.alpha || 0.62})`
                if (p.circle) {
                    ctx.beginPath()
                    ctx.arc(p.x * s, (1 - p.y) * s, p.r * s, 0, Math.PI * 2)
                    ctx.fill()
                } else {
                    ctx.fillRect(p.x * s, (1 - p.y - p.h) * s, p.w * s, p.h * s)
                }
                ctx.restore()
            }
            return this.toTexture(canvas, {
                srgb: false,
                wrap: THREE.ClampToEdgeWrapping,
                channel: 1
            })
        }

        this.items.aoNorth = buildWallAo([
            { x: 0.70, y: 0.0, w: 0.29, h: 0.69, blur: 24, alpha: 0.72 },
            { x: 0.75, y: 0.64, w: 0.20, h: 0.28, blur: 16, alpha: 0.56 },
            { x: 0.14, y: 0.77, w: 0.45, h: 0.05, blur: 14, alpha: 0.46 }
        ])

        this.items.aoWest = buildWallAo([
            { x: 0.38, y: 0.0, w: 0.56, h: 0.36, blur: 24, alpha: 0.70 },
            { x: 0.20, y: 0.0, w: 0.16, h: 0.30, blur: 18, alpha: 0.58 },
            { x: 0.72, y: 0.76, circle: true, r: 0.06, blur: 14, alpha: 0.56 }
        ])

        this.items.aoSouth = buildWallAo([
            { x: 0.0, y: 0.0, w: 0.62, h: 0.97, blur: 26, alpha: 0.68 },
            { x: 0.67, y: 0.74, w: 0.30, h: 0.05, blur: 14, alpha: 0.46 }
        ])

        this.items.aoEast = buildWallAo([
            { x: 0.30, y: 0.37, w: 0.36, h: 0.28, blur: 22, alpha: 0.68 },
            { x: 0.49, y: 0.79, circle: true, r: 0.068, blur: 14, alpha: 0.56 },
            { x: 0.67, y: 0.49, w: 0.13, h: 0.05, blur: 14, alpha: 0.60 }
        ])
    }

    generateCorridorTiles() {
        const s = 256
        const { canvas, ctx } = this.createCanvas(s, s)
        ctx.fillStyle = '#dddad2'
        ctx.fillRect(0, 0, s, s)

        const step = 64
        for (let x = 0; x < s; x += step) {
            for (let y = 0; y < s; y += step) {
                const cx = x + step * 0.5
                const cy = y + step * 0.5
                ctx.strokeStyle = '#9ca2a8'
                ctx.lineWidth = 4
                ctx.beginPath()
                ctx.arc(cx, cy, step * 0.34, 0, Math.PI * 2)
                ctx.stroke()

                ctx.fillStyle = 'rgba(130, 136, 142, 0.22)'
                ctx.beginPath()
                ctx.moveTo(cx, y + 6)
                ctx.lineTo(x + step - 6, cy)
                ctx.lineTo(cx, y + step - 6)
                ctx.lineTo(x + 6, cy)
                ctx.closePath()
                ctx.fill()
            }
        }
        this.items.corridorTile = this.toTexture(canvas, { srgb: true, repeat: [2, 3] })
    }

    generateClockDial() {
        // High-contrast crisp dial with clean spacing (zero moire!)
        const s = 512
        const cx = s * 0.5
        const cy = s * 0.5
        const { canvas, ctx } = this.createCanvas(s, s)

        ctx.fillStyle = '#f5f6f8'
        ctx.fillRect(0, 0, s, s)

        const grad = ctx.createRadialGradient(cx, cy, 18, cx, cy, 240)
        grad.addColorStop(0, '#ffffff')
        grad.addColorStop(0.75, '#e8ebef')
        grad.addColorStop(1, '#c3c8cf')
        ctx.beginPath()
        ctx.arc(cx, cy, 240, 0, Math.PI * 2)
        ctx.fillStyle = grad
        ctx.fill()

        // Clean 12 hour ticks only (crisp & readable at diorama scale without radial aliasing!)
        for (let i = 0; i < 12; i++) {
            const ang = (i / 12) * Math.PI * 2 - Math.PI / 2
            ctx.strokeStyle = '#1f2228'
            ctx.lineWidth = i % 3 === 0 ? 8 : 5
            ctx.lineCap = 'round'
            ctx.beginPath()
            ctx.moveTo(cx + Math.cos(ang) * 195, cy + Math.sin(ang) * 195)
            ctx.lineTo(cx + Math.cos(ang) * 222, cy + Math.sin(ang) * 222)
            ctx.stroke()
        }

        ctx.fillStyle = '#1d1f24'
        ctx.font = '700 36px Inter, sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        for (let h = 1; h <= 12; h++) {
            const ang = (h / 12) * Math.PI * 2 - Math.PI / 2
            ctx.fillText(String(h), cx + Math.cos(ang) * 150, cy + Math.sin(ang) * 150)
        }

        this.items.clockDial = this.toTexture(canvas, { srgb: true, wrap: THREE.ClampToEdgeWrapping })
    }

    generateGiftBox() {
        const s = 256
        const { canvas, ctx } = this.createCanvas(s, s)
        const grad = ctx.createLinearGradient(0, 0, s, s)
        grad.addColorStop(0, '#c6502b')
        grad.addColorStop(0.5, '#d98f32')
        grad.addColorStop(1, '#a83c24')
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, s, s)

        ctx.strokeStyle = 'rgba(255, 224, 140, 0.42)'
        ctx.lineWidth = 4
        for (let i = -s; i < s * 2; i += 32) {
            ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + s, s); ctx.stroke()
        }
        ctx.fillStyle = '#dcb352'
        ctx.fillRect(s * 0.45, 0, s * 0.10, s)
        ctx.fillRect(0, s * 0.45, s, s * 0.10)

        this.items.giftBox = this.toTexture(canvas, { srgb: true })
    }

    generateEnergySticker() {
        const w = 128
        const h = 64
        const { canvas, ctx } = this.createCanvas(w, h)
        ctx.fillStyle = '#eef2ee'
        ctx.fillRect(0, 0, w, h)
        ctx.fillStyle = '#2d8a4e'
        ctx.fillRect(6, 6, 48, 12)
        ctx.fillStyle = '#7db838'
        ctx.fillRect(6, 22, 62, 10)
        ctx.fillStyle = '#e6b82c'
        ctx.fillRect(6, 36, 76, 10)
        ctx.fillStyle = '#384048'
        ctx.fillRect(88, 8, 32, 48)
        this.items.energySticker = this.toTexture(canvas, { srgb: true, wrap: THREE.ClampToEdgeWrapping })
    }

    generateContactAndGlowMaps() {
        // Soft rounded-rectangle baked floor contact shadow (0.01ms GPU per prop!)
        const s = 128
        const { canvas: cRect, ctx: rCtx } = this.createCanvas(s, s)
        rCtx.clearRect(0, 0, s, s)
        rCtx.save()
        rCtx.filter = 'blur(12px)'
        rCtx.fillStyle = 'rgba(14, 10, 8, 0.72)'
        rCtx.beginPath()
        rCtx.roundRect(22, 22, s - 44, s - 44, 14)
        rCtx.fill()
        rCtx.restore()
        this.items.contactRect = this.toTexture(cRect, { srgb: true, wrap: THREE.ClampToEdgeWrapping })

        // Soft circular contact AO for legs, casters, bases
        const { canvas: cCirc, ctx: circCtx } = this.createCanvas(s, s)
        const cGrad = circCtx.createRadialGradient(s * 0.5, s * 0.5, 4, s * 0.5, s * 0.5, s * 0.46)
        cGrad.addColorStop(0, 'rgba(14, 10, 8, 0.68)')
        cGrad.addColorStop(0.55, 'rgba(14, 10, 8, 0.28)')
        cGrad.addColorStop(1, 'rgba(14, 10, 8, 0)')
        circCtx.fillStyle = cGrad
        circCtx.fillRect(0, 0, s, s)
        this.items.contactCircle = this.toTexture(cCirc, { srgb: true, wrap: THREE.ClampToEdgeWrapping })

        // Warm soft radial light halo sprite (replaces expensive multi-pass bloom on wall bulb & cove!)
        const { canvas: cGlow, ctx: gCtx } = this.createCanvas(s, s)
        const gGrad = gCtx.createRadialGradient(s * 0.5, s * 0.5, 2, s * 0.5, s * 0.5, s * 0.5)
        gGrad.addColorStop(0, 'rgba(255, 240, 200, 0.92)')
        gGrad.addColorStop(0.28, 'rgba(255, 204, 130, 0.45)')
        gGrad.addColorStop(0.65, 'rgba(255, 175, 100, 0.12)')
        gGrad.addColorStop(1, 'rgba(255, 160, 80, 0)')
        gCtx.fillStyle = gGrad
        gCtx.fillRect(0, 0, s, s)
        this.items.glowHalo = this.toTexture(cGlow, { srgb: true, wrap: THREE.ClampToEdgeWrapping })
    }

    generatePillowTextures() {
        // Woven mustard slub-linen pillow fabric + stitched border highlight
        const s = 256
        const { canvas, ctx } = this.createCanvas(s, s)
        const { canvas: cBump, ctx: bCtx } = this.createCanvas(s, s)
        ctx.fillStyle = '#d49622'
        ctx.fillRect(0, 0, s, s)
        bCtx.fillStyle = '#808080'
        bCtx.fillRect(0, 0, s, s)

        for (let y = 0; y < s; y += 2) {
            ctx.fillStyle = y % 4 === 0 ? 'rgba(255, 228, 150, 0.08)' : 'rgba(95, 58, 10, 0.08)'
            ctx.fillRect(0, y, s, 1)
            bCtx.fillStyle = y % 4 === 0 ? 'rgba(155,155,155,0.28)' : 'rgba(105,105,105,0.28)'
            bCtx.fillRect(0, y, s, 1)
        }
        for (let x = 0; x < s; x += 3) {
            ctx.fillStyle = x % 6 === 0 ? 'rgba(255, 232, 170, 0.06)' : 'rgba(85, 50, 8, 0.06)'
            ctx.fillRect(x, 0, 1, s)
        }
        this.items.mustardPillowColor = this.toTexture(canvas, { srgb: true, repeat: [2, 2] })
        this.items.mustardPillowBump = this.toTexture(cBump, { srgb: false, repeat: [2, 2] })

        // Ivory cotton pillowcase weave with soft double-seam Oxford border stripe
        const { canvas: wCan, ctx: wCtx } = this.createCanvas(s, s)
        wCtx.fillStyle = '#ebe6dc'
        wCtx.fillRect(0, 0, s, s)
        for (let i = 0; i < s; i += 3) {
            wCtx.fillStyle = 'rgba(140, 132, 118, 0.06)'
            wCtx.fillRect(i, 0, 1, s)
            wCtx.fillRect(0, i, s, 1)
        }
        this.items.ivoryPillowColor = this.toTexture(wCan, { srgb: true, repeat: [2, 2] })
    }

    generateIronSoleplate() {
        const w = 128
        const h = 256
        const { canvas, ctx } = this.createCanvas(w, h)
        const grad = ctx.createLinearGradient(0, 0, w, 0)
        grad.addColorStop(0, '#8b929a')
        grad.addColorStop(0.5, '#c2c8cf')
        grad.addColorStop(1, '#828991')
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, w, h)

        for (let y = 0; y < h; y += 2) {
            ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(20,25,30,0.06)'
            ctx.fillRect(0, y, w, 1)
        }
        this.items.brushedSteel = this.toTexture(canvas, { srgb: true, wrap: THREE.ClampToEdgeWrapping })
    }
}
