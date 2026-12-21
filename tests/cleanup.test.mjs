import test from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { Group, Scene, Texture, Vector3 } from 'three'
import world from '../public/worlds/archipelago.json' with {type:'json'}
import life from '../src/world/life.json' with {type:'json'}

test('S4: städa skärgården',async t=>{
    const hooks = registerHooks({resolve(s,c,next) {
        if (s.startsWith('.') && !/\.(ts|json)$/.test(s)) s += '.ts'
        return next(s,c)
    }})
    globalThis.document = {createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})}
    t.after(()=>{ hooks.deregister(); delete globalThis.document })
    const {landscape} = await import('../src/world/island.ts')
    const {skerries} = await import('../src/world/skerries.ts')
    const {collisionMap} = await import('../src/world/collision.ts')
    const {routePlanner} = await import('../src/world/route.ts')
    const {shippingLane} = await import('../src/world/traffic.ts')
    const {addSundsvik,channel,northernReach} = await import('../src/world/sundsvik.ts')
    const {addRecycling,entrance} = await import('../src/world/recycling.ts')
    const {cleanup,litter,drop} = await import('../src/world/cleanup.ts')
    const {heightAt} = await import('../src/world/waves.ts')
    const terrain = new Group(), rock = new Group(), hidden = new Group()
    const {areas} = landscape(terrain,world.islands,{load:()=>new Texture()},northernReach)
    skerries(terrain)
    channel(terrain,new Group(),hidden)
    areas.push(addSundsvik(rock,hidden))
    terrain.add(rock,hidden)
    const map = collisionMap(terrain,world.stations,northernReach)
    const summer = areas.find(a=>a.dock.name==='Ändebol')
    const village = areas.find(a=>a.dock.name==='Skärgårdsbyn')
    const [bx,bz] = world.stations.find(s=>s.id===9).position
    const points = litter.map(([x,z])=>new Vector3(x,0,z))
    const buoy = new Vector3(bx,0,bz)
    addRecycling(summer)
    const scene = new Scene(), update = cleanup(scene,summer)

    await t.test('Hela upptagningszonen är fri från andra mål, land och trafik',()=>{
        const bottle = village.toWorld(village.dock.berth[0],village.dock.berth[1]+17).clone()
        const traffic = life.routes.flatMap(({points})=>{
            const lane = shippingLane(points)
            return lane.getSpacedPoints(Math.ceil(lane.getLength()*2))
        })
        for (const p of points) {
            assert.ok(p.distanceTo(buoy)<35)
            assert.equal(map.blocked(p.x,p.z,10),false)
            for (const q of points) if (q!==p) assert.ok(p.distanceTo(q)>12)
            for (const {position:[x,z]} of world.stations) assert.ok(Math.hypot(p.x-x,p.z-z)>16)
            for (const a of areas) assert.ok(p.distanceTo(a.berth)>a.dock.radius+6)
            assert.ok(p.distanceTo(bottle)>14)
            assert.ok(traffic.every(q=>q.distanceTo(p)>16))
        }
    })
    await t.test('Alla ordningar från boj 9 och vidare till Ändebol är farbara',()=>{
        const planner = routePlanner(map)
        for (const to of [...points,summer.berth]) {
            const radius = to===summer.berth ? summer.dock.radius : 6
            planner.target({position:[to.x,to.z]},radius)
            for (const from of [new Vector3(bx,0,bz-8),...points]) {
                if (from===to) continue
                const route = planner.path(from)
                assert.ok(route.length>=2)
                const end = route.at(-1)
                assert.ok(Math.hypot(end.x-to.x,end.z-to.z)<=radius)
                for (let i=1;i<route.length;i++) {
                    const a = route[i-1], b = route[i], n = Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)*2)
                    for (let j=0;j<=n;j++) assert.equal(map.blocked(a.x+(b.x-a.x)*j/n,a.z+(b.z-a.z)*j/n,3.6),false)
                }
            }
        }
    })
    await t.test('Fri gång från bryggan via mottagningen till entrén',()=>{
        let [x,z] = summer.dock.landing
        for (const [tx,tz] of [[x,16.1],[2,16.1],[2,6.25],[-3.3,6.25],[-3.3,4.2],drop,[entrance.x,entrance.z]]) {
            const n = Math.ceil(Math.hypot(tx-x,tz-z)/.04)
            for (let i=0;i<=n;i++) assert.ok(summer.floor(x+(tx-x)*i/n,z+(tz-z)*i/n))
            x = tx; z = tz
        }
        assert.ok(Math.abs(drop[0]-entrance.x)>1.5)
        const marker = scene.getObjectByName('drop-09')
        assert.ok(marker.position.equals(summer.toWorld(...drop,summer.floor(...drop))))
        update(0,marker.position,true,()=>false)
        assert.ok(marker.visible)
        update(0,marker.position,false,()=>true)
        assert.ok(!marker.visible)
    })
    await t.test('Guppar med vågorna och döljer bara insamlade föremål under uppdraget',()=>{
        const items = ['lunchbox-09','pet-09','football-09'].map(id=>scene.getObjectByName(id))
        update(0,buoy,true,()=>false)
        const start = items.map(m=>m.position.y)
        update(3,buoy,true,i=>i===1)
        assert.deepEqual(items.map(m=>m.visible),[true,false,true])
        update(5,buoy,true,()=>false)
        items.forEach((m,i)=>{
            const {x,z} = points[i]
            assert.ok(m.visible && m.position.x===x && m.position.z===z)
            assert.ok(Math.abs(m.position.y-start[i]-heightAt(x,z,5)+heightAt(x,z,0))<1e-6)
        })
        update(6,buoy,false,()=>false)
        assert.ok(items.every(m=>!m.visible))
    })
})
