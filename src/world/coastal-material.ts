import * as T from 'three'

const panel = new Set([0xb52e21,0x96281d,0x9f211e,0x9b2823,0xeab267,0x284b44])
const oak = new Set([0xba9065,0xc49a70,0xc0976b,0xc69566,0xdcae78,0xb68154,0x895632,0xb97644])
const roof = new Set([0x813422,0x343d46,0xc65332,0x41494b])
const stone = new Set([0xb29e88,0x69625b,0x675955,0x817971,0xe7c7a6])

export function coastMap(loader:T.TextureLoader) {
    const map = loader.load('./textures/coast.webp')
    map.wrapS = map.wrapT = T.RepeatWrapping
    return map
}

// One repeating linear map: red = boards, green = tiles, blue = granite.
export function weather<TMesh extends T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>>(
    mesh:TMesh, map:T.Texture, graniteVertices=0
) {
    const {position:p,normal:n,color} = mesh.geometry.attributes
    const uv = new T.BufferAttribute(new Float32Array(p.count*2),2)
    const weights = new T.BufferAttribute(new Uint8Array(p.count*3),3,true)
    const rgb = new T.Color()
    for (let i=0;i<p.count;i+=3) {
        const tint = i<graniteVertices ? 0 : rgb.fromBufferAttribute(color,i).getHex()
        const rock = i<graniteVertices || stone.has(tint)
        const floor = oak.has(tint), tile = roof.has(tint)
        if (!rock && !floor && !tile && !panel.has(tint)) continue
        const side = Math.abs(n.getX(i))>Math.abs(n.getZ(i))
        const flat = Math.abs(n.getY(i))>.7
        for (let j=i;j<i+3;j++) {
            const x=p.getX(j), y=p.getY(j), z=p.getZ(j)
            if (rock) {
                uv.setXY(j,(x+.46*y)/2.7,(z+.73*y)/2.7)
                weights.setZ(j,tint===0xe7c7a6 ? .45 : 1)
            } else if (tile) {
                uv.setXY(j,(side ? z : x)/1.76,(side ? x : z)/1.62)
                weights.setY(j,1)
            } else {
                uv.setXY(j,(!flat && side ? z : x)/(floor ? 1.76 : 1.44),(flat ? z : y)/3.4)
                weights.setX(j,tint===0xb97644 ? .45 : 1)
            }
        }
    }
    mesh.geometry.setAttribute('uv',uv)
    mesh.geometry.setAttribute('surfaceWeight',weights)
    mesh.material.map = map
    mesh.material.onBeforeCompile = shader=>{
        shader.vertexShader = 'attribute vec3 surfaceWeight; varying vec3 vSurface;\n'+shader.vertexShader
            .replace('#include <uv_vertex>','#include <uv_vertex>\nvSurface = surfaceWeight;')
        shader.fragmentShader = 'varying vec3 vSurface;\n'+shader.fragmentShader
            .replace('#include <map_fragment>', `
                vec4 grain = texture2D(map,vMapUv);
                diffuseColor.rgb *= 1. + grain.a * dot(grain.rgb - vec3(.89,.85,.88),vSurface);`)
    }
    return mesh
}
