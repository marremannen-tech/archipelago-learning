import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { model } from '../engine/model'
import { dining, flowers } from './lakeside-patio'

type Builder = ReturnType<typeof model>
const white = 0xfffcf0, iron = 0x333b40, blue = 0x07549b

function cruiser() {
    const {add,box,rod,finish} = model()
    // Hull stations from the transom to the pointed bow.
    const sections = [[3.46,1.04,0],[2.65,1.21,0],[.4,1.27,0],[-1.42,1.19,.06],
        [-2.46,.92,.19],[-3.23,.48,.28],[-3.76,.012,.33]]
    function band(color:number,h:number,w:number,top:number,width:number) {
        const points:number[] = []
        function vertex(i:number,y:number,scale:number) {
            const [z,r,lift] = sections[i]
            return [r*scale,y+lift,z]
        }
        for (let i=1;i<sections.length;i++) {
            const a=vertex(i-1,h,w), b=vertex(i,h,w)
            const c=vertex(i,top,width), d=vertex(i-1,top,width)
            points.push(...a,...b,...c,...a,...c,...d)
        }
        const g=new T.BufferGeometry()
        g.setAttribute('position',new T.Float32BufferAttribute(points,3))
        add(g,color)
    }
    for (const s of [-1,1]) {
        band(0x535550,-.68,0,.03,.77*s)
        band(white,.03,.77*s,.78,s)
        band(iron,.78,s,.855,s)
        band(white,.855,s,.96,.96*s)
        band(white,.96,.96*s,.96,0)
        box(0xe4e5e0,s*.92,1.17,-.38,.13,.47,2.52)
        box(0x253642,s*.999,1.22,-.6,.04,.22,1.44)
        rod(0xe1e4e6,[s*.98,1.46,-1.45],[s*.31,1.7,-3.32],.028)
        rod(0xe1e4e6,[s*.31,1.7,-3.32],[s*.31,1.24,-3.32],.024)
        rod(white,[s*1.04,1.04,.04],[s*1.04,2.14,.86],.043)
        box(0x294351,s*1.04,1.68,1.39,.05,.82,1.17)
        box(blue,s*1.07,1.62,2.32,.08,1.06,1.02)
        rod(blue,[s*1.08,2.14,2.6],[s*1.08,1.01,3.3],.066)
        rod(iron,[s*1.04,2.14,.86],[s*1.04,1.04,1.89],.027)
        for(const z of [.48,2.69]) {
            add(new T.CapsuleGeometry(.103,.39,3,7).rotateX(.21),white,s*1.28,.6,z)
        }
    }
    box(white,0,.37,3.46,2.1,1.12,.08)
    box(white,0,1.15,-.52,1.84,.5,2.45)
    box(white,0,1.09,-1.71,1.77,.35,.58,.18)
    box(0x485f6e,0,1.73,.36,2.06,1.12,.046,.83)
    for (const x of [-1,0,1]) rod(iron,[x,1.36,-.06],[x,2.13,.8],.038)
    add(new RoundedBoxGeometry(2.27,.34,2.23,2,.16),blue,0,2.17,1.74)
    for (const z of [.94,1.9,2.5]) box(0x18639f,0,2.34,z,1.99,.018,.02)
    box(blue,0,1.61,2.98,2.17,1.28,.085,-.45)
    box(0x173550,0,1.59,3.046,1.54,.59,.04,-.45)
    box(iron,0,.23,3.73,.55,1.04,.53)
    return finish()
}

function palm(b:Builder,x:number,z:number) {
    b.add(new T.CylinderGeometry(.28,.2,.48,10),0x293535,x,.96,z)
    b.rod(0x785938,[x,1.18,z],[x,1.59,z],.05)
    for (let i=0;i<11;i++) {
        const angle=i*2.4, rise=.6+.33*Math.sin(i*1.7)
        const leaf = new T.BufferGeometry()
        leaf.setAttribute('position',new T.Float32BufferAttribute([
            0,0,0, -.095,rise*.82,.41, 0,rise,.41,
            0,0,0, 0,rise,.41, .095,rise*.82,.41,
            -.095,rise*.82,.41, 0,rise,.41, 0,rise-.31,.91,
            0,rise,.41, .095,rise*.82,.41, 0,rise-.31,.91
        ],3))
        b.add(leaf.rotateY(angle),i%2 ? 0x657a2f : 0x435828,x,1.44,z)
    }
}

export function lakesideDock(b:Builder,wood:Builder) {
    const timber = 0xa1917d
    function platform(x:number,z:number,w:number,d:number) {
        wood.box(0x786754,x,.53,z,w,.21,d)
        const n = Math.round(d/.18)
        for (let i=0;i<n;i++) wood.box(i%3 ? timber : 0xb3a38c,x,.676,z-d/2+(i+.5)*d/n,w,.088,d/n-.008)
        for (const a of [-1,1]) for (const s of [-1,1]) {
            wood.box(0x594430,x+a*(w/2-.15),.05,z+s*(d/2-.15),.22,1.17,.22)
        }
    }
    platform(.25,23.5,9.5,3)
    platform(3,29,4,8)
    dining(b,3.61,.72,23.49,true)
    for (const x of [-3.55,-2.16]) {
        b.box(white,x,1.06,23.46,1.05,.13,1.29)
        b.box(white,x,1.47,22.77,1.03,.96,.115,-.26)
        for (const s of [-1,1]) {
            b.box(white,x+s*.4,.92,23.46,.076,.43,1.13)
            b.box(white,x+s*.47,1.29,23.38,.09,.07,1.06)
            b.box(white,x+s*.47,1.16,23.85,.08,.28,.08)
        }
    }
    b.rod(iron,[-2.8,.72,24.56],[-2.8,3.68,24.56],.038)
    b.add(new T.CylinderGeometry(.035,.21,1.94,8),0x726f68,-2.8,2.64,24.56)
    palm(b,-1.2,22.58)
    wood.box(0x8c6b4d,-3.15,.88,22.23,2.54,.32,.38)
    for (let i=0;i<7;i++) flowers(b,-4.21+i*.35,1.04,22.22,.16,true)
    for (const z of [26.2,31.9]) {
        b.box(iron,1.19,.81,z,.11,.18,.38)
        b.rod(0xdac99b,[1.19,.87,z],[.16,1.02,z+(z<29?1:-1)],.029)
    }
    const boat = cruiser()
    boat.position.set(-.6,0,29.3)
    return boat
}
