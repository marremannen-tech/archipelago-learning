import * as T from 'three'
import { placeSign } from './place-sign'
import { model } from '../engine/model'
import { pier } from './buildings'
import type { timber } from './surfaces'

export function englishHouse(height:number, applyWood:ReturnType<typeof timber>, plaqueAt?:[number,number]) {
    const builder = model()
    const { add, box, rod } = builder
    const plaster = 0xe7c7a6, stone = 0xb29e88, trim = 0xd0bea5
    const roof = 0x41494b, iron = 0x363435, wood = 0x503a2c
    const front = 3.7, depth = 10
    // Dimensions above the plateau, with the entrance facing local +Z.
    function block(color:number, x:number, y:number, z:number, w:number, h:number, d:number) {
        box(color,x,height+y,z,w,h,d)
    }
    function band(color:number, y:number, h:number, overhang:number) {
        block(color,0,y,front-depth/2,14+2*overhang,h,depth+2*overhang)
    }
    band(plaster,5.25,9.5,0)
    band(0x958372,.48,1.08,.09)
    band(trim,1.04,.14,.16)
    band(stone,8.35,.2,.18)
    band(trim,8.49,.1,.23)
    band(stone,9.86,.24,.22)
    band(iron,10,.09,.31)
    band(trim,10.12,.16,.34)

    const gable = new T.Shape()
    gable.moveTo(-7,0)
    gable.lineTo(7,0)
    gable.lineTo(0,3.55)
    gable.closePath()
    add(new T.ExtrudeGeometry(gable,{depth,bevelEnabled:false}),plaster,0,height+10.1,front-depth)
    for (const side of [-1,1]) {
        const slope = -side*Math.atan2(3.55,7)
        for (const [y,h,d,color] of [[11.92,.28,10.57,trim],[12.09,.15,10.74,roof]]) {
            add(new T.BoxGeometry(8.35,h,d).rotateZ(slope),color,side*3.65,height+y,front-depth/2)
        }
    }

    // Rotate a complete window around the building centre for each elevation.
    function windowBay(face:number, x:number, y:number, w:number, h:number, rows:number) {
        function pane(color:number, u:number, v:number, out:number, width:number, high:number) {
            const distance = (face%2 ? 7 : depth/2) + out
            const a = face*Math.PI/2
            add(new T.BoxGeometry(width,high,.06).rotateY(a),color,
                u*Math.cos(a)+distance*Math.sin(a), height+v,
                front-depth/2+distance*Math.cos(a)-u*Math.sin(a))
        }
        pane(wood,x,y,.025,w,h)
        pane(0x47565b,x,y,.065,w-.14,h-.14)
        for (const s of [-1,1]) pane(iron,x+s*w/6,y,.105,.034,h-.1)
        for (let i=1;i<rows;i++) pane(iron,x,y+h*(i/rows-.5),.106,w-.1,.038)
        pane(stone,x,y-h/2-.04,.11,w+.15,.085)
    }
    for (let face=0;face<4;face++) {
        const bays = face%2 ? 1 : 2
        for (let i=-bays;i<=bays;i++) {
            const x = i*(face%2 ? 3 : 2.74)
            windowBay(face,x,6.53,1.14,1.98,5)
            windowBay(face,x,9.06,1.08,.64,2)
            if (face || i) windowBay(face,x,3.14,1.14,1.98,5)
            if (Math.abs(i)===bays) windowBay(face,x,.52,.92,.44,2)
        }
        if (face%2===0) {
            for (const x of [-2.56,0,2.56]) windowBay(face,x,10.94,1,.96,3)
        }
    }
    for (const x of [-4.11,-1.37,1.37,4.11]) {
        block(0x91806e,x,4.68,front+.075,.66,7.1,.16)
        for (let i=0;i<16;i++) block(stone,x,1.58+i*.41,front+.15,.68,.39,.2)
        for (const [y,w,h] of [[1.21,.98,.17],[1.37,.82,.13],[7.99,.8,.15],[8.15,.98,.14],[9.14,.36,1.2]]) {
            block(trim,x,y,front+.18,w,h,.32)
        }
    }
    // Sculpted swags and the small circular clock beneath the ridge.
    for (const x of [-5.48,-2.74,0,2.74,5.48]) {
        const y = height+5.12
        for (const s of [-1,1]) {
            add(new T.IcosahedronGeometry(.115),stone,x+s*.55,y,front+.12)
            rod(stone,[x+s*.55,y,front+.1],[x+s*.5,y-.43,front+.1],.055)
            rod(stone,[x+s*.55,y,front+.1],[x+s*.3,y-.21,front+.1],.06)
            rod(stone,[x+s*.3,y-.21,front+.1],[x,y-.27,front+.1],.06)
        }
    }
    add(new T.CylinderGeometry(.32,.32,.13,20).rotateX(Math.PI/2),iron,0,height+12.38,front+.06)
    add(new T.CircleGeometry(.25,20),stone,0,height+12.38,front+.13)
    for (const s of [-1,1]) rod(iron,[0,height+12.38,front+.15],[s*.14,height+12.48,front+.15],.024)

    block(stone,0,2.49,front+.13,1.62,2.94,.26)
    block(0x35261f,0,2.42,front+.28,1.14,2.62,.12)
    block(trim,0,4.04,front+.24,1.83,.17,.48)
    for (const s of [-1,1]) {
        add(new T.BoxGeometry(1.05,.14,.48).rotateZ(-s*.41),stone,s*.45,height+4.3,front+.24)
        for (const y of [1.73,2.55,3.28]) block(wood,s*.28,y,front+.35,.44,.58,.06)
        block(0xc89748,s*.095,2.26,front+.41,.06,.12,.08)
    }
    block(stone,0,.57,front+1,2.34,1.14,2)
    for (let i=0;i<6;i++) {
        const h = 1.14-.15*i
        block(trim,0,h/2,front+2.15+i*.3,2.34,h,.31)
    }
    for (const s of [-1,1]) {
        const x = s*1.1
        for (let i=0;i<=12;i++) {
            const y = height+1.14-Math.max(0,i-6)*.15
            box(iron,x,y+.36,front+.2+i*.3,.044,.78,.044)
        }
        rod(iron,[x,height+1.9,front+.2],[x,height+1.9,front+2],.04)
        rod(iron,[x,height+1.9,front+2],[x,height+1,front+3.8],.04)
    }
    const boards = model()
    pier(builder,20.6,height,boards)

    const x = -4.7, y = 3.04, z = 20
    for (const dx of [-1.34,1.34]) box(0x674832,x+dx,y-.57,z-.09,.09,1.14,.09)
    const sign = placeSign('Engelska huset 3',3.56)
    sign.position.set(x,y,z)
    const house = builder.finish().add(sign,applyWood(boards.finish()))
    if (plaqueAt) {
        const plaque = placeSign('Husinfo',1.6)
        plaque.scale.set(.65,.65,.65)
        plaque.position.set(plaqueAt[0],height+1.62,plaqueAt[1])
        house.add(plaque)
    }
    return house
}
