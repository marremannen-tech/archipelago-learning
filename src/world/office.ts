import * as T from 'three'
import { model } from '../engine/model'
import { furnishings } from './furnishings'
import { cabinetBounds, furnitureBounds } from './door'

function floorShadows() {
    const plane = new T.PlaneGeometry(5.72, 6.72, 36, 42).rotateX(-Math.PI/2)
    const positions = plane.attributes.position
    const footprints = [cabinetBounds,...furnitureBounds]
    const colors = new Uint8Array(positions.count*4)
    for (let i = 0; i < positions.count; i++) {
        const x = positions.getX(i), z = positions.getZ(i)
        const edge = Math.min(2.86-Math.abs(x), 3.36+z, Math.hypot(Math.max(0, .56-Math.abs(x)), 3.36-z))
        let distance = Infinity
        for (const item of footprints) {
            distance = Math.min(distance,Math.hypot(Math.max(0,Math.abs(x-item.x)-item.w),Math.max(0,Math.abs(z-item.z)-item.d)))
        }
        colors[4*i+3] = 72*Math.exp(-edge*6) + 105*Math.exp(-distance*6)
    }
    plane.setAttribute('color', new T.BufferAttribute(colors, 4, true))
    const shadow = new T.Mesh(plane, new T.MeshBasicMaterial({
        transparent: true, vertexColors: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
    }))
    shadow.position.y = .24
    return shadow
}

export function officeDetails(height:number,textures:T.TextureLoader) {
    const floor = height+.24
    const furniture = furnishings()
    furniture.position.y = floor
    // Bake the desk lamp into the tabletop, without a per-frame light or shadow pass.
    const glow = new T.PlaneGeometry(.58,.68,12,14).rotateX(-Math.PI/2)
    const pos = glow.attributes.position
    const rgb = new Float32Array(pos.count*3)
    for (let i=0;i<pos.count;i++) {
        const intensity = Math.max(0,1-(pos.getX(i)/.29)**2-(pos.getZ(i)/.34)**2)**2
        rgb.set([.29*intensity,.17*intensity,.045*intensity],3*i)
    }
    glow.setAttribute('color',new T.BufferAttribute(rgb,3))
    const light = new T.Mesh(glow,new T.MeshBasicMaterial({
        vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending
    }))
    light.position.set(.7,.767,-.65)
    furniture.add(light)
    const print = textures.load('./textures/sundet.svg')
    print.colorSpace = T.SRGBColorSpace
    const picture = new T.Mesh(new T.PlaneGeometry(.65,.366),new T.MeshBasicMaterial({map:print}))
    picture.position.set(-2.784,floor+1.59,-.925)
    picture.rotation.y = Math.PI/2
    const room = new T.Group(), door = new T.Group()
    const windows = model()
    for (const sign of [-1,1]) {
        for (const x of [-1.68,1.68]) windows.add(new T.PlaneGeometry(1.02,1.27),0x89bbce,x,height+1.78,sign*3.4)
        for (const z of [-1.85,0,1.85]) windows.add(new T.PlaneGeometry(.94,1.29).rotateY(Math.PI/2),0x89bbce,sign*2.9,height+1.76,z)
    }
    const panes = windows.finish()
    panes.material.transparent = true
    panes.material.opacity = .13
    panes.material.depthWrite = false
    panes.material.forceSinglePass = true
    const cabinet = model()
    cabinet.box(0x505f59, 0, .045, 0, 1.04, .09, .67)
    cabinet.box(0x523426,-1.08,1.59,1.975,.065,.525,.8)
    cabinet.box(0xf6ead1,-1.05,1.59,1.975,.025,.465,.74)
    cabinet.box(0x72837b,0,.465,-.34,1.12,.75,.06)
    for (const s of [-1,1]) cabinet.box(0x72837b,s*.542,.465,0,.036,.75,.66)
    cabinet.box(0x495753,0,.46,0,1.06,.025,.66)
    cabinet.box(0x899a90, 0, .86, 0, 1.12, .04, .74)
    const tray = model()
    for (const [part,y] of [[cabinet,.28],[tray,.65]] as const) {
        part.box(0x82948a,0,y,.325,1.055,.342,.03)
        part.box(0x495753,0,y+.06,.35,.23,.09,.02)
        part.box(0xf3e9ce,0,y+.06,.362,.2,.065,.006)
        part.box(0x414e4a,0,y-.05,.355,.29,.04,.03)
    }
    tray.box(0x495753,0,.49,0,1.03,.025,.62)
    for (const s of [-1,1]) tray.box(0x657773,s*.502,.59,0,.025,.2,.62)
    for (let i=0;i<7;i++) {
        const z = .26-i*.067, color = [0xdfb56e,0x83a89e,0xd68d68][i%3]
        tray.box(color,0,.65,z,.96,.28,.036)
        tray.box(0xfff2d1,0,.66,z-.023,.935,.28,.01)
        tray.box(color,(i%3-1)*.29,.8,z,.2,.047,.02)
    }
    const drawer = tray.finish()
    drawer.name = 'archive-drawer'
    const archive = cabinet.finish()
    archive.position.set(cabinetBounds.x,floor,cabinetBounds.z)
    archive.add(drawer)
    const shadows = floorShadows()
    shadows.position.y += height

    const leaf = model()
    leaf.box(0x284b44, .54, 1.05, .012, 1.08, 2.1, .06)
    for (const sign of [-1, 1]) {
        leaf.rod(0xcba566, [.96, 1, 0], [.96, 1, sign*.095], .035)
        leaf.rod(0xe3bf7f, [.82, 1, sign*.095], [.985, 1, sign*.095], .023)
    }
    door.position.set(-.54, height+.24, 3.5)
    door.add(leaf.finish())
    room.add(archive,shadows,panes,furniture,picture)
    return {room,door,drawer}
}
