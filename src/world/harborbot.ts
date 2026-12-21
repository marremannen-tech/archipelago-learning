import * as T from 'three'
import { model } from '../engine/model'
import { createBob } from './islanders'
import type { WalkingArea } from './walkable'
import { heightAt } from './waves'

export function harborbotBoat(area:WalkingArea,logo:T.Texture) {
    const {add,box,finish} = model()
    function hull(color:number,y:number,height:number,radius:number) {
        const shape = new T.CylinderGeometry(radius,radius-height*.45,height,16)
        add(shape.scale(1,1,1.95),color,0,y,0)
    }
    hull(0xb03926,.04,.68,.95)
    hull(0xfff4dc,.43,.1,.99)
    hull(0x654530,.485,.02,.85)
    for (const z of [-.94,0,.94]) box(0xd99c5e,0,.54,z,z ? 1.43 : 1.8,.1,.4)
    const boat = finish()
    boat.position.copy(area.toWorld(-5,23))
    boat.rotation.order = 'YXZ'
    boat.rotation.y = area.angle+Math.PI/2
    const {robot,animate} = createBob(logo,'Havsbot')
    robot.position.y = .36
    boat.add(robot)
    const {x,z} = boat.position
    function update(time:number,viewer:T.Vector3) {
        const dx = viewer.x-x, dz = viewer.z-z
        const distance = dx*dx+dz*dz
        boat.visible = distance<65**2
        if (!boat.visible) return false
        boat.position.y = heightAt(x,z,time)
        boat.rotation.z = .04*Math.sin(time*1.7)
        robot.rotation.y = Math.atan2(dx,dz)-boat.rotation.y
        animate(time)
        return distance<=10**2
    }
    return {boat,update}
}
