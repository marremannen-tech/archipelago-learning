import type { adventureGoals, Goal } from '../adventure/goals'
import type { Mission } from '../adventure/adventure'
import type { chart } from './chart'
import type { stationPanel } from './station'
import { action, node } from './adventure-elements'

export type Bonus = Pick<ReturnType<typeof stationPanel>,'status'>

type Place = { title:string, status:string, destination:Goal, mission?:Mission }

export function chartPanel(dialog:HTMLDialogElement, goals:ReturnType<typeof adventureGoals>, bonus:Bonus|undefined,
    start:(destination:Goal,mission?:Mission)=>void) {
    const {game} = goals
    const {side,data,finale} = game
    const islands = {
        village:[goals.preview,data,()=>game.started], andebol:[goals.recycling,data.recycling,()=>game.sorting],
        english:[goals.service,data.service,()=>game.bookingRead], laundry:[goals.laundry,data.laundry,()=>game.washing],
        archive:[goals.archive,data.archive,()=>game.archiving]
    } as const
    const markers = dialog.querySelector('#markers')!
    const panel = node('div','','chart-panel')
    const card = node('section','','chart-card')
    card.id = 'chart-card'
    card.setAttribute('aria-live','polite')
    const legend = node('div','','chart-legend')
    for (const [label,color] of [['AI · Ej påbörjad','#f6faff'],['Påbörjad','#78c6ff'],['Klar','#66e8ab'],['Utflykt','#d4a5ff'],['Mål','transparent']]) {
        const key = node('span',label)
        const dot = node('i')
        dot.style.background = color
        key.prepend(dot)
        legend.append(key)
    }
    legend.append(node('span','⚓ Brygga'))
    panel.append(dialog.querySelector('p')!,legend,card,dialog.querySelector('.island-choice')!,dialog.querySelector('#stop-guide')!)
    dialog.append(panel)

    function place(id:string|number):Place {
        if (typeof id==='number') {
            const destination = goals.buoyGoal(id)!
            const trip = side.get(id)
            if (trip) {
                const state = !game.unlocked ? 'Prata först med AI-BOB' : side.done(id) ? 'Klar' : side.active(id) ? 'Pågår' : 'Ej påbörjad'
                return {title:`Boj ${id} · ${trip.title}`,status:`Utflykt · ${state} · ca ${trip.minutes} min`,destination}
            }
            const status = bonus?.status(id)
            const state = status?.complete ? 'Klar' : status?.solved ? 'Påbörjad' : 'Ej påbörjad'
            const mission = game.missions.find(m=>islands[m][1].buoy===id)!
            return {title:`Boj ${id} · AI-bonus · ${islands[mission][0].dock.name}`,
                status:`${state} · ${status?.solved ?? 0}/4 rätt`,destination}
        }
        const mission = game.missions.find(m=>islands[m][0].dock.name===id)
        if (!mission) return {title:id,status:finale.finished ? 'Final · Klar' : 'Final · Pågår',destination:finale.carrying ? goals.window : goals.house}
        const [destination,story,started] = islands[mission]
        const done = game.complete(mission)
        const state = !game.unlocked ? 'Prata först med AI-BOB' : done ? 'Klar' : started() ? 'Pågår' : 'Ej påbörjad'
        return {title:id,status:`${story.title} · ${state}`,destination,mission:game.unlocked && !done ? mission : undefined}
    }

    function render(points:ReturnType<typeof chart>['markers'],preview?:number) {
        markers.querySelectorAll('button').forEach(button=>button.remove())
        card.replaceChildren(node('b','Välj en boj eller ett ankare'),node('p','Boj 1–5 har AI-frågor och 6–10 utflykter. Vid ankare kan du gå i land i högst 3 knop.'))
        let selected:HTMLButtonElement|undefined
        for (const {id,left,top} of points) {
            const {title,status,destination,mission} = place(id)
            const button = action('',()=>show(true))
            if (typeof id==='number') button.dataset.buoy = String(id)
            else button.dataset.dock = id
            button.style.left = `${left}%`
            button.style.top = `${top}%`
            button.title = `${typeof id==='string' ? 'Ankare · ' : ''}${title} · ${status}`
            button.setAttribute('aria-label',button.title)
            button.setAttribute('aria-controls',card.id)
            button.setAttribute('aria-pressed','false')
            markers.append(button)
            function show(focus:boolean) {
                selected?.setAttribute('aria-pressed','false')
                selected = button
                selected.setAttribute('aria-pressed','true')
                const go = action('Visa vägen hit',()=>start(destination,mission))
                go.setAttribute('aria-describedby','chart-place')
                const heading = node('b',title)
                heading.id = 'chart-place'
                card.replaceChildren(heading,node('p',status),go)
                if (focus) {
                    go.focus({preventScroll:true})
                    card.scrollIntoView({block:'nearest'})
                }
            }
            if (preview===id) show(false)
        }
    }
    return {render}
}
