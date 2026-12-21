import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { model } from '../engine/model'

const white = 0xfffaf0, black = 0x101920, gold = 0xffbd36

const blue = 0x34758a, pink = 0xe31950

function parts() {
    const builder = model()
    const {add} = builder
    function rounded(color:number, x:number, y:number, z:number, w:number, h:number, d:number, radius:number) {
        add(new RoundedBoxGeometry(w,h,d,2,radius), color,x,y,z)
    }
    function oval(color:number,x:number,y:number,z:number,w:number,h:number,d:number) {
        add(new T.SphereGeometry(1,12,8).scale(w,h,d),color,x,y,z)
    }
    return {...builder,oval,rounded}
}

type Parts = ReturnType<typeof parts>

function body({rounded}:Parts,blue:number,pink:number,seated=false) {
    for (const sign of [-1,1]) {
        const x = sign*.16
        if (seated) {
            rounded(blue,x,.32,.19,.18,.18,.42,.066)
            rounded(white,x,.21,.38,.25,.24,.29,.075)
            rounded(blue,x,.11,.38,.26,.055,.31,.026)
            continue
        }
        rounded(blue,x,.225,0,.18,.24,.21,.066)
        rounded(white,x,.094,.035,.25,.17,.33,.079)
        rounded(blue,x,.028,.035,.26,.055,.34,.026)
    }
    rounded(white,0,.548,0,.68,.59,.49,.138)
    rounded(pink,0,.46,0,.694,.074,.5,.036)
    rounded(blue,0,.85,0,.29,.12,.28,.05)
}

function face({oval,rounded,rod}:Parts,eyes:Parts,blue:number,pink:number) {
    for (const sign of [-1,1]) oval(pink,sign*.388,1.14,0,.09,.135,.115)
    rounded(white,0,1.175,0,.8,.632,.53,.207)
    rounded(blue,0,1.156,.177,.66,.47,.23,.112)
    for (const s of [-1,1]) {
        const x = s*.163
        eyes.oval(white,x,1.17,.292,.061,.061,.019)
        eyes.oval(black,x,1.17,.306,.05,.05,.018)
        eyes.oval(white,x+.016,1.187,.323,.012,.012,.005)
        rod(black,[x-s*.048,1.293,.29],[x,1.292,.29],.01)
        rod(black,[x,1.292,.29],[x+s*.052,1.265,.29],.01)
    }
    for (let i=-5;i<5;i++) {
        const lip = (k:number) => [k*.02,1.028+k*k*.001,.295]
        rod(black,lip(i),lip(i+1),.006)
    }
}

export function createRobot() {
    const blue = 0x854610, pink = 0xc07c1e
    const builder = parts()
    body(builder,blue,pink)
    face(builder,builder,blue,pink)
    const {box,rod,oval,finish} = builder
    // The stepped skyline on top of the helmet.
    for (const i of [-2,-1,0,1,2]) {
        const h = .217-Math.abs(i)*.052
        box(gold,i*.06,1.456+h/2,.132,.056,h,.078)
        for(let j=0;j<Math.floor(h/.05);j++) {
            box(0x93531b,i*.06,1.49+j*.05,.173,.019,.027,.006)
        }
    }
    for (const s of [-1,1]) {
        const elbow = s>0 ? [.526,.786,.021] : [-.467,.56,.021]
        const hand = s>0 ? [.69,.992,.073] : [-.505,.37,.075]
        rod(blue,[s*.28,.72,0],elbow,.079)
        oval(blue,elbow[0],elbow[1],elbow[2],.08,.08,.08)
        rod(white,elbow,hand,.096)
        oval(white,hand[0],hand[1],hand[2],.118,.115,.091)
        for(let j=-1;j<=1;j++) {
            const x = hand[0]+j*.064
            const tip = [x+s*.036+j*.018, hand[1]+s*(.214-Math.abs(j)*.027), .093]
            rod(blue,[x,hand[1]+s*.054,.084],tip,.034)
            oval(blue,tip[0],tip[1],tip[2],.034,.036,.034)
        }
        rod(blue,[hand[0]-.06*s,hand[1],.104],[hand[0]-.145*s,hand[1]+.102*s,.13],.038)
    }
    return finish()
}

function strawHat({add}:Parts) {
    const straw = 0xf2c468
    add(new T.CylinderGeometry(.56,.57,.043,32),straw,0,1.445,0)
    add(new T.TorusGeometry(.56,.019,6,32).rotateX(Math.PI/2),0xffe098,0,1.445,0)
    add(new T.CylinderGeometry(.29,.36,.23,24),straw,0,1.58,0)
    add(new T.CylinderGeometry(.346,.368,.071,24),pink,0,1.51,0)
    for (let i=0;i<4;i++) {
        add(new T.TorusGeometry(.332-i*.011,.005,5,24).rotateX(Math.PI/2),0xcf943c,0,1.56+i*.036,0)
    }
}

function tablet({rod,oval,box,rounded}:Parts) {
    rod(blue,[-.29,.72,0],[-.47,.53,.07],.079)
    rod(white,[-.47,.53,.07],[-.45,.65,.39],.092)
    oval(white,-.45,.65,.39,.12,.11,.1)
    const frame = 0x19394e
    rounded(frame,-.4,.79,.47,.39,.48,.047,.022)
    box(0x80e3ec,-.4,.79,.442,.34,.416,.012)
    for (let i=0;i<4;i++) box(blue,-.43,.92-i*.043,.434,.21,.017,.008)
    oval(0x34758a,-.4,.84,.494,.051,.051,.008)
    oval(black,-.545,.98,.494,.019,.019,.008)
    for (let j=-1;j<=1;j++) rod(blue,[-.45+j*.062,.57,.44],[-.45+j*.062,.66,.51],.029)
}

function scratchingArm() {
    const {rod,oval,finish} = parts()
    rod(blue,[.29,.72,0],[.65,.8,.04],.079)
    oval(blue,.65,.8,.04,.083,.083,.083)
    rod(white,[.65,.8,.04],[.61,1.09,.05],.091)
    oval(white,.61,1.09,.05,.1,.116,.096)
    for (let j=-1;j<=1;j++) {
        const z = .046+j*.062
        rod(blue,[.6,1.16,z],[.46,1.255,z],.032)
        oval(blue,.46,1.255,z,.032,.032,.032)
    }
    const arm = finish()
    arm.position.set(.29,.72,0)
    arm.geometry.translate(-.29,-.72,0)
    return arm
}

export function createBob(logo:T.Texture,name:'AI-BOB'|'Havsbot'='AI-BOB') {
    const waving = name==='Havsbot'
    const torso = parts(), helmet = parts(), lenses = parts()
    body(torso,blue,pink,waving)
    torso.rod(black,[.3,.39,0],[.39,.39,0],.092)
    torso.rod(gold,[.39,.39,0],[.425,.39,0],.075)
    if (waving) {
        torso.rod(blue,[-.29,.72,0],[-.47,.53,.07],.079)
        torso.rod(white,[-.47,.53,.07],[-.34,.43,.32],.092)
        torso.oval(white,-.34,.43,.32,.11,.1,.1)
    } else tablet(torso)
    face(helmet,lenses,blue,pink)
    if (!waving) strawHat(helmet)
    const robot = torso.finish(), head = helmet.finish(), eyes = lenses.finish()
    robot.name = name
    const arm = scratchingArm()
    head.position.y = 1.12
    head.geometry.translate(0,-1.12,0)
    eyes.position.y = 1.17-1.12
    eyes.geometry.translate(0,-1.17,0)
    head.add(eyes)
    robot.add(head,arm)
    const badge = new T.Mesh(new T.PlaneGeometry(.34,.176),
        new T.MeshBasicMaterial({map:logo,transparent:true}))
    badge.position.set(0,.655,.248)
    robot.add(badge)
    function animate(time:number) {
        const phase = time%12
        const read = 1-T.MathUtils.smoothstep(Math.abs(phase-3),.87,1.6)
        const scratch = 1-T.MathUtils.smoothstep(Math.abs(phase-8),.95,1.68)
        const blink = T.MathUtils.smoothstep(Math.abs((time+.53)%3.17-.13),.02,.125)
        eyes.scale.y = .07+.93*blink
        if (waving) {
            head.rotation.y = .13*Math.sin(time*1.7)
            arm.rotation.z = -.44+.28*Math.sin(time*5)
            return
        }
        head.rotation.set(.035*Math.sin(time*1.7)+.61*read,-.66*read+.085*Math.sin(time),
            .035*Math.cos(time*1.9)-.085*scratch,'YXZ')
        arm.rotation.z = (-1.73+.04*Math.cos(time*1.57))*(1-scratch)+.095*scratch*Math.sin(time*13)
        arm.rotation.y = -.62*(1-scratch)
    }
    animate(0)
    return {robot,animate}
}

export function createFlag(logo: T.Texture, printHeight = 1.9) {
    const { rod, add, finish } = model()
    rod(white,[0,0,0],[0,9.5,0],.07)
    add(new T.SphereGeometry(.138,12,8),gold,0,9.54,0)
    const pole = finish()
    const cloth = new T.PlaneGeometry(3.64,2.32,22,6).translate(1.86,8.05,0)
    const flag = new T.Mesh(cloth,new T.MeshBasicMaterial({color:0xf8f8f6,side:T.DoubleSide}))
    pole.add(flag)
    // Show the wave pattern right-way round on both faces.
    for (const s of [1,-1]) {
        const print = new T.Mesh(new T.PlaneGeometry(2.84,printHeight,22,6),
            new T.MeshBasicMaterial({map:logo, transparent:true}))
        print.position.set(1.86,8.05,s*.016)
        if (s<0) print.rotation.y = Math.PI
        flag.add(print)
    }
    function wave(time: number) {
        for (const part of [flag,...flag.children] as T.Mesh[]) {
            const p = part.geometry.attributes.position
            const sign = part.rotation.y ? -1 : 1
            for (let i=0;i<p.count;i++) {
                const x = part.position.x + sign*p.getX(i)
                const phase = 2.85*x-time*2.7 + .28*(part.position.y+p.getY(i))
                p.setZ(i,sign*x*.06*Math.sin(phase))
            }
            p.needsUpdate = true
        }
    }
    return { pole, wave }
}
