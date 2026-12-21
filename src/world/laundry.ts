import * as T from 'three'
import { model } from '../engine/model'
import { placeSign } from './place-sign'
import type { WalkingArea } from './walkable'

const centre = 8.1, front = -8.6, back = front-3.3
const cream = 0xfff6dc, blue = 0x27556a, lake = 0x488994, oak = 0xc08854, iron = 0x293842
export const laundryPath:[number,number][] = [
    [1.94,26],[1.9,22],[1.2,19],[1,12],[4.4,9],[5.9,5.9],
    [5.65,1],[5.1,-5],[5.6,-6.75],[centre,-6.75],[centre,front+1.4]
]

function cottage(area:WalkingArea) {
    const floor = area.floor(centre,front+1.3)!+.85
    const room = new T.Group(), leaf = new T.Group()
    room.name = 'Tvättstugan Ekan'
    room.position.set(centre,floor,back)
    const {add,box,finish} = model()
    box(0x736a60,0,-.67,1.65,3.68,1.26,3.28)
    box(0xb0cbca,0,-.04,1.65,3.7,.08,3.3)
    box(cream,0,1.35,.07,3.7,2.7,.14)
    box(blue,0,2.42,3.23,1.12,.56,.14)
    box(cream,0,2.16,3.33,1.32,.09,.09)
    box(cream,0,2.7,1.65,3.93,.09,3.65)
    const gable = new T.Shape([new T.Vector2(-1.85,0),new T.Vector2(0,.64),new T.Vector2(1.85,0)])
    add(new T.ExtrudeGeometry(gable,{depth:3.3,bevelEnabled:false}),lake,0,2.7,0)
    for (const s of [-1,1]) {
        box(cream,s*1.78,1.35,1.65,.14,2.7,3.3)
        box(blue,s*1.205,1.35,3.23,1.29,2.7,.14)
        for (let i=0;i<7;i++) box(lake,s*(.65+i*.18),1.34,3.31,.035,2.68,.04)
        for (let i=0;i<18;i++) box(blue,s*1.86,1.35,.12+i*.18,.05,2.7,.17)
        for (const z of [0,3.3]) box(cream,s*1.83,1.35,z,.18,2.7,.16)
        box(cream,s*.61,1.08,3.33,.1,2.16,.1)
        add(new T.BoxGeometry(2.24,.13,3.85).rotateZ(-s*.333),iron,s*1.04,3.02,1.65)
        add(new T.BoxGeometry(2.24,.14,.06).rotateZ(-s*.333),cream,s*1.04,3,3.59)
    }
    // Four treads bridge the sloping lawn and the level floor.
    for (let i=0;i<4;i++) {
        box(0x855433,0,-.625-i*.1,3.45+i*.3,1.7,.75-i*.2,.3)
        box(oak,0,-.225-i*.2,3.45+i*.3,1.76,.05,.32)
    }
    const sign = placeSign('Tvättstugan Ekan',3.5)
    sign.scale.set(.78,.7,.6)
    sign.position.set(0,2.44,3.38)
    room.add(finish(),sign)
    const door = model()
    door.box(oak,.54,1.07,0,1.08,2.14,.07)
    for (const s of [-1,1]) {
        door.box(cream,.54,1.56,s*.04,.86,.87,.035)
        door.box(0x8db6bc,.54,1.56,s*.06,.77,.78,.02)
        door.box(cream,.54,1.56,s*.075,.035,.78,.02)
        door.box(iron,.94,.97,s*.055,.055,.21,.04)
        door.box(iron,.88,.97,s*.096,.18,.04,.055)
    }
    leaf.position.set(centre-.54,floor,front)
    leaf.add(door.finish())
    const bounds = [{x:centre,z:back+.07,w:1.85,d:.07},{x:centre+1.3,z:back+1.15,w:.42,d:.93}]
    for (const s of [-1,1]) bounds.push(
        {x:centre+s*1.78,z:back+1.65,w:.07,d:1.65},
        {x:centre+s*1.205,z:front-.07,w:.645,d:.07})
    area.addRoom(room,leaf,bounds,(x,z)=>Math.abs(x-centre)<1.85 && z>=back && z<=front,
        (x,z)=>Math.abs(x-centre)<.85 && z>front && z<=front+1.2 ? floor-.2*Math.ceil((z-front)/.3) : undefined)
    const details = machines()
    room.add(details)
    return details
}

function machines() {
    const {box,add,finish} = model()
    for (let i=1;i<9;i++) box(0x83a9aa,-1.8+i*.4,.002,1.65,.009,.003,3.1)
    for (let i=1;i<8;i++) box(0x83a9aa,0,.002,i*.4,3.42,.003,.009)
    for (const z of [.72,1.58]) {
        box(iron,1.33,.09,z,.68,.16,.75)
        box(0xf2f6f4,1.33,.59,z,.72,.91,.81)
        box(blue,.965,.93,z,.03,.15,.75)
        box(0x87efce,.947,.93,z-.19,.012,.065,.22)
        add(new T.CylinderGeometry(.05,.05,.055,12).rotateZ(Math.PI/2),cream,.934,.93,z+.19)
        add(new T.CylinderGeometry(.248,.248,.07,24).rotateZ(Math.PI/2),iron,.95,.5,z)
        add(new T.TorusGeometry(.242,.035,6,24).rotateY(Math.PI/2),0xa3b5bb,.912,.5,z)
        add(new T.TorusGeometry(.174,.012,5,12,1.3).rotateY(Math.PI/2),0x809fae,.909,.5,z)
    }
    box(oak,1.3,1.09,1.15,.8,.08,1.83)
    for (let i=0;i<3;i++) {
        box(i===1 ? lake : cream,1.32,1.18+i*.1,.77,.45,.095,.54)
        add(new T.CylinderGeometry(.075,.09,.29,10),[blue,cream,lake][i],1.52,1.28,1.34+i*.21)
        add(new T.CylinderGeometry(.042,.042,.06,10),oak,1.52,1.45,1.34+i*.21)
    }
    box(blue,0,2.62,1.6,1.36,.06,.33)
    box(0xfffacc,0,2.58,1.6,1.28,.04,.27)
    const mesh = finish()
    mesh.material.emissive.setHex(0x292418)
    return mesh
}

function booking(area:WalkingArea) {
    const {box,finish} = model()
    box(oak,0,1.65,-.23,1.56,1.1,.09)
    box(cream,0,1.65,-.17,1.48,1.02,.04)
    for (let i=0;i<7;i++) for (let j=0;j<4;j++) {
        const x = (i-3)*.19, y = 1.83-j*.14
        box(blue,x,y,-.14,.173,.12,.03)
        box((i+j)%3 ? lake : 0xffb154,x,y,-.112,.13,.07,.035)
    }
    box(oak,0,1,0,1.58,.07,.58)
    box(blue,0,1.065,0,.72,.05,.46)
    for (const side of [-1,1]) box(cream,.17*side,1.11,0,.3,.04,.41)
    for (const z of [-.14,0,.14]) box(iron,0,1.14,z,.09,.025,.016)
    const board = finish()
    const label = placeSign('Bokning · Ekan',3.2)
    label.scale.setScalar(.34)
    label.position.set(0,2.03,-.124)
    const sheet = placeSign('Originalarkivets byggår',4.2)
    sheet.name = 'registerblad'
    sheet.scale.set(.17,.39,.06)
    sheet.position.set(-.2,1.205,.15)
    sheet.rotation.x = -.75
    sheet.visible = false
    board.add(label,sheet)
    area.addTarget({id:'laundry-04',x:centre,z:back+.43,y:1.55,w:.79,d:.29},board)
    return {board,sheet}
}

function coffee(area:WalkingArea) {
    const {box,add,finish} = model()
    box(oak,0,.77,0,.71,.06,.5)
    for (const x of [-.28,.28]) for (const z of [-.18,.18]) box(blue,x,.37,z,.055,.74,.055)
    add(new T.CylinderGeometry(.13,.1,.016,20),cream,0,.81,.1)
    add(new T.CylinderGeometry(.078,.06,.14,20),lake,0,.89,.1)
    add(new T.TorusGeometry(.045,.013,6,14),lake,.082,.9,.1)
    add(new T.CylinderGeometry(.07,.07,.006,20),0x432715,0,.96,.1)
    const table = finish()
    const note = placeSign('Tillbaka om fem minuter',4.3)
    note.scale.set(.10,.15,.06)
    note.rotation.set(-Math.PI/2,0,Math.PI/2+.08)
    note.position.set(.25,.812,-.01)
    const path = new T.CatmullRomCurve3(Array.from({length:12},(_,i)=>new T.Vector3(.028*Math.sin(i*.84),i*.028,0)))
    const steam = new T.Mesh(new T.TubeGeometry(path,20,.011,5),new T.MeshBasicMaterial({color:cream,transparent:true,opacity:.65,depthWrite:false}))
    steam.position.set(0,.98,.1)
    table.add(note,steam)
    area.addTarget({id:'coffee-04',x:-.72,z:24.37,y:.95,w:.355,d:.25},table)
    return {table,steam}
}

export function addLaundry(area:WalkingArea) {
    const details = cottage(area)
    const {board,sheet} = booking(area)
    const {table,steam} = coffee(area)
    const reduced = typeof matchMedia!=='undefined' && matchMedia('(prefers-reduced-motion: reduce)')
    const room = area.toWorld(centre,back).clone(), cup = area.toWorld(table.position.x,table.position.z).clone()
    let time = 0
    function update(dt:number,camera:T.Vector3,solved:boolean) {
        details.visible = board.visible = camera.distanceToSquared(room)<30**2
        sheet.visible = solved
        const distance = camera.distanceToSquared(cup)
        table.visible = distance<42**2
        steam.visible = distance<14**2
        if (!steam.visible || (reduced && reduced.matches)) return
        time += dt
        steam.rotation.y = time*1.7
        steam.scale.y = 1+.15*Math.sin(time*3)
    }
    return {update}
}
