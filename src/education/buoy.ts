import * as T from 'three'
import { model } from '../engine/model'

export interface Station { id: number, position: [number,number] }

function createBody() {
    const {add,finish} = model()
    const red = 0xff4019
    function ring(y:number, top:number, bottom:number, height:number, color:number) {
        add(new T.CylinderGeometry(top,bottom,height,16),color,0,y,0)
    }
    ring(.09,.64,.59,.42,red)
    ring(.22,.666,.666,.085,0x282e34)
    ring(.4,.36,.63,.24,red)
    ring(.82,.22,.35,.72,red)
    ring(.83,.265,.3,.16,0xffffff)
    // Leave the centre clear so the camera-facing number stays readable.
    ring(1.19,.095,.095,.2,0x343b46)
    ring(2.32,.095,.095,.12,0x343b46)
    ring(2.42,.115,.115,.19,0xffac20)
    ring(2.54,.14,.14,.06,0x333e47)
    return finish()
}

const body = createBody()

export function createBuoy(station: Station) {
    const group = new T.Group()
    group.add(body.clone())
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 256
    const ctx = canvas.getContext('2d')!
    ctx.arc(128,128,124,0,Math.PI*2)
    ctx.fillStyle = '#ff481d'
    ctx.fill()
    ctx.beginPath()
    ctx.arc(128,128,101,0,Math.PI*2)
    ctx.fillStyle = 'white'
    ctx.fill()
    ctx.fillStyle = '#102339'
    ctx.font = 'bold 154px Arial'
    ctx.textAlign = 'center'
    ctx.fillText(String(station.id),128,181,172)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    const label = new T.Sprite(new T.SpriteMaterial({map}))
    label.position.y = 1.77
    label.scale.setScalar(1.23)
    group.add(label)
    group.position.set(station.position[0],0,station.position[1])
    return group
}
