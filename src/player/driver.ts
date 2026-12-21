import * as T from 'three'
import { model } from '../engine/model'
import { driverHead, fur } from './head'
import type { Motion } from './motion'

const navy = 0x173148, strap = 0x172633, orange = 0xe75a21

function seatedLegs() {
    const b = model()
    for (const side of [-1,1]) {
        const x = .47+side*.135
        b.add(new T.IcosahedronGeometry(1,1).scale(.113,.097,.29),navy,x,1.31,.18)
        b.add(new T.CylinderGeometry(.109,.106,.085,12).rotateX(Math.PI/2),0x37668a,x,1.31,.015)
        b.add(new T.CylinderGeometry(.085,.062,.36,9).rotateX(.34),fur,x,1.11,-.107)
        b.add(new T.IcosahedronGeometry(1,1).scale(.087,.066,.14),fur,x,.914,-.22)
    }
    return b.finish()
}

function jacket() {
    const b = model()
    b.add(new T.CylinderGeometry(.226,.181,.42,12).scale(1,1,.65),orange,0,.225,0)
    b.add(new T.IcosahedronGeometry(1,1).scale(.238,.11,.15),orange,0,.411,0)
    b.add(new T.CylinderGeometry(.211,.206,.055,12).scale(1,1,.67),strap,0,.228,0)
    b.add(new T.CylinderGeometry(.079,.093,.18,10),fur,0,.537,0)
    b.add(new T.CylinderGeometry(.104,.12,.059,12),navy,0,.481,0)
    for (const side of [-1,1]) {
        b.box(strap,side*.124,.331,.115,.045,.211,.024,.085)
        b.box(0xffd76c,side*.124,.301,.13,.046,.021,.01,.085)
        b.box(0xf1f5e8,side*.124,.395,.13,.046,.069,.009,.085)
    }
    return b.finish()
}

// Each pair shares one draw call. Local Y runs from the first joint to the next.
function limbs(boat:T.Group, upper:boolean) {
    const b = model()
    const radius = upper ? .081 : .058
    const color = upper ? navy : fur
    b.add(new T.CylinderGeometry(radius*.83,radius,1,10),color)
    b.add(new T.IcosahedronGeometry(1,1).scale(radius,.21,radius),color,0,-.5,0)
    if (upper) b.add(new T.CylinderGeometry(.072,.074,.17,10),0x2d5067,0,.41,0)
    else {
        b.add(new T.IcosahedronGeometry(1,1).scale(.071,.22,.069),fur,0,.5,0)
        for (const x of [-.039,0,.039]) b.add(new T.IcosahedronGeometry(1,0).scale(.032,.092,.045),0x292e36,x,.65,0)
    }
    const part = b.finish()
    const mesh = new T.InstancedMesh(part.geometry,part.material,2)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled = false
    boat.add(mesh)
    const pose = new T.Object3D(), axis = new T.Vector3(0,1,0), dir = new T.Vector3()
    return (index:number,a:T.Vector3,b:T.Vector3)=>{
        pose.position.lerpVectors(a,b,.5)
        pose.scale.y = dir.subVectors(b,a).length()
        pose.quaternion.setFromUnitVectors(axis,dir.normalize())
        pose.updateMatrix()
        mesh.setMatrixAt(index,pose.matrix)
        mesh.instanceMatrix.needsUpdate = true
    }
}

export function driver(boat:T.Group) {
    const torso = jacket()
    const {head,flutter} = driverHead()
    torso.add(head)
    head.position.y = .742
    boat.add(seatedLegs(),torso)
    const sleeve = limbs(boat,true), forearm = limbs(boat,false)
    const shoulder = new T.Vector3(), elbow = new T.Vector3(), hand = new T.Vector3()
    const rest = new T.Vector3(.37,1.654,.758)
    const direction = new T.Vector3(), bend = new T.Vector3()
    let turn = 0
    return (dt:number,motion:Motion)=>{
        flutter(dt,motion.speed)
        turn = T.MathUtils.damp(turn,motion.speed<-.05 ? 1 : 0,5,dt)
        const look = T.MathUtils.smoothstep(turn,0,1)
        const steer = motion.steering*Math.min(1,Math.abs(motion.speed)/4)*(1-look)
        const twist = -1.42*look
        torso.position.set(.47+.05*look,1.334,.363)
        torso.rotation.set(-.095*(1-look),twist,.06*steer-.14*look,'YXZ')
        torso.updateMatrix()
        const cameraYaw = motion.cameraAngle-motion.heading+.205
        head.rotation.set(-.18*look,
            T.MathUtils.lerp(Math.PI+.16*steer,cameraYaw,look)-twist,0,'YXZ')

        for(let i=0;i<2;i++) {
            const side = i===0 ? -1 : 1
            shoulder.set(side*.205,.412,0).applyMatrix4(torso.matrix)
            const a = (i===0 ? Math.PI-.33 : .33)+.31*steer
            hand.set(.48+.165*Math.cos(a),1.22+.154*Math.sin(a),-.19-.06*Math.sin(a))
            if (i===1) {
                hand.lerp(rest,look)
                hand.x += .36*Math.sin(look*Math.PI)
                hand.y += .235*Math.sin(look*Math.PI)
            }
            // Bend the elbow outwards while keeping the hand on the wheel or seat.
            const reach = direction.subVectors(hand,shoulder).length()
            direction.normalize()
            if (i===1) bend.set(.64+.36*look,-1+1.08*look,.49+.51*look)
            else bend.set(-.64,-1,.49)
            bend.addScaledVector(direction,-bend.dot(direction)).normalize()
            elbow.lerpVectors(shoulder,hand,.5).addScaledVector(bend,
                Math.sqrt(Math.max(.004,.365**2-reach**2/4)))
            sleeve(i,shoulder,elbow)
            forearm(i,elbow,hand)
        }
    }
}
