import Experience from '../Experience.js'
import Textures from '../Textures.js'
import RoomShell from './RoomShell.js'
import CeilingAndFan from './CeilingAndFan.js'
import LightingAndAtmosphere from './LightingAndAtmosphere.js'
import BedAssembly from './components/BedAssembly.js'
import ClothesIron from './components/ClothesIron.js'
import SuitcaseAndClothes from './components/SuitcaseAndClothes.js'
import SteelAlmirahAndPortrait from './components/SteelAlmirahAndPortrait.js'
import CurtainsAndElectronics from './components/CurtainsAndElectronics.js'
import HoneyWardrobe from './components/HoneyWardrobe.js'
import DoorwayAndGarments from './components/DoorwayAndGarments.js'
import MediaWallAndShelf from './components/MediaWallAndShelf.js'

export default class World {
    constructor() {
        this.experience = new Experience()
        this.scene = this.experience.scene
        this.config = this.experience.config
        this.renderer = this.experience.renderer
        this.camera = this.experience.camera
        this.interaction = this.experience.interaction

        const onAnimate = (durationMs) => this.renderer.requestShadowUpdate(durationMs)

        this.textures = new Textures(this.renderer.instance)
        this.lighting = new LightingAndAtmosphere(this.scene, this.config)
        this.shell = new RoomShell(this.scene, this.textures, this.renderer.instance)

        this.bed = new BedAssembly(this.shell, this.textures, this.interaction)
        this.iron = new ClothesIron(this.bed.ironAnchor, this.textures, this.interaction, onAnimate)
        this.suitcase = new SuitcaseAndClothes(this.shell, this.textures)
        this.almirah = new SteelAlmirahAndPortrait(this.shell, this.textures, this.interaction, onAnimate)
        this.curtainsAndElectronics = new CurtainsAndElectronics(this.shell, this.textures, this.interaction, onAnimate)

        this.honeyWardrobe = new HoneyWardrobe(this.shell, this.textures, this.interaction, onAnimate)
        this.doorwayAndGarments = new DoorwayAndGarments(this.shell, this.textures, this.interaction, onAnimate)
        this.mediaWall = new MediaWallAndShelf(this.shell, this.textures, this.interaction)

        this.ceilingAndFan = new CeilingAndFan(this.shell.ceilingGroup, this.textures, this.interaction)

        this.setMood('cozy')
        this.renderer.requestShadowUpdate(150)
    }

    setMood(mood) {
        this.lighting.setMood(mood)
        this.shell.setMood(mood)
        this.curtainsAndElectronics.setMood(mood)
        this.renderer.requestShadowUpdate(150)
    }

    update(elapsed, delta) {
        this.shell.updateCutaway(this.camera.instance.position)
        this.curtainsAndElectronics.update(elapsed)
        this.mediaWall.update(elapsed)
        this.ceilingAndFan.update(delta)
        this.lighting.update(elapsed)
    }
}
