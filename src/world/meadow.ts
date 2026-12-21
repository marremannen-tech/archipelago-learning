import * as T from 'three'
import type { Island } from './island'
import type { WalkingArea } from './walkable'
import { paths } from './paths'

// Shrink each tuft towards its own root before it leaves the near field.
export function meadowMaterial() {
    const material = new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
    material.onBeforeCompile = shader=>{
        shader.vertexShader = 'attribute vec3 root;\n'+shader.vertexShader.replace(
            '#include <begin_vertex>',`
            float rangeToRoot = length((modelViewMatrix * vec4(root,1.)).xyz);
            vec3 transformed = mix(position,root,smoothstep(14.,25.,rangeToRoot));
            `)
    }
    return material
}

export function meadow(config:Island,area:WalkingArea,material:T.Material) {
    const {distance,width,lawn} = paths(config)
    const points:number[]=[], colors:number[]=[], roots:number[]=[]
    let seed = config.seed+1469
    const random = ()=>(seed=seed*16807%2147483647)/2147483647
    const rgb = new T.Color()
    let x=0,y=0,z=0
    function vertex(u:number,h:number,v:number,color:number,light=1) {
        points.push(x+u,y+h,z+v)
        roots.push(x,y,z)
        rgb.setHex(color)
        colors.push(rgb.r*light,rgb.g*light,rgb.b*light)
    }
    function tuft(h:number,n:number,green:number) {
        for (let i=0;i<n;i++) {
            const a = i*2.4+random()*.8, c=Math.cos(a), s=Math.sin(a)
            const w=h*(.055+.06*random()), r=h*random()*.43
            const lean=r+h*(.12+random()*.51)
            vertex(r*c-w*s,-.033,r*s+w*c,green,.45)
            vertex(r*c+w*s,-.033,r*s-w*c,green,.62)
            vertex(lean*c,h*(.45+.56*random()),lean*s,green,1+random()*.6)
        }
    }
    function flower(h:number,petal:number) {
        const u=.05*Math.sin(x*5), v=.04*Math.cos(z*6)
        for (const [a,b] of [[.009,0],[0,.009]]) {
            vertex(-a,-.02,-b,0x395523)
            vertex(a,-.02,b,0x446131)
            vertex(u+a,h,v+b,0x668634)
            vertex(-a,-.02,-b,0x395523)
            vertex(u-a,h,v-b,0x628538)
            vertex(u+a,h,v+b,0x668634)
        }
        const r=.041+.027*random()
        for (let i=0;i<6;i++) {
            const a=i*Math.PI/3
            vertex(u,h,v,0xf6ad12)
            for (const t of [a-.42,a+.42]) {
                vertex(u+r*Math.sin(t),h+.018+r*.46*Math.cos(t),v+r*Math.cos(t),petal)
            }
        }
    }
    function rosette(size:number) {
        for (let j=0;j<7;j++) {
            const a=j*2.4, c=Math.cos(a), s=Math.sin(a)
            const r=size*(.35+.63*random()), h=size*(.6+random()*.46)
            const color=j%2 ? 0x5e8a34 : 0x426b34
            for (const side of [-.22,.22]) {
                vertex(0,-.04,0,color,.45)
                vertex(r*c*.47-s*side*r,h*.71,r*s*.47+c*side*r,color,.81)
                vertex(r*c,h,r*s,color,1.4)
            }
        }
    }
    function stone(r:number) {
        const grey = random()<.5 ? 0x918479 : 0xb4a690
        for (let i=0;i<5;i++) {
            vertex(.13*r,r*.43,0,grey,1.12)
            for (let j=i;j<=i+1;j++) {
                const a=j*2*Math.PI/5
                vertex(r*Math.cos(a),-.021,r*.73*Math.sin(a),grey,.7+.18*Math.cos(a))
            }
        }
    }

    // Reject built surfaces, the waterline and all the existing collision shapes.
    function plant(u:number,v:number) {
        const base=area.soil(u,v)
        if (base===undefined || base<.69) return false
        x=u
        z=v
        y=base
        return true
    }
    const r = config.radius
    const limits:number[]=[]
    for (let layer=0;layer<3;layer++) {
        const count = Math.round(r*39)
        for (let i=0;i<count;i++) {
            const u=(random()*2-1)*r, v=(random()*2-1)*r
            if (!plant(u,v)) continue
            const d=distance(u,v)-width
            if (d<.07) {
                if (d>-.19 && !lawn) stone(.045+.05*random())
                continue
            }
            const mown=lawn && v>0 && Math.abs(u)<7
            const patch=Math.sin(u*1.6+v*.63)+Math.cos(v*1.4-u*.25)
            const green=patch<-.35 ? 0x79983f : patch>.85 ? 0x4c792e : 0x98ac48
            const h=(mown ? .065 : .125)+random()*(mown ? .04 : .17)
            tuft(h,5,green)
            if (random()<.11 && !mown) stone(.09+.11*random())
            if (patch>1 && !mown && d>.36) rosette(.24+random()*.24)
            if (random()<(mown ? .05 : .135)) {
                const color=random()<.54 ? 0xfffdf1 : random()<.5 ? 0xffcf38 : 0x999afa
                for (let j=0;j<5;j++) {
                    const a=u+random()*.66-.33, b=v+random()*.66-.33
                    if (distance(a,b)>width+.07 && plant(a,b)) {
                        tuft(h*.62,3,0x628636)
                        flower(h*(1.04+random()*.62),color)
                    }
                }
            }
        }
        // Denser, alternating clumps with small stones along the path margins.
        for (const line of config.paths ?? []) {
            for (let i=1;i<line.length;i++) {
                const [u,v]=line[i-1]
                const dx=line[i][0]-u, dz=line[i][1]-v
                const length=Math.hypot(dx,dz)
                for (let k=random()*.48;k<length;k+=.27+.43*random()) {
                    const side=random()<.5 ? -1 : 1
                    const offset=side*(width+.08+random()*.58)
                    const a=u+(k*dx-offset*dz)/length, b=v+(k*dz+offset*dx)/length
                    if (distance(a,b)<width+.06 || !plant(a,b)) continue
                    if (lawn && b>0) {
                        tuft(.09,4,0x8caa4a)
                    } else {
                        if (random()<.39) stone(.05+random()*.088)
                        else tuft(.14+random()*.14,6,0x7d983d)
                        if (random()<.18) {
                            flower(.28+random()*.12,random()<.5 ? 0xfffcf2 : 0xffcd39)
                        }
                    }
                }
            }
        }
        limits.push(points.length/3)
    }
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
    geometry.setAttribute('root',new T.Float32BufferAttribute(roots,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    const mesh=new T.Mesh(geometry,material)
    mesh.name='Undervegetation'
    mesh.rotation.y=area.angle-T.MathUtils.degToRad(config.angle)
    function update(camera:T.Vector3,centre:T.Vector3,level:number) {
        mesh.visible=camera.distanceToSquared(centre)<(r+25)**2
        geometry.setDrawRange(0,limits[2-level])
    }
    return {mesh,update}
}
