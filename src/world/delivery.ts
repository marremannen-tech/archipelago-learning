import type { Scene, Vector3 } from 'three'
import type { adventureGoals } from '../adventure/goals'
import { model } from '../engine/model'
import { placeSign } from './place-sign'

export function deliveryProps(scene:Scene,goals:ReturnType<typeof adventureGoals>) {
    const {parcel,delivery,game} = goals
    const crate = model()
    crate.box(0xb5793e,0,.26,0,.67,.52,.55)
    crate.box(0x1466b8,0,.26,0,.095,.54,.57)
    crate.box(0xfff3ce,.18,.31,.28,.21,.14,.012)
    const packageMesh = crate.finish()
    packageMesh.position.copy(parcel.destination)
    packageMesh.position.y = 1.07
    packageMesh.rotation.y = parcel.angle
    const stand = model()
    stand.box(0x916641,0,.63,0,.09,1.26,.09)
    stand.box(0x1466b8,0,1.12,0,.93,.49,.08)
    const marker = stand.finish()
    const sign = placeSign('Leverans',1.9)
    sign.scale.set(.43,.54,.4)
    sign.position.set(0,1.12,.06)
    marker.add(sign)
    marker.position.copy(delivery.destination)
    marker.position.y = 3.35
    marker.rotation.y = delivery.angle
    const plaque = model()
    plaque.box(0xdeac4f,0,0,0,.51,.15,.032)
    for (const x of [-.2,.2]) plaque.box(0x674524,x,0,.018,.025,.025,.01)
    const brass = plaque.finish()
    brass.position.copy(goals.bench.destination)
    brass.position.y = 2.94
    brass.rotation.y = goals.bench.angle
    brass.translateZ(-.132)
    scene.add(packageMesh,marker,brass)
    return (camera:Vector3)=>{
        brass.visible = camera.distanceToSquared(brass.position)<35**2
        packageMesh.visible = game.side.active(6) && !game.side.carrying && camera.distanceToSquared(packageMesh.position)<55**2
        marker.visible = game.side.active(6) && camera.distanceToSquared(marker.position)<55**2
    }
}
