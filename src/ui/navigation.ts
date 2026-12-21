import type { adventureGoals, Goal } from '../adventure/goals'
import type { Landing } from '../player/landing'
import type { Station } from '../education/buoy'
import type { Island } from '../world/island'
import type { CollisionMap } from '../world/collision'
import { routePlanner, type Point } from '../world/route'
import { chart } from './chart'
import { action } from './adventure-elements'
import { chartPanel, type Bonus } from './chart-panel'
import type { Progress } from '../education/progress'

const bearings = ['N','NO','Ö','SO','S','SV','V','NV']

export function compassCourse(heading: number) {
    return ((-heading*180/Math.PI)%360+360)%360
}

function compass(canvas: HTMLCanvasElement, course:number) {
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0,0,canvas.width,canvas.height)
    ctx.textAlign = 'center'
    ctx.font = 'bold 24px Segoe UI, sans-serif'
    const mid = canvas.width/2
    const base = Math.round(course/5)
    for (let i=base-16; i<=base+16; i++) {
        const x = mid+(i*5-course)*3.2
        ctx.fillStyle = i%9 === 0 ? '#ffffff' : '#9ebac8'
        ctx.fillRect(x-1,4,2,i%3 ? 7 : 14)
        if (i%9 === 0) ctx.fillText(bearings[(i/9+8)%8],x,44)
    }
    ctx.fillStyle = '#64ffe0'
    ctx.fillRect(mid-2,0,4,23)
}

export function navigation(map:CollisionMap, islands:Island[], stations:Station[],
    progress:Pick<Progress,'started'|'completed'>, keys:Set<string>,
    goals:ReturnType<typeof adventureGoals>, trip?:Landing, bonus?:Bonus) {
    for (const station of stations) goals.buoy(station.id,station.position)
    let planner = routePlanner(map)
    let display = chart(map,islands,stations,progress)
    let unlock:()=>void
    let review:()=>void
    let radio:()=>void
    let openTrips:()=>void
    const callBob = ()=>!goal && (goals.game.unlocked
        ? goals.game.finale.lighthouseSeen && !goals.game.finale.finished
        : !goals.game.waitingForCall && !goals.game.incomingCall)
    const pending = ()=>!goal && goals.game.unlocked && !goals.game.finale.revealed
    const dialog = document.querySelector<HTMLDialogElement>('#chart')!
    const pointer = document.querySelector<HTMLElement>('#direction')!
    const instruction = document.querySelector('#instruction')!
    const bearing = document.querySelector('#bearing')!
    const tape = document.querySelector<HTMLCanvasElement>('#tape')!
    const guide = document.querySelector('#guide')!
    const stop = document.querySelector('#stop-guide')!
    let goal:Goal | undefined
    let detour:{destination:Goal,previouslyEnabled:boolean,selection:string|number|undefined}|undefined
    const selection = ()=>goals.game.side.selected ?? goals.game.mission
    type Preview = {goal:Goal,title:string,back:string,bonus?:number}
    let previewing:Preview|undefined
    const panel = chartPanel(dialog,goals,bonus,(destination,mission)=>{
        if (mission) {
            goals.game.side.follow()
            goals.game.select(mission)
            follow()
        } else if (destination.dock===goals.house.dock && !goals.game.finale.lighthouseSeen) {
            goals.game.side.follow()
            follow()
        } else {
            detour = {destination,previouslyEnabled:detour?.previouslyEnabled ?? enabled,selection:selection()}
            enabled = true
            next()
        }
        resumeGame()
    })
    const choices = dialog.querySelector('.island-choice')!
    let route: Point[] = []
    let origin: Point & {y?:number} = {x:0,z:0}
    let heading = 0, lastCourse = -1, elapsed = 0
    let enabled = true
    let dirty = true
    let walking = false, solved = false, calling = false
    let moored:Point = origin
    let seaRoute:Point[] = []

    function resumeGame() {
        dialog.close()
        document.querySelector<HTMLDialogElement>('#adventure[open]')?.close()
    }
    function follow() {
        detour = undefined
        enabled = true
        next()
    }
    function endDetour() {
        if (!detour) return
        const {previouslyEnabled} = detour
        detour = undefined
        next()
        enabled = previouslyEnabled
    }
    const current = ()=>detour?.destination ?? goals.current()
    function next() {
        const active = current()
        if (active && active!==goal && active!==goals.search) {
            const radius = active.sea<0 ? 6 : active.sea ? 9 : active.dock.radius
            planner.target(active,radius)
        }
        if (goal!==active && (active===goals.window || active===goals.house)) enabled = true
        if (active!==goal) seaRoute = []
        goal = active
        dirty = true
    }
    next()

    function destinations() {
        choices.replaceChildren()
        if (!goals.game.unlocked || previewing) return
        const {game} = goals
        if (goal!==goals.search) choices.append(action(`Utflykter · ${game.side.bonus} p`,()=>{dialog.close();openTrips()}))
        if (game.side.selected) {
            choices.append(action(game.finale.finished ? 'Avsluta utflyktens vägledning' : 'Återgå till huvudresan',()=>{
                game.side.follow()
                follow()
                resumeGame()
            }))
        }
        if (goal===goals.house || goal===goals.window) {
            choices.append(action(goal===goals.window ? 'Visa vägen till fönstret' : 'Följ vägen till Sundsvik',()=>{
                follow()
                resumeGame()
            }))
        }
        if (game.finale.available && (!game.finale.revealed || game.finale.finished)) {
            const label = game.finale.finished ? 'Visa medaljen' : game.finale.solved ? 'Visa den hemliga farleden' : 'Lös slutgåtan · Jämför husen'
            choices.append(action(label,()=>{dialog.close();review()}))
        }
    }

    function overview() {
        const shown = previewing?.goal ?? goal
        const searching = shown===goals.search
        const marked = enabled || previewing ? shown : undefined
        display.draw(origin,heading,previewing ? [] : route,true,marked?.sea ? undefined : marked?.dock.name,searching ? undefined : marked?.sea,marked?.position)
        panel.render(display.markers,previewing?.bonus)
        destinations()
        const title = previewing?.title ?? shown?.title
        dialog.querySelector('p')!.textContent = shown
            ? shown.sea ? shown.title : `${title} · ${shown.dock.name}`
            : goals.game.waitingForCall ? 'Kör in i viken. AI-BOB hör snart av sig.'
            : goals.game.incomingCall ? 'AI-BOB anropar dig. Stäng sjökortet och svara med R eller tryck på hans bild.'
            : callBob() ? 'Öppna radion för att prata med AI-BOB.' : pending() ? goals.game.data.finale.missing : 'Ritningen är återfunnen. Fortsätt utforska.'
        stop.textContent = previewing ? 'Tillbaka till '+previewing.back : detour ? 'Avsluta tillfällig vägledning'
            : callBob() ? 'Anropa AI-BOB' : searching ? 'Öppna utflykter' : enabled ? 'Stäng av vägledning' : 'Visa vägen'
        stop.toggleAttribute('hidden',!shown && !callBob())
    }
    function previewMap(destination:Goal|undefined,title:string,back='Mina fynd') {
        if (!destination) return
        openMap({goal:destination,title,back})
    }
    function previewBonus(id:number) {
        const destination = goals.buoyGoal(id)
        if (!destination || goals.game.side.get(id)) return
        openMap({goal:destination,title:destination.title,back:'AI-bonus',bonus:id})
    }
    function previewSide(id:number) {
        const destination = goals.excursion(id)
        if (destination) previewMap(destination,destination.title,'utflykten')
    }
    const inventoryMap = ()=>previewMap(goals.archive,'Inventarielistan · Arkivvalvet')
    const registerMap = ()=>previewMap(goals.laundry,'Registerbladet · Ekan')
    const cardMap = ()=>previewMap(goals.service,'Servicekortet · Teknikskåpet')
    const sketchMap = ()=>previewMap(goals.recycling,'Byggnadsskissen · Miljörummet')
    const photoMap = ()=>previewMap(goals.preview,'Sista leveransen · Brevlådan')
    const preview = ()=>previewMap(goals.preview,'Första spåret: Läs anslaget','AI-BOB')
    dialog.addEventListener('keydown',event=>{
        if (event.key==='Escape') {
            event.preventDefault()
            event.stopPropagation()
            dialog.close()
        }
    })
    function toggleMap() {
        if (dialog.open) return dialog.close()
        openMap()
    }
    function openMap(preview?:Preview) {
        previewing = preview
        update(origin,heading,0,walking)
        keys.clear()
        overview()
        dialog.showModal()
        dialog.scrollTop = 0
        if (previewing?.bonus) dialog.querySelector<HTMLButtonElement>('#chart-card button')?.focus()
    }
    function toggleGuide() {
        if (dialog.open && previewing) return dialog.close()
        if (detour) {
            endDetour()
            if (dialog.open) update(origin,heading,0,walking)
            return
        }
        if (goals.game.waitingForCall || goals.game.incomingCall) return
        if (callBob()) {
            dialog.close()
            return radio()
        }
        if (pending() && !dialog.open) return review()
        if (goal===goals.search) {
            if (dialog.open) dialog.close()
            return openTrips()
        }
        enabled = !enabled
        if (enabled) next()
        else dirty = true
        if (dialog.open) update(origin,heading,0,walking)
    }
    stop.addEventListener('click',toggleGuide)
    guide.addEventListener('click',toggleGuide)
    document.querySelector('#open-map')!.addEventListener('click',toggleMap)
    dialog.querySelector('#close-map')!.addEventListener('click',()=>dialog.close())

    function pointAt(aim:Point) {
        const turn = Math.atan2(aim.x-origin.x,origin.z-aim.z)+heading
        pointer.style.transform = `rotate(${turn}rad)`
        pointer.hidden = false
    }

    function sailTo(destination:Goal) {
        const [x,z] = destination.position
        const direct = Math.hypot(x-origin.x,z-origin.z)
        const cleanup = destination.sea<0
        const label = cleanup ? `${goals.game.side.count}/3 · ${destination.title}`
            : destination.sea ? destination.title : destination.title+'\n'+destination.dock.name
        if (!destination.sea) {
            if (direct<=destination.dock.radius && trip?.prompt() && trip.dock===destination.dock) {
                return label+' · Framme'
            }
        } else if (direct<=(cleanup ? 6 : 10)) return label+' · Framme'
        route = planner.path(origin)
        if (cleanup && direct<10) {
            route = [origin,{x,z}]
            pointAt(route[1])
            return `${label} · ${Math.round(direct)} m`
        }
        if (route.length < 2) return goal ? label+' · Sök öppet vatten' : 'Sök öppet vatten'
        route.push({x,z})
        let distance = 0
        for (let i=1;i<route.length;i++) {
            distance += Math.hypot(route[i].x-route[i-1].x,route[i].z-route[i-1].z)
        }
        pointAt(route[1])
        return `${label} · ${Math.round(distance)} m`
    }

    function walkTo(item:Goal) {
        if (item.sea) return `Gå ombord · ${item.title}`
        if ((item===goals.parcel || item===goals.photo) && trip?.dock===item.dock) {
            pointAt(item.destination)
            return item.walk
        }
        if (trip?.dock!==item.dock) {
            if (trip?.dock===goals.house.dock) {
                const z = goals.house.along(origin)+goals.house.dock.landing[1]
                const x = goals.house.across(origin)
                const high = (origin.y ?? 0)>4.35
                const i = high && x<2.25 ? (z> -2.6 ? 5 : 4) : z<2.4 && x>2 ? 3 : z<4 && Math.abs(x)>.35 ? 2 : 0
                route = [origin,...goals.summit.slice(0,i+1).reverse()]
                pointAt(route[1])
                return high ? 'Gå nerför trappan' : 'Till bryggan'
            }
            if (item===goals.house || item===goals.window) {
                if (!seaRoute.length) seaRoute = planner.path(moored)
                route = seaRoute
                pointAt(moored)
            }
            return `Gå ombord · Till ${item.dock.name}`
        }
        const distance = (p:Point)=>Math.hypot(p.x-origin.x,p.z-origin.z)
        if (item===goals.house || item===goals.window) {
            const path = goals.summit
            const x = item.across(origin), z = item.along(origin)+item.dock.landing[1]
            const y = origin.y ?? 0
            if (y>5.5 && x<1.85) {
                if (item===goals.house) return 'Leta efter skåp A och B'
                pointAt(item.destination)
                return item.walk
            }
            const index = z>6 ? 1 : z>3.2 ? 2 : x<2.35 ? 3 : z> -2.75 ? 4 : 5
            route = [origin,...path.slice(index)]
            pointAt(route[1])
            if (index===5) return item===goals.window ? 'Sväng vänster och gå mot fönstret' : 'Sväng vänster mot skåpen'
            return index===1 ? 'Gå till Lotsvillan' : index===2 ? 'Öppna dörren och gå in' : 'Ta trappan till höger'
        }
        const path = item===goals.bench ? goals.benchPath
            : item===goals.refuse ? goals.refusePath
            : item===goals.delivery ? goals.deliveryPath
            : item.dock===goals.recycling.dock ? goals.path
            : item.dock===goals.service.dock ? goals.servicePath
            : item.dock===goals.laundry.dock ? goals.washPath
            : item.dock===goals.archive.dock && goals.game.unlocked ? goals.deskPath : undefined
        if (path) {
            const startsAcross = path===goals.servicePath || path===goals.deskPath
            let next = 1, nearest = Infinity
            for (let i=1;i<path.length;i++) {
                const a = path[i-1], b = path[i]
                const dx = b.x-a.x, dz = b.z-a.z
                const t = Math.max(0,Math.min(1,((origin.x-a.x)*dx+(origin.z-a.z)*dz)/(dx*dx+dz*dz)))
                const d = Math.hypot(origin.x-a.x-dx*t,origin.z-a.z-dz*t)
                if (d<nearest) {
                    nearest = d
                    next = i
                }
            }
            if (startsAcross && item.along(origin)>-.6 && Math.abs(item.across(origin))>.35) next = 0
            if (!startsAcross && item.along(origin)>item.along(path[0])+.45) next = 0
            if (distance(path[next])<.44 && next<path.length-1) next++
            route = [origin,...path.slice(next)]
            pointAt(route[1])
            return item.walk+' · '+Math.round(distance(item.destination))+' m'
        }
        const depth = item.along(origin)
        const crossPier = depth>-.6 && Math.abs(item.across(origin))>.35
        route = [origin]
        if (crossPier) route.push(item.middle)
        if (depth>item.along(item.turn)+.5) route.push(item.turn)
        route.push(item.destination)
        pointAt(route[1])
        return item.walk+' · '+Math.round(distance(item.destination))+' m'
    }

    function plot() {
        route = []
        pointer.hidden = true
        let text = 'Fri körning · G'
        if (dirty) guide.toggleAttribute('hidden',!goal && !pending() && !callBob())
        if (callBob()) text = 'Anropa AI-BOB · Radio (R)'
        if (pending()) text = goals.game.finale.solved ? 'Visa farleden' : 'Den åttonde ön · Lös slutgåtan'
        if (goal===goals.search) text = goal.title
        else if (goal) text = !enabled ? goal.title+' · Visa vägen' : walking ? walkTo(goal) : sailTo(goal)
        if (instruction.textContent !== text) instruction.textContent = text
        if (dirty) {
            guide.setAttribute('aria-pressed',String(enabled))
            guide.setAttribute('title',callBob() ? 'Anropa AI-BOB' : goal===goals.search ? 'Öppna utflykter' : pending() ? 'Öppna slutgåtan' : enabled ? 'Stäng av vägledning (G)' : 'Starta vägledning (G)')
        }
        if (dialog.open) overview()
    }

    function update(point:Point & {y?:number}, angle:number, dt:number, onFoot=false) {
        if (detour && detour.selection!==selection()) follow()
        if (detour) {
            const {destination:item} = detour
            const [x,z] = item.position
            const arrived = item.sea ? !onFoot && (point.x-x)**2+(point.z-z)**2<=100
                : onFoot ? trip?.dock===item.dock : trip?.prompt()==='dock' && trip.dock===item.dock
            if (arrived) endDetour()
        }
        if (goal!==current()) next()
        if (calling!==callBob()) { calling = callBob(); dirty = true }
        if (solved!==goals.game.finale.solved) {
            dirty = true
            solved = goals.game.finale.solved
        }
        if (walking!==onFoot) {
            dirty = true
            seaRoute = []
            if (onFoot) moored = origin
        }
        walking = onFoot
        elapsed += dt
        if (!dirty && elapsed < .05) return
        elapsed = 0
        const course = Math.round(compassCourse(angle))%360
        if (course !== lastCourse) {
            lastCourse = course
            compass(tape,course)
            bearing.textContent = String(course).padStart(3,'0')+'°'
        }
        if (!dirty && point.x===origin.x && point.z===origin.z && (!walking || point.y===origin.y) && angle===heading) return
        origin = {x:point.x,z:point.z,y:point.y}
        heading = angle
        plot()
        display.draw(origin,heading,route,false,enabled && !goal?.sea ? goal?.dock.name : undefined,enabled && goal!==goals.search ? goal?.sea : undefined,goal?.position)
        dirty = false
    }
    return {dialog, previewBonus, previewSide, preview, photoMap, sketchMap, cardMap, registerMap, inventoryMap, follow, toggleMap, toggleGuide, update,
        get onDetour() { return !!detour },
        onRadio(callback:()=>void) { radio = callback },
        onTrips(callback:()=>void) { openTrips = callback },
        onReview(callback:()=>void) { review = callback },
        onReveal(callback:()=>void) { unlock = callback },
        replan(nextMap:CollisionMap,all?:Island[]) {
            planner = routePlanner(nextMap)
            if (all) display = chart(nextMap,all,stations,progress)
            goal = undefined
            seaRoute = []
            dirty = true
        },
        reveal() {
            unlock()
            follow()
            update(origin,heading,0,walking)
        },
        changed() { dirty = true }
    }
}
