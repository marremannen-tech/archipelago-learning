import * as T from 'three'
import { weather } from './coastal-material'
import { model } from '../engine/model'
import { placeSign } from './place-sign'

export const base = 1.2, upper = 4.2, front = 4, back = -4.8
export const stair = {left:1.85,start:1.9,end:-2.3,run:.28,rise:.2}
const white = 0xfffcf3, ochre = 0xeab267, teal = 0x1d5258, oak = 0x895632, brass = 0xe2af52

type Builder = ReturnType<typeof model>

function facade({box}:Builder) {
    const z = front-.08
    function wall(x:number,y:number,w:number,h:number) {
        box(ochre,x,y,z,w,h,.16)
    }
    function window(x:number,y:number,width:number) {
        wall(x,y-1.16,width,.68)
        wall(x,y+1.16,width,.68)
        for (const s of [-1,1]) {
            box(white,x+s*(width/2+.055),y,z,.11,1.85,.33)
            box(white,x,y+s*.87,z,width+.24,.1,.35)
            const shutter = x+s*(width/2+.4)
            box(white,shutter,y,4.05,.52,1.72,.08)
            for (let i=0;i<8;i++) box(0xeee9dc,shutter,y-.68+i*.19,4.1,.42,.1,.055,.28)
            for (const dy of [-.74,.74]) box(white,shutter,y+dy,4.12,.55,.1,.055)
        }
        if (width>2) {
            // Leave a clear central pane facing the lighthouse.
            for (const s of [-1,1]) box(white,x+s*.88,y,z,.064,1.64,.11)
        } else {
            box(white,x,y,z,.055,1.64,.11)
            box(white,x,y,z,width,.055,.11)
        }
    }
    for (const s of [-1,1]) {
        wall(s*1.08,1.5,1.04,3)
        wall(s*3.45,1.5,1.1,3)
        window(s*2.25,1.5,1.3)
        wall(s*2.8,4.5,2.4,3)
        for (let i=0;i<8;i++) box(0xdaa05a,s*(1.89+i*.27),4.5,4.01,.045,2.86,.04)
        box(white,s*.62,1.12,4.04,.12,2.24,.22)
        box(teal,s*1.08,1.72,4.12,.23,.44,.22)
        box(0xffe5a1,s*1.08,1.72,4.24,.17,.32,.06)
    }
    window(0,4.5,3.2)
    wall(0,2.6,1.12,.8)
    box(white,0,2.22,4.05,1.39,.12,.23)
    box(white,0,3.01,4.04,8.2,.16,.22)
}

function roof({add,box}:Builder) {
    const gable = new T.Shape([new T.Vector2(-4,0),new T.Vector2(0,2),new T.Vector2(4,0)])
    add(new T.ExtrudeGeometry(gable,{depth:8.8,bevelEnabled:false}),ochre,0,6,back)
    for (const s of [-1,1]) {
        const tilt = -s*Math.atan(.5)
        add(new T.BoxGeometry(5,.18,9.66).rotateZ(tilt),0x992f22,s*2.2,6.9,-.4)
        for (let i=0;i<14;i++) {
            const x = (i+.5)*.32
            add(new T.BoxGeometry(.37,.1,9.7).rotateZ(tilt),i%2 ? 0xcb4328 : 0xba3924,s*x,8.12-x/2,-.4)
        }
        for (let i=0;i<38;i++) {
            add(new T.BoxGeometry(5,.078,.085).rotateZ(tilt),0xdf5836,s*2.2,7.08,-5.1+i*.254)
        }
        for (const z of [4.46,-5.26]) add(new T.BoxGeometry(5,.22,.1).rotateZ(tilt),white,s*2.2,6.93,z)
        box(white,s*4.39,5.75,-.4,.16,.19,9.72)
    }
    box(0xb53a26,0,8.14,-.4,.32,.2,9.78)
    box(0x884332,-2.25,7.35,-2.75,.78,2.2,.8)
    box(0x593934,-2.25,8.46,-2.75,.94,.19,.96)
    add(new T.CylinderGeometry(.48,.48,.13,24).rotateX(Math.PI/2),white,0,6.77,4.07)
    add(new T.CylinderGeometry(.38,.38,.14,24).rotateX(Math.PI/2),teal,0,6.77,4.09)
    box(white,0,6.77,4.17,.07,.77,.06)
    box(white,0,6.77,4.17,.77,.07,.06)
}

function stairs({box,rod}:Builder) {
    const {left,start,end,rise,run} = stair
    const x = (left+3.84)/2, width = 3.84-left
    for (let i=0;i<15;i++) {
        const z = start-(i+.5)*run, y = (i+1)*rise
        box(0xb68154,x,y/2,z,width,y,run)
        box(oak,x,y-.025,z,width,.05,run+.025)
        box(white,left,y+.46,z,.065,.92,.065)
        box(white,left,3.46,z,.065,.92,.065)
    }
    rod(oak,[left,1.02,start],[left,4.02,end],.06)
    box(oak,left,3.92,-.2,.105,.09,4.3)
    for (let i=0;i<8;i++) box(white,left+i*.27,3.46,start,.065,.92,.065)
    box(oak,x,3.92,start,width,.09,.105)
    box(0xdcae78,(left-4)/2,2.91,-.4,left+4,.18,8.8)
    box(0xdcae78,x,2.91,(front+start)/2,width,.18,front-start)
    box(0xdcae78,x,2.91,(end+back)/2,width,.18,end-back)
    box(teal,0,3.01,-.35,2.98,.02,3.94)
    for (const s of [-1,1]) box(brass,s*1.37,3.025,-.35,.04,.01,3.87)
}

export const movingBox = {x:-2.85,z:-3.96,w:.58,d:.46}

function movingDay({box,add,rod}:Builder) {
    const {x,z,w,d} = movingBox
    box(0xbc8750,x,3.39,z,w*2,.78,d*2)
    box(0xe4bf82,x,3.78,z,.17,.02,d*2)
    box(0xe4bf82,x,3.67,z+d,.17,.24,.015)
    box(white,x,3.35,z+d,.43,.24,.02)
    for (const dx of [-.1,.1]) {
        rod(teal,[x+dx,3.28,z+d+.02],[x+dx,3.42,z+d+.02])
        for (const s of [-1,1]) rod(teal,[x+dx,3.42,z+d+.02],[x+dx+s*.045,3.37,z+d+.02])
    }
    // Crooked pendant, empty socket and a frayed lead above the moving box.
    rod(0x303639,[x,6,z],[x,5.21,z],.022)
    add(new T.CylinderGeometry(.1,.43,.32,12).rotateZ(.58),teal,x+.08,5.08,z)
    rod(brass,[x+.12,5,z],[x+.22,4.85,z],.075)
    for (const s of [-1,1]) rod(0x393533,[x+.22,4.85,z],[x+.25+s*.08,4.7,z],.012)
}

export function house(grain?:T.Texture) {
    const room = new T.Group(), leaf = new T.Group()
    room.position.y = base
    leaf.position.set(-.54,base,front-.08)
    const b = model()
    b.box(0x817971,0,-.42,-.4,8,.68,8.8)
    b.box(0xc69566,0,-.08,-.4,8,.16,8.8)
    b.box(ochre,0,3,back+.08,8,6,.16)
    for (const s of [-1,1]) {
        b.box(ochre,s*3.92,3,-.4,.16,6,8.8)
        for (const z of [back,front]) b.box(white,s*3.97,3,z,.21,6,.22)
        for (let i=0;i<30;i++) b.box(0xd69650,s*4.01,3,back+.2+.29*i,.045,5.96,.045)
        for (const y of [.15,3.15,5.91]) b.box(white,s*3.83,y,-.4,.09,.16,8.7)
    }
    facade(b)
    roof(b)
    stairs(b)
    movingDay(b)
    const year = placeSign('1912',1.24)
    year.position.set(0,2.61,4.08)
    const shell = b.finish()
    room.add(grain ? weather(shell,grain) : shell,year)
    const d = model()
    d.box(teal,.54,1.1,0,1.08,2.2,.08)
    for (const s of [-1,1]) {
        for (const y of [.55,1.63]) d.box(0x306d6b,.54,y,s*.048,.8,.83,.022)
        d.box(brass,.92,1.1,s*.075,.08,.33,.08)
        d.box(brass,.85,1.13,s*.126,.22,.05,.05)
    }
    leaf.add(d.finish())
    return {room,leaf}
}

export function cabinet(letter:'A'|'B') {
    const {box,finish} = model()
    box(0x633927,0,1.07,0,1.28,2.14,.68)
    for (const y of [.09,2.1]) box(oak,0,y,0,1.35,.15,.78)
    for (const s of [-1,1]) {
        box(oak,s*.302,1.08,.353,.586,1.84,.052)
        box(0x74432a,s*.302,.64,.382,.47,.78,.014)
        box(brass,s*.1,1.09,.388,.07,.19,.024)
    }
    const tag = placeSign(letter,.67)
    tag.position.set(0,1.53,.43)
    const mesh = finish()
    mesh.add(tag)
    return mesh
}
