import test from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { Group,Matrix4,Vector3 } from 'three'

test('Föraren följer båten, ser bakåt vid backning och fryser vid paus',async t=>{
    const hooks = registerHooks({
        resolve(specifier,context,next) {
            if (specifier.startsWith('.') && !specifier.endsWith('.ts')) specifier += '.ts'
            return next(specifier,context)
        }
    })
    t.after(()=>hooks.deregister())
    const {driver} = await import('../src/player/driver.ts')
    const boat = new Group()
    const drive = driver(boat)
    const head = boat.getObjectByName('dog-head')
    const ears = head.getObjectByName('ears')
    const tip = ()=>{
        const matrix = new Matrix4()
        ears.getMatrixAt(0,matrix)
        return new Vector3(0,-.28,0).applyMatrix4(matrix)
    }
    const still = tip()
    const motion = {speed:5,steering:0,heading:.8,cameraAngle:.8}
    boat.rotation.y = motion.heading
    const stern = new Vector3(Math.sin(motion.heading),0,Math.cos(motion.heading))
    function gaze() {
        return head.getWorldDirection(new Vector3()).dot(stern)
    }
    drive(1/60,motion)
    assert.ok(gaze()<-.99)
    for(let i=0;i<60;i++) drive(1/60,motion)
    const moving = tip()
    assert.ok(moving.z<still.z-.05)
    drive(.05,motion)
    assert.ok(tip().distanceTo(moving)>.001)
    const paused = tip()
    drive(0,motion)
    assert.deepEqual(tip(),paused)
    motion.speed = -3
    drive(1/60,motion)
    assert.ok(gaze()<-.98)
    for(let i=0;i<60;i++) drive(1/60,motion)
    assert.ok(gaze()>.95)
    const back = gaze()
    motion.speed = 0
    drive(0,motion)
    assert.equal(gaze(),back)
    for(let i=0;i<60;i++) drive(1/60,motion)
    assert.ok(gaze()<-.99)
    assert.ok(tip().distanceTo(still)<.002)
    boat.rotation.set(.15,.64,.2,'YXZ')
    const bow = new Vector3(0,0,-1).applyQuaternion(boat.quaternion)
    assert.ok(head.getWorldDirection(new Vector3()).dot(bow)>.99)
})
