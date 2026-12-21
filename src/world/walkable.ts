import * as T from 'three'
import type { officeDetails } from './office'
import { cabinetBounds, hingedDoor, indoors, officeWalls } from './door'
import { paths } from './paths'
import { groundHeight } from './ground'
import type { Island } from './island'

type IslandObject = { at:[number,number], range:number } & (
    { kind:'bench', eye:number } | { kind:'robot'|'sign', title:string, text:string }
)

export interface Dock {
    object?:IslandObject
    name:string
    berth: [number,number]
    landing: [number,number]
    radius: number
    maxKnots: number
}
export interface Obstacle { x:number, z:number, radius:number, endX?:number }
export interface Target {
    id:'board-01'|'mailbox-01'|'cabinet'|'sorting-02'|'gold-02'|'service-03'|'gull-03'|'laundry-04'|'coffee-04'|'archive-05'|'chair-05'|'case-a'|'case-b'|'window'
    level?:number
    x:number, z:number, w:number, d:number, y:number
}

const radius = .3
const summerHouse = [
    {x:0,z:0,w:5.34,d:3.21},
    {x:0,z:4.05,w:1.79,d:.96},
    {x:0,z:5.2,w:.69,d:.26},
    {x:-1.7,z:8,w:1.19,d:.3}
]
const support = [[radius,0],[-radius,0],[0,radius],[0,-radius]]

const lakesideWalls = [
    {x:0,z:-4.5,w:3.66,d:4.54},
    {x:0,z:1.6,w:2.61,d:1.6},
    {x:-7.37,z:.48,w:.06,d:2.46},
    {x:-5.6,z:-1.38,w:1.83,d:.59},
    {x:-6.72,z:1.33,w:.46,d:1.31},
    {x:-3.82,z:2.84,w:.07,d:.07},
    {x:1.65,z:4.72,w:3.23,d:.28},
    {x:4.1,z:1.08,w:.21,d:.21},
    {x:3.7,z:5.25,w:1.04,d:.52},
    {x:-.3,z:5.25,w:.58,d:.52},
    {x:-5.62,z:4.48,w:1.84,d:.06},
    {x:-5.64,z:6.36,w:1.21,d:.84},
    {x:-1.51,z:-9.56,w:.84,d:.33},
    {x:-1.66,z:-10.7,w:2,d:.05},
    {x:3,z:-10.7,w:.65,d:.05},
    {x:3.61,z:23.49,w:1.13,d:.86},
    {x:-3.15,z:22.23,w:1.27,d:.19},
    {x:-2.86,z:23.38,w:1.23,d:.84},
    {x:-2.8,z:24.56,w:.1,d:.1},
    {x:-1.2,z:22.58,w:.47,d:.47}
]

function lakesideDeck(x:number,z:number,height:number) {
    if (z>=22 && z<24.75 && x> -4.25 && x<4.75) return .72
    if (z>=24.75 && z<32.74 && x>1.26 && x<4.74) return .72
    if (z>=0 && z<=4.52 && x> -7.3 && x<4.74) return height+.78
    if (z<0 && z> -1.84 && x> -7.3 && x< -3.64) return height+.78
    if (z>4.52 && z<5.7 && Math.abs(x+2.62)<1) {
        return height+.585-.19*Math.floor((z-4.52)/.34)
    }
    if (z>4.52 && z<8.24 && Math.abs(x+5.65)<1.86) return height+.22
    if (z<=-9 && z>=-10.76 && Math.abs(x)<3.54) return height+.78
    for (let i=2;i>=0;i--) {
        const u=Math.abs(x-1.35), v=-z-10.75
        const w=1.53-i*.22, d=1.44-i*.34
        if (v>0 && v<d && u<w && u+v<w+d-.49) return height+.2*(i+1)
    }
}

export function rampHeight(height:number,t:number) {
    return height+.045 - Math.max(0,t-.17)*(height-.43)/.83
}

export function walkingArea(island:T.Object3D,land:T.Mesh,shore:number,height:number,
    dock:Dock,obstacles:Obstacle[],config:Island,office?:ReturnType<typeof officeDetails>) {
    let door = office && hingedDoor(office.door)
    let inside = indoors
    let floorHeight = height+.24
    let doorstep:((x:number,z:number)=>number|undefined) | undefined
    function addRoom(room:T.Group,leaf:T.Group,bounds:Pick<Target,'x'|'z'|'w'|'d'>[],contains:typeof indoors,
        step:(x:number,z:number)=>number|undefined, doorOptions?:{duration:number,halfDepth:number}) {
        doorstep = step
        island.add(room,leaf)
        walls.push(...bounds)
        door = hingedDoor(leaf,doorOptions?.duration,doorOptions?.halfDepth)
        inside = contains
        floorHeight = leaf.position.y
    }
    const summer = config.kind==='andebol'
    const english = config.kind==='english-house'
    const lakeside = config.kind==='lakeside'
    const walls = lakeside ? [...lakesideWalls] : summer ? [...summerHouse] : english ? [
        {x:0,z:-1.3,w:7.18,d:5.31},
        {x:0,z:5.64,w:1.19,d:1.94},
        {x:8.35,z:5.2,w:.1,d:.1}
    ] : [
        ...(door ? officeWalls : [{x:0,z:0,w:3.18,d:3.71}]),
        {x:-config.radius*.39,z:0,w:2.07,d:2.41}
    ]
    const robot = config.robot && dock.object?.kind==='robot'
        ? {x:dock.object.at[0],z:dock.object.at[1],radius:.52} : undefined
    if (robot) obstacles.push(robot)
    // The English house and its pier face a different way than the island mesh.
    const angle = T.MathUtils.degToRad(config.frontAngle ?? config.angle)
    const turn = angle-island.rotation.y
    const c = Math.cos(turn), s = Math.sin(turn)
    island.updateWorldMatrix(true,false)
    const end = shore+1.65
    const ground = groundHeight(land.geometry)
    const point = new T.Vector3()
    const toWorld = (x:number,z:number,y=0) =>
        point.set(c*x+s*z,y,c*z-s*x).applyMatrix4(island.matrixWorld)
    const berth = toWorld(...dock.berth).clone()
    if (summer) for (const sign of [-1,1]) {
        obstacles.push({x:sign*4.65,endX:sign*4.88,z:6.1,radius:.205})
    }

    const targets:Target[] = []
    if (office) {
        const cabinet:Target = {...cabinetBounds,id:'cabinet',y:height+.96}
        targets.push(cabinet)
        walls.push(cabinet)
    }
    function addTarget(target:Target,mesh:T.Object3D) {
        const x = c*target.x+s*target.z, z = c*target.z-s*target.x
        const base = roomFloor(target.x,target.z) ? floorHeight : deck(target.x,target.z) ?? ground(x,z)
        if (base===undefined) throw new Error(`Mark saknas vid ${target.id}`)
        const placed = {...target,y:base+target.y}
        targets.push(placed)
        walls.push(placed)
        mesh.name = target.id
        mesh.rotation.y = turn
        mesh.position.set(x,base,z)
        island.add(mesh)
    }

    // Closest point on a wall or the centre line of a trunk.
    function blocked(x:number,z:number,normal?:T.Vector2,padding=radius,ignore?:Target|Obstacle) {
        if (door?.blocked(x,z,padding,normal)) return true
        for (const wall of walls) {
            if (wall===ignore) continue
            const dx = x-wall.x, dz = z-wall.z
            const a = dx-T.MathUtils.clamp(dx,-wall.w,wall.w)
            const b = dz-T.MathUtils.clamp(dz,-wall.d,wall.d)
            if (a*a+b*b<padding*padding) {
                normal?.set(a,b).normalize()
                return true
            }
        }
        const tx = c*x+s*z, tz = c*z-s*x
        for (const o of obstacles) {
            if (o===ignore) continue
            const end = o.endX ?? o.x
            const a = tx-T.MathUtils.clamp(tx,Math.min(end,o.x),Math.max(end,o.x))
            const b = tz-o.z
            if (a*a+b*b<(o.radius+padding)**2) {
                normal?.set(c*a-s*b,s*a+c*b).normalize()
                return true
            }
        }
        return false
    }

    function jetty(x:number,z:number) {
        const d = z-end
        if (Math.abs(x)<4.82 && d>=.1 && d<=1.39) return .54
        if (x>3.1 && x<4.8 && d>1.3 && d<3.86 &&
            !(x>4.18 && d>3.43)) return .525
        const start = shore*.55
        if (Math.abs(x-2)<.68 && z>=start && d<.12) {
            return rampHeight(height,Math.min(1,(z-start)/(end-start)))+.095
        }
    }

    // The T-shaped docks share the dimensions of pier() in buildings.ts.
    function pier(x:number,z:number) {
        const d = z-shore-7
        if (d>=.34 && d<=1.28 && Math.abs(x)<3.19) {
            // Keep the side with crates or a bench clear.
            if ((config.robot ? -x : x)<.77) return .715
        }
        if (Math.abs(x)>.56 || d>1.28 || z<3.7) return
        if (z>=shore+1) return .715
        const start = shore*.58
        const t = Math.max(0,(z-start)/(shore+1-start))
        return T.MathUtils.lerp(height+.24,.73,t)
    }
    const deck = lakeside ? (x:number,z:number)=>lakesideDeck(x,z,height) : summer ? jetty : pier
    function roomFloor(x:number,z:number) {
        return door && (inside(x,z) || (office && Math.abs(x)<.56 && z>=3.5 && z<3.7))
    }
    function soil(x:number,z:number) {
        if (roomFloor(x,z) || (office && Math.abs(x)<3.48 && Math.abs(z)<4.01)) return
        // The walking strip is narrower than the planks. Leave room for leaves too.
        if (summer && z>shore*.55-.38 && Math.abs(x-2)<1.32) return
        if (!summer && !lakeside && z>3.32 && Math.abs(x)<1.32) return
        if (lakeside && z>21.58 && x> -4.95 && x<5.45) return
        if (deck(x,z)!==undefined || blocked(x,z)) return
        return ground(c*x+s*z,c*z-s*x)
    }
    function floor(x:number,z:number,normal?:T.Vector2) {
        normal?.set(0,0)
        if (blocked(x,z,normal)) return
        if (roomFloor(x,z)) return floorHeight
        const planks = doorstep?.(x,z) ?? deck(x,z)
        if (planks!==undefined) return planks
        const tx = c*x+s*z, tz = c*z-s*x
        const y = ground(tx,tz)
        if (y===undefined || y<=.48) return
        for (const [dx,dz] of support) {
            // At the shoreline a foot can rest on the dock while the other is on grass.
            const edge = lakeside && z>21.6
                ? lakesideDeck(x+dx,z+dz,height) ?? ground(tx+dx,tz+dz)
                : ground(tx+dx,tz+dz)
            if (edge===undefined || edge<=.48 || Math.abs(edge-y)>.3) return
        }
        return y
    }
    const trail = paths(config)
    function surface(x:number,z:number) {
        if (deck(x,z)!==undefined || roomFloor(x,z) || doorstep?.(x,z)!==undefined) return 'wood'
        return trail.distance(x,z)<=trail.width ? 'path' : 'grass'
    }
    // Sample only short, in-range sight lines. Half a step covers even thin walls.
    function obscured(x:number,z:number,target:Target) {
        return sightBlocked(x,z,target.x-x,target.z+target.d-z,target)
    }
    function robotHidden(x:number,z:number) {
        return robot && sightBlocked(x,z,robot.x-x,robot.z-z,robot)
    }
    function sightBlocked(x:number,z:number,dx:number,dz:number,target:Target|Obstacle) {
        const count = Math.ceil(Math.hypot(dx,dz)/.05)
        for (let i=1;i<count;i++) {
            if (blocked(x+dx*i/count,z+dz*i/count,undefined,.026,target)) return true
        }
        return false
    }
    return {dock,get door(){return door},get inside(){return inside},addRoom,
        drawer:office?.drawer,archive:config.office,berth,angle,floor,soil,surface,toWorld,targets,addTarget,obscured,robotHidden,viewYaw:summer ? .55 : 0,
        boardingSpan:lakeside ? 1.4 : 0}
}

export type WalkingArea = Omit<ReturnType<typeof walkingArea>,'floor'> & {
    doorLevel?:number
    limitBoatCamera?:(boat:T.Vector3,camera:T.Vector3)=>void
    floor:(x:number,z:number,normal?:T.Vector2,currentY?:number)=>number|undefined
}
