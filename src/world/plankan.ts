import * as T from 'three'
import type { model } from '../engine/model'

export const balconyRadius = 10.6

export function plankan(builder: ReturnType<typeof model>, ground: number) {
    const bays = 28
    const step = 2*Math.PI/bays
    const base = 3.65
    const storey = 1.76
    const courtyard = 5.2
    const concrete = 0x908e8a, steel = 0x47474a, oak = 0xc49966
    const surfaces = new Map<number,number[]>()

    // Measure angles in window bays. Join circular strips at shared edges.
    function point(bay:number, r:number, y:number) {
        return [r*Math.sin(bay*step),y,r*Math.cos(bay*step)]
    }
    function strip(color:number, start:number, end:number, r:number, y:number, top:number, outer=r) {
        let vertices = surfaces.get(color)
        if (!vertices) surfaces.set(color,vertices=[])
        const side = start===end
        const a = point(start,r,y), b = point(end,side ? outer : r,y)
        const c = point(end,outer,top), d = point(start,side ? r : outer,top)
        vertices.push(...a,...b,...c,...a,...c,...d)
    }
    function ring(color:number, r:number, y:number, top:number, outer=r) {
        for (let i=0;i<bays*3;i++) strip(color,i/3,(i+1)/3,r,y,top,outer)
    }

    // Two rows of supports leave a clear view through the courtyard.
    for (let i=0;i<bays;i++) {
        for (const r of [9.85,5.55]) {
            if (r<6 && i%2) continue
            const [x,,z] = point(i,r,0)
            const column = new T.BoxGeometry(.27,base+.5,.4).rotateY(i*step)
            builder.add(column,0x747477,x,ground+base/2-.25,z)
            builder.add(new T.BoxGeometry(.29,1.08,.42).rotateY(i*step),0xaba69c,x,ground+.04,z)
        }
    }
    for (let i=0;i<4;i++) {
        const [x,,z] = point(2.5+i*7,7.45,0)
        builder.add(new T.CylinderGeometry(1.48,1.48,base,24,1,true),0xa66940,x,ground+base/2,z)
    }
    ring(0x564738,courtyard,base-.68,base-.68,10.05)
    ring(0xb5b3b0,10.05,base-.68,base)
    ring(concrete,courtyard,base,base-.68)

    const glass = [0x78949e,0x495c65,0xa6b8bf,0x647778,0x384448]
    for (let level=0;level<5;level++) {
        const y = base+level*storey
        const edge = balconyRadius-(level>=3 ? .94 : 0)
        const wall = edge-1.08
        const slab = level===3 ? balconyRadius : edge
        ring(0x58534b,courtyard,y-.16,y-.16,slab)
        ring(level===3 ? 0xc4c1bc : 0x777368,slab,y-.16,y)
        ring(concrete,slab,y,y,courtyard)
        ring(0x827d78,courtyard,y+storey,y)
        ring(0x777176,wall,y+1.48,y+storey-.16)
        ring(steel,edge-.025,y+.69,y+.74)
        ring(steel,edge-.025,y+.04,y+.075)
        for (let i=0;i<bays;i++) {
            const recess = i%7===0
            const front = recess ? wall-.59 : wall
            const panel = recess ? 0x503b30 : 0xa39ca0
            strip(panel,i,i+.25,front,y,y+1.48)
            strip(panel,i+.75,i+1,front,y,y+1.48)
            if (recess) {
                strip(0x614738,i,i,front,y,y+1.48,wall)
                strip(0x614738,i+1,i+1,wall,y,y+1.48,front)
            }
            strip(oak,i+.25,i+.75,front,y+1.41,y+1.48)
            for (const offset of [.25,.48,.72]) {
                strip(oak,i+offset,i+offset+.03,front,y,y+1.41)
            }
            for (const offset of [.28,.51]) {
                const tint = glass[(i*3+level+(offset>.5 ? 1 : 0))%glass.length]
                strip(recess ? 0x292828 : tint,i+offset,i+offset+.2,front,y+.46,y+1.41)
                strip(0x364243,i+offset,i+offset+.2,front,y,y+.46)
            }
            for (let j=0;j<15;j++) {
                const a = i+j/15
                strip(steel,a,a+(j===0 ? .022 : .011),edge-.025,y+.065,y+.7)
            }
        }
    }
    const roof = base+5*storey
    ring(0x918b80,courtyard,roof-.16,roof-.16,9.83)
    ring(0xd7d8d5,9.83,roof-.16,roof+.1)
    ring(0x838991,9.86,roof+.1,roof+.16)
    ring(0x777a7b,9.86,roof+.16,roof+.16,courtyard)
    ring(concrete,courtyard,roof+.16,roof)
    for (const [color,vertices] of surfaces) {
        const geometry = new T.BufferGeometry()
        geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
        builder.add(geometry,color,0,ground,0)
    }
}
