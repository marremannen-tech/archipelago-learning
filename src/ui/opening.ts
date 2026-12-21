import { MathUtils, type PerspectiveCamera, type Vector3 } from 'three'
import { flyover } from '../engine/flyover'
import type { sound } from '../audio/sound'
import { album } from './album'
import './opening.css'

export function opening(canvas:HTMLCanvasElement,boat:Vector3,returning:boolean,
    audio:ReturnType<typeof sound>,redraw:()=>void,playing:(active:boolean)=>void,complete:(recap:boolean)=>void) {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const views = flyover(boat)
    let page = -1, elapsed = 0, flying = false, done = false
    let frame:DOMRect
    const skip = document.createElement('button')
    skip.id = 'skip-flight'
    skip.textContent = 'Hoppa över kamerafärden'
    skip.onclick = ()=>finish(false)
    const {root,photo,play} = album(returning,{
        title() { playing(false); page = -1; audio.titleMusic(play); redraw() },
        page(index) {
            if (page<0) { playing(true); audio.titleMusic() }
            photo.style.visibility = 'hidden'
            page = index
            audio.turn(index)
            redraw()
        },
        fly() {
            if (reduced.matches) return finish(false)
            frame = photo.getBoundingClientRect()
            flying = true
            page = -1
            root.inert = true
            canvas.style.transform = `translate(${frame.x}px,${frame.y}px) scale(${frame.width/innerWidth},${frame.height/innerHeight})`
            canvas.style.filter = 'grayscale(1) contrast(1.13) sepia(.14)'
            document.body.classList.add('launch')
            document.body.append(skip)
            skip.focus({preventScroll:true})
            redraw()
        },
        skip:()=>finish(false),resume:()=>finish(true),mute:audio.mute
    })
    audio.titleMusic(play)
    photo.width = 900
    photo.height = 600
    const ctx = photo.getContext('2d')!
    function finish(recap:boolean) {
        if (done) return
        done = true
        playing(true)
        audio.titleMusic()
        root.remove()
        skip.remove()
        canvas.style.removeProperty('filter')
        canvas.style.removeProperty('transform')
        document.body.classList.remove('opening','launch')
        document.body.classList.add('arrived')
        document.querySelector('header')!.addEventListener('animationend',()=>document.body.classList.remove('arrived'),{once:true})
        complete(recap)
        redraw()
    }
    function view(camera:PerspectiveCamera,dt:number,time:number) {
        if (page>=0) return views.photograph(page,camera)
        if (!flying) return views.title(reduced.matches ? 0 : time,camera.aspect)
        elapsed += dt
        if (elapsed>=14 || reduced.matches) {
            finish(false)
            return camera
        }
        const zoom = MathUtils.smoothstep(elapsed,0,1.65)
        const color = MathUtils.smoothstep(elapsed,.6,3.4)
        const shot = views.flight(camera,MathUtils.smootherstep(elapsed,1.4,14))
        if (zoom<1) {
            const w = MathUtils.lerp(frame.width,innerWidth,zoom)
            const h = MathUtils.lerp(frame.height,innerHeight,zoom)
            canvas.style.transform = `translate(${frame.x*(1-zoom)}px,${frame.y*(1-zoom)}px) scale(${w/innerWidth},${h/innerHeight})`
            shot.aspect = w/h
            shot.updateProjectionMatrix()
        } else if (!root.hidden) {
            canvas.style.removeProperty('transform')
            root.hidden = true
        }
        canvas.style.filter = color<1 ? `grayscale(${1-color}) contrast(${1.13-.13*color}) sepia(${.14*(1-color)})` : ''
        return shot
    }
    return {
        view,
        get reading() { return page>=0 },
        get motor() { return MathUtils.smoothstep(elapsed,9,13.8) },
        capture() {
            if (page<0 || photo.hidden) return
            ctx.drawImage(canvas,0,0,photo.width,photo.height)
            photo.style.visibility = 'visible'
        }
    }
}
