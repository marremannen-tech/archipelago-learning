import type { Island } from './island'

type Point = [number,number]

// Distance in the same local coordinates as the dock and the walking controller.
export function paths(config:Island) {
    const segments = (config.paths ?? []).flatMap(line=>line.slice(1).map(([x,z],i)=>{
        const [u,v] = line[i]
        const dx = x-u, dz = z-v
        return {u,v,dx,dz,length2:dx*dx+dz*dz}
    }))
    function distance(x:number,z:number) {
        let best = Infinity
        for (const {u,v,dx,dz,length2} of segments) {
            const a=x-u, b=z-v
            const t=length2 ? Math.min(1,Math.max(0,(a*dx+b*dz)/length2)) : 0
            best = Math.min(best,(a-t*dx)**2+(b-t*dz)**2)
        }
        return Math.sqrt(best)
    }
    const lawn = config.kind==='lakeside'
    const width = lawn ? .46 : config.kind==='andebol' ? .44 : .62
    return {distance,width,lawn}
}

// Stamp only the neighbourhood of each segment into the existing shadow map.
export function paintGround(pixels:Uint8Array,size:number,step:number,config:Island,turn:number) {
    const {width,lawn} = paths(config)
    const field = new Float32Array(size*size).fill(2)
    const c = Math.cos(turn), s = Math.sin(turn)
    const project = ([x,z]:Point):Point =>
        [(x*c+z*s)/step+size/2-.5,(z*c-x*s)/step+size/2-.5]
    const pad = (width+.43)/step
    for (const line of config.paths ?? []) {
        for (let i=1;i<line.length;i++) {
            const [u,v] = project(line[i-1]), [x,z] = project(line[i])
            const dx=x-u, dz=z-v, len=dx*dx+dz*dz
            if (!len) continue
            const left=Math.max(0,Math.floor(Math.min(u,x)-pad))
            const top=Math.max(0,Math.floor(Math.min(v,z)-pad))
            for (let b=top;b<=Math.max(v,z)+pad && b<size;b++) {
                for (let a=left;a<=Math.max(u,x)+pad && a<size;a++) {
                    const t=Math.max(0,Math.min(1,((a-u)*dx+(b-v)*dz)/len))
                    const k=b*size+a
                    field[k]=Math.min(field[k],Math.hypot(a-u-t*dx,b-v-t*dz)*step)
                }
            }
        }
    }
    let seed = config.seed
    for (let i=0;i<field.length;i++) {
        const x=(i%size)*step, z=Math.floor(i/size)*step
        const grit=(seed=seed*16807%2147483647)/2147483647-.5
        const patch=Math.sin(x*2.7+z)*Math.cos(z*3.1-x*.8)
        const grain=1+grit*.27+patch*.16
        const edge = field[i]+.23*grit+.11*patch
        const wear = Math.max(0,Math.min(1,(width+.13-edge)/.28))*(lawn ? .43 : 1)
        // Reserve headroom for golden dirt over the olive vertex colours.
        const shade=pixels[i*4]*grain/4
        pixels[i*4]=shade*(1+1.04*wear+.07*patch)
        pixels[i*4+1]=shade*(1+.12*wear)
        pixels[i*4+2]=shade*(1+1.19*wear-.08*patch)
    }
}
