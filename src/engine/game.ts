import { cleanup } from '../world/cleanup'
import { deliveryProps } from '../world/delivery'
import { sundsvikMist } from '../world/sundsvik-mist'
import { harborbotBoat } from '../world/harborbot'
import { addSundsvik, channel, northernReach, outerReach, sundsvik } from '../world/sundsvik'
import * as T from 'three'
import { createBoat } from '../player/boat'
import { driver } from '../player/driver'
import { Motion } from '../player/motion'
import { landing } from '../player/landing'
import { environment } from '../world/environment'
import { heightAt } from '../world/waves'
import { landscape, type Island } from '../world/island'
import { createBuoy, type Station } from '../education/buoy'
import { opening } from '../ui/opening'
import { hud } from '../ui/hud'
import { collisionMap } from '../world/collision'
import { frameLoop } from './loop'
import { levels, pixelRatio, Quality } from './quality'
import { gulls } from '../world/gulls'
import { traffic } from '../world/traffic'
import { skerries } from '../world/skerries'
import { sound } from '../audio/sound'
import { houseCat } from '../world/cat'
import { orcas } from '../world/orcas'
import { jumpingFish } from '../world/fish'
import { adventureGoals } from '../adventure/goals'
import type { Adventure } from '../adventure/adventure'
import { adventurePanel } from '../ui/adventure'
import { addArchive } from '../world/archive'
import { addLaundry } from '../world/laundry'
import { serviceStop } from '../world/service'
import { addRecycling } from '../world/recycling'
import { floatingBottle } from '../world/bottle'
import { addAdventureProps } from '../world/adventure-props'
import { playSession, restart, type takeReplay } from './replay'

interface World { start: [number, number], startAim: [number, number], islands: Island[], stations: Station[] }

export function start(config: World, adventure:Adventure,replay:ReturnType<typeof takeReplay>) {
    const { stations } = config
    if (!stations.length ||
        new Set(stations.map(s => s.id)).size !== stations.length) {
        throw new Error('Kursen saknar innehåll eller har dubbla stationsnummer')
    }
    const renderer = new T.WebGLRenderer({antialias:true})
    document.querySelector('#game')!.append(renderer.domElement)
    const scene = new T.Scene()
    const camera = new T.PerspectiveCamera(48,1,.15,1000)
    const loading = new T.LoadingManager()
    const terrain = new T.Group()
    const north = northernReach
    const {update:updateIslands,scenery,areas,logo,grain} = landscape(terrain,config.islands,new T.TextureLoader(loading),north)
    const boat = createBoat(grain)
    const buoys = stations.map(createBuoy)
    scene.add(boat,terrain,...buoys)
    const finalIslands = [...config.islands,sundsvik]
    const water = environment(scene,config.islands)
    const person = new T.Group()
    boat.add(person)
    const drive = driver(person)
    let visitor:ReturnType<typeof harborbotBoat> | undefined
    skerries(terrain)
    const hidden = new T.Group(), ridge = new T.Group()
    const cove = addSundsvik(hidden,hidden,grain)
    channel(terrain,ridge,hidden)
    const mist = sundsvikMist(scene,cove)
    const baseMap = collisionMap(terrain,stations,north)
    let collides = baseMap.closedMap(ridge,outerReach)
    scene.add(ridge)
    function revealCove() {
        if (hidden.parent) return
        scene.remove(ridge)
        scene.add(hidden)
        water.reveal(sundsvik)
        collides = baseMap
        collides.addTerrain(hidden)
        areas.push(cove)
    }
    const lakeside = areas.find(area=>area.dock.name==='Tallön')
    const cat = lakeside && houseCat(scene,lakeside)
    const whales = orcas(scene)
    const jump = jumpingFish(scene)
    scene.add(scenery)
    const fly = gulls(scene)
    const sail = traffic(scene)
    const motion = new Motion()
    const village = areas.find(area=>area.dock.name==='Skärgårdsbyn')
    const summer = areas.find(area=>area.dock.name==='Ändebol')
    const english = areas.find(area=>area.dock.name==='Engelska huset')
    const robot = areas.find(area=>area.dock.object?.kind==='robot')
    if (!robot || !village || !summer || !english || !lakeside) throw new Error('Äventyrets bryggor saknas')
    const trip = landing(areas,boat,motion,camera)
    const [startX,startZ] = config.start
    const [aimX,aimZ] = config.startAim
    boat.position.set(startX,0,startZ)
    motion.heading = motion.cameraAngle = Math.atan2(startX-aimX,startZ-aimZ)
    if (adventure.finale.revealed) revealCove()
    const bottle = floatingBottle(scene,village)
    const table = addRecycling(summer)
    const service = serviceStop(english)
    const laundry = addLaundry(lakeside)
    const archive = addArchive(robot)
    const seatView = new T.PerspectiveCamera(54,1.5,.15,1000)
    seatView.position.copy(archive.seat)
    seatView.lookAt(archive.lookAt)
    const book = adventurePanel(adventure,
        addAdventureProps(village),adventureGoals(adventure,areas,village,summer,english,lakeside,cove),table.sync,trip,()=>restart(adventure,audio.musicEnabled))
    const delivery = deliveryProps(scene,book.goals)
    const trash = cleanup(scene,summer)
    const collected = (i:number)=>!!adventure.side.collected(i)
    const ui = hud(stations,adventure.finale.revealed ? finalIslands : config.islands,collides,trip,renderer.domElement,book)
    ui.nav.onReveal(()=>{
        revealCove()
        ui.nav.replan(collides,finalIslands)
    })

    const playing = playSession(adventure,ui.pauseMenu)
    const audio = sound(ui.paused,replay?.music)
    const quality = new Quality()
    const select = document.querySelector<HTMLSelectElement>('#quality')!
    levels.forEach(({label},i)=>select.add(new Option(label,String(i))))
    if (replay && [...select.options].some(option=>option.value===replay.quality)) {
        select.value = replay.quality
        quality.select(select.value)
    }
    function resize() {
        renderer.setDrawingBufferSize(innerWidth,innerHeight,
            pixelRatio(innerWidth,innerHeight,devicePixelRatio,quality.level))
        renderer.domElement.style.width = innerWidth+'px'
        renderer.domElement.style.height = innerHeight+'px'
        camera.aspect = innerWidth/innerHeight
        camera.updateProjectionMatrix()
    }
    resize()
    let time = 0, radioDelay = 0
    let intro:ReturnType<typeof opening> | undefined
    const loop = frameLoop(()=>ui.paused() || !!intro?.reading,(dt,ms)=>{
        if (!ui.paused() && quality.observe(ms)) {
            resize()
            ui.stats.interrupt()
        }
        time += dt
        if (!intro && ms>0 && !ui.paused() && adventure.advanceFirstCall(ms/1000)) {
            book.notify()
            audio.radio()
        }
        if (!visitor && (adventure.finale.carrying || adventure.finale.finished)) {
            visitor = harborbotBoat(cove,logo)
            scene.add(visitor.boat)
            collides.addTerrain(visitor.boat)
            ui.nav.replan(collides)
        }
        trip.update(dt,time,ui.keys,collides)
        const walking = trip.mode==='walking'
        person.visible = !walking
        if (!walking) drive(dt,motion)
        const lookout = book.lookout.visible && seatView
        const photo = book.outings.photo.visible && book.outings.photo.camera
        const view = photo || lookout || intro?.view(camera,dt,time) || camera
        const position = intro || walking || lookout || photo ? view.position : boat.position
        mist(position,!!hidden.parent,time)
        updateIslands(time,boat,view.position,levels[quality.level].trees,quality.level)
        const gullDistance = fly(time,quality.level,position)
        sail(time,position,quality.level)
        archive?.update(view.position,!!adventure.linked)
        table?.update(view.position)
        delivery?.(view.position)
        trash?.(time,view.position,!!adventure.side.active(9),collected)
        laundry?.update(dt,view.position,!!adventure.noticeReady)
        service(dt,view.position,adventure.planned,book.disturbed,adventure.keyFound)
        cat?.(time,view.position)
        whales(time,view.position,boat.position)
        const fishDistance = jump(time,position,quality.level)
        if (dt) {
            if (!intro && adventure.passagePending) {
                const arrived = walking && trip.dock===cove.dock
                if (arrived) adventure.landAtCove()
                audio.passage(!walking && !adventure.side.selected && !ui.nav.onDetour)
            }
            audio.update(time,motion.speed,trip,fishDistance,gullDistance,intro?.motor)
        }
        let closest = stations[0], distance = Infinity
        for (let i=0; i<buoys.length; i++) {
            const buoy = buoys[i]
            const { x, z } = buoy.position
            const d = (position.x-x)**2 + (position.z-z)**2
            if (d < distance) {
                closest = stations[i]
                distance = d
            }
            buoy.visible = d < 115**2
            if (!buoy.visible) continue
            buoy.position.y = heightAt(x,z,time)
            buoy.rotation.z = .045*Math.sin(time*1.24+i)
        }
        const afloat = trip.mode==='boat' && !intro
        const nearBottle = bottle?.(time,boat.position,!!adventure.bottleAvailable)
        const nearHavsbot = visitor?.update(time,position)
        const free = !walking && !trip.prompt()
        const station = free && distance<=10**2 ? closest : undefined
        if (!photo && !lookout) {
            const index = book.goals.updateSea(boat.position.x,boat.position.z)
            book.buoy.update(station,!!(free && afloat && nearBottle),free && afloat ? index : -1,free && afloat && nearHavsbot)
        }
        if (dt && afloat && !ui.paused()) {
            radioDelay -= dt
            if (adventure.transmit(true) || (radioDelay<=0 && (adventure.transmitTrail() || adventure.transmitWork() || adventure.transmitLaundry() || adventure.transmitArchive()))) {
                radioDelay = 5
                book.notify()
                audio.radio()
            }
        }
        if (!intro && !lookout && !photo) ui.nav.update(position,walking ? camera.rotation.y : motion.heading,dt,walking)
        water(time,view,boat,motion.speed,closest.position,quality.level,walking)
        if (photo || (lookout && book.lookout.vintage)) {
            boat.visible = false
            for (const buoy of buoys) buoy.visible = false
        }
        renderer.render(scene,view)
        boat.visible = true
        if (photo) book.outings.photo.capture(renderer.domElement)
        if (lookout) book.lookout.capture(renderer.domElement)
        intro?.capture()
        if (!intro) ui.update(motion.speed)
        if (!ui.paused()) {
            ui.stats.record(ms,renderer,quality.level,quality.automatic)
        }
    },()=>{
        quality.reset()
        ui.stats.interrupt()
    })

    book.lookout.connect(loop.invalidate)
    book.outings.photo.connect(loop.invalidate)
    intro = opening(renderer.domElement,boat.position,adventure.unlocked || adventure.offered,audio,loop.invalidate,playing,recap=>{
        intro = undefined
        ui.clear()
        if (recap) {
            boat.position.copy(village.berth)
            motion.heading = motion.cameraAngle = village.angle+(adventure.found ? Math.PI : 0)
            trip.update(0,time,ui.keys,collides)
        }
        ui.update(motion.speed)
        ui.nav.update(boat.position,motion.heading,0)
        if (recap) book.recap()
    })
    select.addEventListener('change',()=>{
        quality.select(select.value)
        resize()
        loop.invalidate()
    })

    const observer = new MutationObserver(()=>{
        audio.sync()
        if (ui.paused()) {
            ui.clear()
            ui.dock?.release()
        }
        loop.sync()
    })
    for (const dialog of ui.dialogs) observer.observe(dialog,{attributeFilter:['open']})
    loading.onLoad = loop.invalidate
    renderer.domElement.addEventListener('webglcontextrestored',loop.invalidate)
    window.addEventListener('resize',()=>{
        resize()
        loop.sync()
        loop.invalidate()
    })
}
