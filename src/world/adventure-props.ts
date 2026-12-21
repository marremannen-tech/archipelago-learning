import { model } from '../engine/model'
import type { WalkingArea } from './walkable'

const oak = 0x825239, cream = 0xfff4d8, ink = 0x213d47, red = 0xb63426

function notice(corrected:boolean) {
    const {box,rod,finish} = model()
    if (corrected) {
        box(0xf1bc63,.32,1.37,.07,.53,.32,.012)
        for (const x of [.06,.58]) rod(oak,[x,1.52,.08],[.32,1.34,.08],.009)
    }
    const accent = corrected ? 0x15715b : red
    box(corrected ? cream : 0xffd891,0,1.45,.09,.62,.74,.012)
    box(accent,0,1.67,.1,.48,.067,.008)
    for (let i=0;i<4;i++) box(ink,i===3 ? -.1 : 0,1.56-i*.066,.1,i===3 ? .26 : .46,.015,.008)
    if (corrected) {
        rod(accent,[.09,1.24,.105],[.15,1.18,.105],.017)
        rod(accent,[.15,1.18,.105],[.24,1.31,.105],.017)
    } else box(red,0,1.21,.1,.42,.08,.008)
    box(ink,0,1.78,.105,.04,.04,.02)
    return finish()
}

export function addAdventureProps(area:WalkingArea):(corrected:boolean)=>void {
    const frame = model()
    for (const side of [-1,1]) {
        frame.box(oak,side*.71,.99,0,.12,2.08,.14)
        frame.box(cream,side*.71,1.89,.075,.07,.07,.018)
    }
    for (let i=0;i<6;i++) frame.box(i%2 ? 0x386459 : 0x32594f,0,.97+.18*i,0,1.32,.177,.1)
    frame.box(oak,0,.88,0,1.32,.08,.135)
    frame.box(red,0,2.04,0,1.72,.1,.4,.17)
    const board = frame.finish()
    const draft = notice(false), replacement = notice(true)
    replacement.visible = false
    board.add(draft,replacement)
    area.addTarget({id:'board-01',x:-2.15,z:9.25,y:1.45,w:.77,d:.11},board)

    const mail = model()
    mail.box(oak,0,.54,0,.13,1.16,.13)
    mail.box(red,0,1.24,0,.52,.58,.34)
    mail.box(ink,0,1.56,0,.58,.065,.42,.12)
    mail.box(ink,0,1.41,.175,.4,.065,.016)
    mail.box(cream,0,1.2,.18,.28,.16,.015)
    for (const x of [-.14,.14]) mail.rod(ink,[x,1.28,.19],[0,1.18,.19],.009)
    area.addTarget({id:'mailbox-01',x:2.55,z:4.45,y:1.37,w:.28,d:.2},mail.finish())
    return corrected=>{
        draft.visible = !corrected
        replacement.visible = corrected
    }
}
