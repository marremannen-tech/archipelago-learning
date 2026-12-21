import * as T from 'three'
import type { WalkingArea } from './walkable'

// Bake feathered edges once, rather than sampling noise in the ocean shader.
function mistTexture() {
    const width = 128, height = 64
    const pixels = new Uint8Array(width*height*4)
    for (let y=0;y<height;y++) for (let x=0;x<width;x++) {
        const u = (x+.5)/width*2-1, v = (y+.5)/height*2-1
        const ripple = .09*Math.sin(u*12)+.045*Math.sin(u*27+v*3)+.025*Math.cos(u*43)
        const edge = Math.hypot(u,v+ripple)
        const alpha = 1-T.MathUtils.smoothstep(edge,.54,1)
        const i = (y*width+x)*4
        pixels[i] = pixels[i+1] = pixels[i+2] = 255
        pixels[i+3] = Math.round(255*alpha)
    }
    const texture = new T.DataTexture(pixels,width,height)
    texture.magFilter = texture.minFilter = T.LinearFilter
    texture.needsUpdate = true
    return texture
}

export function sundsvikMist(scene:T.Scene,area:WalkingArea) {
    const map = mistTexture(), center = area.toWorld(0,52), villa = area.toWorld(0,0)
    const fog = scene.fog instanceof T.FogExp2 ? scene.fog : undefined
    const clear = fog?.density ?? 0
    const c = Math.cos(area.angle), s = Math.sin(area.angle)
    const banks = [-1,1,-1,1].map((side,i)=>{
        const mist = new T.Sprite(new T.SpriteMaterial({map,color:0xd6e8f0,depthWrite:false,fog:false}))
        mist.scale.set(23,4+i%2,1)
        mist.visible = false
        scene.add(mist)
        return {mist,origin:area.toWorld(side*5,40+i*8,1.25)}
    })
    return (position:T.Vector3,revealed:boolean,time:number)=>{
        const dx = position.x-center.x, dz = position.z-center.z
        const along = Math.abs(dx*s+dz*c), across = Math.abs(dx*c-dz*s)
        const strength = revealed ? (1-T.MathUtils.smoothstep(across,11,18))*(1-T.MathUtils.smoothstep(along,6,24)) : 0
        // Keep the distant lighthouse distinct from the upstairs window.
        const lookout = revealed ? (1-T.MathUtils.smoothstep(position.distanceTo(villa),8,14)) : 0
        if (fog) fog.density = clear*(1-.58*lookout)+.043*strength
        for (const {mist,origin} of banks) {
            mist.visible = strength>0
            if (!mist.visible) continue
            const drift = 2*Math.sin(time*.5+origin.z)
            mist.position.set(origin.x+c*drift,origin.y,origin.z-s*drift)
            mist.material.opacity = strength*.48
        }
    }
}
