import type { Adventure } from '../adventure/adventure'
import { action, node, paper } from './adventure-elements'

type Show = (label:string,title:string,...items:HTMLElement[])=>void

export function servicePanel(game:Adventure,show:Show,findings:()=>void,close:()=>void) {
    const data = game.data.service
    const label = 'Engelska huset · Teknikskåpet'
    function card(back=false) {
        if (!game.planned) return
        const sheet = paper(back ? 'Flyttfirmans anteckning' : 'Arbetsorder 17 · Arkivflytten',
            back ? data.back : data.report+'\n\n'+data.booking)
        sheet.classList.add('service-card')
        const items = [action(back ? 'Visa framsidan' : 'Vänd servicekortet',()=>card(!back),'secondary')]
        if (game.cardFound) items.push(action('Till fynd',findings))
        else if (back) items.push(action('Lägg i loggboken',()=>{game.collectCard();findings()}))
        show(label,'Servicekortet',sheet,...items)
    }
    function order(wrong=false) {
        if (!game.unlocked) return
        game.select('english')
        if (game.planned) {
            show(label,data.title,paper('Kontrollerad status',data.correct),node('p','AI-BOB: '+data.reply),
                action('Visa servicekortet',()=>card()),action('Fortsätt utforska',close,'secondary'))
            return
        }
        const items:HTMLElement[] = [paper('Driftcentralen · Arkivflytten',data.report),node('p','AI-BOB: '+data.claim)]
        if (!game.bookingRead) items.push(action('Öppna bokningen',()=>{game.readBooking();order()}))
        else {
            items.push(paper('Bokning · Tekniker',data.booking),node('h2','Vad vet vi säkert?'))
            if (wrong) items.push(node('p','Vad är reserverat och vad väntar teknikern fortfarande på?','hint'))
            for (const status of data.statuses) items.push(action(status,()=>order(!game.confirmStatus(status)),'secondary'))
        }
        show(label,data.title,...items)
    }
    return {card,order}
}
