import type { Adventure, Mission } from '../adventure/adventure'
import type { excursionPanel } from './excursions'
import type { finalePanel } from './finale'
import { action, node, paper } from './adventure-elements'
import './radio.css'

type Show = (label:string,title:string,...items:HTMLElement[])=>void
interface Message {
    title:string
    text:string
    unread?:boolean
    mission?:Mission
}

export function radioHistory(game:Adventure,show:Show,close:()=>void,guide:()=>void,contact:()=>void,
    outings:ReturnType<typeof excursionPanel>,finale:ReturnType<typeof finalePanel>,notify:()=>void) {
    const {data,side,mission} = game
    const {bo,recycling,service,laundry,archive} = data
    const messages:Record<string,Message> = {
        'bo-accepted':{title:'Första kontakten',text:bo.request,mission:'village'},
        [data.photo.clueId]:{title:'Sista leveransen',text:game.sketchFound ? recycling.sketch.both : bo.roof},
        'radio-bottle':{title:'Flasktips · Skärgårdsbyn',text:bo.radio,unread:game.unread},
        'bottle-01':{title:'Flaskpost',text:bo.letter},
        'radio-trail':{title:'Ändebol · Flyttfirman',text:recycling.radio,unread:game.trailUnread,mission:'andebol'},
        'radio-work':{title:'Engelska huset · Arbetsorder',text:service.radio,unread:game.workUnread,mission:'english'},
        'radio-laundry':{title:'Tallön · Ekan',text:laundry.radio,unread:game.laundryUnread,mission:'laundry'},
        'radio-archive':{title:'Robotbyn · Arkivvalvet',text:archive.radio,unread:game.archiveUnread,mission:'archive'}
    }
    const destinations = {village:'Skärgårdsbyn',andebol:'Ändebol',english:'Engelska huset',laundry:'Tallön',archive:'arkivvalvet'}
    const route = (goal:Mission)=>action('Visa vägen till '+destinations[goal],()=>{game.select(goal);guide()})
    function read(id:string) {
        if (!messages[id].unread) return
        game.acknowledge(id)
        notify()
    }
    const [latest,...earlier] = game.newestFirst(Object.keys(messages))
    const items:HTMLElement[] = []
    if (latest) {
        const {title,text,unread,mission:goal} = messages[latest]
        const heading = node('h2','Senaste meddelandet')
        if (unread) heading.append(node('b',' NYTT'))
        items.push(heading,paper(title,text))
        if (goal && !game.complete(goal) && (goal!==mission || side.selected)) items.push(route(goal))
        if (goal && game.complete(goal)) heading.append(node('b',' Klart'))
        read(latest)
    } else items.push(node('p','Inga nya meddelanden.'))
    if (side.selected) {
        const active = side.get(side.selected)!
        items.push(paper(active.title,active.radio),action('Visa utflykt och ledtråd',()=>outings.offer(active.buoy,false)))
        if (!game.finale.finished) items.push(action('Återgå till huvudäventyret',guide,'secondary'))
    } else if (mission) {
        items.push(route(mission),action('Be AI-BOB om hjälp',()=>contact(),'secondary'))
    }
    if (game.finale.available) items.push(...finale.actions())
    if (earlier.length) items.push(node('h2','Tidigare meddelanden'))
    for (const id of earlier) {
        const {title,text,unread,mission:goal} = messages[id]
        const detail = node('details')
        const summary = node('summary',goal && game.complete(goal) ? title+' · Klar' : title)
        detail.append(summary,node('p',text))
        if (goal && !game.complete(goal)) detail.append(route(goal))
        if (unread) {
            const badge = node('b','NYTT')
            summary.append(badge)
            detail.ontoggle = ()=>{
                if (!detail.open) return
                read(id)
                badge.remove()
                detail.ontoggle = null
            }
        }
        items.push(detail)
    }
    show('Komradio · Kanal 01','AI-BOB',...items,action('Uppfattat',close,'secondary'))
}

export function radioView(dialog:HTMLDialogElement,inPerson:boolean) {
    dialog.classList.add('radio-panel')
    const leave = dialog.querySelector<HTMLButtonElement>('.leave')!
    const label = dialog.querySelector('small')!
    const heading = dialog.querySelector('h1')!
    const portrait = node('img')
    portrait.src = './adventures/den-forsvunna-ritningen/ai-bob.svg'
    portrait.alt = ''
    label.textContent = inPerson ? 'På plats · Robotbyn' : 'Kanal 01'
    const identity = node('div')
    identity.append(label,node('b','AI-BOB'))
    const bar = node('div','','radio-bar')
    const back = dialog.querySelector<HTMLButtonElement>('.journal-back')
    if (back) {
        back.lastChild?.remove()
        bar.append(back)
        dialog.querySelector('.detail-tools')?.remove()
    }
    bar.append(portrait,identity,leave)
    dialog.prepend(bar)
    if (heading.textContent==='AI-BOB') heading.classList.add('radio-name')
    dialog.scrollTop = 0
}
