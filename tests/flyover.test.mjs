import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { flyover } from '../src/engine/flyover.ts'
import album from '../src/ui/album.json' with {type:'json'}
import world from '../public/worlds/archipelago.json' with {type:'json'}

test('Kamerafärden börjar i sista fotot och slutar i spelvyn även efter storleksbyte',()=>{
    const [x,z] = world.start
    const [aimX,aimZ] = world.startAim
    const angle = Math.atan2(x-aimX,z-aimZ)
    const boat = new Vector3(x,0,z)
    const views = flyover(boat)
    const camera = new PerspectiveCamera(48,1.5)
    camera.position.copy(boat).add(new Vector3(0,4.2,10.6).applyAxisAngle(new Vector3(0,1,0),angle))
    camera.rotation.set(-.204,angle,0,'YXZ')
    const photo = views.photograph(album.pages.length-1,camera).clone()
    const start = views.flight(camera,0)
    assert.ok(start.position.distanceTo(photo.position)<1e-6)
    assert.ok(start.quaternion.angleTo(photo.quaternion)<1e-6)
    camera.aspect = .55
    camera.position.add(new Vector3(0,1.07,2.7).applyAxisAngle(new Vector3(0,1,0),angle))
    for(let i=0;i<=100;i++) {
        const view = views.flight(camera,i/100)
        view.updateMatrixWorld()
        const inFrame = boat.clone().project(view)
        assert.ok(Math.abs(inFrame.x)<1 && Math.abs(inFrame.y)<1 && inFrame.z<1)
    }
    const end = views.flight(camera,1)
    assert.ok(end.position.distanceTo(camera.position)<1e-6)
    assert.ok(end.quaternion.angleTo(camera.quaternion)<1e-6)
    assert.equal(end.aspect,camera.aspect)
})
