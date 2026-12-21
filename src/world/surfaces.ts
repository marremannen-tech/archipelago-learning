import * as T from 'three'
import type { Island } from './island'
import { paintGround } from './paths'

function texture(data:Uint8Array, size:number) {
    const map = new T.DataTexture(data,size,size)
    map.generateMipmaps = true
    map.minFilter = T.LinearMipmapLinearFilter
    map.magFilter = T.LinearFilter
    map.needsUpdate = true
    return map
}

// Bake soft footprints into the ground itself. No decals, depth bias or shadow pass.
export function contacts(config:Island, turn:number) {
    const {radius,kind} = config
    const size = config.paths ? 512 : 128
    const pixels = new Uint8Array(size*size*4).fill(255)
    const step = radius*2.4/size
    function shade(x:number,z:number,w:number,d:number,falloff:number,strength:number,angle=0) {
        const extent = Math.hypot(w,d)+falloff
        const cx = x/step+size/2-.5, cz = z/step+size/2-.5
        const cos = Math.cos(angle), sin = Math.sin(angle)
        const left = Math.max(0,Math.floor(cx-extent/step))
        const top = Math.max(0,Math.floor(cz-extent/step))
        for (let j=top;j<size && j<=cz+extent/step;j++) {
            for (let i=left;i<size && i<=cx+extent/step;i++) {
                const dx = (i-cx)*step, dz = (j-cz)*step
                const u = Math.max(0,Math.abs(dx*cos-dz*sin)-w)
                const v = Math.max(0,Math.abs(dx*sin+dz*cos)-d)
                const fade = T.MathUtils.smoothstep(Math.sqrt(u*u+v*v),0,falloff)
                const k = (j*size+i)*4
                const tint = Math.min(pixels[k],255*(1-strength*(1-fade)))
                pixels[k] = pixels[k+1] = pixels[k+2] = tint
            }
        }
    }
    if (kind==='andebol') {
        shade(0,.35,5.1,3.35,1.65,.53)
        shade(-1.7,8,1.1,.22,.65,.52)
        shade(0,4.1,1.8,.9,.95,.58)
    }
    if (kind==='english-house') shade(-1.3*Math.sin(turn),-1.3*Math.cos(turn),7,5,1.8,.55,turn)
    if (kind==='light') shade(0,0,0,0,4,.85)
    if (kind==='village') {
        shade(0,0,3,3.5,1.5,.5)
        shade(-radius*.39,0,1.95,2.28,1.2,.5)
        if (config.robot && config.dock?.object?.kind==='robot') shade(...config.dock.object.at,.3,.2,.79,.64)
    }
    if (kind==='village' || kind==='english-house') {
        shade(7.5*Math.sin(turn),7.5*Math.cos(turn),.84,3.86,.56,.52,turn)
    }
    function apply(mesh:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>) {
        const p = mesh.geometry.attributes.position
        const uv = new T.BufferAttribute(new Float32Array(p.count*2),2)
        for (let i=0;i<p.count;i++) {
            uv.setXY(i,.5+p.getX(i)/(step*size),.5+p.getZ(i)/(step*size))
        }
        mesh.geometry.setAttribute('uv',uv)
        if (config.paths) {
            paintGround(pixels,size,step,config,turn)
            mesh.material.color.multiplyScalar(4)
        }
        mesh.material.map = texture(pixels,size)
        if (config.paths) mesh.material.map.anisotropy=4
    }
    return { shade,apply }
}

// Periodic pine grain. Derive tangent-space normals from the same height field.
export function timber() {
    const size = 256
    const heights = new Float32Array(size*size)
    const color = new Uint8Array(size*size*4).fill(255)
    const normals = color.slice()
    for (let i=0;i<heights.length;i++) {
        const x = (i%size)*2*Math.PI/size, y = Math.floor(i/size)*2*Math.PI/size
        const ring = y*18 + 1.7*Math.sin(x+2*y) + .6*Math.sin(3*x-y)
        const h = Math.sin(ring)+.45*Math.sin(3*ring)+.22*Math.sin(5*ring+2*x)
            +.14*Math.cos(6*ring-x)+.08*Math.sin(43*x+71*y)
        heights[i] = h
        const seam = Math.min(1,Math.abs(Math.sin(3*y))*5)
        const value = Math.min(255,232+11*h+7*Math.cos(4*y)+4*Math.sin(2*x+y)-31*(1-seam))
        color[i*4] = value
        color[i*4+1] = Math.min(255,value+3)
        color[i*4+2] = Math.min(255,value+7)
    }
    for (let i=0;i<heights.length;i++) {
        const right = i%size===size-1 ? i+1-size : i+1
        const down = (i+size)%heights.length
        normals[i*4] = 128+26*(heights[i]-heights[right])
        normals[i*4+1] = 128+26*(heights[i]-heights[down])
    }
    const map = texture(color,size), normalMap = texture(normals,size)
    map.colorSpace = T.SRGBColorSpace
    for (const layer of [map,normalMap]) {
        layer.wrapS = layer.wrapT = T.RepeatWrapping
        layer.anisotropy = 4
    }
    const material = new T.MeshStandardMaterial({
        map,normalMap,vertexColors:true,roughness:.8,side:T.DoubleSide
    })
    return (mesh:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>)=>{
        const { position:p,normal:n } = mesh.geometry.attributes
        const uv = new T.BufferAttribute(new Float32Array(p.count*2),2)
        for (let i=0;i<p.count;i++) {
            const u = Math.abs(n.getX(i))>.7 ? p.getZ(i) : p.getX(i)
            const v = Math.abs(n.getY(i))>.7 ? p.getZ(i) : p.getY(i)
            uv.setXY(i,u/2.25,v/.78)
        }
        mesh.geometry.setAttribute('uv',uv)
        mesh.material.dispose()
        mesh.material = material
        return mesh
    }
}
