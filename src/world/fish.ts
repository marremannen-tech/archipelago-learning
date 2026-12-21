import * as T from 'three'
import { model } from '../engine/model'
import { heightAt } from './waves'
import life from './life.json' with { type: 'json' }

function fishModel() {
    const b = model()
    b.add(new T.IcosahedronGeometry(1,1).scale(.39,.125,.095),0xc5dfe0)
    b.add(new T.IcosahedronGeometry(1,1).scale(.35,.082,.086),0x25535b,0,.058,0)
    const fins = new T.BufferGeometry()
    fins.setAttribute('position',new T.Float32BufferAttribute([
        -.28,.04,0, -.55,.17,0, -.47,0,0,
        -.28,.04,0, -.47,0,0, -.28,-.04,0,
        -.28,-.04,0, -.47,0,0, -.55,-.17,0,
        .04,.11,0, -.14,.22,0, -.11,.10,0
    ],3))
    b.add(fins,0x355664)
    for (const side of [-1,1]) {
        b.add(new T.IcosahedronGeometry(.021),0x11252c,.27,.03,side*.063)
    }
    return b.finish()
}

export function jumpingFish(scene:T.Scene) {
    const template = fishModel()
    const spots = life.fish.map(([x,z],i)=>{
        const fish = template.clone()
        scene.add(fish)
        return {fish,x,z,period:5.7+i*.83,offset:i*1.94,above:false}
    })
    return (time:number,player:T.Vector3,level:number)=>{
        let splash = Infinity
        for (const spot of spots) {
            const {fish,x,z,period,offset} = spot
            const cycle = Math.floor((time+offset)/period)
            const t = time+offset-cycle*period
            const angle = cycle*2.4+offset
            const duration = 1.21+.11*Math.sin(angle)
            const distance = (x-player.x)**2+(z-player.z)**2
            fish.visible = t<duration && distance<(85-level*15)**2 && distance>6**2
            if (!fish.visible) {
                spot.above = false
                continue
            }
            const elevation = 4.905*t*(duration-t)-.56
            if (spot.above && elevation<=0) splash = Math.min(splash,distance)
            spot.above = elevation>0
            // Orient the fish along the tangent of its parabolic flight.
            const travel = (t-duration/2)*3.6
            const px = x+travel*Math.cos(angle), pz = z+travel*Math.sin(angle)
            const y = heightAt(px,pz,time)+elevation
            fish.position.set(px,y,pz)
            fish.rotation.set(0,-angle,Math.atan2(4.905*(duration-2*t),3.6),'YXZ')
        }
        return Math.sqrt(splash)
    }
}
