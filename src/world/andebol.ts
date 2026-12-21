import * as T from 'three'
import { placeSign } from './place-sign'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { model } from '../engine/model'
import { heightAt } from './waves'
import { rampHeight } from './walkable'

type Builder = ReturnType<typeof model>
const white = 0xfff8e9, red = 0x9f211e, tile = 0xc65332, glass = 0x547688

function summerHouse({ add, box }: Builder, base: number) {
    // Broad eaves towards the water, with a raised central window above the porch.
    box(0x675955,0,base,0,10.3,.44,6.1)
    box(red,0,base+1.93,0,10.4,3.54,6)
    for (let i=-24; i<=24; i++) {
        box(0x841d19,i*.21,base+1.91,3.015,.043,3.46,.055)
    }
    const gable = new T.Shape()
    gable.moveTo(-3,0)
    gable.lineTo(0,2.4)
    gable.lineTo(3,0)
    add(new T.ExtrudeGeometry(gable,{depth:10.4,bevelEnabled:false}).rotateY(Math.PI/2),
        red,-5.2,base+3.7,0)
    for (const sign of [-1,1]) {
        const tilt = sign*Math.atan(.8)
        box(tile,0,base+4.82,sign*1.72,11,.16,4.52,tilt)
        for (let row=1; row<=15; row++) {
            const z = row*.22
            box(0xa93e29,0,base+6.31-z*.8,sign*z,11.02,.049,.055,tilt)
        }
        box(white,0,base+3.45,sign*3.43,11,.16,.13)
        for (const end of [-1,1]) {
            box(white,end*5.16,base+1.85,sign*2.99,.18,3.62,.16)
            box(white,end*5.5,base+4.82,sign*1.72,.13,.21,4.54,tilt)
            box(white,end*5.22,base+1.92,sign*1.4,.15,1.62,1.32)
            box(glass,end*5.31,base+1.92,sign*1.4,.05,1.38,1.09)
        }
    }
    function windowFrame(x:number,y:number,z:number,w:number,h:number) {
        box(white,x,base+y,z,w,h,.14)
        box(glass,x,base+y,z+.078,w-.21,h-.22,.052)
        box(white,x,base+y,z+.121,.065,h-.18,.05)
    }
    for (const side of [-1,1]) windowFrame(side*3.32,1.96,3.09,1.48,1.57)
    box(0x804034,-2.14,base+5.88,-.52,.62,1.82,.76)
    box(0x453533,-2.14,base+6.83,-.52,.78,.15,.9)
    box(red,0,base+4.19,2.37,2.92,2.28,1.64)
    box(tile,0,base+5.53,2.25,3.25,.17,2.59,.28)
    box(white,0,base+5.18,3.48,3.25,.12,.1)
    windowFrame(0,4.19,3.23,1.12,1.38)
    box(white,0,base+1.59,3.11,1.35,2.53,.18)
    box(0x2a3a3b,0,base+1.58,3.23,1.11,2.32,.1)
    box(0x86412e,0,base+.34,3.99,3.56,.23,1.94)
    box(0x763323,0,base+3.04,3.99,3.96,.14,2.15,.095)
    box(white,0,base+2.96,5.04,3.95,.11,.11)
    for (const side of [-1,1]) {
        box(red,side*1.68,base+.83,4.04,.13,1.02,1.92)
        box(red,side*1.21,base+.83,4.92,1.06,1.02,.14)
        for (let j=0; j<4; j++) {
            box(white,side*1.68,base+2.06,3.23+j*.56,.083,1.85,.084)
            box(white,side*(.72+j*.32),base+2.06,4.92,.075,1.85,.084)
        }
        for (const y of [1.32,1.86,2.4]) {
            box(white,side*1.68,base+y,4.04,.1,.07,1.91)
            box(white,side*1.21,base+y,4.92,1.03,.07,.1)
        }
    }
    for (let i=0; i<3; i++) box(0x986346,0,base+.28-i*.12,5.06+i*.25,1.37,.14,.27)
}

function jetty({ box, rod, add }: Builder, shore: number, height: number, boards:Builder) {
    const wood = 0xb48b62, post = 0x674832
    const z = shore + 1.65
    for (let i=0; i<15; i++) {
        const t = i/14
        const y = rampHeight(height,t)
        boards.box(wood,2,y,shore*.55+t*(z-shore*.55),1.66,.19,.59)
    }
    for (let i=0; i<10; i++) boards.box(wood,0,.46,z+i*.16,10,.16,.154)
    for (let i=0; i<18; i++) boards.box(0xcdab80,3.95,.44,z+1.6+i*.174,2.06,.17,.17)
    for (const x of [-4.7,-1,2.9,4.75]) box(post,x,.05,z+1.26,.19,.9,.19)
    for (const x of [3.1,4.78]) box(post,x,.05,z+4.38,.19,.88,.19)
    for (const x of [3.27,3.99]) {
        add(new T.TorusGeometry(.23,.034,6,12,Math.PI).rotateY(Math.PI/2),white,x,.91,z+4.59)
        rod(white,[x,.91,z+4.36],[x,.5,z+4.36],.034)
        rod(white,[x,.91,z+4.82],[x,-.3,z+4.82],.034)
    }
    for (const y of [.12,.4]) rod(white,[3.27,y,z+4.82],[3.99,y,z+4.82],.036)
    // Anchor the short posts in the granite ledge left of the moored boat.
    const signX = -7.55, signY = 2.38, signZ = shore - 1.86
    for (const dx of [-.61,.61]) box(post,signX+dx,signY-.5,signZ-.09,.09,1,.09)
    const sign = placeSign('Ändebol',1.82)
    sign.position.set(signX,signY,signZ)
    return sign
}

function dinghy() {
    const { add, box, finish } = model()
    // Transverse sections of the lapstrake hull, from stern to raised bow.
    const sections = [[-2.85,.75,0],[-2,.87,0],[0,.94,.02],[1.56,.73,.11],[2.43,.39,.21],[2.96,.02,.4]]
    function plank(lower:number, upper:number, inset:number, width:number, color:number) {
        const points:number[] = []
        function vertex(i:number,h:number,w:number) {
            const [x,b,rise] = sections[i]
            return [x+(i===5 ? h*.46 : 0), h+rise, b*w]
        }
        for (let i=1;i<sections.length;i++) {
            const a=vertex(i-1,lower,inset), b=vertex(i,lower,inset)
            const c=vertex(i,upper,width), d=vertex(i-1,upper,width)
            points.push(...a,...b,...c,...a,...c,...d)
        }
        const g=new T.BufferGeometry()
        g.setAttribute('position',new T.Float32BufferAttribute(points,3))
        add(g,color)
    }
    for (const side of [-1,1]) {
        for (let i=0; i<4; i++) {
            plank(-.29+i*.215,-.075+i*.215,side*(.44+i*.13),side*(.61+i*.13),0xe2eadb)
        }
        plank(.57,.63,side,side*1.02,0x77523e)
        plank(.63,.67,side*1.02,side,0xfbc176)
        plank(.67,.72,side,0,0xe89d43)
    }
    box(white,-2.84,.26,0,.09,.75,1.45)
    box(0x1e2836,-3.22,.21,0,.29,1.06,.31)
    add(new RoundedBoxGeometry(.81,.64,.56,2,.15).rotateZ(.12),0x172339,-3.23,.67,0)
    box(0x9cb7cb,-3.22,.68,.283,.59,.056,.02)
    return finish()
}

export function andebol(builder: Builder, shore: number, height: number, boards:Builder) {
    summerHouse(builder,height)
    // Two mature trees frame the veranda, with a bench on the rise above the dock.
    for (const side of [-1,1]) {
        const x = side*4.65
        builder.rod(0x73645a,[x,height-.55,6.1],[x+side*.84,height+8.8,6.1],.205)
        for (let i=0;i<6;i++) {
            const dx = x+side*.84+Math.cos(i*2.4)*1.48
            const y = height+7.82+i*.46, z = 6.1+Math.sin(i*2.4)*1.84
            builder.rod(0x73645a,[x+side*.61,height+6,6.1],[dx,y,z],.081)
            builder.add(new T.IcosahedronGeometry(1,1).scale(1.95,1.55,1.62),
                [0x406433,0x557c38,0x6a8b45][i%3],dx,y,z)
        }
        builder.box(0x554039,-1.7+side*.9,height+.09,8,.1,.76,.35)
    }
    builder.box(0x8e6949,-1.7,height+.49,8,2.38,.11,.52)
    const sign = jetty(builder,shore,height,boards)
    const boat = dinghy()
    boat.position.set(-1.36,0,shore+4.24)
    return { sign, boat }
}

export function bobAtMooring(boat: T.Object3D, time: number) {
    const x = boat.matrixWorld.elements[12], z = boat.matrixWorld.elements[14]
    boat.position.y = heightAt(x,z,time)*.6
    boat.rotation.x = .035*Math.sin(time*1.8)
    boat.rotation.z = .014*Math.cos(time*1.3)
}
