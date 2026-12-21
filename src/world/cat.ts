import * as T from 'three'
import { model } from '../engine/model'
import type { WalkingArea } from './walkable'
import life from './life.json' with { type: 'json' }

const cream = 0xf6e6d0, sable = 0x473534, mask = 0x291f24, ivory = 0xfff8eb

function coat() {
    const b = model()
    function tuft(color:number,x:number,y:number,z:number,w:number,h:number,d:number) {
        b.add(new T.IcosahedronGeometry(1,1).scale(w,h,d),color,x,y,z)
    }
    tuft(cream,0,.32,0,.19,.201,.365)
    tuft(0xc4a989,0,.395,-.08,.178,.147,.293)
    tuft(ivory,0,.393,.225,.213,.236,.174)
    tuft(cream,0,.561,.276,.179,.164,.163)
    tuft(mask,0,.553,.349,.14,.132,.115)
    for (const s of [-1,1]) {
        for (let i=0;i<6;i++) {
            const y = .49-i*.045
            b.add(new T.ConeGeometry(.073,.194,6).rotateZ(s*(2.35+.066*i)),i%2 ? ivory : cream,s*(.15-i*.005),y,.272)
        }
        b.add(new T.ConeGeometry(.087,.19,5).scale(1,1,.62).rotateZ(-s*.43),sable,s*.123,.697,.269)
        b.add(new T.ConeGeometry(.052,.122,5).scale(1,1,.42).rotateZ(-s*.43),0x875e62,s*.126,.699,.299)
        tuft(sable,s*.106,.556,.349,.063,.09,.07)
        tuft(0xa4e5ff,s*.066,.578,.45,.039,.025,.016)
        tuft(0x317ab5,s*.066,.578,.46,.022,.023,.01)
        tuft(0x09121e,s*.066,.578,.468,.009,.022,.006)
        tuft(ivory,s*.057,.588,.473,.006,.006,.004)
        tuft(0x534044,s*.029,.507,.449,.043,.035,.025)
        for (const dy of [-.02,0,.02]) b.rod(cream,[s*.046,.51+dy*.35,.468],[s*.19,.496+dy,.475],.0016)
    }
    tuft(0x16131a,0,.525,.476,.024,.014,.012)
    return b.finish()
}

export function houseCat(scene:T.Object3D,area:WalkingArea) {
    const cat = coat()
    scene.add(cat)
    const tail = model()
    for (let i=0;i<7;i++) {
        const r = .071+.032*Math.sin(i*.54)
        tail.add(new T.IcosahedronGeometry(1,1).scale(r,r*1.35,r),i<2 ? 0x69524a : sable,0,i*.075,-.23*Math.sin(i*.42))
    }
    const plume = tail.finish()
    plume.position.set(0,.35,-.295)
    cat.add(plume)
    const leg = model()
    leg.add(new T.CylinderGeometry(.067,.047,.225,8),cream,0,-.101,0)
    leg.add(new T.IcosahedronGeometry(1,1).scale(.058,.049,.087),sable,0,-.211,.019)
    const limb = leg.finish()
    const paws = new T.InstancedMesh(limb.geometry,limb.material,4)
    paws.boundingSphere = new T.Sphere(new T.Vector3(),.6)
    paws.instanceMatrix.setUsage(T.DynamicDrawUsage)
    cat.add(paws)
    const path = new T.CatmullRomCurve3(life.cat.points.map(([x,z])=>new T.Vector3(x,0,z)),true)
    const length = path.getLength()
    const p = new T.Vector3(), ahead = new T.Vector3(), pose = new T.Object3D()
    return (time:number,viewer:T.Vector3)=>{
        cat.visible = viewer.distanceToSquared(area.berth)<66**2
        if (!cat.visible) return
        const u = time*life.cat.speed/length%1
        path.getPointAt(u,p)
        path.getPointAt((u+.003)%1,ahead)
        const ground = area.floor(p.x,p.z)
        if (ground===undefined) { cat.visible=false; return }
        const phase = time*9
        cat.position.copy(area.toWorld(p.x,p.z,ground+.012*Math.abs(Math.sin(phase))))
        cat.rotation.y = area.angle+Math.atan2(ahead.x-p.x,ahead.z-p.z)
        plume.rotation.z = .37*Math.sin(time*2.1)
        plume.rotation.x = -.25+.12*Math.cos(time*2.6)
        for (let i=0;i<4;i++) {
            const swing = Math.sin(phase)*(i===0 || i===3 ? 1 : -1)
            pose.position.set(i%2 ? .097 : -.097,.26,i<2 ? .217 : -.217)
            pose.rotation.x = .43*swing
            pose.updateMatrix()
            paws.setMatrixAt(i,pose.matrix)
        }
        paws.instanceMatrix.needsUpdate = true
    }
}
