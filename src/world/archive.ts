import * as T from 'three'
import { model } from '../engine/model'
import { placeSign } from './place-sign'
import type { WalkingArea } from './walkable'

const centre = 7.3, front = 2.05, back = front-3.2
const cream = 0xfff2d6, pine = 0x286054, oak = 0xc89057, ink = 0x233748, rust = 0xb34a31
export const archivePath:[number,number][] = [
    [0,25.86],[0,9.3],[1.8,9],[3.55,8.65],[4.35,6.9],[4.2,3.45],[centre,front+1.4]
]

function vault(area:WalkingArea) {
    const floor = area.floor(centre,front+1.4)!+.42
    const room = new T.Group(), leaf = new T.Group()
    room.name = 'Förvaltarens arkiv'
    room.position.set(centre,floor,back)
    const {box,add,finish} = model()
    const granite = 0x787e81, trim = 0xb1afa1, steel = 0x354756, brass = 0xe2b45e
    const robot = area.dock.object
    if (robot?.kind==='robot') {
        // Cross the raised pier on its planks, then run along the lawn to the socket.
        const [x,z] = robot.at
        const points = [
            [x,.39,z],[x+.4,.39,z-.21],[x+.68,.1,z+.1],[x+1,.054,4.44],
            [-2.5,.054,4.75],[-1.22,.054,4.63],[-1.07,.08,4.6],[-.88,.284,4.6],[-.68,.295,4.6],
            [.68,.295,4.6],[.88,.284,4.6],[1.07,.08,4.6],[1.22,.054,4.63],[2.6,.054,4.96],
            [4.3,.054,4.36],[5.75,.054,3.22],[6.1,.16,2.71],[6.1,.92,2.54],[6.1,.92,front+.12]
        ].map(([x,y,z])=>new T.Vector3(x-centre,y-.42,z-back))
        add(new T.TubeGeometry(new T.CatmullRomCurve3(points),120,.055,7),0xf27120)
        box(ink,-1.2,.5,3.32,.32,.32,.18)
        add(new T.CylinderGeometry(.102,.102,.13,12).rotateX(Math.PI/2),brass,-1.2,.5,3.45)
        box(0x75f4ba,-1.2,.61,3.416,.11,.025,.02)
    }
    box(granite,0,-.27,1.6,3.56,.42,3.16)
    box(0x918c80,0,-.04,1.6,3.6,.08,3.2)
    box(trim,0,-.32,3.46,1.7,.22,.52)
    box(granite,0,1.35,.07,3.6,2.7,.14)
    box(granite,0,2.42,3.13,1.12,.56,.14)
    box(ink,0,2.12,3.24,1.4,.15,.17)
    box(cream,0,2.7,1.6,3.6,.09,3.2)
    // The barrel roof follows a shallow arc across the full depth of the vault.
    const roof = new T.Shape()
    roof.moveTo(-1.89,0)
    roof.quadraticCurveTo(0,1.75,1.89,0)
    roof.closePath()
    add(new T.ExtrudeGeometry(roof,{depth:3.5,bevelEnabled:false,curveSegments:16}),granite,0,2.7,-.15)
    for (let i=0;i<16;i++) {
        const x = -1.89+(i+.5)*3.78/16
        const y = 2.7+.875*(1-(x/1.89)**2)
        const tilt = Math.atan(-1.75*x/1.89**2)
        add(new T.BoxGeometry(.24/Math.cos(tilt),.1,3.56).rotateZ(tilt),steel,x,y,1.6)
        add(new T.BoxGeometry(.228/Math.cos(tilt),.24,.15).rotateZ(tilt),trim,x,y-.06,3.38)
    }
    for (const side of [-1,1]) {
        box(granite,side*1.73,1.35,1.6,.14,2.7,3.2)
        box(granite,side*1.18,1.35,3.13,1.24,2.7,.14)
        box(steel,side*.625,1.07,3.23,.13,2.14,.12)
        for (let i=0;i<7;i++) {
            const y = .195+i*.385
            box(i%2 ? trim : 0x999989,side*1.24,y,3.235,1.1,.371,.08)
            box(trim,side*1.7,y,3.28,.24,.37,.11)
            for (let j=0;j<4;j++) box((i+j)%3 ? 0x91918a : granite,side*1.815,y,.4+j*.8,.05,.37,.785)
        }
        box(ink,side*1.14,1.68,3.31,.24,.46,.15)
        box(0xffd88e,side*1.14,1.68,3.4,.16,.31,.08)
        for (let i=0;i<4;i++) box(steel,side*1.14,1.53+i*.1,3.45,.195,.018,.02)
    }
    box(ink,0,2.72,3.36,2.42,.53,.09)
    box(brass,0,2.72,3.42,2.31,.43,.035)
    const sign = placeSign('ARKIVVALV',3.6)
    sign.scale.set(.62,.67,.35)
    sign.position.set(0,2.72,3.46)
    room.add(finish(),sign)
    const door = model()
    door.box(steel,.54,1.015,0,1.08,2.03,.16)
    for (const side of [-1,1]) {
        const z = side*.09
        door.box(ink,.54,1.015,z,.91,1.85,.03)
        door.box(0x596979,.54,1.015,side*.11,.8,1.73,.035)
        for (const y of [.28,1.75]) {
            door.box(steel,.54,y,side*.14,.98,.14,.04)
            for (const x of [.13,.34,.74,.95]) door.add(new T.CylinderGeometry(.03,.03,.035,6).rotateX(Math.PI/2),trim,x,y,side*.17)
        }
    }
    for (const y of [.34,1.69]) door.add(new T.CylinderGeometry(.076,.076,.34,10),ink,.045,y,.11)
    door.add(new T.CylinderGeometry(.35,.35,.05,24).rotateX(Math.PI/2),ink,.54,1.04,.15)
    door.add(new T.TorusGeometry(.25,.033,8,24),brass,.54,1.04,.218)
    for (let i=0;i<6;i++) {
        const angle = i*Math.PI/3
        door.rod(brass,[.54,1.04,.21],[.54+.25*Math.cos(angle),1.04+.25*Math.sin(angle),.21],.017)
    }
    door.add(new T.CylinderGeometry(.08,.08,.09,10).rotateX(Math.PI/2),trim,.54,1.04,.215)
    leaf.position.set(centre-.54,floor,front)
    leaf.add(door.finish())
    const walls = [{x:centre,z:back+.07,w:1.8,d:.07},{x:centre+1.44,z:back+1.35,w:.22,d:1.1}]
    for (const s of [-1,1]) walls.push(
        {x:centre+s*1.73,z:back+1.6,w:.07,d:1.6},
        {x:centre+s*1.18,z:front-.07,w:.62,d:.07})
    area.addRoom(room,leaf,walls,(x,z)=>Math.abs(x-centre)<1.8 && z>=back && z<=front,
        (x,z)=>Math.abs(x-centre)<.85 && z>front && z<=front+.52 ? floor-.21 : undefined,{duration:1.35,halfDepth:.16})
    const details = shelves()
    room.add(details)
    return details
}

function shelves() {
    const {box,finish} = model()
    for (const z of [.28,1.35,2.42]) box(oak,1.44,1.08,z,.44,2.16,.06)
    for (let i=0;i<=4;i++) {
        const y = .1+i*.51
        box(oak,1.44,y,1.35,.44,.06,2.2)
        if (i===4) break
        for (let j=0;j<8;j++) {
            const z = .43+j*.24+(j>=4 ? .11 : 0)
            box([pine,rust,ink][(j+i)%3],1.43,y+.22,z,.34,.38,.21)
            box(cream,1.25,y+.27,z,.02,.1,.15)
        }
    }
    box(ink,0,2.62,1.6,1.2,.06,.3)
    box(0xfffacd,0,2.57,1.6,1.12,.04,.26)
    const mesh = finish()
    mesh.material.emissive.setHex(0x251e12)
    return mesh
}

function desk(area:WalkingArea) {
    const {box,finish} = model()
    box(oak,0,.88,0,1.9,.08,.72)
    for (const s of [-1,1]) box(pine,s*.85,.42,0,.1,.84,.65)
    box(ink,0,1.09,-.2,.09,.34,.08)
    box(ink,0,1.51,-.2,1.38,.83,.09)
    for (const s of [-1,1]) {
        box(cream,s*.3,.935,.1,.44,.03,.42)
        box(s<0 ? rust : pine,s*.3,.954,-.025,.34,.01,.05)
        for (let i=0;i<4;i++) box(ink,s*.3,.954,.06+i*.055,.31,.01,.014)
        box(cream,s*.31,1.51,-.12,.47,.55,.012)
        for (let i=0;i<4;i++) box(ink,s*.31,1.64-i*.09,-.11,.33,.025,.015)
    }
    const table = finish()
    table.material.emissive.setHex(0x1d1b15)
    const screen = new T.Mesh(new T.BoxGeometry(1.29,.74,.02),new T.MeshBasicMaterial())
    screen.position.set(0,1.51,-.14)
    const check = model()
    for (const s of [-1,1]) {
        check.rod(pine,[s*.31-.12,1.43,-.08],[s*.31-.04,1.35,-.08],.03)
        check.rod(pine,[s*.31-.04,1.35,-.08],[s*.31+.16,1.58,-.08],.03)
    }
    const marks = check.finish()
    marks.name = 'Kontrollerade dokument'
    marks.visible = false
    table.add(screen,marks)
    area.addTarget({id:'archive-05',x:centre,z:back+.5,y:1.51,w:.95,d:.36},table)
    return {table,screen,marks}
}

function lookout(area:WalkingArea) {
    const {box,finish} = model()
    for (const s of [-1,1]) {
        for (const x of [-.27,.27]) box(oak,x,.33,s*.31,.07,.72,.07)
        box(oak,0,.71,s*.31,.73,.065,.105)
    }
    for (let i=-2;i<=2;i++) {
        box(cream,0,.46,i*.12,.68,.07,.11)
        box(cream,-.31,.85,i*.12,.07,.84,.11)
    }
    box(pine,0,.53,0,.58,.09,.54)
    box(pine,-.36,1.19,0,.06,.1,.66)
    const chair = finish()
    const x = 11, z = 3.2
    area.addTarget({id:'chair-05',x,z,y:1,w:.37,d:.36},chair)
    const seat = area.toWorld(x,z,chair.position.y+1.26).clone()
    const lookAt = area.toWorld(x+32,z,0).clone()
    return {chair,seat,lookAt}
}

export function addArchive(area:WalkingArea) {
    const details = vault(area)
    const {table,screen,marks} = desk(area)
    const {chair,seat,lookAt} = lookout(area)
    const room = area.toWorld(centre,back).clone()
    function update(camera:T.Vector3,solved:boolean) {
        details.visible = table.visible = camera.distanceToSquared(room)<30**2
        chair.visible = camera.distanceToSquared(seat)<42**2
        marks.visible = solved
        screen.material.color.setHex(solved ? 0x46df95 : 0x428fc3)
    }
    update(room,false)
    return {update,seat,lookAt}
}
