import * as T from 'three'
import { waves } from './waves'
import { oceanGrid } from './ocean-grid'
import { createWake } from './wake'
import { levels } from '../engine/quality'
import type { Island } from './island'
import sky from '../shaders/sky.glsl?raw'
import vertexShader from '../shaders/ocean.vert.glsl?raw'
import fragmentShader from '../shaders/ocean.frag.glsl?raw'

export function environment(scene: T.Scene, islands: Island[]) {
    const data = new Uint8Array(256 * 256 * 4)
    let seed = 7381
    for (let i = 0; i < data.length; i++) {
        seed = Math.imul(seed,1664525) + 1013904223 | 0
        data[i] = seed >>> 24
    }
    const grain = new T.DataTexture(data, 256, 256)
    grain.wrapS = grain.wrapT = T.RepeatWrapping
    grain.generateMipmaps = true
    grain.minFilter = T.LinearMipMapLinearFilter
    grain.magFilter = T.LinearFilter
    grain.needsUpdate = true

    const wake = createWake(scene, grain)
    const sun = new T.Vector3(.62, .56, -1).normalize()
    // Reserve a disabled shoreline so opening the channel doesn't require recompiling the ocean.
    const hiddenShore = new T.Vector3(0,0,-1000)
    const uniforms = {
        waves: { value: waves }, speed: { value: 0 }, qualityLevel: { value: 0 },
        grain: { value: grain }, sun: { value: sun }, time: { value: 0 },
        islands: { value: [...islands.map(i => new T.Vector3(...i.position, i.radius)),hiddenShore] },
        buoy: { value: new T.Vector2() },
        boat: { value: new T.Vector2() }, axis: { value: new T.Vector2() }
    }
    const dome = new T.Mesh(new T.SphereGeometry(850, 32, 16), new T.ShaderMaterial({
        uniforms, side: T.BackSide, depthWrite: false, fragmentShader: sky,
        vertexShader: `varying vec3 direction;
            void main(){
                direction = position;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
            }`
    }))
    dome.renderOrder = 10
    const grids: T.PlaneGeometry[] = []
    function gridFor(level:number) {
        return grids[level] ??= oceanGrid(levels[level].segments)
    }
    const sea = new T.Mesh(gridFor(0), new T.ShaderMaterial({
        uniforms, vertexShader, fragmentShader, defines: { ISLAND_COUNT: uniforms.islands.value.length }
    }))
    sea.renderOrder = 5
    const light = new T.DirectionalLight(0xffe9c8, 2.82)
    light.position.copy(sun)
    scene.add(dome, sea, light, new T.HemisphereLight(0xdceeff, 0x9aabc2, 2.02))
    scene.fog = new T.FogExp2(0xd6e8f0, .0057)
    function reveal(island:Island) {
        hiddenShore.set(...island.position,island.radius)
    }
    function update(time:number, camera:T.Camera, boat:T.Group, speed:number, buoy:[number,number],
        level:number, walking:boolean) {
        // Reuse the medium water mesh on foot to leave room for nearby vegetation.
        sea.geometry = gridFor(walking ? Math.max(1,level) : level)
        uniforms.qualityLevel.value = level
        uniforms.buoy.value.set(...buoy)
        wake(time, boat, speed)
        uniforms.speed.value = speed
        dome.position.copy(camera.position)
        sea.position.set(camera.position.x, 0, camera.position.z)
        uniforms.time.value = time
        uniforms.boat.value.set(boat.position.x, boat.position.z)
        uniforms.axis.value.set(Math.sin(boat.rotation.y), Math.cos(boat.rotation.y))
    }
    return Object.assign(update,{reveal})
}
