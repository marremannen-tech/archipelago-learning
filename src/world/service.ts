import * as T from 'three'
import { model } from '../engine/model'
import { gullModel } from './gulls'
import { placeSign } from './place-sign'
import type { WalkingArea } from './walkable'

export function serviceStop(area:WalkingArea) {
    const box = model()
    box.box(0x756f62,0,.1,0,1.25,.3,.7)
    box.box(0x245348,0,1,0,1.16,1.64,.54)
    box.box(0x183737,0,1.86,0,1.3,.09,.68)
    box.box(0x427266,0,1,.28,1.04,1.5,.04)
    for (let i=0;i<4;i++) box.box(0x183737,0,.43+.06*i,.31,.7,.026,.025)
    box.box(0xd9d2b9,.43,1,.33,.05,.22,.04)
    box.box(0xfff4cc,0,1.2,.32,.62,.68,.02)
    box.box(0x485958,0,1.55,.34,.25,.06,.035)
    for (let i=0;i<4;i++) box.box(0x556866,-.03,1.21-.085*i,.34,.42,.016,.01)
    const cabinet = box.finish()
    const label = placeSign('Arbetsorder',2.2)
    label.scale.setScalar(.26)
    label.position.set(0,1.41,.35)
    cabinet.add(label)
    const stamp = model()
    stamp.box(0x208560,0,.94,.35,.47,.09,.018)
    const checked = stamp.finish()
    cabinet.add(checked)
    area.addTarget({id:'service-03',x:-4.2,z:5.1,y:1.35,w:.63,d:.36},cabinet)

    const rock = model()
    rock.add(new T.IcosahedronGeometry(1,1).scale(.69,.48,.62),0x878880,0,.24,0)
    rock.box(0x96958e,0,.68,0,.72,.08,.58)
    const stone = rock.finish()
    const tag = model()
    tag.add(new T.TorusGeometry(.083,.018,6,16).rotateX(Math.PI/2),0xffcb4e,-.12,.75,.05)
    tag.box(0xffcb4e,.07,.75,.05,.24,.035,.035)
    tag.box(0xffcb4e,.16,.75,.09,.055,.035,.08)
    tag.box(0xfff2cd,0,.74,-.1,.32,.02,.1)
    const key = tag.finish()
    const {bird,left,right} = gullModel()
    bird.scale.setScalar(1.45)
    bird.rotation.y = .7
    stone.add(bird,key)
    area.addTarget({id:'gull-03',x:5.4,z:9.2,y:.98,w:.62,d:.55},stone)
    const reduced = typeof matchMedia!=='undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
    const centre = area.toWorld(0,7).clone()
    const plumage = model()
    for (const side of [-1,1]) plumage.add(new T.IcosahedronGeometry(1,1).scale(.046,.063,.19),0xa6b7c3,side*.079,.018,-.04)
    const folded = plumage.finish()
    bird.add(folded)
    let flight = 0
    return (dt:number,camera:T.Vector3,planned:boolean,disturbed:boolean,collected:boolean)=>{
        const distance = camera.distanceToSquared(centre)
        cabinet.visible = distance<85**2
        checked.visible = planned
        stone.visible = distance<48**2
        key.visible = disturbed && !collected
        if (disturbed) flight = reduced ? 2 : Math.min(2,flight+dt)
        bird.visible = !collected && flight<2
        if (!bird.visible || !stone.visible) return
        bird.position.set(flight*3,.91+flight*3.6,flight*4)
        folded.visible = !disturbed
        left.visible = right.visible = disturbed
        const flap = Math.sin(flight*16)*.68
        left.rotation.z = -flap
        right.rotation.z = flap
    }
}
