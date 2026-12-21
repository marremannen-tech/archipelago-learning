import test from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { Group, PerspectiveCamera, Raycaster, Texture } from 'three'
import world from '../public/worlds/archipelago.json' with {type:'json'}

test('Robotbyn: gå via roboten till arkivet, kontrollera stolen och återvänd till båten',async t=>{
    const hooks = registerHooks({resolve(s,c,next) {
        if (s.startsWith('.') && !/\.(ts|json)$/.test(s)) s += '.ts'
        return next(s,c)
    }})
    globalThis.document = {createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})}
    t.after(()=>{hooks.deregister(); delete globalThis.document})
    const {landscape} = await import('../src/world/island.ts')
    const {collisionMap} = await import('../src/world/collision.ts')
    const {landing} = await import('../src/player/landing.ts')
    const {Motion} = await import('../src/player/motion.ts')
    const {addArchive,archivePath} = await import('../src/world/archive.ts')
    const terrain = new Group(), config = world.islands.find(i=>i.robot)
    const [area] = landscape(terrain,[config],{load:()=>new Texture()}).areas
    const before = config.paths.flatMap(path=>path.map(([x,z])=>area.floor(x,z)))
    assert.equal(area.door,undefined)
    assert.deepEqual(area.targets,[])
    const {update,seat,lookAt} = addArchive(area)
    assert.deepEqual(config.paths.flatMap(path=>path.map(([x,z])=>area.floor(x,z))),before)
    const map = collisionMap(terrain,[])
    const boat = new Group(), camera = new PerspectiveCamera(48)
    boat.position.copy(area.berth)
    const motion = new Motion()
    motion.heading = area.angle+Math.PI
    const trip = landing([area],boat,motion,camera)
    const keys = new Set()
    let [x,z] = area.dock.landing, time = 0
    function go(u=x,v=z) {
        const n = Math.ceil(Math.hypot(u-x,v-z)/.04) || 100
        keys.stick = {right:(u-x)/(.04*n),forward:(z-v)/(.04*n)}
        for (let i=0;i<n;i++) {
            trip.update(.025,time+=.025,keys,map)
            assert.equal(map(boat.position,motion.heading),false)
        }
        assert.ok(camera.position.distanceTo(area.toWorld(u,v,camera.position.y))<.001,`Gång till ${u},${v}`)
        x=u; z=v
    }
    assert.equal(trip.prompt(),'dock')
    trip.interact()
    go()
    const bob = terrain.getObjectByName('AI-BOB')
    const [bx,bz] = area.dock.object.at
    assert.ok(bx < -3.18, 'Till vänster om husväggen sett från bryggan')
    assert.deepEqual([bob.position.x,bob.position.z],[bx,bz])
    assert.equal(area.floor(bx,bz),undefined)
    go(...archivePath[0])
    go(0,7)
    go(-2.9,6.6)
    go(-3.95,5.1)
    assert.equal(trip.prompt(),'robot')
    go(-2.9,6.6)
    go(0,7)
    for (const p of archivePath.slice(1)) {
        go(...p)
        const {at,range} = area.dock.object
        assert.equal(trip.prompt()==='robot',Math.hypot(x-at[0],z-at[1])<=range)
    }
    const desk = area.targets.find(p=>p.id==='archive-05')
    assert.equal(area.obscured(x,z,desk),true)
    assert.equal(trip.prompt(),'openDoor')
    assert.ok(trip.interact())
    go()
    assert.equal(area.obscured(x,z,desk),false)
    go(x,desk.z+1.6)
    assert.equal(trip.prompt(),'archive-05')
    assert.equal(area.floor(x+1.4,z),undefined,'Bokhylla')
    assert.equal(area.floor(desk.x,desk.z),undefined)
    assert.ok(trip.ambience()<1)
    const marks = terrain.getObjectByName('Kontrollerade dokument')
    for (const solved of [false,true,false]) {
        update(camera.position,solved)
        assert.equal(marks.visible,solved)
    }
    go(...archivePath.at(-1))
    assert.equal(trip.prompt(),'closeDoor')
    assert.ok(trip.interact())
    go()
    go(9.4,3.2)
    assert.notEqual(trip.prompt(),'chair-05')
    trip.look(Math.PI/2/.0023,0)
    assert.equal(trip.prompt(),'chair-05')
    trip.look(-Math.PI/2/.0023,0)
    const chair = terrain.getObjectByName('chair-05')
    assert.equal(area.floor(chair.position.x,chair.position.z),undefined)
    terrain.updateMatrixWorld()
    const direction = lookAt.clone().sub(seat).normalize()
    assert.equal(new Raycaster(seat,direction,0,seat.distanceTo(lookAt)).intersectObject(terrain).length,0)
    update(lookAt.clone().multiplyScalar(5),true)
    assert.equal(chair.visible,false)
    assert.equal(marks.parent.visible,false)
    for (const p of archivePath.slice().reverse()) go(...p)
    go(...area.dock.landing)
    assert.equal(trip.prompt(),'board')
    assert.ok(trip.interact())
    assert.equal(trip.mode,'boat')
})
