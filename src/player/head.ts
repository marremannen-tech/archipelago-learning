import * as T from 'three'
import { model } from '../engine/model'

export const fur = 0x15191f
const ink = 0x07090d, muzzle = 0x343941, white = 0xfff9e9, navy = 0x102947

export function driverHead() {
    const b = model()
    function oval(color:number,x:number,y:number,z:number,w:number,h:number,d:number) {
        b.add(new T.SphereGeometry(1,14,10).scale(w,h,d),color,x,y,z)
    }
    oval(fur,0,0,0,.219,.203,.206)
    oval(fur,0,-.08,.123,.18,.128,.151)
    oval(ink,0,-.131,.236,.109,.055,.107)
    oval(0xe97975,0,-.166,.294,.05,.031,.057)
    for (const side of [-1,1]) {
        oval(muzzle,side*.055,-.076,.247,.082,.069,.113)
        oval(white,side*.087,.038,.177,.046,.056,.031)
        oval(0x834f28,side*.083,.038,.201,.033,.042,.018)
        oval(ink,side*.081,.04,.213,.024,.033,.012)
        oval(white,side*.081-.008,.053,.224,.009,.01,.005)
        oval(muzzle,side*.088,.109,.145,.05,.014,.019)
    }
    oval(ink,0,-.026,.342,.073,.05,.045)
    oval(0x697887,-.018,-.002,.379,.022,.008,.004)

    // Flared sailor cap with a navy band and a brass anchor.
    b.add(new T.CylinderGeometry(.202,.177,.087,24),white,0,.203,0)
    b.add(new T.CylinderGeometry(.184,.18,.043,24),navy,0,.162,0)
    oval(white,0,.244,0,.201,.048,.201)
    oval(navy,0,.288,0,.032,.015,.032)
    const gold = 0xf9bd43
    b.add(new T.TorusGeometry(.011,.004,5,10),gold,0,.231,.203)
    b.rod(gold,[0,.222,.204],[0,.17,.204],.005)
    b.box(gold,0,.206,.204,.046,.009,.009)
    for (const side of [-1,1]) b.rod(gold,[0,.17,.204],[side*.034,.189,.204],.006)
    const head = b.finish()
    head.name = 'dog-head'

    const flap = model()
    flap.add(new T.SphereGeometry(1,12,8).scale(.058,.16,.09),0x0c0e14,0,-.115,0)
    flap.add(new T.SphereGeometry(1,12,8).scale(.065,.103,.098),fur,0,-.188,0)
    const ear = flap.finish()
    const ears = new T.InstancedMesh(ear.geometry,ear.material,2)
    ears.name = 'ears'
    ears.instanceMatrix.setUsage(T.DynamicDrawUsage)
    ears.boundingSphere = new T.Sphere(new T.Vector3(),.55)
    head.add(ears)
    const pivot = new T.Object3D()
    let phase = 0, wind = 0
    function flutter(dt:number,speed:number) {
        wind = T.MathUtils.damp(wind,Math.min(1,Math.abs(speed)/13),6,dt)
        phase += dt*(10+12*wind)
        for (let i=0;i<2;i++) {
            const side = i===0 ? -1 : 1
            pivot.position.set(side*.187,.094,-.018)
            pivot.rotation.set(wind*(1.16+.23*Math.sin(phase+i*1.7)),0,
                side*(.23+wind*(.44+.15*Math.sin(phase*.73+i))),'XYZ')
            pivot.updateMatrix()
            ears.setMatrixAt(i,pivot.matrix)
        }
        ears.instanceMatrix.needsUpdate = true
    }
    flutter(0,0)
    return {head,flutter}
}
