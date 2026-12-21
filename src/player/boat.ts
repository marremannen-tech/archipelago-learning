import * as T from 'three'
import { weather } from '../world/coastal-material'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { model } from '../engine/model'

export function createBoat(grain?:T.Texture) {
    const boat = new T.Group()
    const {add,box,rod,finish} = model()
    const white = 0xfaf8ef, navy = 0x0c3858, trim = 0x202d39, chrome = 0xc9dce1
    const teak = 0xb97644, cream = 0xe7d9c4
    // Cross sections from transom to bow, listed as Z, half-beam and sheer.
    const sections = [[2.45,1.08,0],[1.6,1.15,0],[0,1.16,.025],[-1,1.09,.075],
        [-1.85,.89,.16],[-2.55,.55,.24],[-3.14,.045,.31]]
    function band(y: number, w: number, height: number, scale: number, color: number) {
        const path = new T.Shape()
        path.moveTo(sections[0][1],sections[0][0])
        for (const [z,x] of sections) path.lineTo(x,z)
        for (const [z,x] of [...sections].reverse()) path.lineTo(-x,z)
        // Each layer has a closed underside and deck.
        const g = new T.ExtrudeGeometry(path,{depth:1,bevelEnabled:false})
        const p = g.attributes.position
        for (let i=0; i<p.count; i++) {
            const z = p.getY(i), t = p.getZ(i)
            const rise = sections.find(s => Math.abs(s[0]-z)<.001)?.[2] ?? 0
            p.setXYZ(i,p.getX(i)*(w+t*(scale-w)),y+height*t+rise,z)
        }
        add(g,color)
    }
    band(-.54,.56,.64,.905,white)
    band(.10,.905,.32,.975,navy)
    band(.42,.975,.025,.98,0xe5ad55)
    band(.445,.98,.045,.99,navy)
    band(.49,.99,.14,1,white)
    band(.63,1.012,.052,1.012,trim)
    band(.682,1,.065,1,white)
    box(0x71452f,0,.79,.78,1.89,.09,3.26)
    for (let i=-7;i<=7;i++) box(teak,i*.123,.842,.78,.115,.025,3.22)
    function cushion(x:number,y:number,z:number,w:number,h:number,d:number,color=cream,tilt=0) {
        add(new RoundedBoxGeometry(w,h,d,2,.07).rotateX(tilt),color,x,y,z)
    }
    for (const side of [-1,1]) {
        const x = side*1.03
        cushion(x,.88,.62,.21,.23,3.57,white)
        box(teak,x,1.005,.61,.135,.022,3.3)
        for (const z of [-1.2,-1.85,-2.55]) {
            const width = z===-1.2 ? 1 : z===-1.85 ? .84 : .5
            rod(chrome,[side*width,.88,z],[side*width,1.24,z])
        }
        const rail = [[x,1.24,-1.2],[side*.84,1.24,-1.85],[side*.5,1.24,-2.55],[0,1.24,-3.04]]
        rail.slice(1).forEach((b,i)=>rod(chrome,rail[i],b,.025))
        cushion(side*.47,.999,.36,.63,.3,.64,white)
        cushion(side*.47,1.16,.36,.66,.13,.67)
        cushion(side*.47,1.36,.66,.67,.55,.16,cream,.14)
        cushion(side*.47,1.34,.752,.53,.26,.045,navy,.14)
        for (const offset of [-.086,.086]) {
            box(0xd1bfa5,side*.47,1.227,.36+offset,.52,.005,.009)
            box(0xc2d5d6,side*.47,1.34+offset,.778+offset*.14,.44,.009,.008,.14)
        }
        cushion(side*.68,.48,2.63,.69,.14,.53,white)
        for (let i=0;i<5;i++) box(teak,side*(.43+i*.125),.555,2.64,.115,.02,.46)
    }
    cushion(0,1.01,1.87,1.82,.33,.68,white)
    cushion(0,1.2,1.86,1.83,.14,.7)
    cushion(0,1.31,2.18,1.86,.42,.15,white)
    cushion(0,1.39,2.265,1.67,.13,.04,navy)
    cushion(0,1.03,-.74,1.95,.49,.59,white)
    cushion(0,1.28,-.73,1.93,.11,.62,navy)
    box(0x152338,.49,1.365,-.49,.38,.235,.05,-.27)
    box(0x4794ad,.49,1.365,-.46,.32,.19,.012,-.27)
    add(new T.TorusGeometry(.165,.023,8,24).rotateX(-.37),trim,.48,1.22,-.19)
    for (let i=0;i<3;i++) rod(chrome,[.48,1.22,-.19],[.48+.16*Math.cos(i*2.094),1.22+.16*Math.sin(i*2.094),-.19])
    const glass = new T.Mesh(new T.BoxGeometry(1.97,.69,.025), new T.MeshStandardMaterial({
        color:0x43869b,transparent:true,opacity:.46,roughness:.19
    }))
    glass.position.set(0,1.54,-.84)
    glass.rotation.x=.58
    boat.add(glass)
    for (const x of [-.99,0,.99]) rod(trim,[x,1.25,-1.03],[x,1.83,-.65],.029)
    rod(trim,[-1,1.83,-.65],[1,1.83,-.65],.036)
    for (const x of [-.99,.99]) rod(trim,[x,1.83,-.65],[x,1,.15],.027)
    // Outboard, ventilation slots and trim.
    cushion(0,.35,2.86,.32,1.32,.42,trim)
    cushion(0,.96,2.93,.62,.82,.76,0x192735)
    cushion(0,1.28,2.93,.61,.19,.74,0x314357)
    for (let i=0;i<3;i++) box(0x080f18,0,1.12-.044*i,3.315,.4,.022,.015)
    box(chrome,0,.88,3.315,.48,.036,.012)
    rod(chrome,[-.93,.95,2.32],[-.93,2.03,2.51],.017)
    box(0x0067a8,-1.24,1.807,2.52,.62,.39,.013)
    box(0xffcf19,-1.15,1.807,2.52,.078,.396,.019)
    box(0xffcf19,-1.24,1.807,2.52,.624,.078,.021)
    for (const side of [-1,1]) {
        box(side<0 ? 0xe45334 : 0x23b987,side*.85,1.27,-1.86,.085,.055,.11)
        box(chrome,side*.68,.98,2.30,.18,.035,.07)
        box(0x49879a,side*.314,.97,2.93,.009,.065,.54)
    }
    box(0xf3b94e,0,1.23,3.309,.32,.035,.012)
    box(0xfdf3dc,.49,1.372,-.449,.218,.013,.01,-.27)
    const hull = finish()
    hull.material.roughness = .44
    boat.add(grain ? weather(hull,grain) : hull)
    return boat
}
