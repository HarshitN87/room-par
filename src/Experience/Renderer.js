import * as THREE from 'three'
import Experience from './Experience.js'

export default class Renderer {
    constructor() {
        this.experience = new Experience()
        this.config = this.experience.config
        this.scene = this.experience.scene
        this.camera = this.experience.camera
        this.targetElement = this.experience.targetElement

        this.shadowRefreshUntil = performance.now() + 250
        this.maxPixelRatio = 1.25

        this.setInstance()
    }

    setInstance() {
        this.instance = new THREE.WebGLRenderer({
            alpha: false,
            antialias: true,
            powerPreference: 'high-performance'
        })

        this.instance.domElement.style.position = 'absolute'
        this.instance.domElement.style.top = '0'
        this.instance.domElement.style.left = '0'
        this.instance.domElement.style.width = '100%'
        this.instance.domElement.style.height = '100%'

        this.instance.setClearColor('#0a0d1c', 1)
        this.instance.setSize(this.config.width, this.config.height)
        this.instance.setPixelRatio(Math.min(this.config.pixelRatio, this.maxPixelRatio))

        this.instance.outputColorSpace = THREE.SRGBColorSpace
        this.instance.toneMapping = THREE.ACESFilmicToneMapping
        this.instance.toneMappingExposure = 1.06

        // On-demand soft shadow map avoids re-rendering static shadow casters every frame
        this.instance.shadowMap.enabled = true
        this.instance.shadowMap.type = THREE.PCFSoftShadowMap
        this.instance.shadowMap.autoUpdate = false
        this.instance.shadowMap.needsUpdate = true

        this.targetElement.appendChild(this.instance.domElement)
    }

    requestShadowUpdate(durationMs = 0) {
        this.instance.shadowMap.needsUpdate = true
        if (durationMs > 0) {
            this.shadowRefreshUntil = Math.max(this.shadowRefreshUntil, performance.now() + durationMs)
        }
    }

    setPixelQuality(mode) {
        this.maxPixelRatio = mode === 'ultra' ? 1.5 : mode === 'eco' ? 1.0 : 1.25
        this.resize()
    }

    resize() {
        this.instance.setSize(this.config.width, this.config.height)
        this.instance.setPixelRatio(Math.min(this.config.pixelRatio, this.maxPixelRatio))
    }

    update() {
        if (performance.now() < this.shadowRefreshUntil) {
            this.instance.shadowMap.needsUpdate = true
        }
        this.instance.render(this.scene, this.camera.instance)
    }

    destroy() {
        this.instance.dispose()
    }
}
