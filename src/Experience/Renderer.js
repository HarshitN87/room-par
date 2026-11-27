import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import gradeVertex from './shaders/grade/vertex.glsl?raw'
import gradeFragment from './shaders/grade/fragment.glsl?raw'
import Experience from './Experience.js'

export default class Renderer {
    constructor() {
        this.experience = new Experience()
        this.config = this.experience.config
        this.scene = this.experience.scene
        this.camera = this.experience.camera
        this.targetElement = this.experience.targetElement

        this.usePostprocess = true

        RectAreaLightUniformsLib.init()
        this.setInstance()
        this.setEnvironment()
        this.setPostProcess()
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

        this.instance.setClearColor('#0a0b14', 1)
        this.instance.setSize(this.config.width, this.config.height)
        this.instance.setPixelRatio(this.config.pixelRatio)

        this.instance.outputColorSpace = THREE.SRGBColorSpace
        this.instance.toneMapping = THREE.ACESFilmicToneMapping
        this.instance.toneMappingExposure = 1.05

        this.instance.shadowMap.enabled = true
        this.instance.shadowMap.type = THREE.PCFSoftShadowMap

        this.targetElement.appendChild(this.instance.domElement)
    }

    setEnvironment() {
        const pmremGenerator = new THREE.PMREMGenerator(this.instance)
        pmremGenerator.compileEquirectangularShader()
        const roomEnv = new RoomEnvironment()
        this.envRT = pmremGenerator.fromScene(roomEnv, 0.04)
        this.scene.environment = this.envRT.texture
        this.scene.environmentIntensity = 0.14
        roomEnv.dispose()
        pmremGenerator.dispose()
    }

    setPostProcess() {
        this.renderTarget = new THREE.WebGLRenderTarget(
            this.config.width,
            this.config.height,
            {
                samples: 4,
                type: THREE.HalfFloatType
            }
        )

        this.composer = new EffectComposer(this.instance, this.renderTarget)
        this.composer.setSize(this.config.width, this.config.height)
        this.composer.setPixelRatio(this.config.pixelRatio)

        this.renderPass = new RenderPass(this.scene, this.camera.instance)
        this.composer.addPass(this.renderPass)

        this.gtaoPass = new GTAOPass(
            this.scene,
            this.camera.instance,
            this.config.width,
            this.config.height
        )
        this.gtaoPass.output = GTAOPass.OUTPUT.Default
        this.gtaoPass.blendIntensity = 0.88
        this.gtaoPass.updateGtaoMaterial({
            radius: 0.38,
            distanceExponent: 1.55,
            thickness: 1.25,
            scale: 1.0,
            samples: 16,
            distanceFallOff: 0.9
        })
        this.gtaoPass.updatePdMaterial({
            lumaPhi: 10,
            depthPhi: 2,
            normalPhi: 3,
            radius: 4,
            radiusExponent: 2,
            rings: 2,
            samples: 16
        })
        this.composer.addPass(this.gtaoPass)

        this.bloomPass = new UnrealBloomPass(
            new THREE.Vector2(this.config.width, this.config.height),
            0.12,
            0.48,
            0.96
        )
        this.composer.addPass(this.bloomPass)

        this.gradePass = new ShaderPass({
            uniforms: {
                tDiffuse: { value: null },
                uVignette: { value: 0.14 },
                uSaturation: { value: 1.12 },
                uContrast: { value: 1.03 }
            },
            vertexShader: gradeVertex,
            fragmentShader: gradeFragment
        })
        this.composer.addPass(this.gradePass)

        this.outputPass = new OutputPass()
        this.composer.addPass(this.outputPass)
    }

    resize() {
        this.instance.setSize(this.config.width, this.config.height)
        this.instance.setPixelRatio(this.config.pixelRatio)

        this.composer.setSize(this.config.width, this.config.height)
        this.composer.setPixelRatio(this.config.pixelRatio)
        this.gtaoPass.setSize(this.config.width, this.config.height)
        this.bloomPass.setSize(this.config.width, this.config.height)
    }

    update() {
        if (this.usePostprocess) {
            this.composer.render()
        } else {
            this.instance.render(this.scene, this.camera.instance)
        }
    }

    destroy() {
        this.instance.dispose()
        this.renderTarget.dispose()
        this.gtaoPass?.dispose()
        this.envRT?.dispose()
    }
}
