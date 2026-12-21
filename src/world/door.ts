import * as T from 'three'

export const furnitureBounds = [
    {x:1.38,z:-.65,w:.98,d:.45},
    {x:1.38,z:.22,w:.34,d:.36},
    {x:.14,z:-3.12,w:.75,d:.22},
    {x:-2.36,z:1.22,w:.42,d:.55},
    {x:2.36,z:2.58,w:.35,d:.35}
]
export const cabinetBounds = {x:-1.75,z:-2.9,w:.56,d:.37}

export const officeWalls = [
    {x:0,z:-3.43,w:3,d:.07},
    {x:-2.93,z:0,w:.07,d:3.5}, {x:2.93,z:0,w:.07,d:3.5},
    {x:-1.78,z:3.43,w:1.22,d:.07}, {x:1.78,z:3.43,w:1.22,d:.07},
    ...furnitureBounds
]

export function indoors(x:number,z:number) {
    return Math.abs(x)<3 && Math.abs(z)<3.5
}

export function hingedDoor(leaf:T.Group, duration=.8, halfDepth=.04) {
    const hinge = leaf.position.x, front = leaf.position.z, width = 1.08
    let progress = 0, target = 0
    // Reserve the whole swept quadrant while turning, including the player's radius.
    function inSwing(x:number,z:number,r:number) {
        const dx = x-hinge, dz = front-z
        return Math.hypot(Math.min(0,dx),Math.min(0,dz))<r && Math.hypot(dx,dz)<width+r
    }
    function blocked(x:number,z:number,r:number,normal?:T.Vector2) {
        if (progress!==target) return inSwing(x,z,r+halfDepth)
        const dx = progress ? x-hinge : x-T.MathUtils.clamp(x,hinge,hinge+width)
        const dz = progress ? z-T.MathUtils.clamp(z,front-width,front) : z-front
        if (dx*dx+dz*dz>=(r+halfDepth)**2) return false
        normal?.set(dx,dz).normalize()
        return true
    }
    function prompt(x:number,z:number,yaw:number,pitch:number) {
        const dz = front-z
        const dx = x-(hinge+width/2)
        if (Math.abs(dx)>1.25 || Math.hypot(dx,dz)>2.25 || Math.abs(pitch)>.85) return ''
        // The sight line from inside must pass through the inner edge of the jamb.
        if (dz>0 && .14*Math.abs(dx)>.56*dz) return ''
        const alignment = dx*Math.sin(yaw)-dz*Math.cos(yaw)
        if (alignment<.78*Math.hypot(dx,dz)) return ''
        if (progress!==target) return 'turning'
        if (inSwing(x,z,.3+halfDepth)) return 'stepBack'
        return target ? 'closeDoor' : 'openDoor'
    }
    function update(dt:number) {
        if (progress===target || !dt) return
        progress = T.MathUtils.clamp(progress+(target ? 1 : -1)*dt/duration,0,1)
        leaf.rotation.y = T.MathUtils.smoothstep(progress,0,1)*Math.PI/2
        if (progress===0) return 'shut'
    }
    return {blocked,prompt,update,get openness(){return progress},toggle(){target=1-target}}
}
