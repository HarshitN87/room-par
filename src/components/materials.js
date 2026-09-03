import * as THREE from 'three'

/* Shared canvas textures + materials for the room (extracted from main.js) */

export function canvasTex(size, draw, rx = 1, ry = 1, srgb = true) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  draw(c.getContext('2d'), size)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(rx, ry)
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

export function noiseOver(g, s, n = 900, alpha = 0.05) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`
    g.fillRect(Math.random() * s, Math.random() * s, 2, 2)
  }
}

export const starTileTex = canvasTex(512, (g, s) => {
  g.fillStyle = '#cdc2b0'; g.fillRect(0, 0, s, s)
  for (let i = 0; i < 7; i++) {
    const px = Math.random() * s, py = Math.random() * s, pr = 60 + Math.random() * 130
    const mg = g.createRadialGradient(px, py, 4, px, py, pr)
    const warm = Math.random() > 0.5
    mg.addColorStop(0, warm ? 'rgba(160,130,95,0.10)' : 'rgba(110,110,125,0.10)')
    mg.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = mg; g.fillRect(0, 0, s, s)
  }
  for (let i = 0; i < 5; i++) {
    const px = Math.random() * s, py = Math.random() * s, pr = 90 + Math.random() * 150
    const mg2 = g.createRadialGradient(px, py, 6, px, py, pr)
    mg2.addColorStop(0, Math.random() > 0.5 ? 'rgba(128,124,110,0.08)' : 'rgba(150,140,120,0.08)')
    mg2.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = mg2; g.fillRect(0, 0, s, s)
  }
  const cx = s / 2, cy = s / 2, R = s * 0.47, r = s * 0.18
  const cols = ['#8a7a68', '#5d5a66', '#a89a86', '#6e6a72']
  for (let i = 0; i < 8; i++) {
    const a0 = (i / 8) * Math.PI * 2, a1 = ((i + 1) / 8) * Math.PI * 2, am = (a0 + a1) / 2
    g.fillStyle = cols[i % 4]
    g.beginPath()
    g.moveTo(cx, cy)
    g.lineTo(cx + Math.cos(a0) * R, cy + Math.sin(a0) * R)
    g.lineTo(cx + Math.cos(am) * r, cy + Math.sin(am) * r)
    g.lineTo(cx + Math.cos(a1) * R, cy + Math.sin(a1) * R)
    g.closePath(); g.fill()
    g.fillStyle = Math.random() > 0.5 ? 'rgba(255,240,220,0.07)' : 'rgba(40,30,20,0.08)'
    g.beginPath()
    g.moveTo(cx, cy)
    g.lineTo(cx + Math.cos(a0) * R, cy + Math.sin(a0) * R)
    g.lineTo(cx + Math.cos(am) * r, cy + Math.sin(am) * r)
    g.lineTo(cx + Math.cos(a1) * R, cy + Math.sin(a1) * R)
    g.closePath(); g.fill()
    g.strokeStyle = 'rgba(60,50,40,0.5)'; g.lineWidth = 3; g.stroke()
  }
  g.fillStyle = '#e9e1d2'
  g.beginPath(); g.moveTo(cx, cy - 26); g.lineTo(cx + 26, cy); g.lineTo(cx, cy + 26); g.lineTo(cx - 26, cy); g.closePath(); g.fill()
  g.strokeStyle = 'rgba(70,66,58,0.9)'; g.lineWidth = 12; g.strokeRect(0, 0, s, s)
  g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 2; g.strokeRect(6, 6, s - 12, s - 12)
  noiseOver(g, s, 1100, 0.05)
  for (let i = 0; i < 420; i++) {
    const edge = Math.floor(Math.random() * 4)
    const t = Math.random() * s, off = Math.random() * 12
    const gx = edge === 0 ? t : edge === 1 ? s - off : edge === 2 ? t : off
    const gy = edge === 0 ? off : edge === 1 ? t : edge === 2 ? s - off : t
    g.fillStyle = Math.random() > 0.4 ? 'rgba(50,45,38,0.35)' : 'rgba(255,250,240,0.3)'
    g.fillRect(gx, gy, 2, 2)
  }
}, 4, 3.4)

export const starTileRough = canvasTex(256, (g, s) => {
  g.fillStyle = '#b0b0b0'; g.fillRect(0, 0, s, s)
  g.fillStyle = '#8a8a8a'
  g.beginPath(); g.arc(s / 2, s / 2, s * 0.3, 0, Math.PI * 2); g.fill()
  g.fillStyle = 'rgba(255,255,255,0.10)'
  for (let i = 0; i < 8; i++) {
    const a0 = (i / 8) * Math.PI * 2
    g.beginPath(); g.moveTo(s / 2, s / 2)
    g.arc(s / 2, s / 2, s * 0.47, a0, a0 + Math.PI / 8); g.closePath(); g.fill()
  }
  g.strokeStyle = '#c8c8c8'; g.lineWidth = 14; g.strokeRect(0, 0, s, s)
  for (let i = 0; i < 6; i++) {
    const px = Math.random() * s, py = Math.random() * s, pr = 40 + Math.random() * 80
    const gz = g.createRadialGradient(px, py, 4, px, py, pr)
    gz.addColorStop(0, 'rgba(110,110,110,0.25)'); gz.addColorStop(1, 'rgba(110,110,110,0)')
    g.fillStyle = gz; g.fillRect(0, 0, s, s)
  }
  noiseOver(g, s, 800, 0.08)
}, 4, 3.4, false)

export const plasterTex = canvasTex(256, (g, s) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, s, s)
  noiseOver(g, s, 2200, 0.06)
  for (let i = 0; i < 40; i++) {
    g.fillStyle = 'rgba(255,255,255,0.04)'
    g.beginPath(); g.arc(Math.random() * s, Math.random() * s, 6 + Math.random() * 18, 0, Math.PI * 2); g.fill()
  }
  for (let i = 0; i < 26; i++) {
    g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'
    g.beginPath(); g.arc(Math.random() * s, Math.random() * s, 20 + Math.random() * 26, 0, Math.PI * 2); g.fill()
  }
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'
    g.fillRect(Math.random() * s, Math.random() * s, 1, 1)
  }
}, 2, 2, false)

export const brushedTex = canvasTex(512, (g, s) => {
  g.fillStyle = '#9aa0a3'; g.fillRect(0, 0, s, s)
  for (let i = 0; i < 1500; i++) {
    const x = Math.random() * s
    g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.045)'
    g.fillRect(x, 0, 1, s)
  }
  for (let i = 0; i < 9; i++) {
    const x = Math.random() * s, w = 8 + Math.random() * 26
    g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.035)'
    g.fillRect(x, 0, w, s)
  }
  const sheen = g.createLinearGradient(0, 0, 0, s)
  sheen.addColorStop(0, 'rgba(255,255,255,0.06)'); sheen.addColorStop(0.5, 'rgba(255,255,255,0)'); sheen.addColorStop(1, 'rgba(0,0,0,0.06)')
  g.fillStyle = sheen; g.fillRect(0, 0, s, s)
  const smx = s * 0.62, smy = s * 0.4
  const sm = g.createRadialGradient(smx, smy, 4, smx, smy, 44)
  sm.addColorStop(0, 'rgba(20,22,26,0.10)'); sm.addColorStop(1, 'rgba(20,22,26,0)')
  g.fillStyle = sm; g.fillRect(0, 0, s, s)
  const sm2 = g.createRadialGradient(smx + 26, smy + 18, 2, smx + 26, smy + 18, 26)
  sm2.addColorStop(0, 'rgba(20,22,26,0.08)'); sm2.addColorStop(1, 'rgba(20,22,26,0)')
  g.fillStyle = sm2; g.fillRect(0, 0, s, s)
  noiseOver(g, s, 300, 0.03)
}, 1, 1)

export const brushedRough = canvasTex(256, (g, s) => {
  g.fillStyle = '#6e6e6e'; g.fillRect(0, 0, s, s)
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * s
    g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)'
    g.fillRect(x, 0, 1, s)
  }
}, 1, 1, false)

export const woodTex = canvasTex(512, (g, s) => {
  const grad = g.createLinearGradient(0, 0, s, 0)
  grad.addColorStop(0, '#c19058'); grad.addColorStop(0.45, '#d9b078'); grad.addColorStop(1, '#b3814e')
  g.fillStyle = grad; g.fillRect(0, 0, s, s)
  g.strokeStyle = 'rgba(90,55,25,0.5)'
  for (let i = 0; i < 12; i++) {
    g.lineWidth = 1.5 + Math.random() * 2.5
    g.beginPath()
    g.moveTo(0, 18 + i * 42)
    g.bezierCurveTo(s * 0.3, 24 + i * 42, s * 0.65, 10 + i * 42, s, 20 + i * 42)
    g.stroke()
  }
  for (let i = 0; i < 350; i++) {
    const px = Math.random() * s, py = Math.random() * s, len = 4 + Math.random() * 14
    g.strokeStyle = Math.random() > 0.35 ? 'rgba(80,48,22,0.28)' : 'rgba(255,230,190,0.22)'
    g.lineWidth = 1
    g.beginPath(); g.moveTo(px, py); g.lineTo(px + len, py + (Math.random() - 0.5) * 3); g.stroke()
  }
  for (let i = 0; i < 60; i++) {
    const rx = Math.random() * s, ry = Math.random() * s, rl = 10 + Math.random() * 26
    g.strokeStyle = 'rgba(255,228,180,0.10)'; g.lineWidth = 2 + Math.random() * 2
    g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx + rl, ry + (Math.random() - 0.5) * 2); g.stroke()
  }
  g.fillStyle = 'rgba(255,235,200,0.06)'; g.fillRect(0, 3, s, s / 2 - 3)
  g.fillStyle = 'rgba(60,30,10,0.07)'; g.fillRect(0, s / 2 + 2, s, s * 0.28 - 2)
  g.fillStyle = 'rgba(255,235,200,0.05)'; g.fillRect(0, s * 0.78 + 2, s, s * 0.22 - 2)
  g.fillStyle = 'rgba(60,35,15,0.55)'
  g.fillRect(0, 0, s, 3); g.fillRect(0, s / 2, s, 2); g.fillRect(0, s * 0.78, s, 2)
  g.fillStyle = 'rgba(60,35,15,0.4)'
  g.fillRect(0, s * 0.3, s, 1.5); g.fillRect(0, s * 0.62, s, 1.5)
  for (const [kx, ky] of [[0.3 * s, 0.25 * s], [0.7 * s, 0.7 * s]]) {
    g.strokeStyle = 'rgba(70,40,18,0.7)'; g.lineWidth = 3
    g.beginPath(); g.ellipse(kx, ky, 14, 8, 0.4, 0, Math.PI * 2); g.stroke()
    g.beginPath(); g.ellipse(kx, ky, 6, 3.5, 0.4, 0, Math.PI * 2); g.stroke()
  }
  noiseOver(g, s, 600, 0.04)
})

export const sheetTex = canvasTex(512, (g, s) => {
  g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, s, s)
  g.strokeStyle = 'rgba(180,175,160,0.35)'; g.lineWidth = 2
  const step = 42
  for (let x = -s; x < s * 2; x += step) {
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x + s, s); g.stroke()
    g.beginPath(); g.moveTo(x + s, 0); g.lineTo(x, s); g.stroke()
  }
  noiseOver(g, s, 1400, 0.035)
  g.fillStyle = 'rgba(120,115,100,0.10)'
  for (let y = 0; y < s; y += 4) g.fillRect(0, y, s, 1)
  for (let x = 0; x < s; x += 4) g.fillRect(x, 0, 1, s)
}, 2, 2)

export const portraitTex = canvasTex(256, (g, s) => {
  const h = s * 1.25
  g.fillStyle = '#b3552e'; g.fillRect(0, 0, s, h)
  g.fillStyle = 'rgba(255,220,170,0.25)'; g.fillRect(0, 0, s, h * 0.3)
  g.fillStyle = '#2b2b33'; g.fillRect(s * 0.2, h * 0.55, s * 0.6, h * 0.45)
  g.fillStyle = '#1c1c22'; g.fillRect(s * 0.2, h * 0.55, s * 0.06, h * 0.45)
  g.fillStyle = '#f2ede2'; g.fillRect(s * 0.44, h * 0.55, s * 0.12, h * 0.45)
  g.fillStyle = '#d9a37e'
  g.beginPath(); g.ellipse(s / 2, h * 0.42, s * 0.13, s * 0.15, 0, 0, Math.PI * 2); g.fill()
  g.fillStyle = 'rgba(0,0,0,0.15)'
  g.beginPath(); g.ellipse(s / 2 - 20, h * 0.4, 4, 6, 0, 0, Math.PI * 2); g.fill()
  g.beginPath(); g.ellipse(s / 2 + 20, h * 0.4, 4, 6, 0, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#f4f1e8'
  g.beginPath(); g.ellipse(s / 2, h * 0.26, s * 0.2, s * 0.15, 0, Math.PI, 0); g.fill()
  g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 2
  for (let i = -2; i <= 2; i++) { g.beginPath(); g.arc(s / 2, h * 0.3, 30 + Math.abs(i) * 6, Math.PI * 1.15, Math.PI * 1.85); g.stroke() }
  g.fillStyle = '#f4f1e8'; g.fillRect(s * 0.3, h * 0.24, s * 0.4, s * 0.05)
  g.fillStyle = '#e8e8e8'
  g.beginPath(); g.moveTo(s * 0.38, h * 0.48); g.lineTo(s * 0.62, h * 0.48); g.lineTo(s / 2, h * 0.66); g.closePath(); g.fill()
})

export function tvScreenTex(on) {
  return canvasTex(256, (g) => {
    if (!on) {
      g.fillStyle = '#07080d'; g.fillRect(0, 0, 256, 180)
      const gr = g.createLinearGradient(0, 0, 256, 180)
      gr.addColorStop(0, 'rgba(255,255,255,0.16)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.03)'); gr.addColorStop(1, 'rgba(255,255,255,0)')
      g.fillStyle = gr; g.fillRect(0, 0, 256, 180)
    } else {
      const gr = g.createLinearGradient(0, 0, 256, 180)
      gr.addColorStop(0, '#123a5e'); gr.addColorStop(0.55, '#1e7fa8'); gr.addColorStop(1, '#9fe8ff')
      g.fillStyle = gr; g.fillRect(0, 0, 256, 180)
      g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(0, 0, 256, 30)
      g.fillStyle = '#fff'; g.font = 'bold 15px sans-serif'; g.fillText('21:47', 12, 21)
      g.fillStyle = '#ffd76a'; g.beginPath(); g.arc(226, 15, 9, 0, Math.PI * 2); g.fill()
      for (let i = 0; i < 5; i++) {
        g.fillStyle = ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#b983ff'][i]
        g.beginPath()
        if (g.roundRect) g.roundRect(14 + i * 48, 70, 36, 36, 9); else g.rect(14 + i * 48, 70, 36, 36)
        g.fill()
      }
      g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(14, 125, 150, 9); g.fillRect(14, 140, 90, 8)
    }
  })
}

export const aoTex = canvasTex(128, (g, s) => {
  const gr = g.createRadialGradient(s / 2, s / 2, 8, s / 2, s / 2, s / 2)
  gr.addColorStop(0, 'rgba(0,0,0,0.42)'); gr.addColorStop(0.7, 'rgba(0,0,0,0.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = gr; g.fillRect(0, 0, s, s)
})

export const glowTex = canvasTex(128, (g, s) => {
  const gr = g.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s / 2)
  gr.addColorStop(0, 'rgba(255,225,160,0.9)'); gr.addColorStop(1, 'rgba(255,225,160,0)')
  g.fillStyle = gr; g.fillRect(0, 0, s, s)
})

export const ventTex = canvasTex(128, (g, s) => {
  g.fillStyle = '#3c4044'; g.fillRect(0, 0, s, s)
  g.fillStyle = 'rgba(0,0,0,0.6)'
  for (let y = 10; y < s; y += 12) g.fillRect(10, y, s - 20, 4)
}, 2, 1)

export const knitTex = canvasTex(128, (g, s) => {
  g.fillStyle = '#c9b49a'; g.fillRect(0, 0, s, s)
  for (let x = 0; x < s; x += 8) {
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x, 0, 3, s)
    g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(x + 3, 0, 2, s)
  }
  g.strokeStyle = 'rgba(90,70,50,0.25)'; g.lineWidth = 1
  for (let y = 4; y < s; y += 8) {
    for (let x = 0; x < s; x += 8) {
      g.beginPath(); g.arc(x + 4, y, 3, 0, Math.PI); g.stroke()
    }
  }
}, 3, 3)

export const clothWeaveTex = canvasTex(128, (g, s) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, s, s)
  for (let y = 0; y < s; y += 3) { g.fillStyle = 'rgba(255,255,255,0.16)'; g.fillRect(0, y, s, 1) }
  for (let x = 0; x < s; x += 3) { g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(x, 0, 1, s) }
  for (let i = 0; i < 44; i++) {
    g.fillStyle = Math.random() > 0.4 ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.22)'
    g.fillRect(Math.random() * s, Math.random() * s, 3 + Math.random() * 6, 1)
  }
}, 4, 4, false)

/* ------------------------------ materials ------------------------------- */
export const wallMat = new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.95, bumpMap: plasterTex, bumpScale: 0.6 })
export const ceilMat = new THREE.MeshStandardMaterial({ color: 0xf7f4ec, roughness: 1 })
export const skirtMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 })
export const bedFrameMat = new THREE.MeshStandardMaterial({ color: 0x3a241a, roughness: 0.5 })
export const sheetMat = new THREE.MeshStandardMaterial({ map: sheetTex, bumpMap: sheetTex, bumpScale: 0.15, roughness: 0.92 })
export const blanketMat = new THREE.MeshStandardMaterial({ map: knitTex, roughness: 0.96 })
export const accentMat = new THREE.MeshStandardMaterial({ color: 0xb3552e, roughness: 0.9 })
export const greyMetalMat = new THREE.MeshStandardMaterial({ map: brushedTex, roughnessMap: brushedRough, color: 0xbfc4c7, roughness: 1.0, metalness: 0.55 })
export const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd7dde2, roughness: 0.16, metalness: 0.95 })
export const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x3c4044, roughness: 0.5, metalness: 0.4 })
export const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.48 })
export const frameWoodMat = new THREE.MeshStandardMaterial({ color: 0x4a2c17, roughness: 0.45 })
export const edgeBandMat = new THREE.MeshStandardMaterial({ color: 0x2e1a0d, roughness: 0.5 })
export const mintMat = new THREE.MeshStandardMaterial({ color: 0xa8ccc9, roughness: 0.85, bumpMap: clothWeaveTex, bumpScale: 0.12, side: THREE.DoubleSide })
export const pinkMat = new THREE.MeshStandardMaterial({ color: 0xe8cfcf, roughness: 0.85, bumpMap: clothWeaveTex, bumpScale: 0.12, side: THREE.DoubleSide })
export const navyMat = new THREE.MeshStandardMaterial({ color: 0x232c4e, roughness: 0.65 })
export const oliveMat = new THREE.MeshStandardMaterial({ color: 0x6b7256, roughness: 1, bumpMap: clothWeaveTex, bumpScale: 0.12 })
export const paleBlueMat = new THREE.MeshStandardMaterial({ color: 0xb9cdd6, roughness: 1, bumpMap: clothWeaveTex, bumpScale: 0.12 })
export const whiteClothMat = new THREE.MeshStandardMaterial({ color: 0xece7db, roughness: 1, bumpMap: clothWeaveTex, bumpScale: 0.12 })
export const mustardMat = new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 1, bumpMap: clothWeaveTex, bumpScale: 0.12 })
export const roseMat = new THREE.MeshStandardMaterial({ color: 0xc98a8a, roughness: 1, bumpMap: clothWeaveTex, bumpScale: 0.12 })
export const glassMat = new THREE.MeshStandardMaterial({ color: 0x9fb6c9, roughness: 0.08, metalness: 0.4, transparent: true, opacity: 0.45 })
