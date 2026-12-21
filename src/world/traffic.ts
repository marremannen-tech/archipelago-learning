import * as T from 'three'
import { model } from '../engine/model'
import { heightAt } from './waves'
import life from './life.json' with { type: 'json' }

function vessel(sail:boolean) {
    const b = model()
    const white = 0xfff6df, navy = 0x183c55, red = 0xbe422a
    function panel(color:number,...points:number[]) {
        const g = new T.BufferGeometry()
        g.setAttribute('position',new T.Float32BufferAttribute(points,3))
        b.add(g,color)
    }
    const stations = [[-3.6,.81],[-2,1.14],[.9,1.19],[2.65,.81],[3.95,.015]]
    for (let i=1;i<stations.length;i++) {
        const [z,w] = stations[i-1], [end,width] = stations[i]
        for (const sign of [-1,1]) {
            const x = w*sign, u = width*sign
            panel(sail ? navy : white,x,.85,z,x*.73,-.45,z,u,.85,end,
                u,.85,end,x*.73,-.45,z,u*.73,-.45,end)
            panel(0xbb8857,x,.85,z,0,.85,z,u,.85,end,u,.85,end,0,.85,z,0,.85,end)
            b.rod(white,[x,.85,z],[u,.85,end],.055)
        }
    }
    b.box(navy,0,.23,-3.6,1.62,1.23,.06)
    if (sail) {
        b.box(white,0,1,-.38,1.45,.42,2.8)
        b.box(navy,0,1.09,-.38,1.47,.15,2.25)
        b.rod(0x75543b,[0,.9,.42],[0,9,.42],.053)
        b.rod(0x75543b,[0,1.73,.42],[.6,1.73,-3.25],.045)
        panel(white,0,8.85,.35,.6,1.76,-3.18,0,1.76,.35)
        panel(white,0,8.25,.53,.44,1.21,.84,0,1.21,3.8)
        panel(red,0,9,.42,0,8.55,.42,0,8.82,-.68)
    } else {
        b.box(white,0,1.13,-.25,1.96,.68,4.85)
        b.box(navy,0,1.81,-.25,1.9,.76,4.7)
        for(let i=0;i<6;i++) {
            for(const side of [-1,1]) b.box(white,side*.93,1.81,-2.59+i*.936,.11,.78,.095)
        }
        b.box(red,0,2.26,-.25,2.14,.18,5.08)
        b.box(navy,0,2.65,-1.7,.54,.66,.55)
        b.box(red,0,2.89,-1.7,.56,.14,.57)
        b.rod(white,[0,2.35,1.35],[0,3.8,1.35],.045)
        b.box(white,0,3.41,1.35,1.14,.069,.069)
    }
    return b.finish()
}

export function shippingLane(points:number[][]) {
    return new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)),true)
}

export function traffic(scene:T.Scene) {
    const models = [vessel(true),vessel(false)]
    const fleet = life.routes.map(({sail,points,speed,offset})=>{
        const path = shippingLane(points)
        const boat = models[sail ? 0 : 1].clone()
        boat.material = boat.material.clone()
        boat.material.transparent = true
        boat.material.forceSinglePass = true
        scene.add(boat)
        return {boat,path,rate:speed/path.getLength(),offset}
    })
    const ahead = new T.Vector3()
    return (time:number,player:T.Vector3,level:number)=>{
        const range = 175-30*level
        for (const {boat,path,rate,offset} of fleet) {
            const t = (time*rate+offset)%1
            const p = path.getPointAt(t,boat.position)
            const dist = p.distanceTo(player)
            boat.visible = dist<range && dist>10
            if (!boat.visible) continue
            // Fade before a free-roaming player reaches the decorative hull.
            boat.material.opacity = T.MathUtils.smoothstep(dist,10,19)*
                (1-T.MathUtils.smoothstep(dist,range-30,range))
            path.getPointAt((t+.002)%1,ahead)
            const angle = Math.atan2(ahead.x-p.x,ahead.z-p.z)
            p.y = heightAt(p.x,p.z,time)*.6
            boat.rotation.set(.013*Math.cos(time+offset),angle,.041*Math.sin(time*1.41+offset),'YXZ')
        }
    }
}
