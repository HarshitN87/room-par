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

        this.interactables = [] // { object, title, hint, onClick, isActive }
        this.hoveredItem = null

        this.badgeEl = document.getElementById('hover-badge')
        this.badgeTitleEl = document.getElementById('hover-badge-title')
        this.badgeHintEl = document.getElementById('hover-badge-hint')

        this.bindEvents()
    }

    register(object, { title, hint, onClick }) {
        object.userData.interactable = { title, hint, onClick }
        this.interactables.push(object)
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
