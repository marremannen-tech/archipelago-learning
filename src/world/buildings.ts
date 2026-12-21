import * as T from 'three'
import type { model } from '../engine/model'

type Builder = ReturnType<typeof model>
const white = 0xfff6df
const red = 0xb52e21
const slate = 0x343d46
const timber = 0x795133

function officeShell(block: Builder['box'], paint: number) {
    block(0x744f37,0,.158,0,5.72,.14,6.72)
    for (let i=0;i<26;i++) {
        block([0xba9065,0xc49a70,0xc0976b][i%3],(i-12.5)*.22,.234,0,.218,.012,6.72)
    }
    block(0xb58a5e, 0, .17, 3.53, 1.12, .14, .34)
    block(0xf5e6cb, 0, 3.22, 0, 5.72, .12, 6.72)

    // Work along each facade, measuring depth inward from the red outer face.
    for (const side of [false, true]) for (const sign of [-1, 1]) {
        const front = !side && sign === 1
        const edge = side ? 3.36 : 3
        function part(color: number, u: number, y: number, inset: number, w: number, h: number, d: number) {
            if (side) block(color, sign*(3-inset), y, u, d, h, w)
            else block(color, u, y, sign*(3.5-inset), w, h, d)
        }
        function wall(left: number, right: number, bottom: number, top: number) {
            const u = (left+right)/2, y = (bottom+top)/2
            part(paint, u, y, .055, right-left, top-bottom, .11)
            part(0xead7b8, u, y, .125, right-left, top-bottom, .03)
        }
        if (front) {
            for (const s of [-1,1]) part(white,s*1.71,.3,.157,2.3,.12,.034)
        } else part(white,0,.3,.157,side ? 6.72 : 5.72,.12,.034)
        const w = side ? .94 : 1.02, h = side ? 1.29 : 1.27, y = side ? 1.76 : 1.78
        let start = -edge
        for (const u of side ? [-1.85, 0, 1.85] : [-1.68, 1.68]) {
            if (front && u > 0) {
                wall(start, -.56, 0, 3.28)
                wall(-.56, .56, 2.35, 3.28)
                start = .56
            }
            wall(start, u-w/2, 0, 3.28)
            wall(u-w/2, u+w/2, 0, y-h/2)
            wall(u-w/2, u+w/2, y+h/2, 3.28)
            start = u+w/2
            for (const end of [-1, 1]) {
                part(white, u+end*(w+.13)/2, y, -.05, .13, h, .12)
                part(white, u, y+end*(h+.13)/2, -.05, w+.26, .13, .12)
            }
            part(white, u, y, .05, .065, h, .07)
            part(white, u, y, .05, w, .065, .07)
            part(white, u, y-h/2+.025, .095, w, .05, .23)
        }
        wall(start, edge, 0, 3.28)
    }
    for (const sign of [-1, 1]) block(white, sign*.62, 1.175, 3.56, .12, 2.35, .14)
    block(white, 0, 2.415, 3.56, 1.36, .13, .14)
}

export function cottage(builder: Builder, x: number, y: number, z: number, small = false, office = false) {
    const { add, box } = builder
    const scale = small ? .65 : 1
    const paint = small ? 0x96281d : red
    function block(color: number, dx: number, dy: number, dz: number, w: number, h: number, d: number) {
        box(color, x + dx*scale, y + dy*scale, z + dz*scale, w*scale, h*scale, d*scale)
    }
    block(0x69625b, 0, -.18, 0, 5.85, .56, 6.8)
    if (office) officeShell(block, paint)
    else block(paint, 0, 1.64, 0, 6, 3.28, 7)
    const gable = new T.Shape()
    gable.moveTo(-3, 0)
    gable.lineTo(0, 2)
    gable.lineTo(3, 0)
    add(new T.ExtrudeGeometry(gable, { depth: 7, bevelEnabled: false }).scale(scale,scale,scale),
        paint, x, y + 3.28*scale, z - 3.5*scale)

    for (const sign of [-1, 1]) {
        const angle = -sign * Math.atan(2/3)
        const panel = new T.BoxGeometry(4.14, .21, 7.85).rotateZ(angle).scale(scale,scale,scale)
        add(panel, small ? slate : 0x813422, x + sign*1.67*scale, y + 4.23*scale, z)
        for (const end of [-1, 1]) {
            const trim = new T.BoxGeometry(4.2,.22,.12).rotateZ(angle).scale(scale,scale,scale)
            add(trim, white, x + sign*1.67*scale, y + 4.23*scale, z + end*3.93*scale)
            block(white, sign*2.96, 1.64, end*3.47, .2, 3.28, .2)
            if (office) continue
            block(white, sign*1.68, 1.78, end*3.53, 1.28, 1.54, .12)
            block(0x213e50, sign*1.68, 1.78, end*3.61, 1.02, 1.27, .05)
            block(white, sign*1.68, 1.78, end*3.65, .075, 1.29, .05)
            block(white, sign*1.68, 1.78, end*3.65, 1.05, .075, .05)
        }
        if (office) continue
        for (const dz of [-1.85, 0, 1.85]) {
            block(white, sign*3.03, 1.76, dz, .12, 1.55, 1.18)
            block(0x284958, sign*3.11, 1.76, dz, .05, 1.29, .94)
            block(white, sign*3.15, 1.76, dz, .05, .08, .96)
        }
    }
    if (!office) {
        block(white, 0, 1.24, 3.56, 1.36, 2.48, .14)
        block(0x284b44, 0, 1.15, 3.65, 1.06, 2.3, .11)
    }
    block(white, 0, 3.85, 3.53, .88, .91, .12)
    block(0x33536a, 0, 3.85, 3.61, .65, .68, .06)
    block(0x55403a, 1.54, 4.8, -1.6, .69, 2.28, .76)
    block(slate, 1.54, 5.96, -1.6, .86, .18, .92)
}

export function pier(builder:Builder, shore:number, height:number, boards:Builder) {
    const { box } = boards
    // A sloping gangway connects the plateau to the fixed dock.
    const landing = shore * .58
    const run = shore + 1 - landing
    const rise = height + .16 - .65
    box(0xb28b61, 0, height+.16, (landing+3.7)/2, 1.65, .16, landing-3.7)
    box(0xb28b61, 0, .65 + rise/2, shore + 1 - run/2, 1.65, .16,
        Math.hypot(run,rise), Math.atan2(rise,run))
    const end = shore + 7
    box(timber, 0, .48, end - 3, 2, .22, 6.3)
    for (let i=0; i<24; i++) {
        box(i%3 ? 0xc4996e : 0xb78d64, 0, .65, end - i*.26, 2.14, .13, .25)
    }
    box(0xb38861, 0, .59, end + .84, 7.5, .25, 1.48)
    for (const sign of [-1,1]) {
        for (const offset of [0, 2.7, 5.4]) {
            builder.box(timber, sign*.98, .36, end-offset, .21, 1.93, .21)
        }
        builder.box(timber, sign*3.54, .26, end+1.32, .25, 2.2, .25)
        builder.box(white, sign*3.54, 1.34, end+1.32, .26, .12, .26)
    }
}

export function lighthouse({ add, box, rod }: Builder, base: number) {
    function ring(color: number, y: number, bottom: number, top: number, height: number) {
        add(new T.CylinderGeometry(top, bottom, height, 20), color, 0, base+y, 0)
    }
    ring(0x69645e, .18, 2.38, 2.3, .48)
    ring(white, 3.05, 2.08, 1.63, 5.4)
    ring(red, 6.83, 1.63, 1.45, 2.16)
    ring(white, 8.95, 1.45, 1.27, 2.1)
    ring(slate, 10.1, 1.53, 2.08, .32)
    ring(0xffdf8a, 11.2, 1.09, 1.09, 1.92)
    // Recessed lantern, copper cornice and a second balcony rail.
    ring(0x435f5a, 12.18, 1.28, 1.46, .14)
    ring(slate, 11.28, 1.12, 1.12, .065)
    ring(0x435f5a, 10.35, 1.24, 1.19, .2)
    ring(red, 12.63, 1.58, .18, 1.05)
    ring(slate, 13.45, .07, .06, .78)
    for (let i=0; i<12; i++) {
        const a = i*Math.PI/6, b = a + Math.PI/6
        const x = Math.sin(a), z = Math.cos(a)
        rod(slate, [x, base+10.2, z], [x, base+12.2, z], .12)
        rod(slate, [1.9*x, base+10.26, 1.9*z], [1.9*x, base+11.15, 1.9*z], .043)
        rod(slate, [1.9*x, base+11.15, 1.9*z], [1.9*Math.sin(b), base+11.15, 1.9*Math.cos(b)], .055)
        rod(slate, [1.9*x, base+10.72, 1.9*z], [1.9*Math.sin(b), base+10.72, 1.9*Math.cos(b)], .029)
    }
    box(slate, 0, base+1.51, 2, 1.05, 2.35, .29)
    for (const y of [4.23, 8.98]) box(slate, 0, base+y, 2.15-y*.082, .51, .92, .16)
}
