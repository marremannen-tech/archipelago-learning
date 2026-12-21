import * as T from 'three'
import { model } from '../engine/model'
import { backSteps, dining, flowers, railing } from './lakeside-patio'

type Builder = ReturnType<typeof model>
const white = 0xfff9e9, red = 0x9b2823, slate = 0x303337, pine = 0xb99d79
const pane = 0x50727d

function gable(width:number,rise:number,depth:number) {
    const shape = new T.Shape()
    shape.moveTo(-width,0)
    shape.lineTo(0,rise)
    shape.lineTo(width,0)
    shape.closePath()
    return new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false})
}

function conservatory(b:Builder,y:number) {
    const {box,add,rod} = b
    const windows = model()
    windows.box(0x9cc3ce,0,y+2.07,3.15,5.1,2.52,.012)
    box(white,0,y+3.46,1.58,5.83,.17,3.71,.045)
    box(white,0,y+3.4,3.44,5.9,.13,.14)
    box(white,0,y+2.06,3.16,.093,2.58,.12)
    for (const sign of [-1,1]) {
        windows.box(0x8db5c4,sign*2.55,y+2.07,1.58,.012,2.52,3.16)
        for (let j=1;j<=3;j++) {
            box(white,sign*j*.85,y+2.09,3.16,.078,2.65,.11)
            box(white,sign*2.55,y+2.1,j*1.04,.11,2.68,.083)
        }
        box(white,sign*2.55,y+2.02,1.58,.09,.055,3.16)
        box(white,sign*2.55,y+3.29,1.58,.16,.19,3.16,.045)
        rod(0x96948a,[sign*2.7,y+.8,3.28],[sign*2.7,y+3.42,3.28],.05)
        box(white,sign*1.48,y+2.08,.06,1.47,2.32,.11)
        box(pane,sign*1.48,y+2.12,.13,1.31,2.03,.04)
        box(white,sign*1.48,y+2.08,.16,.056,2.12,.06)
        flowers(b,sign*1.85,y+.81,2.51,.3)
        box(0xe1d7bc,sign*1.32,y+1.07,1.32,.77,.53,.73)
    }
    box(0x514333,0,y+1.16,1.43,.09,.7,.09)
    add(new T.CylinderGeometry(.63,.63,.064,14),pine,0,y+1.53,1.43)
    flowers(b,0,y+1.57,1.43,.2)
    for (let i=-2;i<=2;i++) box(slate,i*1.06,y+3.31,3.44,.084,.093,.092)
    add(gable(2.42,1.76,.04),pane,0,y+3.69,.06)
    box(white,0,y+4.56,.14,.12,1.8,.12)
    for (const s of [-1,1]) {
        rod(white,[0,y+5.51,.14],[s*2.52,y+3.67,.14],.09)
    }
    const glass = windows.finish()
    glass.material.transparent = true
    glass.material.opacity = .34
    glass.material.depthWrite = false
    glass.material.roughness = .13
    glass.material.forceSinglePass = true
    return glass
}

export function lakesideHouse(b:Builder,wood:Builder,y:number) {
    const {box,add} = b
    box(red,0,y+1.86,-4.5,7.2,3.72,9)
    add(gable(3.6,2.61,9),red,0,y+3.72,-9)
    for (const s of [-1,1]) {
        const tilt = -s*Math.atan(.725)
        add(new T.BoxGeometry(4.98,.16,9.85).rotateZ(tilt),slate,s*1.99,y+4.95,-4.5)
        for (let j=1;j<18;j++) {
            box(0x424649,s*j*.22,y+6.51-j*.1595,-4.5,.04,.05,9.84)
        }
        for (const z of [-9.44,.44]) {
            add(new T.BoxGeometry(5.04,.24,.14).rotateZ(tilt),white,s*1.99,y+4.91,z)
        }
        for (let j=-19;j<=19;j++) {
            const h=6.28-Math.abs(j)*.131
            box(0x811f1e,j*.18,y+h/2,s>0?.015:-9.015,.035,h,.04)
        }
        for (let j=0;j<48;j++) box(0x821f20,s*3.61,y+1.82,-.2-j*.18,.04,3.64,.04)
        for (const z of [-.045,-8.96]) box(white,s*3.59,y+1.88,z,.16,3.76,.16)
        for (const z of [-2,-5.7,-7.65]) {
            box(white,s*3.64,y+2.18,z,.13,1.48,1.28)
            box(pane,s*3.72,y+2.18,z,.04,1.29,1.11)
            box(white,s*3.75,y+2.18,z,.04,1.32,.055)
        }
    }
    box(slate,-1.96,y+5.14,-6,.62,1.45,.64)
    box(0x181e23,-1.96,y+5.93,-6,.76,.14,.8)
    b.rod(0x696b6b,[-2.25,y+5,-6],[-2.25,y+6.84,-6],.023)
    for (const h of [6.68,6.82]) box(0x737474,-2.25,y+h,-6,1.01,.028,.034)
    wood.box(pine,.1,y+.39,2.26,9.6,.78,4.52)
    wood.box(pine,-5.64,y+.39,1.31,3.68,.78,6.42)
    wood.box(pine,-5.65,y+.11,6.39,3.73,.22,3.74)
    for (let i=0;i<3;i++) wood.box(0xb39470,-2.62,y+.49-i*.19,4.68+i*.34,2.13,.19,.36)
    railing(wood,-1.53,y+.78,4.48,6.37,5)
    railing(wood,-7.4,y+.78,4.48,3.66,3)
    for (let i=0;i<=3;i++) {
        wood.box(pine,4.83,y+1.26,.04+i*1.48,.085,1,.085)
        if (i<3) wood.rod(pine,[4.83,y+(i%2?1.7:.91),.04+i*1.48],
            [4.83,y+(i%2?.91:1.7),1.52+i*1.48],.042)
    }
    wood.box(pine,4.83,y+1.75,2.26,.11,.08,4.5)
    b.rod(slate,[4.1,y+.78,1.08],[4.1,y+3.46,1.08],.034)
    add(new T.CylinderGeometry(.03,.24,1.92,8),0x22273b,4.1,y+2.6,1.08)
    for (const x of [-.3,3.25,4.15]) {
        for (let i=0;i<7;i++) {
            const a=i*2.4
            add(new T.IcosahedronGeometry(.39,1),i%2 ? 0x405e25 : 0x4a7030,
                x+.33*Math.sin(a),y+.45+i*.115,5.25+.29*Math.cos(a))
        }
    }
    dining(b,-5.64,y+.22,6.36,false)
    for (let i=0;i<10;i++) flowers(b,-.95+i*.58,y,4.96,.29+(i%3)*.07,true)
    // Open grill shelter with slatted windbreak, benches and a hooded barbecue.
    wood.box(0x877663,-5.59,y+3.41,.4,4.28,.19,5.3,.07)
    for (const x of [-7.36,-3.82]) {
        for (const z of [-1.87,2.84]) wood.box(pine,x,y+2,z,.135,2.65,.135)
    }
    for (let i=0;i<12;i++) {
        wood.box(0x917d64,-7.37,y+.89+i*.187,.48,.12,.15,4.91)
        wood.box(0x786855,-5.6,y+.89+i*.187,-1.86,3.56,.15,.13)
    }
    box(slate,-5.62,y+1.25,-1.31,1.6,.94,.75)
    box(0x919392,-5.62,y+1.74,-1.31,1.97,.085,.83)
    add(new T.CylinderGeometry(.38,.38,1.27,12,1,false,0,Math.PI).rotateZ(Math.PI/2),slate,-5.62,y+1.74,-1.3)
    box(0xc9c9c7,-5.62,y+1.85,-.86,1.12,.045,.055)
    box(0x595b59,-6.69,y+1.06,1.33,.85,.58,2.58)
    box(0x8e9186,-7.08,y+1.57,1.33,.18,.61,2.58)
    // Rear entrance, deck, storage chest and three clipped steps.
    wood.box(pine,0,y+.39,-9.88,7.4,.78,1.76)
    for (let i=0;i<10;i++) wood.box(i%2 ? 0xb79069 : pine,0,y+.78,-9.09-i*.176,7.37,.014,.17)
    railing(wood,-3.65,y+.78,-10.7,3.98,3)
    railing(wood,2.37,y+.78,-10.7,1.28,1)
    backSteps(wood,y)
    box(white,1.35,y+1.88,-9.07,1.18,2.24,.15)
    for (const h of [1.32,2.34]) box(0xe3e1d6,1.35,y+h,-9.155,.87,.83,.045)
    box(slate,1.72,y+1.82,-9.22,.19,.04,.085)
    box(white,-1.46,y+2.3,-9.09,1.66,1.39,.14)
    box(pane,-1.46,y+2.3,-9.17,1.48,1.22,.035)
    box(white,-1.46,y+2.3,-9.2,.06,1.3,.045)
    box(0x46494a,-1.5,y+1.12,-9.56,1.64,.68,.63)
    return conservatory(b,y)
}
