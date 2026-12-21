import * as T from 'three'
import { coastMap, weather } from './coastal-material'
import { outerReach } from './sundsvik'
import { model } from '../engine/model'
import { officeDetails } from './office'
import { cottage, lighthouse, pier } from './buildings'
import { andebol, bobAtMooring } from './andebol'
import { lakesideHouse } from './lakeside-house'
import { lakesideDock } from './lakeside-dock'
import { createFlag, createBob } from './islanders'
import { englishHouse } from './english-house'
import { plankan, balconyRadius } from './plankan'
import { contacts, timber } from './surfaces'
import { harbour } from './harbour'
import { shore,wetStone } from './shore'
import { walkingArea, type Dock, type Obstacle, type WalkingArea } from './walkable'
import { meadow, meadowMaterial } from './meadow'

export interface Island {
    position: [number, number]
    radius: number
    height: number
    angle: number
    seed: number
    kind: 'village' | 'light' | 'forest' | 'andebol' | 'english-house' | 'plankan' | 'lakeside'
    frontAngle?: number
    office?: {title:string, text:string}
    robot?: boolean
    flag?: boolean
    dock?: Dock
    paths?: [number,number][][]
}

type Tick = (time:number, boat:T.Group) => void

type Detail = (camera:T.Vector3, range:number)=>void

function createIsland(config: Island, logo: T.Texture, grain:T.Texture, ticks: Tick[],
    details:Detail[], wood:ReturnType<typeof timber>, scenery:T.Group, obstacles:Obstacle[]) {
    const { radius, height, kind, position, angle } = config
    let seed = config.seed
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
    const builder = model()
    const { add, finish } = builder
    const depth = radius * .86
    const village = kind === 'village'
    const lakeside = kind === 'lakeside'
    const light = kind === 'light'
    const turn = T.MathUtils.degToRad((config.frontAngle ?? angle) - angle)
    const ground = model()
    const shadows = contacts(config,turn)
    const along = Math.cos(turn), across = Math.sin(turn)
    function inClearing(x:number, z:number, width:number, back:number) {
        return kind === 'english-house' && Math.abs(x*along-z*across)<width && x*across+z*along>back
    }

    // Keep a level building site and erode the perimeter in uneven shelves.
    const segments = 32
    const contour = Array.from({ length: segments }, (_, i) =>
        1 + .057 * Math.sin(i*.59 + seed) + .09 * (random() - .5))
    const levels = [[0,height], [.57,height], [.74,height*.8], [.92,height*.34], [1.02,-.48]]
    function vertex(level: number, i: number) {
        const [distance, y] = levels[level]
        const a = i * 2 * Math.PI / segments
        const scale = distance * (level < 2 ? 1 : contour[i % segments])
        if (lakeside && level>=2 && Math.cos(a)>.97) {
            // End the lawn flush with the landward edge of the wooden terrace.
            const x = Math.sin(a)*radius*distance
            if (level===2) return [x,2.04,17.8]
            if (level===3) return [x,.72,22]
            return [x,-.48,23.5]
        }
        return [radius * scale * Math.sin(a), y, depth * scale * Math.cos(a)]
    }
    for (let k=1; k<levels.length; k++) {
        const points: number[] = []
        for (let i=0; i<segments; i++) {
            const a = vertex(k-1,i), b = vertex(k,i), c = vertex(k,i+1)
            points.push(...a, ...b, ...c)
            if (k > 1) points.push(...a, ...c, ...vertex(k-1,i+1))
        }
        const g = new T.BufferGeometry()
        g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
        ground.add(g, [0,0x85934f,0x737f46,0x918a7f,0x716e69][k])
    }

    const granite = [0x9e9389,0xc0afa1,0xa9a49c,0x8c8580,0xb3a79d]
    let graniteVertices = 0
    for (let i=0; i<48; i++) {
        const a = i * 2.4
        const d = .76 + random()*.31
        const x = Math.sin(a)*radius*d, z = Math.cos(a)*depth*d
        if (village && z > 0 && Math.abs(x) < 3.8) continue
        if (kind === 'andebol' && z > 0 && Math.abs(x) < 7) continue
        const r = radius * (.085 + .14*random())
        const rock = new T.IcosahedronGeometry(1, i%3 === 0 ? 1 : 0)
        rock.scale(r, r*(.35 + random()*.31), r*.72).rotateY(a).rotateZ(random()*.36-.18)
        if (!inClearing(x,z,5,0) && !(lakeside && z>0 && Math.abs(x)<8+r)) {
            add(rock, granite[i%granite.length], x, height*(1-d)*2.1, z)
            if (config.dock) obstacles.push({x,z,radius:r*.88})
            graniteVertices += rock.attributes.position.count
            shadows.shade(x,z,0,0,r*1.35,.68)
        }
    }

    const foliage = [0x1d503f,0x356544,0x597a38,0x285941,0x688340]
    const azimuth = T.MathUtils.degToRad(angle)
    const shadeX = -.24*(.62*Math.cos(azimuth)+Math.sin(azimuth))
    const shadeZ = .24*(Math.cos(azimuth)-.62*Math.sin(azimuth))
    const trees = light ? 12 : Math.round(radius*2.7)
    const near = model(), far = model()
    for (let i=0; i<trees; i++) {
        const a = random()*Math.PI*2
        const d = Math.sqrt(random())*.76
        const x = Math.sin(a)*radius*d, z = Math.cos(a)*depth*d
        if (village && ((Math.abs(x)<4.3 && z>-4.6) ||
            (Math.abs(x+radius*.39)<3 && Math.abs(z)<3.7))) continue
        if (light && (d < .32 || z > 0)) continue
        if (kind === 'andebol' && z > -4.7 && Math.abs(x)<6.45) continue
        const y = height*(1-Math.max(0,d-.57)*1.4) - .38
        const h = (light ? .46 : 1) * (3.4 + random()*5)
        const lean = random()*.19-.095
        if (inClearing(x,z,9.8,-9.6) || (lakeside && x>-10.4 && x<8 && z>-13.8) ||
            (kind === 'plankan' && Math.hypot(x,z) < balconyRadius + h*.26)) {
            // Consume the crown samples to keep trees outside the clearing in place.
            if (i%4 !== 0) for (let j=0; j<4; j++) random()
            continue
        }
        shadows.shade(x,z,0,0,h*.36,.51)
        shadows.shade(x+h*shadeX,z+h*shadeZ,0,0,h*.39,.29)
        if (config.dock) {
            // Project the part of the leaning trunk between ground and head height.
            const base = x+Math.tan(lean)*(h*.4-.38)
            obstacles.push({x:base,z,radius:.16,endX:base-1.9*Math.tan(lean)})
        }
        near.add(new T.CylinderGeometry(.065,.16,h*.85,5).rotateZ(lean),0x614736,x,y+h*.4,z)
        far.add(new T.CylinderGeometry(.075,.16,h*.74,3,1,true).rotateZ(lean),0x614736,x,y+h*.345,z)
        const color = foliage[i%foliage.length]
        const top = x - lean*h*.4
        if (i%4 === 0) {
            for (let j=0; j<3; j++) {
                near.add(new T.ConeGeometry(h*(.23-.04*j),h*.5,7).rotateY(j),
                    color,top,y+h*(.41+j*.18),z)
            }
            far.add(new T.ConeGeometry(h*.24,h*.86,6),color,top,y+h*.58,z)
        } else {
            let maxRadius = 0
            for (let j=0; j<4; j++) {
                const b = j*2.4, r = h*(.12 + random()*.099)
                const crown = new T.IcosahedronGeometry(1,0).scale(r*1.28,r*.83,r).rotateY(b)
                maxRadius = Math.max(maxRadius,r)
                near.add(crown, j === 3 ? 0x557638 : color,
                    top + Math.sin(b)*h*.11, y + h*(.65+j*.09), z + Math.cos(b)*h*.11)
            }
            const width = maxRadius*1.52
            far.add(new T.IcosahedronGeometry(1).scale(width,maxRadius+h*.12,width*.87),
                color,top,y+h*.785,z)
        }
    }
    const boards = model()
    if (village) {
        cottage(builder, 0,height,0,false,!!config.office)
        cottage(builder, -radius*.39,height,0,true)
        pier(builder,depth,height,boards)
    }
    if (light) lighthouse(builder,height)
    if (kind === 'plankan') {
        plankan(builder,height)
        shadows.shade(0,0,0,0,balconyRadius*1.35,.8)
    }
    const mooring = kind === 'andebol' ? andebol(builder,depth,height,boards) : null
    const glass = lakeside && lakesideHouse(builder,boards,height)
    const cruiser = lakeside && lakesideDock(builder,boards)
    if (lakeside) {
        shadows.shade(0,-3.15,3.8,7.88,1.8,.59)
        shadows.shade(-5.4,2.85,2.1,5.46,1.36,.53)
    }
    const island = weather(finish(),grain,graniteVertices)
    wetStone(island.geometry,graniteVertices)
    const land = ground.finish()
    shadows.apply(land)
    island.add(land)
    if (village || mooring || lakeside) island.add(wood(boards.finish()))
    if (glass && cruiser) {
        island.add(glass,cruiser)
        ticks.push(time=>bobAtMooring(cruiser,time))
    }
    const forest = near.finish()
    const full = forest.geometry
    const reduced = far.finish().geometry
    for (const geometry of [full,reduced]) {
        const {position:p,color} = geometry.attributes
        for (let i=0;i<p.count;i++) {
            const lift = T.MathUtils.smoothstep(p.getY(i)-height,1,6)
            color.setXYZ(i,color.getX(i)*(.76+.52*lift),color.getY(i)*(.8+.39*lift),color.getZ(i)*(.94+.04*lift))
        }
    }
    island.add(forest)
    // Collision is built from the full forest before the first camera update.
    details.push((camera,range)=>{
        const threshold = forest.geometry===full ? range : range*.9
        forest.geometry = camera.distanceToSquared(island.position)>threshold**2 ? reduced : full
    })
    island.position.set(position[0],0,position[1])
    island.rotation.y = T.MathUtils.degToRad(angle)
    const coast = shore(land.geometry,config)
    coast.position.copy(island.position)
    coast.rotation.copy(island.rotation)
    if (village || mooring || kind==='english-house') coast.add(harbour(config))
    scenery.add(coast)
    details.push((camera,range)=>{
        const cutoff = range+radius-22
        coast.visible = camera.distanceToSquared(coast.position)<cutoff**2
    })
    if (kind === 'english-house') {
        const obj = config.dock?.object
        const house = englishHouse(height,wood,obj?.kind==='sign' ? obj.at : undefined)
        house.rotation.y = turn
        const { pole, wave } = createFlag(logo)
        pole.position.set(8.35,height,5.2)
        house.add(pole)
        ticks.push(wave)
        island.add(weather(house,grain))
    }
    if (mooring) {
        island.add(mooring.sign,mooring.boat)
        island.updateMatrixWorld()
        ticks.push(time => bobAtMooring(mooring.boat,time))
    }
    if (config.flag) {
        const { pole, wave } = createFlag(logo)
        pole.position.set(3.55,height,2.1)
        island.add(pole)
        ticks.push(wave)
    }
    if (config.robot && config.dock?.object?.kind==='robot') {
        const [x,z] = config.dock.object.at
        const {robot,animate} = createBob(logo)
        robot.position.set(x,height,z)
        robot.rotation.y = .48
        island.add(robot)
        const location = robot.position.clone().applyEuler(island.rotation).add(island.position)
        details.push(camera=>{robot.visible = camera.distanceToSquared(location)<55**2})
        ticks.push(time=>{if (robot.visible) animate(time)})
    }
    return {island,land,coast}
}

export function landscape(scene: T.Object3D, islands: Island[], textures = new T.TextureLoader(), north=0) {
    const logo = textures.load('./textures/waves.svg')
    logo.colorSpace = T.SRGBColorSpace
    const ticks: Tick[] = []
    const details:Detail[] = []
    const wood = timber()
    const grain = coastMap(textures)
    const scenery = new T.Group()
    const grass = meadowMaterial()
    const meadows:ReturnType<typeof meadow>[] = []
    const areas:WalkingArea[] = []
    for (const config of islands) {
        const obstacles:Obstacle[] = []
        const {island,land,coast} = createIsland(config,logo,grain,ticks,details,wood,scenery,obstacles)
        scene.add(island)
        if (config.dock) {
            const depth = config.kind==='english-house' ? 20.6 : config.radius*.86
            const office = config.office ? officeDetails(config.height,textures) : undefined
            if (office) {
                island.add(office.room,office.door)
                details.push(camera=>{office.room.visible = camera.distanceToSquared(island.position)<90**2})
            }
            const area=walkingArea(island,land,depth,config.height,config.dock,obstacles,config,office)
            areas.push(area)
            const plants=meadow(config,area,grass)
            coast.add(plants.mesh)
            meadows.push(plants)
        }
    }
    const distant = model()
    for (let i=0; i<72; i++) {
        const a = i*2.4, r = 230 + 29*Math.sin(i*3.1)
        const x = r*Math.sin(a)
        const z = r*Math.cos(a)-Math.min(north,outerReach)*T.MathUtils.smoothstep(-Math.cos(a),0,.75)
        // Leave the removable section of the original northern skyline to the channel.
        if (north && z<-258 && x>-73 && x<24) continue
        distant.add(new T.IcosahedronGeometry(1,1).rotateZ(i*.7).scale(36,6+3*Math.sin(i*5),23),
            0x375955,x,-2,z)
    }
    const cliffs = distant.finish()
    cliffs.userData.waterline = north>0
    scene.add(cliffs)
    function update(time:number, boat:T.Group, camera:T.Vector3, range:number,level=0) {
        for (const update of details) update(camera,range)
        for (const plants of meadows) plants.update(camera,plants.mesh.parent!.position,level)
        for (const tick of ticks) tick(time,boat)
    }
    return {update,scenery,areas,logo,grain}
}
