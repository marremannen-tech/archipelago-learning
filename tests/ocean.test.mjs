import test from 'node:test'
import assert from 'node:assert/strict'
import { levels } from '../src/engine/quality.ts'
import { oceanGrid } from '../src/world/ocean-grid.ts'
import { waves } from '../src/world/waves.ts'

test('Alla havsnät bevarar vågor nära båten och filtrerar för grova celler',()=>{
    for (const {segments:n} of levels) {
        const grid = oceanGrid(n)
        const { position:p,waveWeight:w } = grid.attributes
        assert.equal(grid.index.count,6*n*n)
        assert.equal(w.itemSize,waves.length)
        assert.equal(p.getZ(0),-578)
        assert.equal(p.getZ(p.count-1),578)
        const center = (p.count-1)/2
        for (const stride of [1,n+1]) {
            const coord = i=>stride===1 ? p.getX(i) : p.getZ(i)
            for (const [k,wave] of waves.entries()) {
                const frequency = Math.abs(stride===1 ? wave.x : wave.y)
                let previous = 1
                for (let j=0;j<=n/2;j++) {
                    const i = center+j*stride
                    const value = w.getComponent(i,k)
                    assert.equal(value,w.getComponent(center-j*stride,k))
                    assert.ok(value<=previous)
                    if (coord(i)<=13) assert.equal(value,1)
                    if ((coord(i)-coord(i-stride))*frequency>=Math.PI) assert.equal(value,0)
                    previous = value
                }
            }
        }
        grid.dispose()
    }
})
