import * as T from 'three'
import { model } from '../engine/model'
import life from './life.json' with { type: 'json' }

function body() {
    const b = model()
    b.add(new T.IcosahedronGeometry(1).scale(.093,.094,.27),0xfffdf5)
    b.add(new T.IcosahedronGeometry(.081),0xffffff,0,.052,.23)
    b.add(new T.ConeGeometry(.032,.13,4).rotateX(Math.PI/2),0xffb52c,0,.046,.33)
    b.box(0xe9eff5,0,.015,-.26,.19,.021,.19)
    return b.finish()
}

function wing(side:number) {
    const b = model()
    // Chord sections from shoulder through elbow to the swept black tip.
    const sections = [[.045,.02,-.13,.09],[.32,.14,-.095,.13],
        [.55,.10,-.14,.033],[.79,.035,-.23,-.196]]
    for (let i=1;i<sections.length;i++) {
        const [x,y,a,c] = sections[i-1], [u,v,d,e] = sections[i]
        const g = new T.BufferGeometry()
        g.setAttribute('position',new T.Float32BufferAttribute([
            side*x,y,a, side*x,y,c, side*u,v,e, side*x,y,a, side*u,v,e, side*u,v,d
        ],3))
        b.add(g,[0,0xfafcff,0xc6d4df,0x293345][i])
    }
    return b.finish()
}

export function gullModel() {
    const bird = body(), left = wing(-1), right = wing(1)
    bird.add(left,right)
    return {bird,left,right}
}

export function gulls(scene:T.Scene) {
    const parts = [body(),wing(-1),wing(1)].map(source=>{
        const mesh = new T.InstancedMesh(source.geometry,source.material,life.gulls.length)
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
        mesh.frustumCulled = false
        scene.add(mesh)
        return mesh
    })
    const pose = new T.Object3D(), flap = new T.Matrix4()
    return (time:number,level:number,listener?:T.Vector3)=>{
        let nearest = Infinity
        const count = life.gulls.length-2*level
        for (let i=0;i<count;i++) {
            const [x,z,height,rx,rz,rate,start] = life.gulls[i]
            const a = start+time*rate
            const phase = i*2.39+time*(.82+i*.027)
            const effort = T.MathUtils.smoothstep(Math.sin(phase),-.12,.62)
            const beat = effort*Math.sin(time*(17+i*.43)+i)
            const dx = -rx*rate*Math.sin(a), dz = rz*rate*Math.cos(a)
            pose.position.set(x+rx*Math.cos(a),height+1.25*Math.sin(phase)-beat*.035,z+rz*Math.sin(a))
            if (listener) nearest = Math.min(nearest,pose.position.distanceToSquared(listener))
            pose.rotation.set(-.14*Math.cos(phase),Math.atan2(dx,dz),rate*1.65,'YXZ')
            pose.updateMatrix()
            parts[0].setMatrixAt(i,pose.matrix)
            for(let j=1;j<=2;j++) {
                flap.makeRotationZ((j===1 ? -1 : 1)*(.09+beat*.66))
                parts[j].setMatrixAt(i,flap.premultiply(pose.matrix))
            }
        }
        for(const mesh of parts) {
            mesh.count = count
            mesh.instanceMatrix.needsUpdate = true
        }
        return Math.sqrt(nearest)
    }
}
