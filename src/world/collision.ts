import type { Object3D, Vector3 } from 'three'
import { Mesh } from 'three'
import type { Station } from '../education/buoy'

// Project low surfaces once. Each cell represents 40 cm of water or land.
const scale = 2.5
export const limit = 261
export function collisionMap(terrain:Object3D, stations:Station[], north=0, projection?:Uint8Array) {
    const half = Math.ceil(limit * scale)
    const width = half * 2
    const extra = Math.ceil(north*scale)
    const height = width+extra
    const offset = (i:number) => (i + .5 - half) / scale
    const cell = (x:number) => Math.floor(x * scale) + half
    const row = (z:number) => cell(z)+extra
    const grid = new Uint8Array(width*height)
    // The grid boundary is a safety margin beyond the visible outer skerries.
    function outside(x:number,z:number,radius:number) {
        const dz = z>0 ? z : Math.min(0,z+north)
        return x*x+dz*dz > (limit-radius)**2
    }
    function addTerrain(terrain:Object3D) {
        terrain.updateMatrixWorld(true)
        terrain.traverse(object => {
            if (!(object instanceof Mesh)) return
            const mesh = object.geometry.index ? object.geometry.toNonIndexed() : object.geometry.clone()
            mesh.applyMatrix4(object.matrixWorld)
            const shoreline = object.userData.waterline === true
            const p = mesh.attributes.position
            for (let i=0; i<p.count; i+=3) {
                const ay = p.getY(i), by = p.getY(i+1), cy = p.getY(i+2)
                if (shoreline ? Math.max(ay,by,cy)<0 : Math.min(ay,by,cy)>1.45) continue
                const ax = p.getX(i), az = p.getZ(i)
                const bx = p.getX(i+1), bz = p.getZ(i+1)
                const cx = p.getX(i+2), cz = p.getZ(i+2)
                const area = (bx-ax)*(cz-az) - (bz-az)*(cx-ax)
                if (Math.abs(area) < 1e-7) continue
                const left = Math.max(0,cell(Math.min(ax,bx,cx)))
                const right = Math.min(width-1,cell(Math.max(ax,bx,cx)))
                const top = Math.max(0,row(Math.min(az,bz,cz)))
                const bottom = Math.min(height-1,row(Math.max(az,bz,cz)))
                for (let j=top; j<=bottom; j++) {
                    const dz = offset(j-extra)-az
                    for (let k=left; k<=right; k++) {
                        const dx = offset(k)-ax
                        const u = (dx*(cz-az)-dz*(cx-ax))/area
                        const v = (dz*(bx-ax)-dx*(bz-az))/area
                        if (u<0 || v<0 || u+v>1) continue
                        // Submerged flanks of wide outer cliffs can extend metres beyond the visible coast.
                        if (shoreline && ay+u*(by-ay)+v*(cy-ay)<0) continue
                        grid[j*width+k] = 1
                    }
                }
            }
            mesh.dispose()
        })
    }
    if (projection) grid.set(projection.subarray(projection.length-grid.length))
    addTerrain(terrain)

    // Clip a copy for the closed world without losing the full-detail projection in the north.
    function closedMap(ridge:Object3D,reach:number):CollisionMap {
        return collisionMap(ridge,stations,reach,grid)
    }

    function blocked(x:number, z:number, radius:number) {
        for (const {position} of stations) {
            if ((x-position[0])**2 + (z-position[1])**2 < (radius+.67)**2) return true
        }
        return land(x,z,radius)
    }

    function land(x:number, z:number, radius:number) {
        if (outside(x,z,radius)) return true
        for (let j=row(z-radius); j<=row(z+radius); j++) {
            for (let k=cell(x-radius); k<=cell(x+radius); k++) {
                if (grid[j*width+k] && (offset(k)-x)**2+(offset(j-extra)-z)**2 <= radius**2) return true
            }
        }
        return false
    }

    // Overlapping circles cover the bow, cockpit and outboard.
    function collides(p: Vector3, heading:number) {
        const x = Math.sin(heading), z = Math.cos(heading)
        return blocked(p.x-2.27*x,p.z-2.27*z,1.03)
            || blocked(p.x-x,p.z-z,1.28)
            || blocked(p.x+.7*x,p.z+.7*z,1.36)
            || blocked(p.x+2.17*x,p.z+2.17*z,1.35)
    }
    return Object.assign(collides, { blocked, land, addTerrain, closedMap, north, outside })
}

export type CollisionMap = ReturnType<typeof collisionMap>
