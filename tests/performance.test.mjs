import test from 'node:test'
import assert from 'node:assert/strict'
import { Measurement } from '../src/ui/diagnostics.ts'
import { frameLoop } from '../src/engine/loop.ts'
import { Quality, pixelRatio } from '../src/engine/quality.ts'

test('Grafiknivåer använder rå bildtid, spärrtid och skilda trösklar',()=>{
    const q = new Quality()
    function run(ms,count) {
        for(let i=0;i<count;i++) q.observe(ms)
        return q.level
    }
    assert.equal(run(33.34,180),0)
    assert.equal(run(50,40),0)
    q.reset()
    assert.equal(run(50,40),0)
    assert.equal(run(50,40),1)
    assert.equal(run(50,100),1)
    assert.equal(run(50,80),2)
    assert.equal(run(20,749),2)
    assert.equal(run(20,1),1)
    q.select('0')
    assert.equal(run(80,200),0)
    q.select('auto')
    assert.equal(run(80,50),1)
    assert.equal(pixelRatio(1920,1080,2,0),1)
    assert.equal(pixelRatio(1080,1920,2,0),1)
    assert.equal(pixelRatio(1366,768,1,2),.7)
})

test('Råa bildtider, percentiler, toppvärden och avslutad minut',()=>{
    const sample = new Measurement()
    for (let i=0;i<100;i++) sample.add(i+1,100-i,i*3)
    assert.match(sample.summary()[2],/50\.0 \/ 95\.0 \/ 99\.0/)
    assert.equal(sample.slow,50)
    assert.equal(sample.calls,100)
    assert.equal(sample.triangles,297)
    sample.add(54950,1,1)
    assert(sample.done)
    sample.add(50,555,555)
    assert.equal(sample.elapsed,60000)
    assert.equal(sample.calls,100)
})

test('En enda slinga, stillbild vid paus, dold flik och återgång utan tidshopp',t=>{
    const queue = new Map()
    let id = 0, paused = true
    const draws = []
    const page = new EventTarget()
    globalThis.document = page
    globalThis.requestAnimationFrame = fn => { queue.set(++id,fn); return id }
    globalThis.cancelAnimationFrame = key => queue.delete(key)
    t.after(()=>{
        delete globalThis.document
        delete globalThis.requestAnimationFrame
        delete globalThis.cancelAnimationFrame
    })
    function tick(now) {
        assert.equal(queue.size,1)
        const [key,fn] = queue.entries().next().value
        queue.delete(key)
        fn(now)
    }
    const loop = frameLoop(()=>paused,(dt,ms)=>draws.push([dt,ms]),()=>{})
    tick(1)
    assert.equal(queue.size,0)
    loop.invalidate()
    loop.invalidate()
    tick(5000)
    assert.equal(queue.size,0)
    paused = false
    loop.sync()
    loop.sync()
    tick(6000)
    tick(6080)
    page.hidden = true
    page.dispatchEvent(new Event('visibilitychange'))
    loop.invalidate()
    assert.equal(queue.size,0)
    page.hidden = false
    page.dispatchEvent(new Event('visibilitychange'))
    tick(60000)
    tick(60016)
    paused = true
    loop.sync()
    assert.equal(queue.size,0)
    assert.deepEqual(draws,[[0,0],[0,0],[0,0],[.05,80],[0,0],[.016,16]])
})
