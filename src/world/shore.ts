import * as T from 'three'
import { model } from '../engine/model'
import type { Island } from './island'

// Tint existing vertices, preserving the original coastline and collision data.
export function wetStone(geometry:T.BufferGeometry, count:number) {
    const {position,color} = geometry.attributes
    for(let i=0;i<count;i++) {
        const tint = .47+.53*T.MathUtils.smoothstep(position.getY(i),-.18,.79)
        const lichen = T.MathUtils.smoothstep(position.getY(i),.45,1.6)*
            Math.max(0,Math.sin(position.getX(i)*1.4+position.getZ(i)))
        color.setXYZ(i,color.getX(i)*tint*(1-.19*lichen),color.getY(i)*tint,
            color.getZ(i)*tint*(1-.37*lichen))
    }
}

export function shore(ground:T.BufferGeometry,config:Island) {
    const {height,angle,frontAngle,kind} = config
    const turn = T.MathUtils.degToRad((frontAngle ?? angle)-angle)
    let seed = config.seed+7919
    const random = ()=>(seed=seed*16807%2147483647)/2147483647
    const b = model()
    const {position:p,color} = ground.attributes
    const top = new T.Color(0x889e4c), moss = new T.Color(0x687d40)
    const rock = new T.Color(0xb4a293), wet = new T.Color(0x464e54)
    const tint = new T.Color()
    for(let i=0;i<p.count;i++) {
        const y = p.getY(i), x = p.getX(i), z = p.getZ(i)
        const patch = .5+.26*Math.sin(x*1.1+z*.72)+.23*Math.cos(z*.93-x*.57)
        tint.copy(wet).lerp(rock,T.MathUtils.smoothstep(y,-.35,.86))
        tint.lerp(moss,T.MathUtils.smoothstep(y/height,.28,.87)*(.59+.41*patch))
        tint.lerp(top,T.MathUtils.smoothstep(y/height,.77,1)*(.58+.42*patch))
        if (kind==='lakeside' && z>0 && y>.6 && Math.abs(x)<10) tint.copy(moss).lerp(top,patch)
        color.setXYZ(i,tint.r,tint.g,tint.b)
    }
    // Sample the actual triangles so the foot of each tuft sits on the slope.
    const a = new T.Vector3(), edge = new T.Vector3(), point = new T.Vector3()
    const blades:number[] = []
    for(let i=0;i<p.count;i+=3) {
        a.fromBufferAttribute(p,i)
        if (a.y>=height-.01 && p.getY(i+1)>=height-.01) continue
        const u = random(), v = random()*(1-u)
        point.copy(a).multiplyScalar(1-u-v)
        point.addScaledVector(edge.fromBufferAttribute(p,i+1),u)
        point.addScaledVector(edge.fromBufferAttribute(p,i+2),v)
        const {x,y,z} = point
        const across = x*Math.cos(turn)-z*Math.sin(turn)
        if (kind==='lakeside' && z>0 && Math.abs(x)<7) continue
        if (kind!=='light' && kind!=='forest' && x*Math.sin(turn)+z*Math.cos(turn)>0 &&
            Math.abs(across)<(kind==='andebol' ? 3.2 : 1.65)) continue
        if (y<.03 || random()<.26) continue
        if (y<height*.39) {
            const r = .31+random()*.66
            b.add(new T.IcosahedronGeometry(1).scale(r,r*.54,r*.75).rotateY(x),
                y<.42 ? 0x68605b : 0x978c83,x,y-.11,z)
            if (y>.55 || random()<.45) continue
        } else if (random()<.32) {
            const r = .42+random()*.64
            b.add(new T.IcosahedronGeometry(1).scale(r,r*.7,r*.83).rotateY(z),
                random()<.5 ? 0x506331 : 0x69793e,x,y-.07,z)
            b.add(new T.IcosahedronGeometry(1).scale(.61*r,.54*r,.62*r),
                0x82904b,x+.46*r,y+.13*r,z+.22*r)
        }
        const h = y<.55 ? .92 : .32+random()*.37
        for(let j=0;j<7;j++) {
            const dx = (random()-.5)*.51, dz = (random()-.5)*.51
            const w = .045*Math.cos(j), d = .045*Math.sin(j)
            blades.push(x+dx-w,y-.17,z+dz-d, x+dx+w,y-.17,z+dz+d,
                x+1.47*dx+.055,y+h*(.48+random()*.52),z+1.47*dz)
        }
    }
    const grass = new T.BufferGeometry()
    grass.setAttribute('position',new T.Float32BufferAttribute(blades,3))
    b.add(grass,0xa5a653)
    return b.finish()
}
