import * as T from 'three'
import { model } from '../engine/model'
import { placeSign } from './place-sign'
import { createRobot } from './islanders'
import type { WalkingArea } from './walkable'

export const entrance = {x:-8.1,z:4.2}
const centre = entrance.x, front = 2.9
const pine = 0xd7a36b, cream = 0xffefd0, spruce = 0x236054, slate = 0x263d42
const bins = [
    {label:'Pappersförpackningar',item:'Kartong',color:0x996537},
    {label:'Plastförpackningar',item:'Ren plast',color:0x98497b},
    {label:'Glasförpackningar',item:'Burk utan lock',color:0x217c78}
]

function guide() {
    const canvas = document.createElement('canvas')
    canvas.width = 768
    canvas.height = 384
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#fff5dc'
    ctx.fillRect(0,0,768,384)
    ctx.fillStyle = '#214940'
    ctx.fillRect(0,0,768,96)
    ctx.font = 'bold 48px Arial'
    ctx.fillStyle = '#fff5dc'
    ctx.fillText('Sorteringsguide',32,65)
    ctx.font = 'bold 36px Arial'
    for (const [i,bin] of bins.entries()) {
        ctx.fillStyle = `#${bin.color.toString(16)}`
        ctx.fillRect(20,122+i*96,16,44)
        ctx.fillStyle = '#263d42'
        ctx.fillText(bin.item,54,157+i*96,225)
        ctx.fillText('→  '+bin.label,295,157+i*96,453)
    }
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    const poster = new T.Mesh(new T.PlaneGeometry(1.66,.83),new T.MeshBasicMaterial({map}))
    poster.position.set(0,1.91,-.94)
    return poster
}

function shed(area:WalkingArea) {
    // Clear even the tallest flowers in the existing meadow with a raised timber floor.
    const ground = area.floor(centre,front)!
    const floor = ground+.45
    const room = new T.Group(), leaf = new T.Group()
    room.name = 'Miljörum'
    room.position.set(centre,floor,0)
    const {box,add,finish} = model()
    const gable = new T.Shape([new T.Vector2(-1.35,0),new T.Vector2(0,.4),new T.Vector2(1.35,0)])
    add(new T.ExtrudeGeometry(gable,{depth:4,bevelEnabled:false}),spruce,0,2.68,-1.1)
    box(0x695a4d,0,-.38,.9,2.68,.6,4)
    add(new T.BoxGeometry(2.7,.08,4,8,1,12),pine,0,-.04,.9)
    box(0xa57647,0,-.4,3.16,1.62,.36,.52)
    for (const sign of [-1,1]) {
        box(pine,sign*1.28,1.34,.9,.14,2.68,4)
        box(spruce,sign*.955,1.34,2.83,.79,2.68,.14)
        for (let i=0;i<4;i++) box(0x307567,sign*(.65+.19*i),1.34,2.91,.038,2.68,.03)
        for (let i=0;i<20;i++) box(spruce,sign*1.36,1.34,-1+i*.2,.05,2.68,.19)
        for (const z of [-1.05,2.85]) box(cream,sign*1.32,1.34,z,.16,2.68,.16)
        box(cream,sign*.615,1.09,2.92,.11,2.18,.1)
        add(new T.BoxGeometry(1.57,.12,4.49).rotateZ(sign*-.28),slate,sign*.73,2.88,.9)
    }
    box(pine,0,1.34,-1.03,2.7,2.68,.14)
    box(spruce,0,2.42,2.83,1.12,.52,.14)
    box(cream,0,2.16,2.92,1.34,.08,.1)
    box(cream,0,2.66,.9,2.84,.09,4.23)
    const sign = placeSign('Miljörum',2.05)
    sign.scale.set(.92,.73,1)
    sign.position.set(0,2.42,2.975)
    const details = new T.Group()
    room.add(sign,details)
    details.add(guide())
    const door = model()
    door.box(0xa26938,.54,1.07,0,1.08,2.14,.07)
    for (let i=0;i<6;i++) door.box(pine,.09+i*.18,1.07,.033,.17,2.1,.03)
    for (const s of [-1,1]) {
        door.box(slate,.94,1,s*.055,.065,.22,.035)
        door.box(slate,.88,1,s*.098,.18,.04,.055)
    }
    leaf.position.set(centre-.54,floor,front)
    leaf.add(door.finish())
    const lamp = new T.Mesh(new T.BoxGeometry(.84,.048,.21),new T.MeshBasicMaterial({color:0xfffbe6}))
    lamp.position.set(0,2.58,.48)
    details.add(lamp)
    for (const [i,bin] of bins.entries()) {
        const z = .18+i*.69
        box(slate,.94,.5,z,.49,.98,.61)
        box(bin.color,.93,1.015,z,.53,.1,.65)
        box(0x121b22,.9,1.069,z,.28,.01,.41)
        box(bin.color,.683,.75,z,.034,.31,.6)
        const label = placeSign(bin.label,3.6)
        label.rotation.y = -Math.PI/2
        label.scale.set(.155,.27,.18)
        label.position.set(.653,.75,z)
        details.add(label)
    }
    // Bake a warm pool of light below the ceiling fixture instead of adding a world light.
    const shell = finish()
    const {position,color} = shell.geometry.attributes
    for (let i=0;i<position.count;i++) {
        const distance = Math.hypot(position.getX(i),position.getZ(i)-.48)
        const light = position.getY(i)>=0 ? Math.max(0,1-distance/2)*.24 : 0
        color.setXYZ(i,color.getX(i)+light,color.getY(i)+light*.7,color.getZ(i)+light*.36)
    }
    shell.material.emissive.setHex(0x372812)
    room.add(shell)
    const bounds = [{x:centre,z:-1.03,w:1.35,d:.07},{x:centre+.93,z:.87,w:.28,d:1.02}]
    for (const s of [-1,1]) {
        bounds.push({x:centre+s*1.28,z:.9,w:.07,d:2},{x:centre+s*.955,z:2.83,w:.395,d:.07})
    }
    area.addRoom(room,leaf,bounds,(x,z)=>Math.abs(x-centre)<1.35 && z>=-1.1 && z<=front,
        (x,z)=>Math.abs(x-centre)<.81 && z>front && z<=3.42 ? ground+.23 : undefined)
    return details
}

function table(area:WalkingArea) {
    const base = model()
    base.box(0x98582f,0,.87,0,2.08,.09,.77)
    for (const x of [-.92,.92]) for (const z of [-.29,.29]) base.box(slate,x,.42,z,.075,.84,.075)
    const table = base.finish()
    function put(builder:ReturnType<typeof model>,id:string,x:number) {
        const mesh = builder.finish()
        mesh.name = id
        mesh.position.set(x,.916,.05)
        table.add(mesh)
        return mesh
    }
    const carton = model()
    carton.box(0xc68b50,0,.15,0,.38,.3,.29)
    carton.box(cream,0,.152,0,.07,.306,.294)
    const plastic = model()
    plastic.add(new T.CylinderGeometry(.105,.095,.31,12),0x389fca,0,.155,0)
    plastic.add(new T.CylinderGeometry(.044,.105,.07,12),0x389fca,0,.345,0)
    plastic.add(new T.CylinderGeometry(.048,.048,.052,12),cream,0,.406,0)
    plastic.add(new T.CylinderGeometry(.108,.106,.11,12),cream,0,.16,0)
    const jar = model()
    jar.add(new T.CylinderGeometry(.105,.104,.22,16,1,true),0x84c8aa,0,.11,0)
    jar.add(new T.CylinderGeometry(.1,.1,.01,16),0x276856,0,.192,0)
    jar.add(new T.TorusGeometry(.104,.013,6,16).rotateX(Math.PI/2),cream,0,.22,0)
    jar.box(0xffedc1,0,.1,.104,.12,.082,.01)
    const items = [put(carton,'carton',-.55),put(plastic,'plastic',0),put(jar,'glass',.55)]
    const letter = model()
    letter.box(0xe5aa61,0,.15,0,.49,.3,.022)
    for (const s of [-1,1]) letter.rod(0x894021,[s*.24,.298,.014],[0,.13,.014],.006)
    letter.box(0xa13028,0,.13,.02,.055,.055,.01)
    const envelope = put(letter,'envelope',0)
    envelope.visible = false
    area.addTarget({id:'sorting-02',x:centre,z:-.52,y:1.1,w:1.04,d:.385},table)
    function sync(sorted:ReadonlySet<string>) {
        for (const item of items) item.visible = !sorted.has(item.name)
        envelope.visible = items.every(item=>!item.visible)
    }
    return {sync,table}
}

export function addRecycling(area:WalkingArea) {
    const details = shed(area)
    const stone = model()
    stone.add(new T.IcosahedronGeometry(1,1).scale(.36,.22,.3),0x877c70,0,.05,0)
    const plinth = stone.finish()
    const bob = createRobot()
    bob.scale.setScalar(.26)
    bob.position.y = .25
    bob.material.color.setHex(0xffbf36)
    bob.material.metalness = .28
    bob.material.roughness = .3
    bob.material.emissive.setHex(0x4c2800)
    plinth.add(bob)
    area.addTarget({id:'gold-02',x:-3.67,z:7.89,y:.54,w:.35,d:.29},plinth)
    const {sync,table:desk} = table(area)
    const origin = area.toWorld(centre,0).clone()
    function update(camera:T.Vector3) {
        const distance = origin.distanceToSquared(camera)
        desk.visible = details.visible = distance<32**2
        plinth.visible = distance<48**2
    }
    return {sync,update}
}
