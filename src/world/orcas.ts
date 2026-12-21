import * as T from 'three'
import { model } from '../engine/model'
import { heightAt } from './waves'
import life from './life.json' with { type: 'json' }

const black = 0x101822, white = 0xf9faf3

function orca() {
    const b = model()
    const profile = new T.Shape()
    profile.moveTo(-.6,.55)
    profile.quadraticCurveTo(-.23,1.09,-.32,2.02)
    profile.quadraticCurveTo(.11,1.85,.55,.55)
    profile.closePath()
    b.add(new T.ExtrudeGeometry(profile,{depth:.075,bevelEnabled:false,curveSegments:7}).rotateY(-Math.PI/2),black,.037,0,-.3)
    b.add(new T.SphereGeometry(1,20,12).scale(.84,.85,2.57),black,0,0,.46)
    b.add(new T.SphereGeometry(1,16,10).scale(.69,.52,2.2),white,0,-.37,.77)
    b.add(new T.CylinderGeometry(.62,.17,2.35,14).rotateX(Math.PI/2),black,0,-.05,-2.19)
    for (const side of [-1,1]) {
        b.add(new T.SphereGeometry(1,12,8).scale(.095,.202,.518).rotateY(-side*.202).rotateX(-.13),white,side*.717,.19,1.52)
        b.add(new T.SphereGeometry(1,10,6).scale(.135,.16,.45).rotateY(side*.205),0x909ba1,side*.496,.434,-.99)
        b.add(new T.SphereGeometry(1,12,8).scale(.435,.105,.805).rotateY(-side*.88).rotateZ(-side*.55),black,side*.893,-.52,.59)
    }
    const body = b.finish()
    const flukes = model()
    for (const side of [-1,1]) {
        flukes.add(new T.SphereGeometry(1,12,6).scale(.7,.09,.32).rotateY(side*.43),black,side*.52,0,-.23)
    }
    const tail = flukes.finish()
    tail.position.set(0,-.05,-3.29)
    body.add(tail)
    return body
}

export function orcas(scene:T.Object3D) {
    const adult = orca(), calf = adult.clone()
    calf.scale.setScalar(.69)
    scene.add(adult,calf)
    const {center:[cx,cz],radii:[rx,rz],period,duration,start} = life.orcas
    function swim(body:T.Object3D,time:number,t:number,offset:number,boat:T.Vector3) {
        body.visible = t>=0 && t<duration
        if (!body.visible) return
        const angle = Math.PI+2*Math.PI*t/duration
        const a = rx-offset, b = rz-offset
        const x = cx+a*Math.cos(angle), z = cz+b*Math.sin(angle)
        const phase = t*1.19+offset
        const surface = T.MathUtils.smoothstep(Math.min(t,duration-t),0,2.8)
        const clearance = T.MathUtils.smoothstep(Math.hypot(x-boat.x,z-boat.z),6,14)
        const lift = surface*clearance
        const depth = T.MathUtils.lerp(-3.6,-.26+.46*Math.sin(phase),lift)
        body.position.set(x,heightAt(x,z,time)+depth*body.scale.x,z)
        body.rotation.set(-.14*Math.cos(phase)-.4*(1-surface)*Math.sign(duration/2-t),
            Math.atan2(-a*Math.sin(angle),b*Math.cos(angle)),-.12,'YXZ')
        body.children[0].rotation.x = .44*Math.sin(phase-.8)
    }
    return (time:number,viewer:T.Vector3,boat:T.Vector3)=>{
        const t = (time+period-start)%period
        if (t>duration+1 || (viewer.x-cx)**2+(viewer.z-cz)**2>165**2) {
            adult.visible = calf.visible = false
            return
        }
        swim(adult,time,t,0,boat)
        swim(calf,time,t-.9,4.5,boat)
    }
}
