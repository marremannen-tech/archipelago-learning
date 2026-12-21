import * as T from 'three'
import fragmentShader from '../shaders/wake.frag.glsl?raw'
import { heightAt } from './waves'

// Sample the actual stern path so that old foam stays behind during turns.
const rows = 58
const columns = 17
const interval = .06
const lifetime = (rows - 2) * interval

export function createWake(scene: T.Scene, grain: T.Texture) {
    const history = Array.from({ length: rows }, () => ({
        x: 0, z: 0, angle: 0, time: -Infinity, power: 0
    }))
    const geometry = new T.PlaneGeometry(1, 1, columns - 1, rows - 1)
    const positions = geometry.getAttribute('position') as T.BufferAttribute
    positions.setUsage(T.DynamicDrawUsage)
    const foam = new T.BufferAttribute(new Float32Array(rows * columns * 3), 3)
    foam.setUsage(T.DynamicDrawUsage)
    geometry.setAttribute('foam', foam)
    const material = new T.ShaderMaterial({
        uniforms: { grain: { value: grain }, time: { value: 0 } },
        transparent: true, depthWrite: false, side: T.DoubleSide,
        vertexShader: `attribute vec3 foam;
            varying vec3 trail;
            varying vec2 world;
            void main() {
                world = position.xz;
                trail = foam;
                gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
            }`,
        fragmentShader
    })
    material.forceSinglePass = true
    const mesh = new T.Mesh(geometry, material)
    mesh.frustumCulled = false
    scene.add(mesh)

    let nextSample = 0
    return (time: number, boat: T.Group, speed: number) => {
        const head = history[0]
        head.time = time
        head.angle = boat.rotation.y
        head.x = boat.position.x + Math.sin(head.angle) * 2.45
        head.z = boat.position.z + Math.cos(head.angle) * 2.45
        head.power = T.MathUtils.smoothstep(speed, .2, 10)
        if (time >= nextSample) {
            history.unshift(Object.assign(history.pop()!, head))
            nextSample += interval
        }
        if (!history.some(s => s.power > 0 && time - s.time < lifetime)) {
            mesh.visible = false
            geometry.setDrawRange(0,0)
            return
        }
        material.uniforms.time.value = time

        let count = 0
        for (const sample of history) {
            const age = time - sample.time
            if (age > lifetime) break
            const width = 1.6 + age * (.7 + sample.power * 1.85)
            const dx = Math.cos(sample.angle) * width
            const dz = -Math.sin(sample.angle) * width
            for (let j = 0; j < columns; j++) {
                const lateral = 2 * j / (columns - 1) - 1
                const x = sample.x + lateral * dx
                const z = sample.z + lateral * dz
                const index = count * columns + j
                positions.setXYZ(index, x, heightAt(x, z, time) + .018, z)
                foam.setXYZ(index, lateral, age / lifetime, sample.power)
            }
            count++
        }
        mesh.visible = count > 1
        geometry.setDrawRange(0, Math.max(0, count - 1) * (columns - 1) * 6)
        positions.needsUpdate = foam.needsUpdate = true
    }
}
