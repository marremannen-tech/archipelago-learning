import { Vector4 } from 'three'

// X/Z frequency, angular speed and amplitude, shared by GLSL and hull sampling.
export const waves = [
    new Vector4(.65, .94, 1.35, .055),
    new Vector4(-1.2, 1.35, 1.8, .027),
    new Vector4(.19, -.43, .85, .085)
]

export function heightAt(x: number, z: number, time: number) {
    let y = 0
    for (const wave of waves) {
        y += wave.w * Math.sin(x * wave.x + z * wave.y + time * wave.z)
    }
    return y
}
