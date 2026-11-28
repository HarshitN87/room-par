import * as THREE from 'three'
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
        const domeGeo = new THREE.SphereGeometry(48, 24, 16)
        this.backdropMat = new THREE.ShaderMaterial({
            side: THREE.BackSide,
            depthWrite: false,
            vertexShader: backdropVertex,
            fragmentShader: backdropFragment,
            uniforms: {
                uTopColor: { value: new THREE.Color('#272b4d') },
                uBottomColor: { value: new THREE.Color('#111324') },
                uGlowColor: { value: new THREE.Color('#474c8c') },
                uGlowStrength: { value: 0.45 }
            }
        })
        this.backdropDome = new THREE.Mesh(domeGeo, this.backdropMat)
        this.scene.add(this.backdropDome)
    }

    setupLights() {
        // Warm-neutral balanced GI hemisphere (eliminates expensive LTC RectAreaLight shaders!)
        this.hemiLight = new THREE.HemisphereLight('#dcd8f4', '#a37858', 1.08)
        this.scene.add(this.hemiLight)

        // Steeper high key light so shadows hug furniture tightly without projecting tall spires across opposite East wall!
        this.keyLight = new THREE.DirectionalLight('#ffe4c4', 0.96)
        this.keyLight.position.set(-2.1, 10.6, -1.7)
        this.keyLight.castShadow = true
        this.keyLight.shadow.mapSize.set(1024, 1024)
        this.keyLight.shadow.camera.near = 1
        this.keyLight.shadow.camera.far = 18
        const d = 4.2
        this.keyLight.shadow.camera.left = -d
        this.keyLight.shadow.camera.right = d
        this.keyLight.shadow.camera.top = d
        this.keyLight.shadow.camera.bottom = -d
        this.keyLight.shadow.bias = -0.0006
        this.keyLight.shadow.normalBias = 0.025
        this.keyLight.shadow.radius = 2.8
        this.scene.add(this.keyLight)

        // Gentle warm-neutral rim fill light from SE to sculpt bevels without washing floor tiles
        this.rimLight = new THREE.DirectionalLight('#ebe3d8', 0.38)
        this.rimLight.position.set(5.4, 5.2, 5.2)
        this.scene.add(this.rimLight)

        // Non-shadow indoor multi-bounce warm peach fill
        this.warmBounce = new THREE.PointLight('#ffbe85', 1.15, 9.5, 1.15)
        this.warmBounce.position.set(0.15, 2.25, 0.25)
        this.scene.add(this.warmBounce)

        // Cool subtle window bounce fill along NW windows without RectAreaLight shader cost
        this.windowFill = new THREE.PointLight('#cdd6f4', 0.32, 6.0, 1.35)
        this.windowFill.position.set(-0.6, 1.75, -0.6)
        this.scene.add(this.windowFill)
    }

    setMood(mood) {
        this.mood = mood

        if (mood === 'day') {
            this.hemiLight.color.set('#e8f2ff')
            this.hemiLight.groundColor.set('#cbbba7')
            this.hemiLight.intensity = 1.40

            this.keyLight.color.set('#ffe6bf')
            this.keyLight.intensity = 1.48
            this.keyLight.position.set(-4.0, 8.2, -2.6)

            this.rimLight.color.set('#dbe7ff')
            this.rimLight.intensity = 0.52

            this.warmBounce.color.set('#ffe4c4')
            this.warmBounce.intensity = 1.05

            this.windowFill.color.set('#dceeff')
            this.windowFill.intensity = 0.78

            this.backdropMat.uniforms.uTopColor.value.set('#2c3960')
            this.backdropMat.uniforms.uBottomColor.value.set('#141a30')
            this.backdropMat.uniforms.uGlowColor.value.set('#5e82c4')
            this.backdropMat.uniforms.uGlowStrength.value = 0.48
        } else if (mood === 'cinema') {
            this.hemiLight.color.set('#7c8ee6')
            this.hemiLight.groundColor.set('#442f46')
            this.hemiLight.intensity = 0.68

            this.keyLight.color.set('#6884e0')
            this.keyLight.intensity = 0.46
            this.keyLight.position.set(-3.4, 7.0, -3.0)

            this.rimLight.color.set('#8697f0')
            this.rimLight.intensity = 0.54

            this.warmBounce.color.set('#87649c')
            this.warmBounce.intensity = 0.28

            this.windowFill.color.set('#5e7ae6')
            this.windowFill.intensity = 0.48

            this.backdropMat.uniforms.uTopColor.value.set('#181c3a')
            this.backdropMat.uniforms.uBottomColor.value.set('#0a0c1a')
            this.backdropMat.uniforms.uGlowColor.value.set('#3b4488')
            this.backdropMat.uniforms.uGlowStrength.value = 0.44
        } else {
            this.hemiLight.color.set('#e2def6')
            this.hemiLight.groundColor.set('#b88e6d')
            this.hemiLight.intensity = 1.18

            this.keyLight.color.set('#ffe4be')
            this.keyLight.intensity = 0.86
            this.keyLight.position.set(-2.1, 10.6, -1.7)

            this.rimLight.color.set('#ebe3d8')
            this.rimLight.intensity = 0.40

            this.warmBounce.color.set('#ffc18a')
            this.warmBounce.intensity = 1.16

            this.windowFill.color.set('#c4cae8')
            this.windowFill.intensity = 0.28

            this.backdropMat.uniforms.uTopColor.value.set('#272b4d')
            this.backdropMat.uniforms.uBottomColor.value.set('#111324')
            this.backdropMat.uniforms.uGlowColor.value.set('#474c8c')
            this.backdropMat.uniforms.uGlowStrength.value = 0.45
        }
    }

    update() {
        // Static light rig; directional shadows update on demand via renderer.requestShadowUpdate()
    }
}
