import { PerspectiveCamera } from 'three'
import type { WalkingArea } from '../world/walkable'
import { node } from './adventure-elements'

export function outingPhoto(area:WalkingArea,description:string) {
    const camera = new PerspectiveCamera(49,1.5,.15,1000)
    camera.position.copy(area.toWorld(0,29,4))
    camera.lookAt(area.toWorld(0,3.7,10.3))
    const picture = node('canvas')
    picture.width = 720
    picture.height = 480
    picture.setAttribute('role','img')
    picture.setAttribute('aria-label',description)
    let redraw:()=>void
    let wide = false
    function frame(expanded=false) {
        wide = expanded
        const figure = node('figure','','outing-photo')
        figure.append(picture,node('figcaption',expanded ? description : 'Arkivfoto · Brygga · Beskuret utsnitt'))
        redraw()
        return figure
    }
    return {
        frame,camera,
        connect(invalidate:()=>void) { redraw = invalidate },
        get visible() { return !!picture.closest('dialog[open]') },
        capture(canvas:HTMLCanvasElement) {
            if (!canvas.width || !canvas.height) return
            const w = canvas.width, h = canvas.height
            const ctx = picture.getContext('2d')!
            if (wide) ctx.drawImage(canvas,0,0,720,480)
            else ctx.drawImage(canvas,.11*w,.075*h,.78*w,.78*h,0,0,720,480)
        }
    }
}
