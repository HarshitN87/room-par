import EventEmitter from './EventEmitter.js'

export default class Sizes extends EventEmitter {
    constructor(targetElement) {
        super()

        this.targetElement = targetElement
        this.viewport = {}
        this.resize = this.resize.bind(this)
        window.addEventListener('resize', this.resize)

        if (this.targetElement && typeof ResizeObserver !== 'undefined') {
            this.resizeObserver = new ResizeObserver(() => this.resize())
            this.resizeObserver.observe(this.targetElement)
        }

        this.resize()
    }

    resize() {
        const rect = this.targetElement
            ? this.targetElement.getBoundingClientRect()
            : { width: window.innerWidth, height: window.innerHeight }
        this.viewport.width = rect.width || window.innerWidth
        this.viewport.height = rect.height || window.innerHeight
        this.width = this.viewport.width
        this.height = this.viewport.height
        this.trigger('resize')
    }

    destroy() {
        window.removeEventListener('resize', this.resize)
        this.resizeObserver?.disconnect()
    }
}
