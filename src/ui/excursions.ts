import { outingPhoto } from './outing-photo'
import { journeyRow, progressLine } from './journal'
import './excursions.css'
import type { adventureGoals } from '../adventure/goals'
import type { Landing } from '../player/landing'
import type { navigation } from './navigation'
import { action, node, paper } from './adventure-elements'

type Show = (label:string,title:string,...items:HTMLElement[])=>void
type Page = (section:'Utflykter',title:string,items:HTMLElement[])=>void

export function excursionPanel(goals:ReturnType<typeof adventureGoals>,trip:Landing,nav:()=>ReturnType<typeof navigation>,show:Show,page:Page,close:()=>void) {
    const {game,parcel,delivery} = goals
    const {side} = game
    const {data} = side
    const photo = outingPhoto(goals.english,data.photo)
    const label = data.parcel
    const scores = ()=>`Äventyr ${game.points.toLocaleString('sv-SE')} / 1 000 · Bonus ${side.bonus} / 500`
    const later = ()=>action('Fortsätt utforska',close,'secondary')
    function cards(highlight=false) {
        const pair = node('div','','pair')
        for (const [i,text] of data.cards.entries()) {
            const card = paper(i===0 ? 'Original A' : 'Original B',text)
            if (highlight) {
                const parts = text.split(/(monterades|invigning)/i)
                if (parts.length===3) card.querySelector('p')!.replaceChildren(parts[0],node('mark',parts[1]),parts[2])
            }
            pair.append(card)
        }
        return pair
    }
    function follow(id?:number) {
        side.follow(id)
        nav().follow()
        close()
    }
    function revealPhoto() {
        side.revealPhoto()
        follow(7)
    }
    function journal() {
        const items:HTMLElement[] = [progressLine('utflykter klara',side.bonus/100,side.list.length)]
        if (side.bonus===500) items.push(paper('Alla fem utflykter klara!', 'Du har hjälpt AI-BOB vid samtliga fem utflyktsbojar.'))
        if (!game.unlocked) items.push(node('p',game.waitingForCall ? 'AI-BOB anropar dig snart. Tacka ja till att hjälpa honom för att öppna utflykterna.' : 'Prata med AI-BOB på radion för att öppna utflykterna.'))
        else {
            if (side.selected) items.push(action(game.finale.finished ? 'Avsluta vägledning' : 'Återgå till huvudresan',()=>follow(),'secondary'))
            const rank = (id:number)=>side.active(id) ? 0 : side.done(id) ? 2 : 1
            for (const e of [...side.list].sort((a,b)=>rank(a.buoy)-rank(b.buoy))) {
                const status = side.done(e.buoy) ? '✓ Klar' : side.active(e.buoy) ? 'Pågår' : 'Tillgänglig'
                const row = journeyRow(e.title,`Boj ${e.buoy} · ${status}`,()=>offer(e.buoy,false))
                row.classList.toggle('current',side.selected===e.buoy)
                row.classList.toggle('done',side.done(e.buoy))
                items.push(row)
            }
            if (side.active(9)) items.push(paper(`I fickorna · ${side.count}/3`,data.objects.filter((_,i)=>side.collected(i)).join(', ') || 'Inget upplockat ännu.'))
            if (side.done(10)) items.push(paper('Rättad bildtext · Ändebol',data.caption))
            if (side.carrying) items.push(paper('I fickorna · Paket med blå rem',label+' · Tallön'))
        }
        page('Utflykter','Frivilliga utflykter',items)
    }
    function offer(id:number,atBuoy=true) {
        const e = side.get(id)
        if (!e || !game.unlocked) return
        const items:HTMLElement[] = [paper('AI-BOB',side.done(id) ? e.reply : e.radio)]
        if (!side.done(id)) {
            items.push(node('p',e.task))
            if (id===7 && (atBuoy || side.active(id))) items.push(photo.frame(),node('p',data.photo))
            if (id===10) items.push(cards())
            if (id===9 && side.active(9)) items.push(node('p',`${side.count} av 3 insamlade`))
            if (id===6 && side.carrying) items.push(paper(label,'Leverera till Tallön.'))
            if (id===8 && atBuoy && side.active(id)) items.push(action('Läs signaltavlan',()=>signal()))
            else if (side.active(id)) items.push(action('Fortsätt utflykten',()=>follow(id)))
            else if (atBuoy) items.push(action('Starta utflykten',()=>{
                if (!side.accept(id)) return
                if (id===8) signal()
                else follow(id)
            }))
            else items.push(action(`Visa vägen till boj ${id}`,()=>follow(id)))
            if (id!==7 || !side.searching) items.push(action('Visa på kartan',()=>nav().previewSide(id),'secondary'))
            if (side.active(id)) items.push(action('Be AI-BOB om hjälp',()=>{
                show('Ledtråd',e.title,...(id===7 ? [photo.frame(true)] : []),node('p',e.hint),
                    action(id===7 ? 'Visa rätt brygga' : 'Visa vägen',id===7 ? revealPhoto : ()=>follow(id)),action('Till utflykter',journal,'secondary'))
            },'secondary'))
        }
        items.push(action(side.done(id) ? 'Till utflykter' : 'Kanske senare',side.done(id) ? journal : close,'secondary'))
        show(`Boj ${id} · ca ${e.minutes} min · ${side.done(id) ? 'Klar' : '+100 bonuspoäng'}`,e.title,...items)
    }
    function finish(id:number,answer:string) {
        if (!side.finish(id,answer)) return
        nav().follow()
        show('Utflykt klar · +100 bonuspoäng',side.get(id)!.title,paper('AI-BOB',side.get(id)!.reply),
            node('p',scores()),action('Fortsätt utforska',close),action('Mina utflykter',journal,'secondary'))
    }
    function signal(wrong='',help=false) {
        const strip = node('div','','signals')
        for (const token of data.signal.split(' · ')) strip.append(node('span',token))
        const items:HTMLElement[] = [strip]
        if (wrong) items.push(paper('Jämför tecknen',`Tavlan: ${data.signal}\nDitt val: ${wrong}`))
        if (help) items.push(node('p',side.get(8)!.hint,'hint'))
        for (const code of data.codes) {
            const option = action('',()=>code.pattern===data.signal ? finish(8,code.pattern) : signal(code.pattern,help),'secondary')
            const tokens = code.pattern.split(' · ')
            const line = node('span')
            tokens.forEach((token,i)=>line.append(node(help && i===1 ? 'mark' : 'span',token)))
            option.append(node('b',code.message),line)
            items.push(option)
        }
        if (!help) items.push(action('Be AI-BOB om hjälp',()=>signal(wrong,true),'secondary'))
        show('Boj 8 · Signaltavla','Vad betyder signalen?',...items,later())
    }
    function memory(wrong=false) {
        const pair = cards(wrong)
        const choices = data.captions.map(text=>action(text,()=>text===data.caption ? finish(10,text) : memory(true),'secondary'))
        show('Ändebol · Mässingsskylten','När invigdes bänken?',pair,
            node('p',wrong ? 'Monterades och invigdes är olika händelser. Läs kort B igen.' : 'Välj rätt bildtext.','hint'),...choices,later())
    }
    function nearby() {
        if (trip.mode!=='walking') return ''
        if (side.active(10) && trip.near(goals.bench.dock,-1.7,8,1.85)) return 'Läs mässingsskylten'
        if (side.active(9) && trip.near(goals.refuse.dock,...goals.drop,1.45)) return 'Lämna samlingen'
        if (side.active(6)) {
            if (!side.carrying && trip.near(parcel.dock,1.63,28.34,2.35)) return 'Läs följesedeln'
            if (trip.near(delivery.dock,9.35,-7.9,1.55)) return 'Lämna paketet'
        }
        if (trip.near(trip.dock,...trip.dock.landing,5)) {
            if (side.active(7) && (side.selected===7 || trip.dock===goals.photo.dock)) return 'Jämför motiv'
            if (side.carrying && trip.dock!==delivery.dock) return 'Kontrollera paketet'
        }
        return ''
    }
    function interact() {
        switch (nearby()) {
            case 'Läs följesedeln':
                return show('Skärgårdsbyn · Följesedel',label,paper('Mottagare','Tvättstugan Ekan på Tallön'),
                    action('Ta med paketet',()=>{if (side.pickup()) follow(6)}),action('Låt stå',close,'secondary'))
            case 'Lämna paketet':
                if (side.carrying) return finish(6,'ekan')
                return show('Tallön · Leverans',label,node('p','Hämta paketet i Skärgårdsbyn först.'),action('Visa vägen',()=>follow(6)))
            case 'Kontrollera paketet':
                return show('Följesedel',label,node('p','Paketet ska till Tallön. Det ligger kvar i dina fickor.'),action('Visa vägen',()=>follow(6)),later())
            case 'Jämför motiv':
                if (trip.dock===goals.photo.dock) return finish(7,'english')
                return show('Fotografens gåta','Inte riktigt samma vy',photo.frame(true),node('p','Här saknas klockan ovanför stentrappan. Prova en annan brygga.'),action('Visa rätt brygga',revealPhoto),later())
            case 'Läs mässingsskylten': return memory()
            case 'Lämna samlingen':
                if (side.count===3) return finish(9,'recycling')
                return show('Miljörummet',`${side.count} av 3 insamlade`,node('p',`Det saknas ${3-side.count} föremål.`),action('Visa vägen',()=>follow(9)),later())
        }
    }
    function gather(index:number) {
        if (!side.gather(index)) return
        nav().follow()
        show(side.get(9)!.title,`${data.objects[index]} · ${side.count}/3`,
            node('p',side.count===3 ? 'Lämna allt vid mottagningen utanför miljörummet på Ändebol.' : 'Följ pilen till nästa föremål i viken.'),
            action('Fortsätt',()=>follow(9)))
    }
    function prompt(action:string) {
        if (action==='board' || action==='stand' || action==='busy') return ''
        const text = nearby()
        if (!action || action==='bench') return text
        if ((action==='openDoor' || action==='closeDoor') && side.carrying && text==='Lämna paketet' &&
            side.selected===6) return text
        return ''
    }
    return {offer,journal,prompt,interact,photo,gather}
}
