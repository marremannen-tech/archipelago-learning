import { litter, drop } from '../world/cleanup'
import { summitPath } from '../world/sundsvik'
import { archivePath } from '../world/archive'
import { laundryPath } from '../world/laundry'
import { entrance } from '../world/recycling'
import type { Adventure } from './adventure'
import type { WalkingArea } from '../world/walkable'

function goal(area:WalkingArea, x:number, z:number, title:string, walk:string) {
    const {dock,berth} = area
    const position:[number,number] = [berth.x,berth.z]
    const c = Math.cos(area.angle), s = Math.sin(area.angle)
    const along = (point:{x:number,z:number})=>(point.x-middle.x)*s+(point.z-middle.z)*c
    const across = (point:{x:number,z:number})=>(point.x-middle.x)*c-(point.z-middle.z)*s
    const middle = area.toWorld(0,dock.landing[1]).clone()
    const destination = area.toWorld(x,z).clone()
    const turn = area.toWorld(0,z+1.5).clone()
    return {dock,position,middle,turn,destination,title,walk,along,across,angle:area.angle,sea:0}
}

export type Goal = ReturnType<typeof goal>

export function adventureGoals(game:Adventure, areas:WalkingArea[], village:WalkingArea,summer:WalkingArea,english:WalkingArea,lakeside:WalkingArea,cove:WalkingArea) {
    const robot = areas.find(area=>area.dock.object?.kind==='robot')
    const board = village.targets.find(item=>item.id==='board-01')
    const mailbox = village.targets.find(item=>item.id==='mailbox-01')
    if (!robot?.dock.object || !board || !mailbox) throw new Error('Äventyrets mål saknas.')
    const summit = summitPath.map(([x,z])=>cove.toWorld(x,z).clone())
    const house = goal(cove,0,0,'Hitta Lotsvillan','Till övervåningen')
    const window = goal(cove,0,3.8,'Lotsvillan · Fönstret på övervåningen','Titta mot fyren')
    const desk = robot.targets.find(item=>item.id==='archive-05')
    if (!desk) throw new Error('Arkivets surfplatta saknas.')
    const archive = goal(robot,desk.x,desk.z,'Besök arkivvalvet','Till surfplattan')
    const inventory = {...archive,title:'Hämta inventarielistan',walk:'Inventarielistan på skrivbordet'}
    const deskPath = [...archivePath.map(([x,z])=>robot.toWorld(x,z).clone()),archive.destination]
    const notice = goal(village,board.x,board.z,'Läs anslaget','Anslagstavlan till vänster')
    const letter = goal(village,mailbox.x,mailbox.z,'Hitta brevlådan','Brevlådan till höger')
    const booking = lakeside.targets.find(item=>item.id==='laundry-04')
    if (!booking) throw new Error('Bokningstavlan saknas.')
    const laundry = goal(lakeside,booking.x,booking.z,'Besök tvättstugan Ekan','Till bokningstavlan')
    const register = {...laundry,title:'Läs registerbladet',walk:'Pärmen vid tavlan'}
    const washPath = [...laundryPath.map(([x,z])=>lakeside.toWorld(x,z).clone()),laundry.destination]
    const cabinet = english.targets.find(item=>item.id==='service-03')
    if (!cabinet) throw new Error('Teknikskåpet saknas.')
    const service = goal(english,cabinet.x,cabinet.z,'Läs arbetsordern','Teknikskåpet till vänster')
    const card = {...service,title:'Vänd servicekortet',walk:'Servicekortet vid skåpet'}
    const servicePath = [english.toWorld(0,english.dock.landing[1]).clone(),english.toWorld(0,9).clone(),
        english.toWorld(cabinet.x,7).clone(),service.destination]
    const table = summer.targets.find(item=>item.id==='sorting-02')
    if (!table) throw new Error('Sorteringsbordet saknas.')
    const recycling = goal(summer,table.x,table.z,'Besök miljörummet','Gå till miljörummet')
    const envelope = {...recycling,title:'Öppna kuvertet',walk:'Kuvertet på bordet'}
    const path = [summer.toWorld(3.8,16.1).clone(),summer.toWorld(2,16.1).clone(),
        summer.toWorld(2,6.25).clone(),summer.toWorld(-3.3,6.25).clone(),
        summer.toWorld(-3.3,entrance.z).clone(),summer.toWorld(entrance.x,entrance.z).clone(),recycling.destination]
    const parcel = goal(village,1.63,28.34,'Hämta paketet','Blå rem vid fisklådorna')
    const delivery = goal(lakeside,9.35,-7.9,'Lämna paketet','Leveransmärket vid Ekan')
    const deliveryPath = [...washPath.slice(0,-2),delivery.destination]
    const photo = goal(english,0,27.6,'Jämför motiv','Jämför motiv vid bryggan')
    const search = {...photo,sea:-10,title:'Hitta fotots brygga · R för hjälp'}
    const bench = goal(summer,-1.7,8,'Läs mässingsskylten','Bänken vid stigen')
    const benchPath = [...path.slice(0,3),summer.toWorld(-1.7,6.25).clone(),bench.destination]
    const refuse = goal(summer,...drop,'Lämna samlingen','Till mottagningen')
    const refusePath = [...path.slice(0,-2),refuse.destination]
    const trash = litter.map((position,i)=>({...parcel,position,sea:-1-i,title:game.data.outings.objects[i]}))
    let closest = 0
    function updateSea(x:number,z:number) {
        if (!game.side.active(9)) return -1
        let distance = Infinity
        for (let i=0;i<litter.length;i++) {
            if (game.side.collected(i)) continue
            const d = Math.hypot(litter[i][0]-x,litter[i][1]-z)
            if (d<distance) {distance = d; closest = i}
        }
        return distance<=6 ? closest : -1
    }
    const buoys = new Map<number,Goal>()
    function buoy(id:number,position:[number,number]) {
        const label = game.side.get(id) ? 'Utflykt' : 'AI-bonus'
        buoys.set(id,{...parcel,position,sea:id,title:`Boj ${id} · ${label}`})
    }
    function excursion(id:number) {
        if (game.side.active(id)) {
            if (id===6) return game.side.carrying ? delivery : parcel
            if (id===7) return game.side.searching ? search : photo
            if (id===9) return game.side.count===3 ? refuse : trash[closest]
            if (id===10) return bench
        }
        return buoys.get(id)
    }
    return {
        buoyGoal:(id:number)=>buoys.get(id),
        excursion, buoy, parcel, delivery, deliveryPath, english, photo, search, bench, benchPath, refuse, refusePath, updateSea, drop,
        game, house, window, summit, path, recycling, service, servicePath, laundry, washPath, archive, deskPath,
        preview:notice,
        current:()=>{
            if (!game.unlocked) return
            if (game.side.selected) return excursion(game.side.selected)
            if (game.finale.lighthouseSeen) return
            if (game.finale.carrying) return window
            if (game.finale.revealed) return house
            switch (game.mission) {
                case 'archive': return game.linked ? inventory : archive
                case 'laundry': return game.noticeReady ? register : laundry
                case 'english': return game.planned ? card : service
                case 'andebol': return game.sortedAll ? envelope : recycling
                case 'village': return game.corrected ? letter : notice
            }
        }
    }
}
