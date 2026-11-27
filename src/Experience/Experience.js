import * as THREE from 'three'
import { Pane } from 'tweakpane'
import Time from './Utils/Time.js'
import Sizes from './Utils/Sizes.js'
import Camera from './Camera.js'
import Renderer from './Renderer.js'
import Navigation, { CAMERA_PRESETS } from './Navigation.js'
import Interaction from './Interaction.js'
import World from './World/World.js'

export default class Experience {
    static instance

    constructor(options = {}) {
        if (Experience.instance) {
            return Experience.instance
        }
        Experience.instance = this

        this.targetElement = options.targetElement
        if (!this.targetElement) {
            console.warn("Missing 'targetElement' property")
            return
        }

        this.time = new Time()
        this.sizes = new Sizes(this.targetElement)
        this.setConfig()
        this.setScene()
        this.setCamera()
        this.setRenderer()
        this.setNavigation()
        this.setInteraction()
        this.setWorld()
        this.setDebug()
        this.bindHud()

        this.sizes.on('resize', () => this.resize())
        this.time.on('tick', () => this.update())

        // Render first frame then reveal smoothly
        this.update()
        const loader = document.getElementById('loader')
        if (loader) {
            requestAnimationFrame(() => loader.classList.add('is-hidden'))
        }
    }

    setConfig() {
        const boundings = this.targetElement.getBoundingClientRect()
        this.config = {
            pixelRatio: Math.min(Math.max(window.devicePixelRatio, 1), 2),
            width: boundings.width || window.innerWidth,
            height: boundings.height || window.innerHeight
        }
        this.config.smallestSide = Math.min(this.config.width, this.config.height)
    }

    setScene() {
        this.scene = new THREE.Scene()
    }

    setCamera() {
        this.camera = new Camera()
    }

    setRenderer() {
        this.renderer = new Renderer()
    }

    setNavigation() {
        this.navigation = new Navigation()
    }

    setInteraction() {
        this.interaction = new Interaction()
    }

    setWorld() {
        this.world = new World()
    }

    setDebug() {
        this.pane = new Pane({ title: 'Room Studio' })
        this.pane.element.parentElement.classList.add('is-collapsed-pane')

        const params = {
            mood: 'cozy',
            bulbOn: true,
            fanSpeed: 2,
            tvChannel: 0,
            breeze: true,
            autoCutaway: true,
            showCeiling: false,
            bloom: 0.12,
            exposure: 1.05
        }
        this.debugParams = params

        const fLights = this.pane.addFolder({ title: 'Lighting & Mood', expanded: true })
        fLights
            .addBinding(params, 'mood', {
                label: 'Mood',
                options: { 'Cozy Bulb': 'cozy', Daylight: 'day', Cinema: 'cinema' }
            })
            .on('change', (ev) => this.applyMood(ev.value))

        fLights
            .addBinding(params, 'bulbOn', { label: 'Wall Bulb' })
            .on('change', (ev) => this.world.furnitureNW.setBulbState(ev.value))

        fLights
            .addBinding(params, 'bloom', { label: 'Bloom', min: 0, max: 0.6, step: 0.02 })
            .on('change', (ev) => {
                this.renderer.bloomPass.strength = ev.value
            })

        fLights
            .addBinding(params, 'exposure', { label: 'Exposure', min: 0.6, max: 1.6, step: 0.02 })
            .on('change', (ev) => {
                this.renderer.instance.toneMappingExposure = ev.value
            })

        const fRoom = this.pane.addFolder({ title: 'Room Gadgets', expanded: true })
        fRoom
            .addBinding(params, 'tvChannel', {
                label: 'Smart TV',
                options: { 'Cosmic Lounge': 0, 'Bouncing Logo': 1, 'Retro Sunset': 2, 'Standby Off': 3 }
            })
            .on('change', (ev) => {
                this.world.furnitureSE.tvChannel = ev.value
            })

        fRoom
            .addBinding(params, 'fanSpeed', {
                label: 'Ceiling Fan',
                options: { Off: 0, Gentle: 1, Medium: 2, Fast: 3 }
            })
            .on('change', (ev) => this.world.ceilingAndFan.setSpeedLevel(ev.value))

        fRoom
            .addBinding(params, 'breeze', { label: 'Curtain Breeze' })
            .on('change', (ev) => {
                this.world.furnitureNW.breezeEnabled = ev.value
            })

        const fView = this.pane.addFolder({ title: 'Diorama View', expanded: false })
        fView
            .addBinding(params, 'autoCutaway', { label: 'Auto Cutaway' })
            .on('change', (ev) => {
                this.world.shell.autoCutaway = ev.value
                this.syncCutawayButtons()
            })
        fView
            .addBinding(params, 'showCeiling', { label: 'Show Ceiling' })
            .on('change', (ev) => {
                this.world.shell.forceShowCeiling = ev.value
                this.syncCutawayButtons()
            })
    }

    applyMood(mood) {
        this.world.setMood(mood)
        this.debugParams.mood = mood
        this.debugParams.bulbOn = this.world.furnitureNW.bulbOn
        this.pane.refresh()

        document.querySelectorAll('#mood-presets .pill').forEach((btn) => {
            btn.classList.toggle('is-active', btn.dataset.mood === mood)
        })
    }

    syncCutawayButtons() {
        const btnCut = document.getElementById('btn-cutaway')
        const btnCeil = document.getElementById('btn-ceiling')
        if (btnCut) btnCut.classList.toggle('is-active', this.world.shell.autoCutaway)
        if (btnCeil) btnCeil.classList.toggle('is-active', this.world.shell.forceShowCeiling)
    }

    bindHud() {
        document.querySelectorAll('#camera-presets .pill').forEach((btn) => {
            btn.addEventListener('click', () => {
                const preset = btn.dataset.preset
                if (!CAMERA_PRESETS[preset]) return

                document.querySelectorAll('#camera-presets .pill').forEach((b) => b.classList.remove('is-active'))
                btn.classList.add('is-active')

                this.world.shell.forceShowCeiling = Boolean(CAMERA_PRESETS[preset].showCeiling)
                this.debugParams.showCeiling = this.world.shell.forceShowCeiling
                this.syncCutawayButtons()
                this.pane.refresh()

                this.navigation.moveToPreset(preset)
            })
        })

        document.querySelectorAll('#mood-presets .pill').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.applyMood(btn.dataset.mood)
            })
        })

        const btnCut = document.getElementById('btn-cutaway')
        if (btnCut) {
            btnCut.addEventListener('click', () => {
                this.world.shell.autoCutaway = !this.world.shell.autoCutaway
                this.debugParams.autoCutaway = this.world.shell.autoCutaway
                this.syncCutawayButtons()
                this.pane.refresh()
            })
        }

        const btnCeil = document.getElementById('btn-ceiling')
        if (btnCeil) {
            btnCeil.addEventListener('click', () => {
                this.world.shell.forceShowCeiling = !this.world.shell.forceShowCeiling
                this.debugParams.showCeiling = this.world.shell.forceShowCeiling
                this.syncCutawayButtons()
                this.pane.refresh()
            })
        }

        const btnStudio = document.getElementById('btn-studio')
        if (btnStudio) {
            btnStudio.addEventListener('click', () => {
                const container = this.pane.element.parentElement
                const isHidden = container.classList.toggle('is-collapsed-pane')
                btnStudio.classList.toggle('is-active', !isHidden)
            })
        }
    }

    update() {
        this.navigation.update()
        this.camera.update()
        this.world.update(this.time.elapsed, this.time.delta)
        this.interaction.update()
        this.renderer.update()
    }

    resize() {
        this.setConfig()
        this.camera.resize()
        this.renderer.resize()
    }

    destroy() {
        this.time.stop()
        this.sizes.destroy()
        this.navigation.destroy()
        this.interaction.destroy()
        this.renderer.destroy()
    }
}
