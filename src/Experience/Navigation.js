import * as THREE from 'three'
import normalizeWheel from 'normalize-wheel'
import Experience from './Experience.js'

export const CAMERA_PRESETS = {
    overview: {
        radius: 16.8,
        phi: 1.03,
        theta: 0.68,
        target: new THREE.Vector3(0, 1.08, 0),
        showCeiling: false
    },
    bed: {
        radius: 13.0,
        phi: 1.07,
        theta: 0.78,
        target: new THREE.Vector3(-0.34, 0.88, -0.30),
        showCeiling: false
    },
    tv: {
        radius: 14.4,
        phi: 1.12,
        theta: -1.04,
        target: new THREE.Vector3(0.62, 1.00, 0.22),
        showCeiling: false
    },
    wardrobe: {
        radius: 14.8,
        phi: 1.24,
        theta: -2.68,
        target: new THREE.Vector3(0.32, 1.04, 0.48),
        showCeiling: false
    },
    ceiling: {
        radius: 11.6,
        phi: 1.70,
        theta: 0.55,
        target: new THREE.Vector3(0, 1.92, 0),
        showCeiling: true
    }
}

export default class Navigation {
    constructor() {
        this.experience = new Experience()
        this.targetElement = this.experience.targetElement
        this.camera = this.experience.camera
        this.config = this.experience.config
        this.time = this.experience.time

        this.presetTransition = null
        this.hasMovedDuringPointer = false

        this.setView()
    }

    setView() {
        this.view = {}

        const initial = CAMERA_PRESETS.overview
        this.view.spherical = {
            value: new THREE.Spherical(initial.radius, initial.phi, initial.theta),
            smoothed: new THREE.Spherical(initial.radius, initial.phi, initial.theta),
            smoothing: 0.009,
            limits: {
                radius: { min: 5.5, max: 24 },
                phi: { min: 0.16, max: Math.PI * 0.68 }
            }
        }

        this.view.target = {
            value: initial.target.clone(),
            smoothed: initial.target.clone(),
            smoothing: 0.009,
            limits: {
                x: { min: -2.5, max: 2.5 },
                y: { min: 0.3, max: 3.1 },
                z: { min: -2.5, max: 2.5 }
            }
        }

        this.view.drag = {
            delta: { x: 0, y: 0 },
            previous: { x: 0, y: 0 },
            start: { x: 0, y: 0 },
            sensitivity: 1.35,
            alternative: false,
            isDown: false
        }

        this.view.zoom = {
            sensitivity: 0.0065,
            delta: 0
        }

        this.bindEvents()
    }

    bindEvents() {
        this.onDown = (x, y, alternative = false) => {
            this.presetTransition = null
            this.view.drag.isDown = true
            this.view.drag.alternative = alternative
            this.view.drag.previous.x = x
            this.view.drag.previous.y = y
            this.view.drag.start.x = x
            this.view.drag.start.y = y
            this.hasMovedDuringPointer = false
        }

        this.onMove = (x, y) => {
            if (!this.view.drag.isDown) return

            const dx = x - this.view.drag.previous.x
            const dy = y - this.view.drag.previous.y

            this.view.drag.delta.x += dx
            this.view.drag.delta.y += dy
            this.view.drag.previous.x = x
            this.view.drag.previous.y = y

            const dist = Math.hypot(x - this.view.drag.start.x, y - this.view.drag.start.y)
            if (dist > 6) {
                this.hasMovedDuringPointer = true
            }
        }

        this.onUp = () => {
            this.view.drag.isDown = false
        }

        this.onMouseDown = (event) => {
            if (event.target !== this.experience.renderer.instance.domElement) return
            event.preventDefault()
            const alt = event.button === 2 || event.button === 1 || event.ctrlKey || event.shiftKey
            this.onDown(event.clientX, event.clientY, alt)
            window.addEventListener('mouseup', this.onMouseUp)
            window.addEventListener('mousemove', this.onMouseMove)
        }

        this.onMouseMove = (event) => {
            this.onMove(event.clientX, event.clientY)
        }

        this.onMouseUp = () => {
            this.onUp()
            window.removeEventListener('mouseup', this.onMouseUp)
            window.removeEventListener('mousemove', this.onMouseMove)
        }

        this.targetElement.addEventListener('mousedown', this.onMouseDown)

        this.onTouchStart = (event) => {
            if (event.target !== this.experience.renderer.instance.domElement) return
            event.preventDefault()
            const alt = event.touches.length > 1
            this.onDown(event.touches[0].clientX, event.touches[0].clientY, alt)
            window.addEventListener('touchend', this.onTouchEnd)
            window.addEventListener('touchmove', this.onTouchMove, { passive: false })
        }

        this.onTouchMove = (event) => {
            event.preventDefault()
            this.onMove(event.touches[0].clientX, event.touches[0].clientY)
        }

        this.onTouchEnd = () => {
            this.onUp()
            window.removeEventListener('touchend', this.onTouchEnd)
            window.removeEventListener('touchmove', this.onTouchMove)
        }

        this.targetElement.addEventListener('touchstart', this.onTouchStart, { passive: false })

        this.onContextMenu = (event) => {
            event.preventDefault()
        }
        window.addEventListener('contextmenu', this.onContextMenu)

        this.onWheel = (event) => {
            if (event.target !== this.experience.renderer.instance.domElement) return
            event.preventDefault()
            const normalized = normalizeWheel(event)
            this.view.zoom.delta += normalized.pixelY
        }
        window.addEventListener('wheel', this.onWheel, { passive: false })
    }

    moveToPreset(name) {
        const preset = CAMERA_PRESETS[name]
        if (!preset) return

        // Normalize target theta for shortest rotational path using Euclidean modulo
        let targetTheta = preset.theta
        const currentTheta = this.view.spherical.smoothed.theta
        const twoPi = Math.PI * 2
        const diff = ((((targetTheta - currentTheta + Math.PI) % twoPi) + twoPi) % twoPi) - Math.PI
        targetTheta = currentTheta + diff

        this.presetTransition = {
            startTime: performance.now(),
            duration: 500,
            from: {
                radius: this.view.spherical.smoothed.radius,
                phi: this.view.spherical.smoothed.phi,
                theta: currentTheta,
                tx: this.view.target.smoothed.x,
                ty: this.view.target.smoothed.y,
                tz: this.view.target.smoothed.z
            },
            to: {
                radius: preset.radius,
                phi: preset.phi,
                theta: targetTheta,
                tx: preset.target.x,
                ty: preset.target.y,
                tz: preset.target.z
            }
        }
    }

    update() {
        if (this.presetTransition) {
            const { startTime, duration, from, to } = this.presetTransition
            const rawT = Math.min(1, Math.max(0, (performance.now() - startTime) / duration))
            const t = rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2

            const r = from.radius + (to.radius - from.radius) * t
            const phi = from.phi + (to.phi - from.phi) * t
            const theta = from.theta + (to.theta - from.theta) * t
            const tx = from.tx + (to.tx - from.tx) * t
            const ty = from.ty + (to.ty - from.ty) * t
            const tz = from.tz + (to.tz - from.tz) * t

            this.view.spherical.value.set(r, phi, theta)
            this.view.spherical.smoothed.set(r, phi, theta)
            this.view.target.value.set(tx, ty, tz)
            this.view.target.smoothed.set(tx, ty, tz)

            this.view.drag.delta.x = 0
            this.view.drag.delta.y = 0
            this.view.zoom.delta = 0

            if (rawT >= 1) {
                this.presetTransition = null
            }
        } else {
            // Zoom
            this.view.spherical.value.radius += this.view.zoom.delta * this.view.zoom.sensitivity
            this.view.spherical.value.radius = Math.min(
                Math.max(this.view.spherical.value.radius, this.view.spherical.limits.radius.min),
                this.view.spherical.limits.radius.max
            )

            // Drag
            if (this.view.drag.alternative) {
                const up = new THREE.Vector3(0, 1, 0)
                const right = new THREE.Vector3(-1, 0, 0)
                up.applyQuaternion(this.camera.instance.quaternion)
                right.applyQuaternion(this.camera.instance.quaternion)
                up.multiplyScalar(this.view.drag.delta.y * 0.0045)
                right.multiplyScalar(this.view.drag.delta.x * 0.0045)

                this.view.target.value.add(up).add(right)
                this.view.target.value.x = Math.min(Math.max(this.view.target.value.x, this.view.target.limits.x.min), this.view.target.limits.x.max)
                this.view.target.value.y = Math.min(Math.max(this.view.target.value.y, this.view.target.limits.y.min), this.view.target.limits.y.max)
                this.view.target.value.z = Math.min(Math.max(this.view.target.value.z, this.view.target.limits.z.min), this.view.target.limits.z.max)
            } else {
                this.view.spherical.value.theta -= (this.view.drag.delta.x * this.view.drag.sensitivity) / this.config.smallestSide
                this.view.spherical.value.phi -= (this.view.drag.delta.y * this.view.drag.sensitivity) / this.config.smallestSide

                this.view.spherical.value.phi = Math.min(
                    Math.max(this.view.spherical.value.phi, this.view.spherical.limits.phi.min),
                    this.view.spherical.limits.phi.max
                )
            }

            this.view.drag.delta.x = 0
            this.view.drag.delta.y = 0
            this.view.zoom.delta = 0

            const sphLerp = Math.min(this.view.spherical.smoothing * this.time.delta, 0.35)
            this.view.spherical.smoothed.radius += (this.view.spherical.value.radius - this.view.spherical.smoothed.radius) * sphLerp
            this.view.spherical.smoothed.phi += (this.view.spherical.value.phi - this.view.spherical.smoothed.phi) * sphLerp
            this.view.spherical.smoothed.theta += (this.view.spherical.value.theta - this.view.spherical.smoothed.theta) * sphLerp

            const tgtLerp = Math.min(this.view.target.smoothing * this.time.delta, 0.35)
            this.view.target.smoothed.lerp(this.view.target.value, tgtLerp)
        }

        const viewPosition = new THREE.Vector3().setFromSpherical(this.view.spherical.smoothed)
        viewPosition.add(this.view.target.smoothed)

        this.camera.instance.position.copy(viewPosition)
        this.camera.instance.lookAt(this.view.target.smoothed)
    }

    destroy() {
        this.targetElement.removeEventListener('mousedown', this.onMouseDown)
        this.targetElement.removeEventListener('touchstart', this.onTouchStart)
        window.removeEventListener('contextmenu', this.onContextMenu)
        window.removeEventListener('wheel', this.onWheel)
    }
}
