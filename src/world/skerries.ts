import * as T from 'three'
import { model } from '../engine/model'
import { wetStone } from './shore'
import life from './life.json' with { type: 'json' }

export function skerries(terrain:T.Group) {
    for (const {x,z,angle,scale} of life.skerries) {
        const b = model()
        function stone(dx:number,dz:number,width:number,height:number,depth:number,color:number) {
            const rock = new T.IcosahedronGeometry(1,1)
            rock.scale(width,height,depth).rotateZ(.12*Math.cos(dx)).rotateY(.31*dz)
            b.add(rock,color,dx,-.19,dz)
        }
        stone(0,0,2.7,1.52,1.83,0xaaa19b)
        stone(-2.51,.49,1.82,1.03,1.42,0x978c83)
        stone(2.37,-.7,1.57,.96,1.16,0xb49f8d)
        stone(.81,1.64,1.25,.78,.86,0x958880)
        stone(-1.63,-1.59,1.13,.68,.94,0x8f8b86)
        stone(4.29,-1.32,.81,.62,.65,0xa39a90)
        const outcrop = b.finish()
        wetStone(outcrop.geometry,outcrop.geometry.attributes.position.count)
        outcrop.position.set(x,0,z)
        outcrop.rotation.y = T.MathUtils.degToRad(angle)
        outcrop.scale.setScalar(scale)
        terrain.add(outcrop)
    }
}
