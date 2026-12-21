import * as T from 'three'
import { model } from '../engine/model'
import { hingedDoor } from './door'
import type { Island } from './island'
import type { Dock, Target, WalkingArea } from './walkable'
import { house, cabinet, base, upper, stair, front, back, movingBox } from './sundsvik-house'

export const outerReach = 90
export const northernReach = outerReach+78
export const sundsvik:Island & {dock:Dock} = {
    position:[-40,-402], angle:10.6, kind:'forest', seed:1912, height:.96, radius:12,
    dock:{name:'Sundsvik',berth:[4,14],landing:[0,14],radius:7,maxKnots:3}
}
export const summitPath:[number,number][] = [
    [0,14],[0,5.5],[0,2.8],[2.65,2.8],[2.65,-3],[0,-3],[0,0]
]

// The outer headlands stay in place when the central ridge gives way to the channel.
export function channel(outer:T.Group,closed:T.Group,open:T.Group) {
    const headlands = model(), ridge = model(), banks = model()
    // Overlapping skerries behind the existing irregular skyline close gaps on all sides.
    const rim = model()
    for (let i=0;i<112;i++) {
        const a = i*2*Math.PI/112, r = 242+2*Math.sin(i*1.83)
        const x = r*Math.sin(a), z = r*Math.cos(a)-outerReach*T.MathUtils.smoothstep(-Math.cos(a),0,.75)
        if (z<-290 && x>-62 && x<9) continue
        rim.add(new T.IcosahedronGeometry(1,1).scale(23,6+1.7*Math.cos(i),15).rotateY(a),0x375955,x,-1,z)
    }
    const coast = rim.finish()
    coast.userData.waterline = true
    outer.add(coast)
    function granite(b:ReturnType<typeof model>,x:number,z:number,i:number) {
        const h = 2.9+.83*Math.cos(i*1.7)
        const stone = new T.IcosahedronGeometry(1,1).rotateY(i).scale(5.5,h,5.8)
        b.add(stone,[0x978e85,0xb2a599,0x827e79][i%3],x,-.42,z)
        b.add(new T.IcosahedronGeometry(1).scale(3.5,h*.38,3.2),0x65733e,x,h*.58-.3,z)
    }
    for (const side of [-1,1]) {
        for (let i=0;i<14;i++) {
            const z = 27+4*i, flare = T.MathUtils.smoothstep(z,64,80)
            const x = side*(15.8+1.45*Math.sin(i*.61+side)+flare*5)
            const b = z>=63 ? headlands : banks
            granite(b,x,z,i)
            if (i%3===1) {
                const edge = x+side*3
                b.add(new T.CylinderGeometry(.09,.23,3.5,6),0x644230,edge,2,z)
                for (let k=0;k<3;k++) b.add(new T.ConeGeometry(1.6-.3*k,2.8,7),
                    [0x234839,0x2f5e4a,0x487155][k],edge,3.2+k,z)
            }
        }
    }
    for (const side of [-1,1]) {
        for (let i=0;i<4;i++) {
            const shape = new T.IcosahedronGeometry(1,1).scale(13,5+i%2,14)
            headlands.add(shape,0x375955,side*(30+i*9),-1,73+side*i*3)
        }
        for (let i=0;i<6;i++) granite(banks,side*(3+i*3),-10,i)
    }
    ridge.add(new T.IcosahedronGeometry(1,1).scale(28,6,13),0x375955,0,-1,74)
    for (const [part,parent] of [[headlands,outer],[ridge,closed],[banks,open]] as const) {
        const mesh = part.finish()
        mesh.userData.waterline = true
        mesh.position.set(sundsvik.position[0],0,sundsvik.position[1])
        mesh.rotation.y = T.MathUtils.degToRad(sundsvik.angle)
        parent.add(mesh)
    }
}

function cove() {
    const {add,finish} = model()
    const ledge = new T.CylinderGeometry(1,1.28,1.7,18).scale(8,1,7.8)
    add(ledge,0x99928a,0,.09,-1.65)
    add(new T.CylinderGeometry(1,1.04,.16,18).scale(7.96,1,7.7),0x839150,0,.88,-1.65)
    for (const s of [-1,1]) {
        // The east arm curves out early to let the boat turn alongside the jetty.
        for (let i=0;i<(s>0 ? 22 : 23);i++) {
            const z = -8+i*1.62, bend = T.MathUtils.smoothstep(z,-4,11)
            const x = s*(6+Math.sin(i*.79)+bend*(s>0 ? 8.8 : 7.4))
            const h = 2.55+.85*Math.sin(i*1.2+s)
            add(new T.IcosahedronGeometry(1,1).scale(2.5,h,3.1).rotateY(i*.31),
                [0xa39991,0xb5a79e,0x928f87][i%3],x,-.23,z)
            add(new T.IcosahedronGeometry(1).scale(1.7,h*.58,1.9),0x837f78,x+s*1.74,-.19,z+.8)
        }
        for (let i=0;i<6;i++) {
            const x = s*(5.45+.65*Math.sin(i*4)), z = -5.4+i*1.52, h = 3+Math.cos(i*4+s)
            add(new T.CylinderGeometry(.08,.18,h,6),0x674431,x,h/2+.4,z)
            for (let k=0;k<3;k++) add(new T.ConeGeometry(1.24-k*.22,h*.65,8),
                [0x264b3f,0x31624c,0x43745a][k],x,1.35+h*(.34+.18*k),z)
        }
    }
    return finish()
}

function boardwalk() {
    const {box,add,finish} = model()
    for (let i=0;i<44;i++) {
        const z = 4+(i+.5)*.25
        box(i%3 ? 0xbe966e : 0xb68b61,0,deck(z)-.065,z,i<9 ? 3.6 : 2.6,.13,.248)
    }
    for (const s of [-1,1]) {
        for (let i=0;i<5;i++) {
            const z = 6.5+i*2
            add(new T.CylinderGeometry(.117,.125,2.1,8),0x704d36,s*1.14,deck(z)-.69,z)
            box(0xfaf6dd,s*1.14,deck(z)+.27,z,.24,.09,.24)
        }
        box(0x674836,s*.87,.55,10.5,.15,.21,9)
    }
    return finish()
}
function deck(z:number) {
    return base-.48*T.MathUtils.clamp((z-6.5)/4,0,1)
}

type Wall = Pick<Target,'x'|'z'|'w'|'d'>

export function addSundsvik(rock:T.Group,hidden:T.Group,grain?:T.Texture):WalkingArea {
    const {dock,position} = sundsvik, angle = T.MathUtils.degToRad(sundsvik.angle)
    const coast = cove(), building = new T.Group()
    for (const part of [coast,building]) {
        part.position.set(position[0],0,position[1])
        part.rotation.y = angle
    }
    rock.add(coast)
    hidden.add(building)
    building.add(boardwalk())
    building.updateWorldMatrix(true,false)
    const toWorld = (x:number,z:number,y=0)=>new T.Vector3(x,y,z).applyMatrix4(building.matrixWorld)
    // Clip the chase segment in house coordinates, allowing for eaves and the camera near plane.
    const inverse = building.matrixWorld.clone().invert()
    const cameraBounds = new T.Box3(new T.Vector3(-5,-1,back-1),new T.Vector3(5,1,front+1))
    const ray = new T.Ray(), hit = new T.Vector3()
    function limitBoatCamera(boat:T.Vector3,camera:T.Vector3) {
        if (boat.distanceToSquared(building.position)>30**2) return
        ray.origin.copy(boat).applyMatrix4(inverse).y = 0
        ray.direction.copy(camera).applyMatrix4(inverse).y = 0
        ray.direction.sub(ray.origin)
        const length = ray.direction.length()
        ray.direction.normalize()
        if (!ray.intersectBox(cameraBounds,hit)) return
        const distance = hit.distanceTo(ray.origin)
        if (distance<length) camera.lerpVectors(boat,camera,distance/length)
    }
    const walls:Wall[] = [], targets:Target[] = []
    const {room,leaf} = house(grain)
    const door = hingedDoor(leaf)
    const inside = (x:number,z:number)=>Math.abs(x)<4 && z>=back && z<front
    function addRoom(room:T.Group,leaf:T.Group,bounds:Wall[]) {
        building.add(room,leaf)
        walls.push(...bounds)
    }
    addRoom(room,leaf,[
        {x:0,z:back+.08,w:4,d:.08},
        ...[-1,1].flatMap(s=>[
            {x:s*3.92,z:-.4,w:.08,d:4.4},
            {x:s*2.28,z:front-.08,w:1.72,d:.08}
        ]),
        {x:stair.left,z:-.2,w:.05,d:2.1}
    ])
    function addTarget(target:Target,mesh:T.Object3D) {
        const level = target.level ?? upper
        targets.push({...target,level,y:level+target.y})
        mesh.name = target.id
        mesh.position.set(target.x,level,target.z)
        building.add(mesh)
    }
    for (const s of [-1,1]) addTarget({id:s<0?'case-a':'case-b',x:s*1.15,z:-4.1,w:.64,d:.4,y:1.53},
        cabinet(s<0?'A':'B'))

    targets.push({id:'window',x:0,z:front,w:0,d:0,level:upper,y:upper+1.7})

    function floor(x:number,z:number,normal?:T.Vector2,currentY=base) {
        normal?.set(0,0)
        const high = currentY>=(base+upper)/2
        if (!high && door.blocked(x,z,.3,normal)) return
        function hits(wall:Wall) {
            const dx = x-T.MathUtils.clamp(x,wall.x-wall.w,wall.x+wall.w)
            const dz = z-T.MathUtils.clamp(z,wall.z-wall.d,wall.z+wall.d)
            if (dx*dx+dz*dz>=.09) return false
            normal?.set(dx,dz).normalize()
            return true
        }
        if (walls.some(hits) || (high && (hits(movingBox) || targets.some(hits)))) return
        if (!inside(x,z)) {
            if (!high && z>=front && z<=14.7 && Math.abs(x)<(z<6 ? 1.47 : .79)) return deck(z)
            return
        }
        // The stairs have one surface. Elsewhere the two storeys share the same XZ footprint.
        if (x>stair.left) {
            if (z>=stair.start) {
                if (high && z<stair.start+.35) return
            } else if (z<=stair.end) {
                if (!high && z>stair.end-.35) return
            } else return base+Math.ceil((stair.start-z)/stair.run)*stair.rise
        }
        if (high && z>front-.46) return
        return high ? upper : base
    }
    return {dock,angle,toWorld,limitBoatCamera,berth:toWorld(...dock.berth),floor,door,doorLevel:base,inside,targets,
        addRoom,addTarget,obscured:(x,z)=>x>stair.left && z>stair.end,
        viewYaw:0,boardingSpan:0,surface:()=>'wood',soil:()=>undefined,robotHidden:()=>false,
        drawer:undefined,archive:undefined}
}
