import * as T from 'three'
import { model } from '../engine/model'
import type { Island } from './island'

const linen = 0xfff2d5, iron = 0x364952, oak = 0x795034

// Work in dock coordinates, with the outer edge facing local +Z.
export function harbour({kind,radius,height,frontAngle,angle,robot}:Island) {
    const b = model()
    const summer = kind==='andebol'
    const end = summer ? radius*.86+1.65 : (kind==='english-house' ? 20.6 : radius*.86)+7

    function rope(x:number,z:number,toX:number,toZ:number,y:number) {
        const curve = new T.QuadraticBezierCurve3(
            new T.Vector3(x,y,z),new T.Vector3((x+toX)/2,y-.49,(z+toZ)/2),
            new T.Vector3(toX,y,toZ))
        b.add(new T.TubeGeometry(curve,6,.026,5),0xd6bc8e)
    }

    function ring(x:number,y:number,z:number) {
        b.box(oak,x,y-.25,z-.11,.14,1.35,.14)
        b.box(linen,x,y+.44,z-.11,.17,.06,.17)
        for(let i=0;i<4;i++) {
            const a = i*Math.PI/2-.16
            b.add(new T.TorusGeometry(.343,.087,6,2,.32).rotateZ(a),linen,x,y,z)
            b.add(new T.TorusGeometry(.343,.087,6,7,Math.PI/2-.32).rotateZ(a+.32),
                0xf04a18,x,y,z)
        }
    }

    function fender(x:number,z:number,y:number) {
        b.box(iron,x,y+.07,z-.22,.35,.075,.09)
        b.box(iron,x,y+.026,z-.22,.1,.06,.1)
        b.rod(linen,[x,y+.09,z-.22],[x,y-.13,z],.018)
        b.add(new T.CapsuleGeometry(.103,.31,2,7),0xe2eef1,x,y-.36,z)
        b.add(new T.CylinderGeometry(.104,.104,.09,7),0x255375,x,y-.215,z)
    }

    function bench(x:number,y:number,z:number,existing=false) {
        for(const s of [-1,1]) {
            b.box(iron,x+s*.84,y+.52,z-.21,.08,1.04,.08)
            if (!existing) b.box(iron,x+s*.84,y+.23,z+.18,.08,.46,.08)
        }
        const paint = kind==='english-house' ? 0x226152 : 0xb2794c
        for(const h of [.73,.94]) b.box(paint,x,y+h,z-.16,2.1,.16,.07)
        if (!existing) {
            b.box(paint,x,y+.48,z,2.1,.1,.5)
            for(const s of [-1,1]) b.box(iron,x+s*.84,y+.69,z,.08,.08,.52)
        }
    }

    if (summer) {
        bench(-1.7,height,8,true)
        ring(4.63,1.37,end+4.04)
        fender(4.22,end+4.76,.525)
        fender(-4.52,end+1.66,.54)
        for(const x of [-4.7,-1]) b.box(oak,x,.94,end+.17,.135,.94,.135)
        rope(-4.7,end+.17,-1,end+.17,1.31)
    } else {
        for(const side of [-1,1]) {
            const x = side*.98
            for(const z of [end,end-2.7]) rope(x,z,x,z-2.7,1.24)
            fender(side*3.15,end+1.71,.715)
        }
        const side = robot ? -1 : 1
        ring(-3.48*side,1.59,end+1.49)
        if (kind==='village' && !robot) {
            // Stacked fish crates at the northern landing.
            for(const [x,y,color] of [[1.63,.88,0x346378],[2.54,.88,0x418579],[2.47,1.21,0x346378]]) {
                b.box(color,x,y,end+.7,.8,.33,.61)
                b.box(linen,x,y+.13,end+.7,.84,.042,.65)
                b.box(iron,x,y+.04,end+1.01,.26,.055,.02)
            }
        } else bench(2.22*side,.715,end+.54)
        for(const x of [-2.27*side,-1.69*side]) {
            b.add(new T.TorusGeometry(.21,.036,5,12,Math.PI).rotateY(Math.PI/2),
                iron,x,.99,end+1.58)
            b.rod(iron,[x,.99,end+1.37],[x,.68,end+1.37],.036)
            b.rod(iron,[x,.99,end+1.79],[x,-.32,end+1.79],.036)
        }
        for(const y of [.53,.24,-.05]) b.box(iron,-1.98*side,y,end+1.79,.58,.055,.1)
    }
    const result = b.finish()
    result.geometry.rotateY(T.MathUtils.degToRad((frontAngle ?? angle)-angle))
    return result
}
