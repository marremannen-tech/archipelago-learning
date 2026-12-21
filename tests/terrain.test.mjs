import test from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { Group, Scene, Texture, Vector3, PerspectiveCamera } from 'three'
import life from '../src/world/life.json' with {type:'json'}

test('Kollisionskartan med Tallön och 100 rutter till bojarna',async t=>{
    const hooks = registerHooks({
        resolve(specifier,context,next) {
            if (specifier.startsWith('.') && !/\.(ts|json)$/.test(specifier)) specifier += '.ts'
            return next(specifier,context)
        }
    })
    t.after(()=>hooks.deregister())
    const { landscape } = await import('../src/world/island.ts')
    const { collisionMap } = await import('../src/world/collision.ts')
    const { routePlanner } = await import('../src/world/route.ts')
    const { shippingLane,traffic } = await import('../src/world/traffic.ts')
    const { gulls } = await import('../src/world/gulls.ts')
    const { skerries } = await import('../src/world/skerries.ts')
    const { jumpingFish } = await import('../src/world/fish.ts')
    const { stations,islands,start } = JSON.parse(readFileSync('public/worlds/archipelago.json','utf8'))
    const terrain = new Group()
    globalThis.document = {createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})}
    t.after(()=>{delete globalThis.document})
    const {update,scenery,areas,grain} = landscape(terrain,islands,{load:()=>new Texture()})
    await t.test('Delat kustmaterial skiljer trä, tak och granit från omålade ytor',()=>{
        const channels = new Set()
        terrain.traverse(mesh=>{
            if (mesh.material?.map!==grain) return
            const {surfaceWeight:w,uv,position} = mesh.geometry.attributes
            assert.equal(uv.count,position.count)
            for (let i=0;i<position.count;i+=3) {
                assert.ok(Number.isFinite(uv.getX(i)+uv.getY(i)))
                const active = [w.getX(i),w.getY(i),w.getZ(i)].map(v=>v>0)
                assert.ok(active.filter(Boolean).length<=1)
                channels.add(active.indexOf(true))
            }
        })
        assert.deepEqual(channels,new Set([-1,0,1,2]))
    })
    const area = areas[0]
    const original = collisionMap(terrain,stations)
    skerries(terrain)
    const map = collisionMap(terrain,stations)
    await t.test('Flaskposten driver i öppet vatten och kan plockas upp från båten',async ()=>{
        const {floatingBottle} = await import('../src/world/bottle.ts')
        const village = areas.find(a=>a.dock.name==='Skärgårdsbyn')
        const scene = new Scene()
        const update = floatingBottle(scene,village)
        const bottle = scene.getObjectByName('bottle-01')
        const {berth,angle} = village
        const approach = berth.clone()
        for(let i=0;i<=17;i++) {
            approach.set(berth.x+i*Math.sin(angle),0,berth.z+i*Math.cos(angle))
            assert.equal(map(approach,angle+Math.PI),false,`hinder vid ${i} m`)
        }
        assert.equal(update(0,approach,false),false)
        assert(!bottle.visible)
        for(let time=0;time<60;time+=.5) {
            assert.equal(update(time,berth,true),false)
            assert.equal(update(time,approach,true),true)
            assert.ok(bottle.position.distanceTo(approach)<2)
            assert.equal(map.blocked(bottle.position.x,bottle.position.z,3),false)
        }
        assert.equal(update(61,approach,false),false)
        assert(!bottle.visible)
    })
    await t.test('Styrspaken når öns föremål, bänken låser bara förflyttningen',async ()=>{
        const {landing} = await import('../src/player/landing.ts')
        const {Motion} = await import('../src/player/motion.ts')
        for (const [name,x,z,kind] of [['Ändebol',-1,6.5,'bench'],['Robotbyn',-2.9,6.2,'robot'],['Engelska huset',0,20,'sign']]) {
            const a = areas.find(a=>a.dock.name===name)
            const boat = new Group(), camera = new PerspectiveCamera(48)
            boat.position.copy(a.berth)
            const trip = landing([a],boat,new Motion(),camera)
            assert.ok(trip.interact())
            let time=0
            const input = Object.assign(new Set(),{stick:{right:0,forward:0}})
            function advance(n,right=0,forward=0) {
                input.stick={right,forward}
                for(let i=0;i<n;i++) trip.update(.025,time+=.025,input,map)
            }
            advance(100)
            assert.equal(trip.prompt(),'board')
            trip.look(a.viewYaw/.0023,0)
            const [px,pz]=a.dock.landing
            const mid = kind==='bench'?2:0
            const approach = kind==='bench'?45:0
            advance(approach,0,1)
            advance(Math.round(Math.abs(mid-px)/.02),Math.sign(mid-px)*.5)
            advance(Math.round((pz-z)/.04)-approach,0,1)
            advance(Math.round(Math.abs(mid-x)/.04),Math.sign(x-mid))
            if (kind==='sign') {
                assert.equal(trip.prompt(),'','Ingen läsknapp ute på landgången')
                advance(275,0,1) // Gå till stigen och runda trappan på höger sida.
                advance(69,1)
                advance(75,0,1)
                assert.equal(trip.prompt(),'','Fortfarande för långt från fasaden')
                advance(20,0,1)
            }
            assert.equal(trip.prompt(),kind,name)
            if (kind!=='bench') continue
            const previous=camera.position.clone()
            assert.ok(trip.interact())
            advance(1)
            const seated=camera.position.clone(), angle=camera.rotation.y
            assert.ok(seated.y<previous.y)
            trip.look(200,0)
            advance(60,0,1)
            assert.ok(camera.position.equals(seated))
            assert.notEqual(camera.rotation.y,angle)
            assert.equal(trip.prompt(),'stand')
            assert.ok(trip.interact())
            advance(1)
            assert.ok(camera.position.distanceTo(previous)<.01)
        }
    })
    await t.test('Stigarna kan följas till fots och växterna står utanför stigarnas mitt',async ()=>{
        const {paths} = await import('../src/world/paths.ts')
        let index = 0
        for (const [i,config] of islands.entries()) {
            const coast = scenery.children[i]
            const plants = coast.getObjectByName('Undervegetation')
            if (!config.dock) {
                assert.equal(plants,undefined)
                continue
            }
            const a = areas[index++]
            const {distance,width} = paths(config)
            if (config.kind==='village' || config.kind==='english-house') {
                assert.equal(a.soil(.8,8.5),undefined)
                assert.equal(a.soil(-.8,8.5),undefined)
            }
            assert.ok(config.paths.length>0)
            for (const line of config.paths) {
                for (let j=1;j<line.length;j++) {
                    const [x,z] = line[j-1]
                    const dx=line[j][0]-x, dz=line[j][1]-z
                    const n = Math.ceil(Math.hypot(dx,dz)/.04)
                    let y = a.floor(x,z)
                    for (let k=1;k<=n;k++) {
                        const next=a.floor(x+dx*k/n,z+dz*k/n)
                        assert.ok(Math.abs(next-y)<=.3,config.dock.name)
                        y=next
                    }
                }
            }
            const roots=plants.geometry.attributes.root
            for (let k=0;k<roots.count;k+=3) {
                const x=roots.getX(k), z=roots.getZ(k)
                assert.ok(Math.abs(roots.getY(k)-a.soil(x,z))<.001,config.dock.name)
                assert.ok(distance(x,z)>width-.2)
            }
            const counts = [0,1,2].map(level=>{
                update(0,new Group(),coast.position,80,level)
                assert.ok(plants.visible)
                return plants.geometry.drawRange.count
            })
            assert.ok(counts[0]===roots.count && counts[0]>counts[1] && counts[1]>counts[2] && counts[2]>0)
            update(0,new Group(),new Vector3(500,0,500),110)
            assert.equal(plants.visible,false)
        }
    })
    await t.test('Tallön har fri gångväg, trappor och en egen förtöjd båt',async ()=>{
        const {landing} = await import('../src/player/landing.ts')
        const {Motion} = await import('../src/player/motion.ts')
        const a = areas[1]
        assert.equal(a.dock.name,'Tallön')
        assert.equal(map(a.toWorld(-.6,29),a.angle),true)
        const boat = new Group(), motion = new Motion(), camera = new PerspectiveCamera(48)
        const trip = landing(areas,boat,motion,camera)
        boat.position.copy(a.toWorld(7.05,34))
        assert.ok(trip.interact())
        let time=0
        function walk(n,key) {
            const keys = new Set([key])
            for(let i=0;i<n;i++) trip.update(.025,time+=.025,keys,map)
        }
        walk(100)
        walk(500,'KeyW')
        assert.ok(camera.position.distanceTo(a.toWorld(1.94,10.5,5.05))<.03)
        assert.equal(trip.interact(),false)
        walk(500,'KeyS')
        assert.ok(trip.interact())
        for(const [x,z,dir] of [[-2.62,6,-1],[1.35,-12.5,1]]) {
            let y = a.floor(x,z)
            for(let i=1;i<=21;i++) {
                const next = a.floor(x,z+dir*i*.1)
                assert.ok(Math.abs(next-y)<.21)
                y=next
            }
            assert.ok(Math.abs(y-4.13)<.001)
        }
    })
    await t.test('Alla tre T-bryggor går att besöka i följd',async t=>{
        const {landing} = await import('../src/player/landing.ts')
        const {Motion} = await import('../src/player/motion.ts')
        const boat = new Group(), motion = new Motion(), camera = new PerspectiveCamera(48)
        const trip = landing(areas,boat,motion,camera)
        assert.equal(areas.length,5)
        let time = 0
        function run(frames,...codes) {
            const keys = new Set(codes)
            for(let i=0;i<frames;i++) {
                trip.update(.025,time+=.025,keys,map)
                assert.equal(map(boat.position,motion.heading),false)
            }
        }
        for (const a of areas.slice(2)) await t.test(a.dock.name,()=>{
            const {berth:[x,z],landing:[px,pz]} = a.dock
            const left = px<0
            for (const {position:[bx,bz]} of stations) {
                assert.ok(Math.hypot(a.berth.x-bx,a.berth.z-bz)>10+a.dock.radius)
            }
            boat.position.copy(a.toWorld(x,z+4))
            motion.heading = a.angle
            motion.speed = 2
            assert.equal(trip.prompt(),'slow')
            motion.speed = 0
            assert.ok(trip.interact())
            run(100)
            assert.equal(trip.dock,a.dock)
            assert.equal(trip.mode,'walking')
            const at = (u,v)=>assert.ok(camera.position.distanceTo(a.toWorld(u,v,a.floor(u,v)+1.7))<.02,
                JSON.stringify({u,v,actual:camera.position,expected:a.toWorld(u,v,a.floor(u,v)+1.7)}))
            at(px,pz)
            run(60,left?'KeyD':'KeyA')
            at(0,pz)
            const steps = Math.round((pz-9)/.04)
            run(steps,'KeyW')
            run(12)
            const top = pz-steps*.04
            at(0,top)
            assert.equal(trip.interact(),false)
            run(80,'KeyA')
            run(12)
            at(-3.2,top)
            run(80,'KeyD')
            run(steps,'KeyS')
            run(60,left?'KeyA':'KeyD')
            at(px,pz)
            assert.ok(trip.interact())
            run(110,'KeyW')
            assert.equal(trip.mode,'boat')
            assert.ok(boat.position.distanceTo(a.berth)>10)
        })
    })
    await t.test('Fri förtöjning från olika infarter vid alla bryggor',async ()=>{
        const {landing} = await import('../src/player/landing.ts')
        const {Motion} = await import('../src/player/motion.ts')
        const keys = new Set()
        for (const a of areas) {
            const [bx,bz] = a.dock.berth
            const side = Math.sign(bx)
            const approaches = a===area ? [[5,25],[7,23],[7,19],[8,17],[11,22],[12,18]]
                : [[bx,bz+4],[bx,bz],[bx+side*2,bz-2],[bx+side*4,bz],[bx-side,bz+4]]
            for (const [x,z] of approaches) {
                for (let i=0;i<16;i++) {
                    const boat = new Group(), motion = new Motion()
                    boat.position.copy(a.toWorld(x,z))
                    motion.heading = a.angle+i*Math.PI/8
                    if (map(boat.position,motion.heading)) continue
                    const trip = landing(areas,boat,motion,new PerspectiveCamera(48))
                    assert.ok(trip.interact())
                    for (let frame=0;frame<50;frame++) {
                        trip.update(.05,frame*.05,keys,map)
                        assert.ok(!map(boat.position,motion.heading),[a.dock.name,x,z,i,frame].join(','))
                    }
                    assert.equal(trip.mode,'walking')
                }
            }
        }
    })
    await t.test('Ändebol från sjön till huset och tillbaka',async ()=>{
        const {landing} = await import('../src/player/landing.ts')
        const {Motion} = await import('../src/player/motion.ts')
        const boat = new Group(), camera = new PerspectiveCamera(48)
        const motion = new Motion()
        const trip = landing(areas,boat,motion,camera)
        boat.position.copy(area.toWorld(7,24))
        motion.heading = area.angle
        motion.speed = -2
        assert.equal(trip.interact(),false)
        motion.speed = 1
        assert.equal(trip.interact(),true)
        assert.equal(trip.interact(),false)
        let time = 0
        function run(frames,...codes) {
            const keys = new Set(codes)
            for(let i=0;i<frames;i++) {
                trip.update(.025,time+=.025,keys,map)
                assert.equal(map(boat.position,motion.heading),false)
            }
        }
        run(100)
        assert.equal(trip.mode,'walking')
        assert.equal(camera.fov,65)
        const local = ()=>terrain.children[0].worldToLocal(camera.position.clone())
        assert.ok(local().distanceTo(new Vector3(3.8,2.225,18))<.001)
        trip.look(.55/.0023,0)
        run(45,'KeyS')
        assert.ok(local().z<19.3)
        run(78,'KeyW')
        assert.ok(local().z<16.4 && local().z>15.9)
        run(45,'KeyA')
        run(240,'KeyW')
        assert.ok(local().z<7 && local().y>3.7)
        assert.equal(trip.interact(),false)
        assert.equal(area.floor(0,0),undefined)
        assert.equal(area.floor(4.65,6.1),undefined)
        assert.equal(area.floor(0,25),undefined)
        // Walk between the bench and the veranda, then around all four walls.
        run(13,'KeyS')
        run(95,'KeyD')
        run(278,'KeyW')
        assert.ok(local().z < -3.8)
        run(290,'KeyA')
        assert.ok(local().x < -5.7)
        run(278,'KeyS')
        assert.ok(local().z > 6.9)
        run(195,'KeyD')
        run(13,'KeyW')
        assert.ok(Math.hypot(boat.position.x-area.berth.x,boat.position.z-area.berth.z)<.001)
        run(240,'KeyS')
        run(45,'KeyD')
        run(45,'KeyS')
        assert.equal(trip.interact(),true)
        run(110,'KeyW')
        assert.equal(trip.mode,'boat')
        assert.equal(camera.fov,48)
        assert.ok(boat.position.distanceTo(area.berth)>10)
    })
    await t.test('Katten håller sig på gångbar mark runt huset på Tallön',async ()=>{
        const {houseCat} = await import('../src/world/cat.ts')
        const home = areas.find(a=>a.dock.name==='Tallön')
        const scene = new Scene()
        const walk = houseCat(scene,home)
        const cat = scene.children[0]
        const origin = home.toWorld(0,0).clone(), up = new Vector3(0,1,0)
        const sides = new Set()
        for (let i=0;i<1600;i++) {
            walk(i/20,origin)
            assert.ok(cat.visible,`Hinder vid ${i/20} s`)
            const p = cat.position.clone().sub(origin).applyAxisAngle(up,-home.angle)
            assert.ok(Math.abs(p.y-home.floor(p.x,p.z))<.02)
            sides.add(Math.sign(p.x)+':'+Math.sign(p.z+4))
        }
        assert.equal(sides.size,4)
        walk(10,new Vector3(150,0,150))
        assert.equal(cat.visible,false)
    })
    await t.test('Späckhuggarna simmar en fri runda per minut och dyker vid båten',async ()=>{
        const {orcas} = await import('../src/world/orcas.ts')
        const scene = new Scene(), swim = orcas(scene)
        const [cx,cz] = life.orcas.center
        const eye = new Vector3(cx,4,cz)
        const [adult,calf] = scene.children
        let previous, length=0
        for (let i=0;i<1200;i++) {
            swim(i/20,eye,eye)
            for (const animal of scene.children) if (animal.visible) {
                const {x,z} = animal.position
                assert.equal(map.blocked(x,z,4),false,`${x}, ${z}`)
            }
            if (!adult.visible) continue
            if (previous) length+=previous.distanceTo(adult.position)
            previous=adult.position.clone()
        }
        assert.ok(length>170)
        assert.ok(!adult.visible && !calf.visible)
        swim(16,eye,eye)
        const point = adult.position.clone()
        assert.ok(adult.visible && calf.visible && calf.scale.x<adult.scale.x)
        swim(16,eye,point)
        assert.ok(adult.position.y < -3)
        swim(76,eye,eye)
        assert.ok(point.distanceTo(adult.position)<.4)
    })
    await t.test('Skären är hinder och fiskarna hoppar i fritt vatten på speltid',()=>{
        for (const {x,z} of life.skerries) {
            assert.equal(original.blocked(x,z,7),false)
            assert.equal(map.land(x,z,.5),true)
        }
        const scene = new Scene()
        const jump = jumpingFish(scene)
        const nearby = new Vector3(life.fish[0][0]+15,0,life.fish[0][1])
        assert.equal(jump(1.1,nearby,0),Infinity)
        assert.equal(jump(1.12,nearby,0),15)
        assert.equal(jump(1.12,nearby,0),Infinity)
        for (const [i,[x,z]] of life.fish.entries()) {
            assert.equal(map.blocked(x,z,3),false)
            const player = new Vector3(x+15,0,z)
            const fish = scene.children[i]
            let peak = 0, hidden = false
            for(let t=0;t<12;t+=.1) {
                jump(t,player,2)
                if (!fish.visible) hidden = true
                else {
                    peak = Math.max(peak,fish.position.y)
                    const position = fish.position.clone()
                    jump(t,player,2)
                    assert.deepEqual(fish.position,position)
                }
            }
            assert.ok(hidden && peak>.7)
        }
    })
    await t.test('Dekor ligger utanför kollisionsgruppen och följer respektive ö',()=>{
        assert.equal(scenery.parent,null)
        assert.equal(scenery.children.length,islands.length)
        assert.equal(scenery.children.filter(c=>c.children.length).length,5)
        for (const coast of scenery.children) {
            update(0,new Group(),coast.position,80)
            assert.ok(coast.visible)
            assert.ok(coast.geometry.attributes.position.count>0)
        }
        update(0,new Group(),new Vector3(500,0,500),110)
        assert.ok(scenery.children.every(c=>!c.visible))
    })
    const cells = new Uint8Array(1026*1026)
    for (let i=0;i<cells.length;i++) {
        // Compare the original islands within the historical 205 m test footprint.
        const x = (i%1026-512.5)/2.5, z = (Math.floor(i/1026)-512.5)/2.5
        cells[i] = +(x*x+z*z>(205-.001)**2 || original.land(x,z,.001))
    }
    const digest = createHash('sha256').update(cells).digest('hex')
    assert.equal(digest,'27a4c845ce22995747a8f356d8331f313ef9c33a6b841208c9e96a167324b20c')
    const island = terrain.children[0]
    function vertices(distance) {
        const camera = island.position.clone().add(new Vector3(distance,0,0))
        update(0,new Group(),camera,100)
        let count = 0
        island.traverse(o=>{ if(o.isMesh) count+=o.geometry.attributes.position.count })
        return count
    }
    const full = vertices(0), reduced = vertices(101)
    assert.ok(full>reduced)
    assert.equal(vertices(95),reduced)
    assert.equal(vertices(89),full)
    assert.equal(vertices(95),full)
    const planner = routePlanner(map)
    await t.test('Äventyrsrutterna mellan alla fem bryggor når en förtöjningsbar sida av bryggan',async ()=>{
        const {landing} = await import('../src/player/landing.ts')
        const {Motion} = await import('../src/player/motion.ts')
        assert.equal(areas.length,5)
        for (const from of areas) for (const area of areas) {
            if (from===area) continue
            const {berth,dock} = area
            planner.target({position:[berth.x,berth.z]},dock.radius)
            const path = planner.path(from.berth)
            assert.ok(path.length>=2)
            const boat = new Group()
            const end = path.at(-1)
            boat.position.set(end.x,0,end.z)
            const trip = landing([area],boat,new Motion(),new PerspectiveCamera())
            assert.equal(trip.prompt(),'dock',dock.name)
        }
    })
    const guidance = []
    // Keep the original route matrix on the pre-Sundsvik map, whose northern boundary differs.
    const origins = [{x:-88,z:104}]
    function check(origin,station) {
        planner.target(station)
        const path = planner.path(origin)
        assert.ok(path.length>=2)
        for(let i=1;i<path.length;i++) {
            const a = path[i-1], b = path[i]
            guidance.push([a,b])
            const steps = Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)*5)
            for(let j=0;j<=steps;j++) {
                const f = steps ? j/steps : 0
                assert.equal(map.blocked(a.x+(b.x-a.x)*f,a.z+(b.z-a.z)*f,1.36),false)
            }
        }
        const goal = path.at(-1)
        assert.ok(Math.hypot(goal.x-station.position[0],goal.z-station.position[1])<=9)
        return goal
    }
    for (const station of stations) origins.push(check(origins[0],station))
    for (const station of stations) {
        for(let i=1;i<origins.length;i++) if(i!==station.id) check(origins[i],station)
    }
    await t.test('Engelska huset: från bryggan till arbetsordern och måsen utan att blockera återfärden',async ()=>{
        const {serviceStop} = await import('../src/world/service.ts')
        const {landing} = await import('../src/player/landing.ts')
        const {Motion} = await import('../src/player/motion.ts')
        const english = areas.find(a=>a.dock.name==='Engelska huset')
        assert.equal(english.targets.length,0)
        const animate = serviceStop(english)
        const boat = new Group(), camera = new PerspectiveCamera(48)
        boat.position.copy(english.berth)
        const trip = landing([english],boat,new Motion(),camera)
        const input = new Set()
        function go(x=0,z=0) {
            const n = Math.ceil(Math.hypot(x,z)/.04)||100
            input.stick = {right:x/(n*.04),forward:-z/(n*.04)}
            for (let i=0;i<n;i++) trip.update(.025,i*.025,input,map)
        }
        assert(trip.interact())
        go()
        go(2.4)
        go(0,-19.4)
        go(-4.2)
        go(0,-2)
        assert.equal(trip.prompt(),'service-03')
        go(0,2)
        go(4.2)
        go(0,2)
        go(5.4)
        trip.look(0,100)
        assert.equal(trip.prompt(),'gull-03')
        animate(.05,camera.position,true,true,false)
        go(-5.4)
        go(0,17.4)
        go(-2.4)
        assert.equal(trip.prompt(),'board')
    })
    await t.test('Trafiken går fritt från hinder, stationer och vägledning',()=>{
        for (const {points} of life.routes) {
            const lane = shippingLane(points)
            for(const p of lane.getSpacedPoints(Math.ceil(lane.getLength()*2))) {
                const at = p.x.toFixed(1)+', '+p.z.toFixed(1)
                assert.equal(map.blocked(p.x,p.z,5),false,at)
                for(const {position:[x,z]} of stations) assert.ok(Math.hypot(p.x-x,p.z-z)>16,at)
                for (const [a,b] of guidance) {
                    const dx=b.x-a.x,dz=b.z-a.z
                    const f=Math.min(1,Math.max(0,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)))
                    assert.ok((p.x-a.x-f*dx)**2+(p.z-a.z-f*dz)**2>8**2,at)
                }
            }
        }
    })
    await t.test('Vingslag och båtar följer speltiden och grafiknivån',()=>{
        const scene = new Scene()
        const fly = gulls(scene), sail = traffic(scene)
        const player = new Vector3(start[0],0,start[1])
        function snapshot(time,level) {
            fly(time,level)
            sail(time,player,level)
            return scene.children.map(m=>m.isInstancedMesh ? [...m.instanceMatrix.array] : m.position.toArray())
        }
        const first = snapshot(1,0)
        assert.deepEqual(snapshot(1,0),first)
        assert.equal(scene.children[0].count,8)
        const next = snapshot(1.5,0)
        first.forEach((v,i)=>assert.notDeepEqual(next[i],v))
        snapshot(2,2)
        assert.equal(scene.children[0].count,4)
        assert.deepEqual(snapshot(1,0),first)
    })
})
