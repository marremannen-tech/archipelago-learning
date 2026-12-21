import * as T from 'three'
import { heightAt } from '../world/waves'

const cruiseSpeed = 13
const escapeAngles = [0,Math.PI/6,-Math.PI/6,Math.PI/3,-Math.PI/3]
export const maxSpeed = 18

export class Motion {
    speed = 0
    heading = 0
    steering = 0
    cameraAngle = 0
    pitch = 0
    roll = 0

    update(dt: number, time: number, keys: Pick<Set<string>,'has'>, boat: T.Group, camera: T.PerspectiveCamera,
        collides: (position:T.Vector3, heading:number) => boolean) {
        const down = (key:string, arrow:string) => Number(keys.has(key) || keys.has(arrow))
        const throttle = down('KeyW','ArrowUp') - down('KeyS','ArrowDown')
        const turn = down('KeyA','ArrowLeft') - down('KeyD','ArrowRight')
        const braking = keys.has('Space')
        const boost = keys.has('ShiftLeft') || keys.has('ShiftRight')
        const forwardSpeed = boost ? maxSpeed : cruiseSpeed
        const target = braking ? 0 : throttle * (throttle > 0 ? forwardSpeed : 4)
        const rate = braking ? 3 : !throttle ? .46 : this.speed * throttle < 0 ? 1.65 : .64
        this.speed = T.MathUtils.damp(this.speed,target,rate,dt)
        if (!target && Math.abs(this.speed)<.025) this.speed = 0
        this.steering = T.MathUtils.damp(this.steering,turn,4,dt)
        const yaw = this.steering * Math.tanh(this.speed/4) * .79
        const oldX = boat.position.x, oldZ = boat.position.z, oldHeading = this.heading
        this.heading += yaw * dt
        const travel = this.speed*dt
        boat.position.x -= Math.sin(this.heading)*travel
        boat.position.z -= Math.cos(this.heading)*travel
        if (travel && collides(boat.position,this.heading)) {
            this.heading = oldHeading
            boat.position.x = oldX
            boat.position.z = oldZ
            this.speed = 0
            this.steering = 0
            // A turn can pin the stern even when the hull can back out straight.
            if (throttle && !braking && Math.sign(travel)===throttle) {
                const step = throttle*Math.min(Math.abs(travel),2*dt)
                for (const offset of escapeAngles) {
                    boat.position.x = oldX-Math.sin(oldHeading+offset)*step
                    boat.position.z = oldZ-Math.cos(oldHeading+offset)*step
                    if (!collides(boat.position,oldHeading)) {
                        this.speed = step/dt
                        break
                    }
                    boat.position.x = oldX
                    boat.position.z = oldZ
                }
            }
        }
        const x = Math.sin(this.heading), z = Math.cos(this.heading)
        const px = boat.position.x, pz = boat.position.z
        const bow = heightAt(px - 2*x, pz - 2*z, time)
        const stern = heightAt(px + 2*x, pz + 2*z, time)
        const port = heightAt(px - z, pz + x, time)
        const starboard = heightAt(px + z, pz - x, time)
        const waterline = (bow + stern + port + starboard) / 4
        boat.position.y = T.MathUtils.damp(boat.position.y, waterline, 7, dt)
        this.pitch = T.MathUtils.damp(this.pitch, (bow - stern)*.23 + this.speed*.004, 5, dt)
        // Bank into the turn according to lateral acceleration, even while coasting.
        const fast = T.MathUtils.smoothstep(this.speed, cruiseSpeed, maxSpeed)
        const bank = Math.atan(yaw * this.speed * (.013 + .007 * fast))
        this.roll = T.MathUtils.damp(this.roll, (starboard - port)*.28 + bank, 5, dt)
        boat.rotation.set(this.pitch, this.heading, this.roll, 'YXZ')

        this.cameraAngle = T.MathUtils.damp(this.cameraAngle,this.heading,4.6,dt)
        const distance = 10.6 + Math.abs(this.speed)*.085 + Math.max(0,1-camera.aspect)*6
        camera.position.set(boat.position.x+distance*Math.sin(this.cameraAngle),
            distance*.396,boat.position.z+distance*Math.cos(this.cameraAngle))
        camera.rotation.set(-.204,this.cameraAngle,0,'YXZ')
    }
}
