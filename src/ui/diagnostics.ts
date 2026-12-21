import manifest from '../../package.json' with { type: 'json' }
import type { WebGLRenderer } from 'three'
import { levels } from '../engine/quality.ts'

export class Measurement {
    private intervals: number[] = []
    private second = 0
    private frames = 0
    elapsed = 0
    fps = 0
    lowest = Infinity
    slow = 0
    calls = 0
    triangles = 0

    get done() { return this.elapsed >= 60000 }

    add(ms:number, calls:number, triangles:number) {
        if (this.done || ms <= 0) return false
        this.intervals.push(ms)
        this.elapsed += ms
        if (ms > 50) this.slow++
        this.calls = Math.max(this.calls,calls)
        this.triangles = Math.max(this.triangles,triangles)
        this.frames++
        this.second += ms
        if (this.second < 1000 && !this.done) return false
        if (this.second >= 1000) {
            this.fps = this.frames * 1000 / this.second
            this.lowest = Math.min(this.lowest,this.fps)
            this.frames = this.second = 0
        }
        return true
    }

    summary() {
        const sorted = this.intervals.toSorted((a,b) => a-b)
        const times = [.5,.95,.99].map(p => sorted[Math.ceil(sorted.length*p)-1].toFixed(1))
        const average = sorted.length * 1000 / this.elapsed
        return [
            `${manifest.version} · ${(this.elapsed/1000).toFixed(1)} s · ${this.done ? 'Klar' : 'Mäter'}`,
            `FPS nu/medel/min  ${this.fps.toFixed(1)} / ${average.toFixed(1)} / ${this.lowest.toFixed(1)}`,
            `ms p50/95/99      ${times.join(' / ')}`,
            `Över 50 ms        ${this.slow} av ${sorted.length}`,
            `Max anrop/triang. ${this.calls} / ${this.triangles}`
        ]
    }
}

export function diagnostics() {
    const panel = document.querySelector('aside')!
    const button = document.querySelector('#stats')!
    let sample = new Measurement()
    let skip = true
    function toggle() {
        panel.hidden = !panel.hidden
        button.setAttribute('aria-pressed',String(!panel.hidden))
        sample = new Measurement()
        skip = true
        panel.textContent = 'Mäter…'
    }
    button.addEventListener('click',toggle)
    return {
        toggle,
        interrupt() {
            if (panel.hidden || sample.done) return
            sample = new Measurement()
            skip = true
            panel.textContent = 'Ny mätning vid fortsatt körning'
        },
        record(ms:number, renderer:WebGLRenderer, level:number, automatic:boolean) {
            if (panel.hidden || sample.done) return
            if (skip) {
                skip = false
                return
            }
            const { render, memory } = renderer.info
            if (!sample.add(ms,render.calls,render.triangles)) return
            const gl = renderer.getContext()
            const heap = (performance as Performance & {memory?: {usedJSHeapSize:number}}).memory
            panel.textContent = [
                ...sample.summary(),
                `Grafik            ${automatic ? 'Auto · ' : ''}${levels[level].label}`,
                `Anrop/trianglar   ${render.calls} / ${render.triangles}`,
                `WebGL (px)        ${gl.drawingBufferWidth} × ${gl.drawingBufferHeight}`,
                `Geometri/texturer ${memory.geometries} / ${memory.textures}`,
                `JS-heap           ${heap ? (heap.usedJSHeapSize/1048576).toFixed(1)+' MiB' : 'saknas'}`
            ].join('\n')
        }
    }
}
