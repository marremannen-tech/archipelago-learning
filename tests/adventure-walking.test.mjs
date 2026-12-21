import test from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { Group, PerspectiveCamera, Texture } from 'three'
import world from '../public/worlds/archipelago.json' with {type:'json'}

async function visitVillage(t) {
    const hooks = registerHooks({
        resolve(s,c,next) {
            if (s.startsWith('.') && !/\.(ts|json)$/.test(s)) s += '.ts'
            return next(s,c)
        }
    })
    t.after(()=>hooks.deregister())
    const {landscape} = await import('../src/world/island.ts')
    const {addAdventureProps} = await import('../src/world/adventure-props.ts')
    const {landing} = await import('../src/player/landing.ts')
    const {Motion} = await import('../src/player/motion.ts')
    const village = world.islands.find(i=>i.dock?.name==='Skärgårdsbyn')
    const terrain = new Group()
    const [area] = landscape(terrain,[village],{load:()=>new Texture()}).areas
    const boat = new Group(), camera = new PerspectiveCamera(48)
    boat.position.copy(area.berth)
    const trip = landing([area],boat,new Motion(),camera)
    const input = new Set()
    function go(n,right=0,forward=0) {
        input.stick = {right,forward}
        for (let i=0;i<n;i++) trip.update(.025,.025*i,input,()=>false)
    }
    assert.equal(trip.prompt(),'dock')
    assert.ok(trip.interact())
    go(100)
    assert.equal(trip.prompt(),'board')
    go(60,1)
    return {area,terrain,trip,go,addAdventureProps,camera}
}

test('Kontorets dörr skyddar passagen, går att öppna inifrån och tillåter återgång till båten',async t=>{
    const {area,trip,go,addAdventureProps} = await visitVillage(t)
    addAdventureProps(area)
    assert.equal(area.floor(-1.75,-2.9),undefined,'arkivskåpet')
    assert.equal(area.floor(3,0),undefined,'fönstret är inte en passage')
    assert.equal(area.floor(0,3.5),undefined,'stängd dörr')
    go(620,0,1)
    assert.equal(trip.prompt(),'openDoor')
    assert.ok(trip.interact())
    assert.equal(trip.takeSound(),'hinge')
    go(12,0,1)
    assert.equal(trip.interact(),false,'upprepade tryck under rörelse')
    assert.equal(area.floor(0,3.5),undefined)
    go(24)
    assert.equal(area.floor(0,3.5),area.floor(0,4))
    assert.equal(area.floor(-.54,2.8),undefined,'öppet dörrblad')
    go(12,0,1)
    trip.look(Math.PI/.0023,0)
    assert.equal(trip.prompt(),'stepBack')
    assert.equal(trip.interact(),false)
    go(39,0,-1)
    const open = trip.ambience()
    assert.ok(open<1)
    assert.equal(trip.prompt(),'closeDoor')
    assert.ok(trip.interact())
    go(36)
    assert.equal(trip.takeSound(),'shut')
    assert.ok(trip.ambience()<open)
    assert.equal(trip.prompt(),'openDoor')
    assert.ok(trip.interact())
    go(36)
    go(664,0,1)
    assert.equal(trip.ambience(),1)
    go(60,1)
    assert.equal(trip.prompt(),'board')
    assert.ok(trip.interact())
    assert.equal(trip.mode,'boat')
})

test('Möblerna lämnar en gång till skåpet och lådan öppnas bara på säkert avstånd',async t=>{
    const {area,trip,go,camera} = await visitVillage(t)
    for (const [x,z] of [[1.38,-.65],[1.38,.22],[.14,-3.12],[-2.36,1.22],[2.36,2.58]]) {
        assert.equal(area.floor(x,z),undefined)
    }
    go(620,0,1)
    trip.interact()
    go(24)
    go(107,0,1)
    go(44,-1)
    trip.look(0,160)
    go(1)
    const eye = camera.position.clone(), view = camera.quaternion.clone()
    function checkView() {
        assert.ok(camera.position.distanceTo(eye)<.001,'Kameran ska stanna vid skåpet')
        assert.ok(camera.quaternion.angleTo(view)<.001,'Blicken ska stanna på lådan')
    }
    assert.equal(trip.prompt(),'cabinet')
    assert.ok(trip.interact())
    assert.equal(trip.takeSound(),'drawer')
    go(9,0,1)
    checkView()
    assert.ok(area.drawer.position.z>0)
    assert.equal(trip.takeArchive(),undefined)
    assert.equal(trip.interact(),false)
    go(15)
    checkView()
    assert.ok(trip.takeArchive().text.includes('arbetsordrar'))
    assert.equal(trip.takeArchive(),undefined)
    go(1)
    checkView()
    assert.equal(trip.takeSound(),'drawer')
    go(22)
    checkView()
    assert.equal(trip.takeSound(),undefined)
    assert.equal(area.drawer.position.z,0)
    go(46,0,1)
    trip.look(0,210)
    assert.equal(trip.prompt(),'stepBackDrawer')
    assert.equal(trip.interact(),false)
    go(46,0,-1)
    trip.look(0,-210)
    assert.ok(trip.interact())
})

test('Från bryggan till anslaget och brevlådan i Skärgårdsbyn',async t=>{
    const {area,terrain,trip,go,addAdventureProps} = await visitVillage(t)
    assert.ok(area.floor(-2.15,9.25))
    assert.ok(area.floor(2.55,4.45))
    const correct = addAdventureProps(area)
    const board = area.targets.find(t=>t.id==='board-01')
    const mail = area.targets.find(t=>t.id==='mailbox-01')
    for (const target of area.targets) assert.equal(area.floor(target.x,target.z),undefined)
    const frame = terrain.getObjectByName('board-01')
    for (const state of [true,true,false]) {
        correct(state)
        assert.deepEqual(frame.children.map(m=>m.visible),[!state,state])
    }
    assert.equal(area.obscured(2.55,-5,mail),true,'Husvägg skymmer')
    assert.equal(area.obscured(-2.15,11,board),false)
    go(405,0,1)
    go(54,-1)
    assert.equal(trip.prompt(),'','Utanför räckhåll')
    go(30,0,1)
    assert.equal(trip.prompt(),'board-01')
    trip.look(0,500)
    assert.equal(trip.prompt(),'','Blicken mot marken')
    trip.look(Math.PI/.0023,-500)
    assert.equal(trip.prompt(),'','Blicken mot båten')
    trip.look(-Math.PI/.0023,0)
    go(54,1)
    go(100,0,1)
    go(54,-1)
    trip.look(Math.PI/.0023,0)
    assert.equal(trip.prompt(),'','Anslagets baksida')
    trip.look(-Math.PI/.0023,0)
    go(118,1)
    assert.equal(trip.prompt(),'mailbox-01')

    const {landingControls} = await import('../src/ui/landing-controls.ts')
    const button = new EventTarget()
    globalThis.document = Object.assign(new EventTarget(),{
        querySelector:selector=>selector==='#dock' ? button : {},
        body:{classList:{toggle(){}}}
    })
    t.after(()=>{delete globalThis.document})
    const opened = []
    let paused = false
    const controls = landingControls(trip,new EventTarget(),()=>{},()=>paused,()=>{},{},id=>{
        opened.push(id)
        paused = true
    })
    controls.update()
    assert.equal(button.hidden,false)
    button.dispatchEvent(new Event('click'))
    assert.equal(controls.interact(),false)
    paused = false
    assert.ok(controls.interact())
    assert.deepEqual(opened,['mailbox-01','mailbox-01'])
})
