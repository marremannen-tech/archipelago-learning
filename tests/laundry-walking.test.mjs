import test from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { Group, PerspectiveCamera, Texture } from 'three'
import world from '../public/worlds/archipelago.json' with {type:'json'}

test('Ekan: förtöj, följ gångvägen till bokningstavlan, besök kaffekoppen och gå ombord',async t=>{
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
    const {houseCat} = await import('../src/world/cat.ts')
    const {addLaundry,laundryPath} = await import('../src/world/laundry.ts')
    const terrain = new Group(), config = world.islands.find(i=>i.kind==='lakeside')
    const [area] = landscape(terrain,[config],{load:()=>new Texture()}).areas
    assert.equal(area.door,undefined)
    assert.deepEqual(area.targets,[])
    const {update} = addLaundry(area)
    const map = collisionMap(terrain,[])
    const cat = new Group(), walk = houseCat(cat,area)
    for (let i=0;i<1600;i++) {
        walk(i/20,area.berth)
        assert.ok(cat.children[0].visible,`Katt vid ${i/20}`)
    }
    for (const path of config.paths) {
        let [x,z] = path[0], y = area.floor(x,z)
        for (const [u,v] of path.slice(1)) {
            const n = Math.ceil(Math.hypot(u-x,v-z)/.05)
            for (let i=1;i<=n;i++) {
                const next = area.floor(x+(u-x)*i/n,z+(v-z)*i/n)
                assert.ok(Math.abs(next-y)<=.3,`Stig mot ${u},${v}`)
                y = next
            }
            x=u; z=v
        }
    }
    const boat = new Group(), camera = new PerspectiveCamera(48)
    boat.position.copy(area.toWorld(7.05,34))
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
    for (const p of laundryPath) go(...p)
    assert.ok(x>0 && z<0,'Entrén nås efter att ha rundat huset på höger sida')
    assert(trip.near(area.dock,9.35,-7.9,1.55),'Leverans vid Ekan')
    const board = area.targets.find(p=>p.id==='laundry-04')
    assert.equal(area.obscured(x,z,board),true)
    assert.equal(trip.prompt(),'openDoor')
    assert.ok(trip.interact())
    go()
    assert.equal(area.obscured(x,z,board),false)
    go(x,board.z+1.5)
    assert.equal(trip.prompt(),'laundry-04')
    assert.equal(area.floor(x+1.3,z),undefined,'maskiner')
    assert.ok(trip.ambience()<1)
    const sheet = terrain.getObjectByName('registerblad')
    for (const solved of [false,true,false]) {
        update(.025,camera.position,solved)
        assert.equal(sheet.visible,solved)
    }
    trip.look(Math.PI/.0023,0)
    assert.equal(trip.prompt(),'closeDoor')
    trip.look(-Math.PI/.0023,0)
    for (const p of laundryPath.slice(1).reverse()) go(...p)
    go(1.94,24)
    go(1,24)
    assert.notEqual(trip.prompt(),'coffee-04')
    trip.look(-1.87/.0023,.32/.0023)
    assert.equal(trip.prompt(),'coffee-04')
    const coffee = terrain.getObjectByName('coffee-04')
    assert.equal(coffee.position.y,.72)
    trip.look(1.87/.0023,-.32/.0023)
    go(1.94,24)
    go(...area.dock.landing)
    assert.equal(trip.prompt(),'board')
    assert.ok(trip.interact())
    assert.equal(trip.mode,'boat')
})
