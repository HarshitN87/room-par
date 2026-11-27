import * as THREE from 'three'
import { ROOM } from '../RoomConstants.js'
import backdropVertex from '../shaders/backdrop/vertex.glsl?raw'
import backdropFragment from '../shaders/backdrop/fragment.glsl?raw'

export default class LightingAndAtmosphere {
    constructor(scene, config) {
        this.scene = scene
        this.config = config
        this.mood = 'cozy'

        this.setupBackdrop()
        this.setupLights()
        this.setMood('cozy')
    }

    setupBackdrop() {
        const domeGeo = new THREE.SphereGeometry(48, 32, 24)
        this.backdropMat = new THREE.ShaderMaterial({
            side: THREE.BackSide,
            depthWrite: false,
            vertexShader: backdropVertex,
            fragmentShader: backdropFragment,
            uniforms: {
                uTopColor: { value: new THREE.Color('#2a2d4f') },
                uBottomColor: { value: new THREE.Color('#141628') },
                uGlowColor: { value: new THREE.Color('#4a4e8c') },
                uGlowStrength: { value: 0.45 }
            }
        })
        this.backdropDome = new THREE.Mesh(domeGeo, this.backdropMat)
        this.scene.add(this.backdropDome)
    }

    setupLights() {
        // Warm-neutral balanced GI hemisphere (warm amber ground bounce so floor tiles stay golden-cream everywhere!)
        this.hemiLight = new THREE.HemisphereLight('#dcd8f2', '#9e7457', 0.96)
        this.scene.add(this.hemiLight)

        // Primary directional key light casting soft sculpted diorama shadows
        this.keyLight = new THREE.DirectionalLight('#ffe4c4', 0.92)
        this.keyLight.position.set(-3.4, 8.2, -2.9)
        this.keyLight.castShadow = true
        this.keyLight.shadow.mapSize.set(2048, 2048)
        this.keyLight.shadow.camera.near = 1
        this.keyLight.shadow.camera.far = 20
        const d = 4.5
        this.keyLight.shadow.camera.left = -d
        this.keyLight.shadow.camera.right = d
        this.keyLight.shadow.camera.top = d
        this.keyLight.shadow.camera.bottom = -d
        this.keyLight.shadow.bias = -0.0005
        this.keyLight.shadow.normalBias = 0.03
        this.keyLight.shadow.radius = 4.2
        this.scene.add(this.keyLight)

        // Gentle warm-neutral rim light from SE (separates cutaway edges & plinth without tinting floor blue!)
        this.rimLight = new THREE.DirectionalLight('#ebe4dc', 0.46)
        this.rimLight.position.set(5.4, 4.8, 5.2)
        this.scene.add(this.rimLight)

        // Subtle balanced window portal light
        this.winLightNorth = new THREE.RectAreaLight('#c8cce8', 0.28, 1.3, 1.15)
        this.winLightNorth.position.set(-0.46, 1.66, -ROOM.D * 0.5 + 0.04)
        this.winLightNorth.lookAt(-0.46, 1.3, 0.8)
        this.scene.add(this.winLightNorth)

        this.winLightWest = new THREE.RectAreaLight('#c8cce8', 0.28, 1.3, 1.15)
        this.winLightWest.position.set(-ROOM.W * 0.5 + 0.04, 1.66, 0.34)
        this.winLightWest.lookAt(0.8, 1.3, 0.34)
        this.scene.add(this.winLightWest)

        // Warm peach-amber indoor multi-bounce GI fill
        this.warmBounce = new THREE.PointLight('#ffbd85', 0.9, 10.0, 1.15)
        this.warmBounce.position.set(0.25, 2.30, 0.35)
        this.scene.add(this.warmBounce)
    }

    setMood(mood) {
        this.mood = mood

        if (mood === 'day') {
            this.hemiLight.color.set('#dceeff')
            this.hemiLight.groundColor.set('#ab8568')
            this.hemiLight.intensity = 1.08

            this.keyLight.color.set('#ffe4b8')
            this.keyLight.intensity = 1.48
            this.keyLight.position.set(-4.5, 7.4, -3.2)

            this.rimLight.color.set('#d8e6ff')
            this.rimLight.intensity = 0.55

            this.winLightNorth.color.set('#d4ebff')
            this.winLightNorth.intensity = 0.9
            this.winLightWest.color.set('#ffe5bc')
            this.winLightWest.intensity = 1.05

            this.warmBounce.color.set('#ffe2be')
            this.warmBounce.intensity = 0.85

            this.backdropMat.uniforms.uTopColor.value.set('#303d66')
            this.backdropMat.uniforms.uBottomColor.value.set('#161c33')
            this.backdropMat.uniforms.uGlowColor.value.set('#6386c7')
            this.backdropMat.uniforms.uGlowStrength.value = 0.50
        } else if (mood === 'cinema') {
            this.hemiLight.color.set('#7a8ce3')
            this.hemiLight.groundColor.set('#3f2c42')
            this.hemiLight.intensity = 0.60

            this.keyLight.color.set('#6884e0')
            this.keyLight.intensity = 0.42
            this.keyLight.position.set(-3.4, 7.0, -3.0)

            this.rimLight.color.set('#8494ed')
            this.rimLight.intensity = 0.48

            this.winLightNorth.color.set('#6884ed')
            this.winLightNorth.intensity = 0.65
            this.winLightWest.color.set('#6884ed')
            this.winLightWest.intensity = 0.65

            this.warmBounce.color.set('#87649c')
            this.warmBounce.intensity = 0.25

            this.backdropMat.uniforms.uTopColor.value.set('#1a1e3d')
            this.backdropMat.uniforms.uBottomColor.value.set('#0b0d1c')
            this.backdropMat.uniforms.uGlowColor.value.set('#3e468c')
            this.backdropMat.uniforms.uGlowStrength.value = 0.46
        } else {
            this.hemiLight.color.set('#dcd8f2')
            this.hemiLight.groundColor.set('#9e7457')
            this.hemiLight.intensity = 0.96

            this.keyLight.color.set('#ffe2ba')
            this.keyLight.intensity = 0.78
            this.keyLight.position.set(-3.4, 8.2, -2.9)

            this.rimLight.color.set('#ebe4dc')
            this.rimLight.intensity = 0.46

            this.winLightNorth.color.set('#c8cce8')
            this.winLightNorth.intensity = 0.28
            this.winLightWest.color.set('#c8cce8')
            this.winLightWest.intensity = 0.28

            this.warmBounce.color.set('#ffbd85')
            this.warmBounce.intensity = 0.9

            this.backdropMat.uniforms.uTopColor.value.set('#2a2d4f')
            this.backdropMat.uniforms.uBottomColor.value.set('#141628')
            this.backdropMat.uniforms.uGlowColor.value.set('#4a4e8c')
            this.backdropMat.uniforms.uGlowStrength.value = 0.46
        }
    }

    update() {
        // Balanced GI lighting
    }
}
