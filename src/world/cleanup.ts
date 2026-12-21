import * as T from 'three'
import { model } from '../engine/model'
import { placeSign } from './place-sign'
import type { WalkingArea } from './walkable'
import { heightAt } from './waves'

export const litter:[number,number][] = [[8,33],[23,20],[45,46]]
export const drop:[number,number] = [-6,4.2]

function lunchbox() {
    const b = model()
    b.box(0xffc347,0,0,0,.77,.26,.51)
    b.box(0xd44124,0,.14,0,.83,.09,.56)
    for (const x of [-.38,.38]) b.box(0xffe6b5,x,.08,0,.09,.18,.19)
    b.box(0xffedcb,0,.19,0,.35,.012,.2)
    for (const x of [-.09,.035,.09]) b.box(0x947752,x,.198,0,.022,.006,.11)
    const mesh = b.finish()
    mesh.name = 'lunchbox-09'
    return mesh
}

function petBottle() {
    const b = model()
    b.add(new T.CylinderGeometry(.18,.18,.69,14),0x28b8f0,0,-.1)
    b.add(new T.CylinderGeometry(.073,.18,.16,14),0x28b8f0,0,.325)
    b.add(new T.CylinderGeometry(.084,.084,.12,14),0xff4726,0,.465)
    b.add(new T.CylinderGeometry(.185,.185,.26,14),0xfff8db,0,-.08)
    for (const y of [-.35,-.28,.13,.2]) b.add(new T.TorusGeometry(.18,.012,5,14).rotateX(Math.PI/2),0x56d8ff,0,y)
    const mesh = b.finish()
    mesh.geometry.rotateZ(-1.25)
    mesh.name = 'pet-09'
    return mesh
}

function football() {
    const b = model()
    b.add(new T.IcosahedronGeometry(.31,3),0xfffdf1)
    // The twelve vertices of an icosahedron mark the centres of the black panels.
    const phi = (1+Math.sqrt(5))/2
    for (const a of [-1,1]) for (const c of [-phi,phi]) {
        for (const axis of [new T.Vector3(a,c,0),new T.Vector3(0,a,c),new T.Vector3(c,0,a)]) {
            const panel = new T.CylinderGeometry(.106,.13,.04,5).translate(0,.289,0)
            panel.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize()))
            b.add(panel,0x162336)
        }
    }
    const mesh = b.finish()
    mesh.name = 'football-09'
    return mesh
}

export function cleanup(scene:T.Scene,summer:WalkingArea) {
    const objects = [lunchbox(),petBottle(),football()]
    const b = model()
    b.add(new T.RingGeometry(.47,.56,32).rotateX(-Math.PI/2),0xffcd37,0,.025)
    b.box(0x166c59,0,.72,-1.14,.09,1.44,.09)
    const marker = b.finish()
    const sign = placeSign('Lämna här',2)
    sign.scale.set(.56,.64,1)
    sign.position.set(0,1.43,-1.08)
    marker.add(sign)
    marker.name = 'drop-09'
    marker.position.copy(summer.toWorld(...drop,summer.floor(...drop)))
    marker.rotation.y = summer.angle
    marker.visible = false
    for (const mesh of objects) mesh.visible = false
    scene.add(marker,...objects)
    return (time:number,camera:T.Vector3,active:boolean,collected:(index:number)=>boolean)=>{
        marker.visible = active && camera.distanceToSquared(marker.position)<48**2
        for (let i=0;i<objects.length;i++) {
            const mesh = objects[i], [x,z] = litter[i]
            mesh.visible = active && !collected(i) && (camera.x-x)**2+(camera.z-z)**2<80**2
            if (!mesh.visible) continue
            mesh.position.set(x,heightAt(x,z,time)+(i===2 ? .13 : .06),z)
            mesh.rotation.set(.12*Math.sin(time*1.5+i),i+.28*Math.sin(time*.37+i),.09*Math.cos(time+i),'YXZ')
        }
    }
}
