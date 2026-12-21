import * as T from 'three'
import { waves } from './waves.ts'

// Keep the full wave field near the hull. Fade each wave before the stretched
// grid samples it less than twice per cycle along either horizontal axis.
export function oceanGrid(n:number) {
    const grid = new T.PlaneGeometry(2,2,n,n).rotateX(-Math.PI/2)
    grid.deleteAttribute('normal')
    grid.deleteAttribute('uv')
    const points = grid.attributes.position
    const weights = new T.Uint8BufferAttribute(new Uint8Array(points.count*3),3,true)
    const coordinate = Array.from({length:n+1},(_,i)=>{
        const u = 2*i/n-1
        return 28*u+550*u**7
    })
    const spacing = coordinate.map((p,i)=>Math.max(
        p-(coordinate[i-1] ?? p),(coordinate[i+1] ?? p)-p
    ))
    for (let i=0;i<points.count;i++) {
        const col = i%(n+1), row = Math.floor(i/(n+1))
        points.setXYZ(i,coordinate[col],0,coordinate[row])
        for (let k=0;k<waves.length;k++) {
            const wave = waves[k]
            const phase = Math.max(Math.abs(wave.x)*spacing[col],Math.abs(wave.y)*spacing[row])
            weights.setComponent(i,k,1-T.MathUtils.smoothstep(phase,1.35,Math.PI))
        }
    }
    grid.setAttribute('waveWeight',weights)
    return grid
}
