import * as T from 'three'

// Positions and sight lines in the existing archipelago, in world metres.
const shots = [
    [4,58,23, 9,1,-67],
    [109,12,17, 78,10,4],
    [21,18,-109, 46,5,-139],
    [8,10,51, 14,5,78],
    [10,9,-37, 24,8,-61]
]

export function flyover(boat:T.Vector3) {
    const view = new T.PerspectiveCamera(48,1,.15,1000)
    const end = new T.Vector3()
    const path = new T.CatmullRomCurve3([
        new T.Vector3(boat.x+56,43,boat.z+34),new T.Vector3(boat.x+53,34,boat.z+8),
        new T.Vector3(boat.x+42,23,boat.z-12),new T.Vector3(boat.x+26,13,boat.z-17),
        new T.Vector3(boat.x+15,7,boat.z-13),end
    ],false,'catmullrom',.42)
    function title(time:number,aspect:number) {
        view.aspect = aspect
        view.position.set(10+19*Math.sin(time*.042),41+3*Math.sin(time*.055),19)
        view.lookAt(19,4,-71)
        view.updateProjectionMatrix()
        return view
    }
    function flight(camera:T.PerspectiveCamera,t:number) {
        end.copy(camera.position)
        view.aspect = camera.aspect
        view.updateProjectionMatrix()
        path.getPoint(t,view.position)
        view.lookAt(boat.x,1.4,boat.z)
        view.quaternion.slerp(camera.quaternion,T.MathUtils.smoothstep(t,.82,1))
        return view
    }
    function photograph(index:number,camera:T.PerspectiveCamera) {
        if (index===shots.length) flight(camera,0)
        else {
            const [x,y,z,tx,ty,tz] = shots[index]
            view.position.set(x,y,z)
            view.lookAt(tx,ty,tz)
        }
        view.aspect = 1.5
        view.updateProjectionMatrix()
        return view
    }
    return {title,flight,photograph}
}
