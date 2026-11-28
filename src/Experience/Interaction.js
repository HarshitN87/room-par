import * as THREE from 'three'
import Experience from './Experience.js'

export default class Interaction {
    constructor() {
        this.experience = new Experience()
        this.camera = this.experience.camera
        this.navigation = this.experience.navigation
        this.targetElement = this.experience.targetElement

        this.raycaster = new THREE.Raycaster()
        this.pointer = new THREE.Vector2(-99, -99)
        this.pointerPx = { x: 0, y: 0 }
        this.pointerDirty = false
        this.lastHoverCheck = 0

        this.interactables = [] // hit targets registered for fast raycasting
        this.hoveredItem = null

        this.badgeEl = document.getElementById('hover-badge')
        this.badgeTitleEl = document.getElementById('hover-badge-title')
        this.badgeHintEl = document.getElementById('hover-badge-hint')

        this.bindEvents()
    }

    register(object, { title, hint, onClick, hitTarget = null }) {
        const meta = { title, hint, onClick }
        object.userData.interactable = meta
        const target = hitTarget || object
        target.userData.interactable = meta
        this.interactables.push(target)
    }

    bindEvents() {
        const updatePointer = (e) => {
            const rect = this.targetElement.getBoundingClientRect()
            this.pointerPx.x = e.clientX
            this.pointerPx.y = e.clientY
            this.pointer.x = ((e.clientX - rect.left) / (rect.width || window.innerWidth)) * 2 - 1
            this.pointer.y = -((e.clientY - rect.top) / (rect.height || window.innerHeight)) * 2 + 1
        }

        this.onPointerMove = (e) => {
            updatePointer(e)
            this.pointerDirty = true

            if (this.badgeEl && this.hoveredItem) {
                this.badgeEl.style.left = `${e.clientX}px`
                this.badgeEl.style.top = `${e.clientY}px`
            }
        }

        this.onClick = (e) => {
            if (e.target !== this.experience.renderer.instance.domElement) return
            if (this.navigation.hasMovedDuringPointer) return

            updatePointer(e)

            const hit = this.pick()
            if (hit && hit.onClick) {
                hit.onClick()
                if (this.badgeHintEl) {
                    const updatedHint = typeof hit.hint === 'function' ? hit.hint() : hit.hint
                    this.badgeHintEl.textContent = updatedHint
                }
            }
        }

        window.addEventListener('pointermove', this.onPointerMove)
        window.addEventListener('click', this.onClick)
    }

    isHierarchyVisible(obj) {
        let cur = obj
        while (cur) {
            if (!cur.visible) return false
            cur = cur.parent
        }
        return true
    }

    pick() {
        const visibleObjects = this.interactables.filter((o) => this.isHierarchyVisible(o))
        if (visibleObjects.length === 0) return null

        this.raycaster.setFromCamera(this.pointer, this.camera.instance)
        const hits = this.raycaster.intersectObjects(visibleObjects, true)
        if (hits.length === 0) return null

        let cur = hits[0].object
        while (cur) {
            if (cur.userData && cur.userData.interactable) {
                return cur.userData.interactable
            }
            cur = cur.parent
        }
        return null
    }

    update() {
        if (this.navigation.view.drag.isDown) {
            this.setHovered(null)
            return
        }

        if (!this.pointerDirty) return
        const now = performance.now()
        if (now - this.lastHoverCheck < 40) return

        this.lastHoverCheck = now
        this.pointerDirty = false
        const hit = this.pick()
        this.setHovered(hit)
    }

    setHovered(item) {
        if (item === this.hoveredItem) return
        this.hoveredItem = item

        if (item) {
            this.targetElement.classList.add('is-hovering')
            if (this.badgeEl) {
                this.badgeTitleEl.textContent = item.title
                this.badgeHintEl.textContent = typeof item.hint === 'function' ? item.hint() : item.hint
                this.badgeEl.style.left = `${this.pointerPx.x}px`
                this.badgeEl.style.top = `${this.pointerPx.y}px`
                this.badgeEl.classList.add('is-visible')
            }
        } else {
            this.targetElement.classList.remove('is-hovering')
            if (this.badgeEl) {
                this.badgeEl.classList.remove('is-visible')
            }
        }
    }

    destroy() {
        window.removeEventListener('pointermove', this.onPointerMove)
        window.removeEventListener('click', this.onClick)
    }
}
