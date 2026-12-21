import * as T from 'three'
import type { Target, WalkingArea } from '../world/walkable'
import type { Motion } from './motion'

type Mode = 'boat' | 'docking' | 'walking'
type Keys = Pick<Set<string>,'has'> & { stick?: {right:number, forward:number} }
const idle = new Set<string>()

export function landing(areas:WalkingArea[],boat:T.Group,motion:Motion,camera:T.PerspectiveCamera) {
    let area = areas[0]
    const from = new T.Vector3()
    const local = new T.Vector3()
    const normal = new T.Vector2()
    let stride = 0
    let footstep:ReturnType<WalkingArea['surface']> | undefined
    let soundCue:'hinge'|'shut'|'drawer'|undefined
    let slide = 0, opening = false
    let sitting = false
    let mode:Mode = 'boat'
    let elapsed = 0, startHeading = 0, rotation = 0
    let x = 0, z = 0, y = 0, eyeBase = 0, yaw = 0, pitch = 0
    const boatFov = camera.fov, boatNear = camera.near
    function setLens(fov:number) {
        camera.fov = fov
        camera.near = mode==='walking' ? Math.min(boatNear,.05) : boatNear
        camera.updateProjectionMatrix()
    }
    let focus:Target | undefined
    function inView() {
        let best:Target | undefined
        let score = -Infinity
        for (const target of area.targets) {
            if (target.level!==undefined && y!==target.level) continue
            const dx = target.x-x, dz = target.z+target.d-z
            const freestanding = target.id==='gold-02' || target.id==='gull-03' || target.id==='coffee-04' || target.id==='chair-05'
            if ((!freestanding && (target.id==='window' ? dz<=0 : dz>=0)) || Math.hypot(dx,dz)>2.5) continue
            const dy = target.y-eyeBase-1.7
            const ahead = -dx*Math.sin(yaw)-dz*Math.cos(yaw)
            const depth = ahead*Math.cos(pitch)+dy*Math.sin(pitch)
            const alignment = depth/Math.hypot(dx,dy,dz)
            if (alignment<.86) continue
            const halfHeight = depth*Math.tan(camera.fov*Math.PI/360)
            if (Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw))>halfHeight*camera.aspect) continue
            if (Math.abs(dy*Math.cos(pitch)-ahead*Math.sin(pitch))>halfHeight) continue
            // Retain the current target when two prompts are nearly tied.
            const rank = alignment+(focus===target ? .04 : 0)
            if (rank>score && !area.obscured(x,z,target)) {
                best = target
                score = rank
            }
        }
        focus = best
        return best?.id ?? ''
    }
    function prompt() {
        if (mode==='walking') {
            if (opening || slide>0) return 'sliding'
            if (sitting) return 'stand'
            const [px,pz] = area.dock.landing
            const dx = x-T.MathUtils.clamp(x,px,px+area.boardingSpan)
            if (Math.hypot(dx,z-pz)<1.6) return 'board'
            const obj = area.dock.object
            const item = inView()
            if (item==='gold-02') return item
            if (obj && Math.hypot(x-obj.at[0],z-obj.at[1])<=obj.range &&
                (obj.kind!=='robot' || !area.robotHidden(x,z))) return obj.kind
            if (item==='cabinet' && z < -1.72) return 'stepBackDrawer'
            if (item || (area.doorLevel!==undefined && y!==area.doorLevel)) return item
            return area.door?.prompt(x,z,yaw,pitch) || ''
        }
        if (mode==='docking') return 'busy'
        for (const candidate of areas) {
            const {berth,dock,angle} = candidate
            local.copy(boat.position).sub(berth)
            if (local.x**2+local.z**2>dock.radius**2) continue
            local.applyAxisAngle(T.Object3D.DEFAULT_UP,-angle)
            if (local.x*Math.sign(dock.berth[0]) < -2 || local.z < -3) continue
            area = candidate
            return Math.abs(motion.speed)*3600/1852 <= dock.maxKnots ? 'dock' : 'slow'
        }
        return ''
    }
    function interact() {
        const action = prompt()
        stride = 0
        if (action==='cabinet') {
            opening = true
            soundCue = 'drawer'
        } else if (action==='openDoor' || action==='closeDoor') {
            area.door!.toggle()
            soundCue = 'hinge'
        } else if (action==='bench' || action==='stand') {
            sitting = action==='bench'
            if (sitting) {
                yaw = Math.PI
                pitch = -.1
            }
        } else if (action==='board') {
            mode = 'boat'
            setLens(boatFov)
            motion.cameraAngle = motion.heading
        } else if (action==='dock') {
            mode = 'docking'
            from.copy(boat.position)
            elapsed = 0
            startHeading = motion.heading
            const delta = area.angle+Math.PI-startHeading
            rotation = Math.atan2(Math.sin(delta),Math.cos(delta))
            motion.speed = motion.steering = 0
        } else return false
        return true
    }
    function look(dx:number,dy:number) {
        if (mode!=='walking' || opening || slide>0) return
        yaw -= dx*.0023
        pitch = T.MathUtils.clamp(pitch-dy*.0023,-1.48,1.48)
    }
    function step(dx:number,dz:number) {
        const next = area.floor(x+dx,z+dz,normal,y)
        if (next===undefined || Math.abs(next-y)>.3) return false
        x += dx
        z += dz
        y = next
        return true
    }
    function move(dx:number,dz:number) {
        if (step(dx,dz)) return
        const inward = dx*normal.x+dz*normal.y
        if (inward<0) {
            // Keep only the component parallel to the obstacle.
            if (step(dx-normal.x*inward,dz-normal.y*inward)) return
        }
        if (dx) step(dx,0)
        if (dz) step(0,dz)
    }
    function footCamera() {
        camera.position.copy(area.toWorld(x,z,eyeBase+1.7))
        camera.rotation.set(pitch,area.angle+yaw,0,'YXZ')
    }
    function walk(dt:number,keys:Keys) {
        if (area.drawer && (opening || slide>0)) {
            if (!opening && slide===1 && dt>0) soundCue = 'drawer'
            slide = T.MathUtils.clamp(slide+(opening ? 1 : -1)*dt/.56,0,1)
            area.drawer.position.z = .46*T.MathUtils.smoothstep(slide,0,1)
            // Motion updates the boat camera even while the player is standing still on land.
            return footCamera()
        }
        const axis = (a:string,b:string)=>Number(keys.has(a))-Number(keys.has(b))
        yaw += axis('ArrowLeft','ArrowRight')*dt*2
        pitch = T.MathUtils.clamp(pitch+axis('ArrowUp','ArrowDown')*dt*1.6,-1.48,1.48)
        const obj = area.dock.object
        if (sitting && obj?.kind==='bench') {
            camera.position.copy(area.toWorld(...obj.at,obj.eye))
            camera.rotation.set(pitch,area.angle+yaw,0,'YXZ')
            return
        }
        const forward = axis('KeyW','KeyS') + (keys.stick?.forward ?? 0)
        const right = axis('KeyD','KeyA') + (keys.stick?.right ?? 0)
        if (dt && (forward || right)) {
            const oldX=x, oldZ=z
            const speed = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 3.8 : 1.6
            const count = Math.ceil(dt*speed/.075)
            const distance = dt*speed/(count*Math.max(1,Math.hypot(forward,right)))
            const c = Math.cos(yaw), s = Math.sin(yaw)
            for (let i=0;i<count;i++) {
                move((right*c-forward*s)*distance,-(forward*c+right*s)*distance)
            }
            // Count actual travel after collision resolution, not key presses or camera motion.
            const travelled = Math.hypot(x-oldX,z-oldZ)
            if (travelled>0) {
                stride += travelled/(speed>2 ? 1.08 : .78)
                if (stride>=1) {
                    stride--
                    footstep = area.surface(x,z)
                }
            }
        }
        eyeBase = T.MathUtils.damp(eyeBase,y,18,dt)
        footCamera()
    }
    function update(dt:number,time:number,keys:Keys,collides:Parameters<Motion['update']>[5]) {
        footstep = undefined
        if (mode==='docking') {
            const {angle,berth,dock,floor} = area
            elapsed += dt
            const t = T.MathUtils.smoothstep(elapsed,0,2.4)
            // Move sideways first so the stern clears the outer corner before turning.
            const approach = T.MathUtils.smoothstep(t,.18,.82)
            const offset = Math.sign(dock.berth[0])*Math.sin(t*Math.PI)*2.65
            boat.position.x = T.MathUtils.lerp(from.x,berth.x,approach)+Math.cos(angle)*offset
            boat.position.z = T.MathUtils.lerp(from.z,berth.z,approach)-Math.sin(angle)*offset
            motion.heading = startHeading+rotation*T.MathUtils.smoothstep(t,.22,.78)
            if (t===1) {
                mode = 'walking'
                x = dock.landing[0]
                z = dock.landing[1]
                eyeBase = y = floor(x,z)!
                yaw = area.viewYaw
                pitch = -.15
                setLens(65)
            }
        }
        motion.update(dt,time,mode==='boat' ? keys : idle,boat,camera,collides)
        if (mode==='walking') {
            if (area.door?.update(dt)==='shut') soundCue = 'shut'
            walk(dt,keys)
        } else {
            for (const place of areas) place.limitBoatCamera?.(boat.position,camera.position)
        }
    }
    function takeArchive() {
        if (!opening || slide<1) return
        opening = false
        return area.archive
    }
    function takeSound() {
        const cue = soundCue
        soundCue = undefined
        return cue
    }
    function ambience() {
        if (mode!=='walking' || !area.door || !area.inside(x,z)) return 1
        return .23+.36*area.door.openness
    }
    function near(dock:WalkingArea['dock'],u:number,v:number,radius:number) {
        return mode==='walking' && area.dock===dock && !sitting && Math.hypot(x-u,z-v)<=radius
    }
    return {near,takeSound,takeArchive,ambience,get footstep(){return footstep},get mode(){return mode},get dock(){return area.dock},prompt,interact,look,update}
}

export type Landing = ReturnType<typeof landing>
