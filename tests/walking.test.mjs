import test from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, PerspectiveCamera, PlaneGeometry } from 'three'
import { groundHeight } from '../src/world/ground.ts'

test('Markhöjd följer sluttningar och skarvar men avvisar brant mark',()=>{
    const geometry = new BufferGeometry()
    geometry.setAttribute('position',new Float32BufferAttribute([
        0,1,0, 0,1,2, 2,2,2,
        0,1,0, 2,2,2, 2,2,0,
        2,2,0, 2,2,2, 3,3,0
    ],3))
    const sample = groundHeight(geometry)
    for (let i=0;i<=100;i++) {
        const x = i/50
        assert.ok(Math.abs(sample(x,x)-1-x*.5)<1e-6)
    }
    assert.equal(sample(1.5,.1),1.75)
    assert.equal(sample(2.2,.1),undefined)
    assert.equal(sample(-.1,1),undefined)
})

test('Löpning bromsas vid kanten, glider längs väggen och stoppas av lutande stam',async t=>{
    const hooks = registerHooks({
        resolve(s,c,next) {
            if (s.startsWith('.') && !s.endsWith('.ts')) s += '.ts'
            return next(s,c)
        }
    })
    t.after(()=>hooks.deregister())
    const {walkingArea} = await import('../src/world/walkable.ts')
    const {landing} = await import('../src/player/landing.ts')
    const {Motion} = await import('../src/player/motion.ts')
    const land = new Mesh(new PlaneGeometry(20,20).rotateX(-Math.PI/2).translate(0,2,0).toNonIndexed())
    const dock = {landing:[6.5,2],berth:[7,19],radius:7,maxKnots:3}
    const area = walkingArea(new Group(),land,14,2,dock,[{x:7,z:-3,endX:7.3,radius:.16}],{kind:'andebol',angle:0,paths:[[[6.5,2],[6.5,4]]]})
    assert.equal(area.surface(2,10),'wood')
    assert.equal(area.surface(6.5,2),'path')
    assert.equal(area.surface(8,2),'grass')
    assert.equal(area.floor(9.8,0),undefined)
    assert.equal(area.floor(9.6,0),2)
    assert.equal(area.floor(7.7,-3),undefined)
    assert.equal(area.floor(7.8,-3),2)
    assert.equal(area.floor(5.58,3.45),2)
    assert.equal(area.floor(5.52,3.39),undefined)
    for (const hz of [20,60,120]) {
        const boat = new Group(), camera = new PerspectiveCamera(48)
        boat.position.copy(area.berth)
        const trip = landing([area],boat,new Motion(),camera)
        assert.ok(trip.interact())
        const steps=[]
        function run(seconds,...codes) {
            const keys = new Set(codes)
            for (let i=0;i<seconds*hz;i++) {
                trip.update(1/hz,i/hz,keys,()=>false)
                if (trip.footstep) steps.push(trip.footstep)
            }
        }
        run(3)
        assert.deepEqual(steps,[])
        trip.look(.55/.0023,0)
        run(.5,'KeyS')
        assert.deepEqual(steps,['path'])
        run(.5,'KeyW')
        run(1,'KeyW','KeyA','ShiftLeft')
        assert.ok(camera.position.x>=5.64 && camera.position.x<5.72)
        assert.ok(Math.abs(camera.position.z-(2-3.8/Math.SQRT2))<.001)
        run(.4,'KeyD','ShiftLeft')
        run(1,'KeyW','ShiftLeft')
        assert.ok(camera.position.z>=-2.54 && camera.position.z< -2.46)
        run(1,'KeyD','ShiftLeft')
        assert.ok(camera.position.x<=9.7 && camera.position.x>9.62)
        assert.ok(steps.includes('grass'))
        steps.length=0
        run(1,'KeyD','ShiftLeft')
        assert.deepEqual(steps,[])
    }
})
