import Experience from '../Experience.js'
import Textures from '../Textures.js'
import RoomShell from './RoomShell.js'
import FurnitureNorthWest from './FurnitureNorthWest.js'
import FurnitureSouthEast from './FurnitureSouthEast.js'
import CeilingAndFan from './CeilingAndFan.js'
import LightingAndAtmosphere from './LightingAndAtmosphere.js'

export default class World {
    constructor() {
        this.experience = new Experience()
        this.scene = this.experience.scene
        this.config = this.experience.config
        this.renderer = this.experience.renderer
        this.camera = this.experience.camera
        this.interaction = this.experience.interaction

        this.textures = new Textures(this.renderer.instance)
        this.lighting = new LightingAndAtmosphere(this.scene, this.config)
        this.shell = new RoomShell(this.scene, this.textures, this.renderer.instance)

        this.furnitureNW = new FurnitureNorthWest(this.shell, this.textures, this.interaction)
        this.furnitureSE = new FurnitureSouthEast(this.shell, this.textures, this.interaction)
        this.ceilingAndFan = new CeilingAndFan(this.shell.ceilingGroup, this.textures, this.interaction)

        this.setMood('cozy')
    }

    setMood(mood) {
        this.lighting.setMood(mood)
        this.shell.setMood(mood)
        this.furnitureNW.setMood(mood)
    }

    update(elapsed, delta) {
        this.shell.updateCutaway(this.camera.instance.position)
        this.furnitureNW.update(elapsed)
        this.furnitureSE.update(elapsed)
        this.ceilingAndFan.update(delta)
        this.lighting.update(elapsed)
    }
}
