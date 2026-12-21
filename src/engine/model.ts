import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Bake solid parts into one vertex-coloured mesh per model.
export function model() {
    const parts: T.BufferGeometry[] = []
    function add(shape: T.BufferGeometry, color: number, x = 0, y = 0, z = 0) {
        const g = shape.index ? shape.toNonIndexed() : shape
        g.deleteAttribute('uv')
        g.translate(x, y, z)
        g.computeVertexNormals()
        const rgb = new T.Color(color)
        const colors = new Float32Array(g.attributes.position.count * 3)
        for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i)
        g.setAttribute('color', new T.BufferAttribute(colors, 3))
        parts.push(g)
    }
    function box(color: number, x: number, y: number, z: number, w: number, h: number, d: number, tilt = 0) {
        add(new T.BoxGeometry(w,h,d).rotateX(tilt),color,x,y,z)
    }
    function rod(color: number, a: number[], b: number[], radius = .018) {
        const start = new T.Vector3(...a)
        const end = new T.Vector3(...b)
        const mid = start.clone().lerp(end,.5)
        const g = new T.CylinderGeometry(radius,radius,start.distanceTo(end),8)
        g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),end.sub(start).normalize()))
        add(g,color,mid.x,mid.y,mid.z)
    }
    function finish() {
        return new T.Mesh(mergeGeometries(parts), new T.MeshStandardMaterial({
            vertexColors: true, side: T.DoubleSide, roughness: .68
        }))
    }
    return {add,box,rod,finish}
}
