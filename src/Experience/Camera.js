import * as THREE from 'three'
import Experience from './Experience.js'

export default class Camera {
    constructor() {
        this.experience = new Experience()
        this.config = this.experience.config
        this.scene = this.experience.scene

        this.setInstance()
    }

    setInstance() {
        // Low-FOV (20 deg) telephoto diorama framing matching Bruno Simon's My Room in 3D
        this.instance = new THREE.PerspectiveCamera(
            20,
            this.config.width / this.config.height,
            0.1,
            120
        )
        this.instance.rotation.reorder('YXZ')
        this.scene.add(this.instance)
    }

    resize() {
        this.instance.aspect = this.config.width / this.config.height
        this.instance.updateProjectionMatrix()
    }

    update() {
        this.instance.updateMatrixWorld()
    }
}
