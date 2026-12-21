import test from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { FogExp2, Scene, Group, PerspectiveCamera, Texture, Raycaster, Vector3 } from 'three'
import world from '../public/worlds/archipelago.json' with {type:'json'}

test('Sundsvik: inlopp, Lotsvillan och återfärd',async t=>{
    const hooks = registerHooks({resolve(s,c,next) {
        if (s.startsWith('.') && !/\.(ts|json)$/.test(s)) s += '.ts'
        return next(s,c)
    }})
    globalThis.document = {createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})}
    t.after(()=>{hooks.deregister(); delete globalThis.document})
    const {landscape} = await import('../src/world/island.ts')
    const {skerries} = await import('../src/world/skerries.ts')
    const {collisionMap,limit} = await import('../src/world/collision.ts')
    const {routePlanner} = await import('../src/world/route.ts')
    const {landing} = await import('../src/player/landing.ts')
    const {Motion} = await import('../src/player/motion.ts')
    const {addSundsvik,channel,summitPath,northernReach,outerReach} = await import('../src/world/sundsvik.ts')
    const terrain = new Group(), hidden = new Group(), rock = new Group()
    const {areas} = landscape(terrain,world.islands,{load:()=>new Texture()},northernReach)
    skerries(terrain)
    const area = addSundsvik(rock,hidden)
    const ridge = new Group()
    channel(terrain,ridge,rock)
    await t.test('Tät dimma bara i den öppna kanalens sista del',async()=>{
        const {sundsvikMist} = await import('../src/world/sundsvik-mist.ts')
        const scene = new Scene()
        scene.fog = new FogExp2(0xd6e8f0,.0057)
        const update = sundsvikMist(scene,area)
        function density(point,revealed=true) {
            update(point,revealed,0)
            assert.equal(scene.children.some(m=>m.visible),scene.fog.density>.0057)
            return scene.fog.density
        }
        assert.equal(density(area.toWorld(0,52),false),.0057)
        const edge = density(area.toWorld(0,68))
        assert.ok(edge>.0057 && edge<density(area.toWorld(4,52)))
        assert.ok(density(area.toWorld(0,2.8,5.9))<.003)
        for (const point of [area.berth,area.toWorld(0,82),area.toWorld(23,52)]) {
            assert.equal(density(point),.0057)
        }
    })
    const map = collisionMap(terrain,world.stations,northernReach)
    const closed = map.closedMap(ridge,outerReach)
    await t.test('Fri infart förbi boj 6 mot Skärgårdsbyn före avslöjandet',()=>{
        const [x,z] = world.start, [u,v] = world.startAim
        const [bx,bz] = world.stations.find(s=>s.id===6).position
        const distance = Math.hypot(bx-x,bz-z)
        assert.ok(distance>10 && distance<60)
        const angle = Math.atan2(x-u,z-v)
        assert.ok(Math.cos(angle-Math.atan2(x-bx,z-bz))>.95,'Boj 6 ska synas framför båten')
        const route = routePlanner(closed)
        const village = areas.find(a=>a.dock.name==='Skärgårdsbyn')
        route.target({position:[village.berth.x,village.berth.z]},village.dock.radius)
        const next = route.path({x,z})[1]
        assert.ok(next && Math.cos(angle-Math.atan2(x-next.x,z-next.z))>.99)
        for(let i=0;i<=100;i++) assert.ok(!closed.blocked(x+(u-x)*i/100,z+(v-z)*i/100,5))
        for(const station of world.stations) {
            route.target(station)
            assert.ok(route.path({x,z}).length>=2,`Fri väg till boj ${station.id}`)
        }
    })
    await t.test('Klippor stänger kanalen och sjökortets norra gräns döljer viken',()=>{
        const planner = routePlanner(closed)
        planner.target({position:[area.berth.x,area.berth.z]},area.dock.radius)
        assert.deepEqual(planner.path(areas[0].berth),[])
        assert.ok(closed.outside(area.berth.x,area.berth.z,0))
        for (let x=-15;x<=15;x+=.25) {
            const p = area.toWorld(x,74)
            assert.ok(closed(p,area.angle))
            assert.ok(!closed(area.toWorld(x,91),area.angle))
        }
        assert.ok(!closed.outside(area.toWorld(0,76).x,area.toWorld(0,76).z,1))
        assert.ok(closed(area.toWorld(0,76),area.angle),'Fysisk klippa innanför den gamla gränsen')
    })
    await t.test('Havet vid den tidigare spärren och norrut är fritt även före slutgåtan',()=>{
        for (let z=-178;z>=-300;z--) {
            for (const x of [-28,-15,-5,0]) {
                assert.ok(!closed.blocked(x,z,3),'Hinder vid '+x+', '+z)
            }
        }
    })
    terrain.add(rock)
    map.addTerrain(rock)
    await t.test('Båda kanalbankarna är sammanhängande och stänger genvägar till bryggan',()=>{
        for (let z=24;z<=76;z+=.5) {
            assert.equal(map(area.toWorld(4,z),area.angle),false)
            for (const side of [-1,1]) {
                let hit = false
                for (let x=9;x<25;x++) hit ||= map(area.toWorld(side*x,z),area.angle)
                assert.ok(hit)
            }
        }
    })
    const pier = area.toWorld(0,14)
    assert.equal(map.land(pier.x,pier.z,1),false)
    map.addTerrain(hidden)
    assert.equal(map.land(pier.x,pier.z,1),true)
    await t.test('Alla bojar kan nås, trafiken ligger i öppet vatten och klipporna inom kartgränsen',async()=>{
        const {shippingLane} = await import('../src/world/traffic.ts')
        const {default:life} = await import('../src/world/life.json',{with:{type:'json'}})
        for (const {points} of life.routes) {
            const lane = shippingLane(points)
            for (const p of lane.getSpacedPoints(Math.ceil(lane.getLength()*2))) assert.equal(map.blocked(p.x,p.z,5),false)
        }
        const routes = routePlanner(map)
        for (const station of world.stations) {
            routes.target(station)
            assert.ok(routes.path(area.berth).length>=2,`Boj ${station.id}`)
        }
        const v = new Vector3()
        rock.traverse(mesh=>{
            if (!mesh.isMesh) return
            const attr = mesh.geometry.attributes.position
            for (let i=0;i<attr.count;i++) {
                v.fromBufferAttribute(attr,i).applyMatrix4(mesh.matrixWorld)
                assert.equal(map.outside(v.x,v.z,5),false)
            }
        })
    })
    await t.test('Ingen terräng skär genom entrén, rummen eller trappan',()=>{
        const ray = new Raycaster(undefined,new Vector3(0,-1,0),0,8-1.2)
        for (let z=-4.4;z<=5.5;z+=.4) {
            const width = z<4 ? 3.6 : 1.2
            for (let x=-width;x<=width;x+=.4) {
                ray.ray.origin.copy(area.toWorld(x,z,8))
                assert.equal(ray.intersectObject(terrain).length,0,`Terräng vid x=${x}, z=${z}`)
            }
        }
    })
    const {berth,dock,angle} = area
    await t.test('Följekameran stannar framför fasaden vid avgång även i stående format',()=>{
        for (const aspect of [16/9,9/16]) {
            const boat = new Group(), camera = new PerspectiveCamera(48,aspect,.15,1000)
            boat.position.copy(berth)
            const motion = new Motion()
            motion.heading = motion.cameraAngle = angle+Math.PI
            const trip = landing([area],boat,motion,camera)
            trip.update(0,0,new Set(),map)
            assert.ok(camera.position.distanceTo(berth)>6,'Båten ska fortfarande synas')
            const local = camera.position.clone().sub(area.toWorld(0,0)).applyAxisAngle(new Vector3(0,1,0),-angle)
            assert.ok(local.z>4.5,`Kamera vid fasaden: ${local.z}`)
            boat.position.copy(area.toWorld(4,35))
            trip.update(0,0,new Set(),map)
            assert.ok(camera.position.distanceTo(boat.position)>10,'Fullt avstånd på öppet vatten')
        }
    })
    await t.test('Synliga klippor före säkerhetsgränsen på hela det farbara havet',()=>{
        for (const sea of [closed,map]) {
            const bottom = limit+2, width = bottom*2, start = bottom*width+width/2
            const visited = new Uint8Array(width*(width+sea.north))
            const queue = [start]
            visited[start] = 1
            for (let i=0;i<queue.length;i++) {
                for (const step of [-1,1,-width,width]) {
                    const k = queue[i]+step
                    if (visited[k]) continue
                    visited[k] = 1
                    const x = k%width-width/2, z = bottom-Math.floor(k/width)
                    if (sea.outside(x,z,2)) assert.fail('Öppen kartkant vid '+x+', '+z+' norr '+sea.north)
                    if (!sea.land(x,z,.75)) queue.push(k)
                }
            }
            assert.ok(queue.length>100000)
            assert.equal(!!visited[(bottom-Math.round(berth.z))*width+width/2+Math.round(berth.x)],sea===map)
        }
    })
    await t.test('Ytterklippornas kollisionskant följer den synliga vattenlinjen',()=>{
        const cliffs = [...terrain.children.filter(child=>child.userData.waterline),ridge]
        const ray = new Raycaster(new Vector3(),new Vector3(0,-1,0),0,12)
        for (let i=0;i<32;i++) {
            const angle = i*Math.PI/16
            let hit = false
            for (let d=Math.cos(angle)<-.75 ? 202 : 155;d<350;d+=.4) {
                const x = (Math.floor(Math.sin(angle)*d*2.5)+.5)/2.5
                const z = (Math.floor(Math.cos(angle)*d*2.5)+.5)/2.5
                if (!closed.land(x,z,.01)) continue
                ray.ray.origin.set(x,12,z)
                assert.ok(ray.intersectObjects(cliffs).length,'Osynligt stopp vid '+x+', '+z)
                hit = true
                break
            }
            assert.ok(hit,'Ingen synlig ytterklippa i riktning '+i)
        }
    })
    await t.test('Båten kan backa loss efter sned kontakt med en klippa',()=>{
        const boat = new Group(), camera = new PerspectiveCamera(), motion = new Motion()
        const contact = (p,h)=>p.z+Math.abs(Math.sin(h))*3>0 && p.x>-.25*p.z
        const keys = new Set(['KeyS','KeyA'])
        motion.steering = 1
        for (let i=0;i<80;i++) {
            motion.update(.025,i*.025,keys,boat,camera,contact)
            assert.ok(!contact(boat.position,motion.heading))
        }
        assert.ok(boat.position.z>1)
    })
    await t.test('Backa från ytterklipporna i alla väderstreck före avslöjandet',()=>{
        const camera = new PerspectiveCamera(), gas = new Set(['KeyW']), reverse = new Set(['KeyS'])
        for (let i=0;i<32;i++) {
            const boat = new Group(), motion = new Motion()
            motion.heading = i*Math.PI/16
            const dx = -Math.sin(motion.heading), dz = -Math.cos(motion.heading)
            const start = dz<-.75 ? 202 : 155
            boat.position.set(dx*start,0,dz*start)
            assert.ok(!closed(boat.position,motion.heading),'Start '+i)
            motion.speed = 13
            for (let j=0;j<750 && motion.speed;j++) motion.update(.025,j*.025,gas,boat,camera,closed)
            assert.equal(motion.speed,0,'Stopp vid klippa '+i)
            const before = boat.position.clone()
            for (let j=0;j<100;j++) {
                motion.update(.025,j*.025,reverse,boat,camera,closed)
                assert.ok(!closed(boat.position,motion.heading))
            }
            assert.ok(before.distanceTo(boat.position)>3,'Fastnade vid klippa '+i)
        }
    })
    const planner = routePlanner(map)
    await t.test('Fri rutt från och till alla fem bryggor, öppet vatten söderifrån',()=>{
        const destinations = [...areas,area]
        for (const to of destinations) {
            const {x,z} = to.berth
            planner.target({position:[x,z]},to.dock.radius)
            for (const from of destinations) {
                if (from===to) continue
                const route = planner.path(from.berth)
                assert.ok(route.length>=2,`${from.dock.name} till ${to.dock.name}`)
                const last = route.at(-1)
                assert.ok(Math.hypot(x-last.x,z-last.z)<=to.dock.radius)
                assert.equal(map.blocked(last.x,last.z,5),false)
                if (to===area) {
                    assert.ok(from.berth.distanceTo(to.berth)>130,`Avskild vik från ${from.dock.name}`)
                    for (let i=1;i<route.length-1;i++) {
                        const a = route[i-1], b = route[i], c = route[i+1]
                        if (Math.hypot(b.x-x,b.z-z)>18) continue
                        const turn = Math.atan2(c.x-b.x,c.z-b.z)-Math.atan2(b.x-a.x,b.z-a.z)
                        assert.ok(Math.cos(turn)>.8,`För skarp sväng i inloppet från ${from.dock.name}`)
                    }
                }
                const boat = new Group()
                boat.position.set(last.x,0,last.z)
                const trip = landing([to],boat,new Motion(),new PerspectiveCamera())
                assert.equal(trip.prompt(),'dock',`${from.dock.name} till ${to.dock.name}`)
            }
        }
        for (let d=0;d<=72;d+=.25) {
            const p = area.toWorld(4,14+d)
            assert.equal(map(p,angle),false,`Inlopp ${d}`)
            if (d>=6) assert.equal(map.blocked(p.x,p.z,5),false,`Marginal ${d}`)
        }
    })
    await t.test('Havsbot syns från fönstret och kan nås utan att blockera bryggan',async()=>{
        const {harborbotBoat} = await import('../src/world/harborbot.ts')
        const visitor = harborbotBoat(area,new Texture())
        const eye = area.toWorld(0,2.8,5.9)
        assert.equal(visitor.update(0,eye),false)
        assert.ok(visitor.boat.visible)
        const target = visitor.boat.position.clone().add(new Vector3(0,1.5,0))
        const ray = new Raycaster(eye,target.clone().sub(eye).normalize(),0,eye.distanceTo(target))
        assert.equal(ray.intersectObjects([terrain,hidden]).length,0)
        map.addTerrain(visitor.boat)
        assert.ok(map(visitor.boat.position,angle))
        const routes = routePlanner(map)
        routes.target({position:[berth.x,berth.z]},dock.radius)
        for (const from of areas) {
            const route = routes.path(from.berth)
            assert.ok(route.length>=2)
            for (let i=1;i<route.length;i++) {
                const a = route[i-1], b = route[i]
                const steps = Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)*2)
                for (let j=0;j<=steps;j++) {
                    const p = new Vector3(a.x+(b.x-a.x)*j/steps,0,a.z+(b.z-a.z)*j/steps)
                    if (p.distanceTo(berth)<60) assert.ok(!map(p,Math.atan2(a.x-b.x,a.z-b.z)))
                }
            }
        }
        const boat = new Group(), trip = landing([area],boat,new Motion(),new PerspectiveCamera())
        for (let z=14;z<=24;z+=.25) assert.ok(!map(area.toWorld(4,z),angle))
        boat.position.copy(area.toWorld(4,23))
        assert.ok(!trip.prompt())
        assert.ok(visitor.update(1,boat.position))
        assert.ok(!visitor.update(2,area.toWorld(4,36)))
    })
    await t.test('Från båt genom dörr till övervåning, fri sikt, båda skåpen och tillbaka',()=>{
        const boat = new Group(), camera = new PerspectiveCamera(48)
        boat.position.copy(berth)
        const motion = new Motion(), trip = landing([area],boat,motion,camera)
        motion.heading = angle
        const keys = new Set()
        let [x,z] = dock.landing, time = 0
        function go(u=x,v=z) {
            const n = Math.ceil(Math.hypot(u-x,v-z)/.04) || 100
            keys.stick = {right:(u-x)/(.04*n),forward:(z-v)/(.04*n)}
            for (let i=0;i<n;i++) {
                trip.update(.025,time+=.025,keys,map)
                assert.equal(map(boat.position,motion.heading),false,`Båten fri vid ${time}`)
            }
            assert.ok(camera.position.distanceTo(area.toWorld(u,v,camera.position.y))<.001,`Gång till ${u},${v}`)
            x=u; z=v
        }
        assert.equal(trip.prompt(),'dock')
        assert.ok(trip.interact())
        for (const point of summitPath) {
            go(...point)
            if (trip.prompt()==='openDoor') {
                assert.equal(area.floor(0,4),undefined)
                assert.ok(trip.interact())
                go()
            }
        }
        assert.ok(camera.position.y>5.8)
        assert.equal(area.floor(-2.85,-3.96,undefined,4.2),undefined)
        assert.equal(area.floor(-2.85,-3.96,undefined,1.2),1.2)
        const light = world.islands.find(i=>i.kind==='light')
        const lantern = new Vector3(light.position[0],light.height+11.2,light.position[1])
        const beam = new Raycaster(camera.position,lantern.clone().sub(camera.position).normalize(),0,camera.position.distanceTo(lantern)-2)
        assert.equal(beam.intersectObjects([terrain,hidden]).length,0,'Fri sikt genom fönstret till fyren')
        assert.deepEqual(area.targets.map(t=>t.id),['case-a','case-b','window'])
        for (const target of area.targets.slice(0,2)) {
            go(target.x,-2.4)
            assert.equal(trip.prompt(),target.id)
            assert.equal(area.floor(target.x,target.z,undefined,4.2),undefined)
        }
        go(0,2.8)
        trip.look(Math.PI/.0023,0)
        assert.equal(trip.prompt(),'window','Fönstret nås när spelaren tittar mot fyren')
        trip.look(-Math.PI/.0023,0)
        for (const point of summitPath.toReversed()) go(...point)
        assert.equal(trip.prompt(),'board')
        assert.ok(trip.interact())
        assert.equal(trip.mode,'boat')
    })
})
