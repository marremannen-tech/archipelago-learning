import * as T from 'three'
import type { model } from '../engine/model'

type Builder = ReturnType<typeof model>
const iron = 0x273033, oak = 0xa5794d

export function flowers(b:Builder,x:number,y:number,z:number,r:number,pink=false) {
    b.add(new T.CylinderGeometry(r*.78,r*.53,r,9),0x554943,x,y+r*.5,z)
    for (let i=0;i<8;i++) {
        const a = i*2.4, u = x+Math.cos(a)*r*.69, v = z+Math.sin(a)*r*.68
        const h = y+r*(1.06+(i%3)*.14)
        b.add(new T.IcosahedronGeometry(r*.54),i%2 ? 0x396339 : 0x557638,u,h,v)
        b.add(new T.IcosahedronGeometry(r*.32),pink ? 0xf686a2 : 0xcf2137,u,h+r*.49,v)
    }
}

export function dining(b:Builder,x:number,y:number,z:number,dark:boolean) {
    const color = dark ? iron : oak
    const {box,rod} = b
    for (let i=-3;i<=3;i++) box(color,x+i*.127,y+.76,z,.119,.052,1.66)
    for (const s of [-1,1]) {
        for (const t of [-1,1]) {
            box(color,x+s*.36,y+.37,z+t*.69,.06,.74,.06)
            const u = x+s*.86, v = z+t*.46
            for (const d of [-1,1]) {
                rod(color,[u-.24,y,v+d*.225],[u+.21,y+.47,v+d*.225],.026)
                rod(color,[u+.24,y,v+d*.225],[u-.21,y+.47,v+d*.225],.026)
            }
            box(color,u,y+.46,v,.46,.05,.5)
            for (let i=0;i<6;i++) box(color,u+s*(.2+i*.018),y+.52+i*.096,v,.048,.083,.5)
        }
    }
    flowers(b,x,y+.79,z,.17,dark)
}

export function railing(b:Builder,x:number,y:number,z:number,length:number,n:number) {
    const wood = 0xb9a687
    b.box(wood,x+length/2,y+.97,z,length+.1,.072,.118)
    b.box(wood,x+length/2,y+.12,z,length,.07,.07)
    for (let i=0;i<=n;i++) {
        const u=x+i*length/n
        b.box(wood,u,y+.5,z,.085,1,.085)
        if (i<n) b.rod(wood,[u,y+(i%2?.94:.14),z],[u+length/n,y+(i%2?.14:.94),z],.042)
    }
}

// A stepped polygon with clipped outside corners and lighter nosing boards.
export function backSteps(b:Builder,y:number) {
    for (let i=0;i<3;i++) {
        const w = 1.53-i*.22, d = 1.44-i*.34
        const path = new T.Shape()
        path.moveTo(-w,0)
        path.lineTo(w,0)
        path.lineTo(w,d-.49)
        path.lineTo(w-.49,d)
        path.lineTo(.49-w,d)
        path.lineTo(-w,d-.49)
        path.closePath()
        for (const cap of [false,true]) {
            const geo = new T.ExtrudeGeometry(path,{depth:cap ? .045 : .155,bevelEnabled:false})
            b.add(geo.rotateX(-Math.PI/2),cap ? 0xc28b58 : 0x895332,1.35,y+i*.2+(cap ? .155 : 0),-10.75)
        }
    }
}
