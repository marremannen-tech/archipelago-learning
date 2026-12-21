import type { BufferGeometry } from 'three'

const slopeLimit = Math.tan(35*Math.PI/180)**2
const epsilon = 1e-6

interface Face {
    x:number, y:number, z:number
    dx:number, dz:number
    ux:number, uz:number, vx:number, vz:number
    left:number, right:number, back:number, front:number
}

// Project the island's static, non-indexed triangles onto local XZ once.
// A small tolerance keeps shared edges walkable despite floating point rounding.
export function groundHeight(geometry:BufferGeometry) {
    const p = geometry.attributes.position
    const faces:Face[] = []
    for (let i=0;i<p.count;i+=3) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
        const ax = p.getX(i+1)-x, az = p.getZ(i+1)-z, ay = p.getY(i+1)-y
        const bx = p.getX(i+2)-x, bz = p.getZ(i+2)-z, by = p.getY(i+2)-y
        const det = ax*bz-az*bx
        if (Math.abs(det)<epsilon) continue
        const dx = (ay*bz-az*by)/det, dz = (ax*by-ay*bx)/det
        if (dx*dx+dz*dz>slopeLimit) continue
        faces.push({
            x,y,z,dx,dz, ux:bz/det,uz:-bx/det,vx:-az/det,vz:ax/det,
            left:x+Math.min(0,ax,bx)-epsilon,right:x+Math.max(0,ax,bx)+epsilon,
            back:z+Math.min(0,az,bz)-epsilon,front:z+Math.max(0,az,bz)+epsilon
        })
    }
    return (x:number,z:number)=>{
        for (const f of faces) {
            if (x<f.left || x>f.right || z<f.back || z>f.front) continue
            const a = x-f.x, b = z-f.z
            const u = a*f.ux+b*f.uz, v = a*f.vx+b*f.vz
            if (u>=-epsilon && v>=-epsilon && u+v<=1+epsilon) return f.y+a*f.dx+b*f.dz
        }
    }
}
