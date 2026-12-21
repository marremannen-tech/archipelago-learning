import type { Station } from '../education/buoy'
import { limit, type CollisionMap } from './collision'

export interface Point { x: number, z: number }

const step = 3
const center = Math.ceil(limit / step)
const size = center * 2 + 1
const xAt = (i: number) => (i % size - center) * step

// Flood outwards from the approach zone once per destination. Every reachable
// cell then points one step closer to the buoy, even if the boat turns around.
export function routePlanner(map: CollisionMap) {
    const top = center+Math.ceil(map.north/step)
    const height = top+center+1
    const zAt = (i:number)=>(Math.floor(i/size)-top)*step
    const water = new Uint8Array(size*height)
    const next = new Int32Array(water.length)
    const queue = new Int32Array(water.length)
    const offsets = [-1, 1, -size, size]
    // Cache one clearance test per metre. The margin includes rounding to
    // the nearest metre and the space between consecutive samples.
    const side = limit*2+1
    const clearance = new Int8Array(side*(side+map.north))
    function openWater(x:number,z:number) {
        const col = Math.round(x)+limit, row = Math.round(z)+limit+map.north
        if (col<0 || row<0 || col>=side || row>=side+map.north) return false
        const key = row*side+col
        if (!clearance[key]) clearance[key] = map.blocked(col-limit,row-limit-map.north,5) ? -1 : 1
        return clearance[key] > 0
    }
    for (let i=0; i<water.length; i++) {
        water[i] = Number(openWater(xAt(i),zAt(i)))
    }

    function target(station: Pick<Station,'position'>, radius=9) {
        next.fill(-1)
        let end = 0
        const [x,z] = station.position
        for (let i=0; i<water.length; i++) {
            if (water[i] && (xAt(i)-x)**2 + (zAt(i)-z)**2 <= radius**2) {
                next[i] = i
                queue[end++] = i
            }
        }
        for (let head=0; head<end; head++) {
            const i = queue[head]
            for (const delta of offsets) {
                const j = i + delta
                if (!water[j] || next[j] !== -1) continue
                next[j] = i
                queue[end++] = j
            }
        }
    }

    function clear(from: Point, i: number, leavingShore = false) {
        const dx = xAt(i)-from.x, dz = zAt(i)-from.z
        const samples = Math.ceil(Math.hypot(dx,dz))
        for (let k=1; k<=samples; k++) {
            const x = from.x+dx*k/samples, z = from.z+dz*k/samples
            if (leavingShore ? map.blocked(x,z,1) : !openWater(x,z)) return false
        }
        return true
    }

    function path(from: Point): Point[] {
        const col = Math.round(from.x/step) + center
        const row = Math.round(from.z/step) + top
        let nearest = -1, best = Infinity
        // At a dock the hull can be closer to land than the planning margin.
        for (let j=Math.max(row-4,0); j<=Math.min(row+4,height-1); j++) {
            for (let k=Math.max(col-4,0); k<=Math.min(col+4,size-1); k++) {
                const i = j*size+k
                const d = (xAt(i)-from.x)**2 + (zAt(i)-from.z)**2
                if (next[i] !== -1 && d < best && clear(from,i,true)) {
                    nearest = i
                    best = d
                }
            }
        }
        if (nearest === -1) return []
        const points = [from]
        let anchor = from
        let i = nearest
        // Replace the grid staircase with straight legs across open water.
        while (next[i] !== i) {
            const candidate = next[i]
            if ((anchor.x !== xAt(i) || anchor.z !== zAt(i)) && !clear(anchor,candidate)) {
                anchor = {x:xAt(i),z:zAt(i)}
                points.push(anchor)
            }
            i = candidate
        }
        points.push({x:xAt(i),z:zAt(i)})
        return points
    }
    return { target, path }
}
