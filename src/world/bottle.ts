import * as T from 'three'
import { model } from '../engine/model'
import { heightAt } from './waves'
import type { WalkingArea } from './walkable'
import type { Point } from './route'

export function floatingBottle(scene:T.Scene, area:WalkingArea) {
    const centre = area.toWorld(area.dock.berth[0],area.dock.berth[1]+17).clone()
    const glass = new T.MeshStandardMaterial({color:0x24dba1,transparent:true,opacity:.48,roughness:.22,depthWrite:false})
    const shell = new T.Mesh(new T.LatheGeometry([
        new T.Vector2(0,-.34),new T.Vector2(.14,-.32),new T.Vector2(.14,.13),
        new T.Vector2(.067,.2),new T.Vector2(.067,.36),new T.Vector2(.08,.37),new T.Vector2(.08,.4)
    ],12),glass)
    const letter = model()
    letter.rod(0xfff0c4,[0,-.28,0],[0,.13,0],.105)
    letter.rod(0xb0361f,[0,-.11,0],[0,-.055,0],.11)
    letter.rod(0xd39859,[0,.35,0],[0,.46,0],.061)
    letter.rod(0x146859,[0,-.34,0],[0,-.31,0],.14)
    shell.add(letter.finish())
    shell.name = 'bottle-01'
    shell.visible = false
    scene.add(shell)
    function update(time:number,boat:Point,available:boolean) {
        shell.visible = available && (boat.x-centre.x)**2+(boat.z-centre.z)**2<80**2
        if (!shell.visible) return false
        const x = centre.x+1.1*Math.sin(time*.22), z = centre.z+.8*Math.cos(time*.31)
        shell.position.set(x,heightAt(x,z,time)+.056,z)
        shell.rotation.set(.12*Math.sin(time*1.5),area.angle+.3*Math.sin(time*.4),1.19+.1*Math.cos(time*1.1),'YXZ')
        return (boat.x-x)**2+(boat.z-z)**2<=6**2
    }
    return update
}
