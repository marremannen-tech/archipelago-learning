import test from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { Group, PerspectiveCamera, Texture } from 'three'
import world from '../public/worlds/archipelago.json' with {type:'json'}

async function visit(t) {
    const hooks = registerHooks({resolve(s,c,next) {
        if (s.startsWith('.') && !/\.(ts|json)$/.test(s)) s += '.ts'
        return next(s,c)
    }})
    globalThis.document = {createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})}
    t.after(()=>{ hooks.deregister(); delete globalThis.document })
    const {landscape} = await import('../src/world/island.ts')
    const {landing} = await import('../src/player/landing.ts')
    const {Motion} = await import('../src/player/motion.ts')
    const {addRecycling,entrance} = await import('../src/world/recycling.ts')
    const terrain = new Group()
    const config = world.islands.find(i=>i.kind==='andebol')
    const [area] = landscape(terrain,[config],{load:()=>new Texture()}).areas
    assert.equal(area.door,undefined)
    assert.deepEqual(area.targets,[])
    assert.ok(area.floor(entrance.x,2.9))
    const {sync:sort} = addRecycling(area)
    const camera = new PerspectiveCamera(48), boat = new Group()
    boat.position.copy(area.berth)
    const trip = landing([area],boat,new Motion(),camera)
    const keys = new Set()
    function go(dx=0,dz=0) {
        const distance = Math.hypot(dx,dz)
        const count = distance ? Math.ceil(distance/.04) : 100
        keys.stick = {right:dx/(.04*count),forward:-dz/(.04*count)}
        for (let i=0;i<count;i++) trip.update(.025,i*.025,keys,()=>false)
    }
    assert.equal(trip.prompt(),'dock')
    trip.interact()
    go()
    trip.look(area.viewYaw/.0023,0)
    go(0,-1.9)
    go(-1.8)
    go(0,-9.85)
    go(-5.3)
    return {area,terrain,trip,go,sort,entrance,camera}
}

test('Ändebol: från bryggan förbi verandan, in till bordet och ombord igen',async t=>{
    const {area,trip,go,entrance,camera} = await visit(t)
    const table = area.targets.find(p=>p.id==='sorting-02')
    go(0,-2.05)
    go(-4.8)
    const destination = area.toWorld(entrance.x,entrance.z,camera.position.y)
    assert.ok(camera.position.distanceTo(destination)<.01)
    assert.equal(area.obscured(entrance.x,entrance.z,table),true)
    assert.equal(area.floor(entrance.x,2.9),undefined)
    assert.equal(area.floor(entrance.x+1.35,1),undefined,'vägg')
    assert.equal(area.floor(entrance.x+.93,1),undefined,'kärl')
    assert.equal(area.floor(table.x,table.z),undefined)
    assert.equal(trip.prompt(),'openDoor')
    assert.ok(trip.interact())
    go()
    assert.equal(area.obscured(entrance.x,entrance.z,table),false)
    go(0,-2.8)
    assert.equal(trip.prompt(),'sorting-02')
    assert.equal(area.surface(entrance.x,1.4),'wood')
    assert.ok(trip.ambience()<1)
    trip.look(Math.PI/.0023,0)
    assert.equal(trip.prompt(),'closeDoor')
    assert.ok(trip.interact())
    go()
    assert.equal(trip.prompt(),'openDoor')
    trip.interact()
    go()
    trip.look(-Math.PI/.0023,0)
    go(0,2.8)
    go(4.8)
    go(0,2.05)
    go(5.3)
    go(0,9.85)
    go(1.8)
    go(0,1.9)
    assert.equal(trip.prompt(),'board')
    assert.ok(trip.interact())
    assert.equal(trip.mode,'boat')
})

test('Guldisen kräver sikt och är oberoende av föremålen på bordet',async t=>{
    const {trip,sort,terrain,area} = await visit(t)
    const gold = area.targets.find(p=>p.id==='gold-02')
    assert.equal(area.obscured(-1.7,7.85,gold),true,'bänken skymmer')
    assert.notEqual(trip.prompt(),'gold-02')
    trip.look(Math.PI/.0023,230)
    assert.equal(trip.prompt(),'gold-02')
    const visible = ()=>terrain.getObjectByName('sorting-02').children.filter(m=>m.visible).map(m=>m.name)
    assert.deepEqual(visible(),['carton','plastic','glass'])
    sort(new Set(['glass','carton','other']))
    assert.deepEqual(visible(),['plastic'])
    sort(new Set(['glass','carton','plastic']))
    assert.deepEqual(visible(),['envelope'])
    sort(new Set(['plastic']))
    assert.deepEqual(visible(),['carton','glass'])
    assert.equal(trip.prompt(),'gold-02')
})
