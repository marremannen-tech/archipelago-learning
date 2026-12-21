import * as T from 'three'
import { model } from '../engine/model'

type Furniture = ReturnType<typeof model>
const oak = 0xaf7145, walnut = 0x71442f, brass = 0xe8b958, cream = 0xfff3d8, ink = 0x243541

function label(m: Furniture, color: number, x: number, y: number, z: number, w: number, h: number) {
    m.add(new T.PlaneGeometry(w,h),color,x,y,z)
}

function desk(m: Furniture) {
    m.box(oak,1.38,.735,-.65,1.96,.06,.9)
    m.box(walnut,1.38,.692,-.65,1.9,.026,.85)
    m.box(0x905335,1.38,.56,-1,1.74,.25,.055)
    for (const z of [-1,-.3]) m.box(walnut,.51,.34,z,.085,.68,.085)
    m.box(oak,.51,.15,-.65,.055,.065,.7)
    m.box(walnut,2.045,.035,-.65,.41,.07,.63)
    m.box(0x865033,2.045,.375,-.67,.46,.61,.72)
    for (const y of [.18,.38,.58]) {
        m.box(oak,2.045,y,-.29,.43,.183,.04)
        m.box(brass,2.045,y+.025,-.254,.13,.024,.033)
    }
    m.box(0x245b54,1.38,.768,-.51,.82,.006,.52)
    m.box(0x407969,1.38,.772,-.51,.795,.003,.495)

    for (const x of [1.13,1.63]) {
        for (const z of [-.025,.455]) m.box(walnut,x,.205,z,.055,.41,.055)
        m.box(oak,x,.698,.475,.052,.59,.048,.09)
        m.box(walnut,x,.155,.215,.032,.035,.48)
    }
    m.box(oak,1.38,.417,.22,.58,.055,.555)
    m.box(0x236165,1.38,.47,.21,.55,.06,.51)
    m.box(oak,1.38,.888,.495,.6,.229,.058,.09)
    m.box(0x316f70,1.38,.884,.45,.47,.189,.06,.09)
    for (const x of [1.21,1.55]) m.box(oak,x,.62,.47,.031,.35,.031,-.09)
}

function computer(m: Furniture) {
    m.box(ink,1.38,.779,-.868,.265,.028,.185)
    m.box(0x55616a,1.38,.923,-.89,.084,.26,.041)
    m.box(ink,1.38,1.097,-.837,.66,.405,.068)
    label(m,0x7bbdd3,1.38,1.106,-.801,.615,.348)
    label(m,0x236687,1.38,1.003,-.799,.615,.142)
    m.add(new T.CircleGeometry(.046,12),0xffdb87,1.55,1.19,-.798)
    m.add(new T.CircleGeometry(1,12).scale(.122,.032,1),0x335e5b,1.198,1.074,-.797)
    label(m,cream,1.36,1.051,-.795,.125,.013)
    const sails = new T.BufferGeometry()
    sails.setAttribute('position',new T.Float32BufferAttribute([
        -.058,0,0, -.004,0,0, -.004,.138,0, .004,0,0, .046,0,0, .004,.101,0
    ],3))
    m.add(sails,cream,1.36,1.064,-.794)
    label(m,0x8df2bf,1.66,.91,-.801,.016,.005)
    m.box(ink,1.36,.785,-.45,.46,.023,.16)
    for (let row = 0; row < 5; row++) {
        for (let col = 0; col < 15; col++) {
            if (row === 4 && col >= 4 && col <= 9) continue
            m.add(new T.PlaneGeometry(.025,.022).rotateX(-Math.PI/2),col === 14 ? 0x799eaa : 0xc2ced0,1.157+col*.029,.798,-.506+row*.028)
        }
    }
    m.box(0xc2ced0,1.345,.797,-.394,.17,.005,.022)
    m.add(new T.IcosahedronGeometry(1,1).scale(.038,.033,.058),ink,1.692,.785,-.413)
}

function lamp(m: Furniture) {
    m.add(new T.CylinderGeometry(.089,.113,.035,12),0xb78238,.7,.783,-.81)
    m.add(new T.CylinderGeometry(.045,.091,.025,12),brass,.7,.811,-.81)
    m.rod(brass,[.7,.82,-.81],[.7,1.14,-.81],.016)
    m.rod(brass,[.7,1.135,-.81],[.7,1.135,-.65],.014)
    m.rod(brass,[.52,1.135,-.65],[.88,1.135,-.65],.015)
    for (const x of [.53,.87]) m.rod(brass,[x,1.135,-.65],[x,1.21,-.65],.01)
    m.add(new T.CylinderGeometry(.099,.099,.313,10,1,false,-Math.PI,Math.PI).rotateZ(-Math.PI/2),0x087250,.7,1.18,-.65)
    m.box(0x0d503f,.7,1.176,-.65,.322,.024,.207)
    m.box(0xffecad,.7,1.163,-.65,.3,.01,.18)
    m.rod(brass,[.823,1.16,-.59],[.823,1.046,-.59],.003)
    m.add(new T.IcosahedronGeometry(.011),brass,.823,1.046,-.59)
}

function paperwork(m: Furniture) {
    m.box(0xcb904c,2.082,.775,-.74,.375,.02,.476)
    m.box(cream,2.08,.797,-.74,.325,.026,.435)
    for (let i=0; i<7; i++) {
        const width = i === 0 ? .115 : .235 - i%3*.022
        m.box(i ? 0x99968b : ink,1.96+width/2,.811,-.905+i*.031,width,.002,i ? .005 : .016)
    }
    m.add(new T.BoxGeometry(.3,.009,.156).rotateY(-.16),0xf5d4a4,2.052,.816,-.595)
    for (const sign of [-1,1]) {
        m.add(new T.PlaneGeometry(.166,.005).rotateX(-Math.PI/2).rotateY(-.16+sign*.5),0xb08960,2.052+sign*.072,.822,-.595+sign*.012)
    }
    m.add(new T.CylinderGeometry(.019,.02,.004,8),0xb44533,2.046,.824,-.556)
    m.add(new T.CylinderGeometry(.054,.044,.114,12,1,true),cream,.824,.822,-.428)
    m.add(new T.TorusGeometry(.053,.005,4,12).rotateX(Math.PI/2),cream,.824,.879,-.428)
    m.add(new T.CircleGeometry(.053,12).rotateX(-Math.PI/2),0x44281c,.824,.869,-.428)
    m.add(new T.TorusGeometry(.032,.008,5,10),cream,.882,.823,-.428)
    m.add(new T.CylinderGeometry(.052,.051,.012,12,1,true),0x28658d,.824,.84,-.428)
}

function shelves(m: Furniture) {
    m.box(0x67412e,.14,.97,-3.32,1.48,1.94,.04)
    for (const x of [-.58,.86]) m.box(oak,x,.97,-3.12,.06,1.94,.44)
    for (let i=0; i<6; i++) m.box(oak,.14,.069+i*.37,-3.12,1.4,.042,.44)
    const colors = [0x2b525e,0x984336,0x467668,0x475a79,0xae823e]
    for (const [row,start,count] of [[0,-.48,8],[1,.12,8],[2,-.46,6],[2,.32,5],[3,-.49,11],[4,.34,5]]) {
        for (let i=0; i<count; i++) {
            const x = start+i*.089, y = .09+row*.37, z = -2.945-i%3*.009
            m.box(colors[(row+Math.floor(i/4))%5],x,y+.158,z-.14,.084,.316,.28)
            label(m,cream,x,y+.211,z+.001,.057,.135)
            label(m,ink,x,y+.244,z+.002,.041,.009)
            m.add(new T.CircleGeometry(.017,8),0x172526,x,y+.06,z+.002)
        }
    }
    for (const [x,y] of [[.554,.09],[-.247,.46],[-.18,1.57]]) {
        m.box(0xb28d63,x,y+.118,-3.115,.43,.236,.352)
        m.box(0xe0bb89,x,y+.25,-3.115,.45,.04,.37)
        label(m,cream,x,y+.117,-2.937,.216,.086)
        label(m,ink,x,y+.146,-2.936,.088,.018)
    }
}

function cartons(m: Furniture) {
    for (const [x,y,z,w,h,d] of [[-2.36,0,.981,.832,.49,.613],[-2.41,.495,.978,.695,.403,.529],[-2.32,0,1.53,.64,.367,.46]]) {
        m.box(0xb47e50,x,y+h/2,z,w,h,d)
        m.box(0xd6a36a,x,y+h-.04,z,w+.008,.08,d+.008)
        m.box(0xe7c08b,x,y+h+.002,z,.074,.005,d)
        m.box(0xe7c08b,x,y+h-.075,z+d/2+.006,.074,.15,.006)
        label(m,cream,x-.134,y+.138,z+d/2+.002,.196,.109)
        label(m,0x9b4537,x-.156,y+.163,z+d/2+.003,.115,.022)
        label(m,ink,x-.143,y+.127,z+d/2+.003,.141,.01)
        m.add(new T.PlaneGeometry(.142,.038).rotateY(Math.PI/2),0x593823,x+w/2+.002,y+h-.146,z)
    }
}

function plant(m: Furniture) {
    m.add(new T.CylinderGeometry(.211,.147,.37,12),0xb25138,2.36,.185,2.58)
    m.add(new T.CylinderGeometry(.23,.225,.063,12),0xdf8559,2.36,.352,2.58)
    m.add(new T.CircleGeometry(.211,12).rotateX(-Math.PI/2),0x51392a,2.36,.385,2.58)
    m.rod(0x5d713c,[2.36,.38,2.58],[2.36,1.386,2.58],.024)
    for (let i=0; i<19; i++) {
        const length = .34-i*.005, lift = .17+i*.007
        const leaf = new T.BufferGeometry()
        leaf.setAttribute('position',new T.Float32BufferAttribute([
            0,0,0, -.085,lift*.78,length*.56, 0,lift,length*.55, .085,lift*.78,length*.56, 0,lift-.124,length
        ],3))
        leaf.setIndex([0,1,2, 0,2,3, 1,4,2, 2,4,3])
        m.add(leaf.rotateY(i*2.4),[0x326447,0x548248,0x70984a][i%3],2.36,.53+i*.047,2.58)
    }
}

export function furnishings() {
    const m = model()
    desk(m)
    computer(m)
    lamp(m)
    paperwork(m)
    shelves(m)
    cartons(m)
    plant(m)
    return m.finish()
}
