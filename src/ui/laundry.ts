import type { Adventure } from '../adventure/adventure'
import { action, node, paper } from './adventure-elements'
import './laundry.css'

type Show = (label:string,title:string,...items:HTMLElement[])=>void

export function laundryPanel(game:Adventure,show:Show,findings:()=>void,discoveries:()=>void,close:()=>void) {
    const data = game.data.laundry
    const label = 'Tallön · Tvättstugan Ekan'

    function register() {
        if (!game.noticeReady) return
        const sheet = paper('Byggnadsförteckning · Arkivflytt',data.entry)
        sheet.classList.add('register-sheet')
        show(label,'Registerbladet',sheet,
            action(game.registerFound ? 'Till fynd' : 'Lägg i loggboken',()=>{game.collectRegister();findings()}))
    }

    function preview() {
        show(label,'Förhandsvisning',paper('Meddelande till de boende',data.notice),
            node('p','AI-BOB: '+data.reply),action('Läs registerbladet',register),
            action('Tillbaka till tvättstugan',close,'secondary'))
    }

    function board() {
        game.startLaundry()
        if (!game.washing) return
        if (game.noticeReady) return preview()
        const choices = node('fieldset','','laundry-fields')
        choices.append(node('legend','Välj blad ur pärmen till anslaget'))
        const selected = new Set<string>()
        const feedback = node('p','','hint')
        feedback.setAttribute('role','status')
        for (const field of data.fields) {
            const row = node('label')
            const check = node('input')
            check.type = 'checkbox'
            check.onchange = ()=>{
                if (check.checked) selected.add(field.id)
                else selected.delete(field.id)
                feedback.textContent = ''
            }
            row.append(check,field.label)
            choices.append(row)
        }
        const submit = action('Förhandsvisa anslaget',()=>{
            const result = game.prepareNotice(selected)
            if (game.noticeReady) return preview()
            if (!result) return
            const {missing,extra} = result
            const messages = []
            if (missing.length) messages.push('Saknas: '+missing.map(f=>f.label).join(', ')+'.')
            if (extra.length) messages.push('Ta bort: '+data.fields.filter(f=>extra.includes(f.id)).map(f=>f.label).join(', ')+'. De uppgifterna behövs inte för ett allmänt anslag.')
            feedback.textContent = messages.join(' ')
        })
        show(label,data.title,node('p','AI-BOB: '+data.request),choices,feedback,submit)
    }

    function note(back=false) {
        const handwriting = game.registerFound ? data.afterRegister : data.reverse
        const sheet = paper(back ? 'Handskrivet på baksidan' : 'Kaffepaus · Tallön',back ? handwriting : data.coffee)
        sheet.classList.add('coffee-note')
        return sheet
    }

    function coffee(back=false) {
        game.discoverCoffee()
        show('Tallön · Hemlighet','En rykande kaffekopp',note(back),
            action(back ? 'Visa framsidan' : 'Vänd lappen',()=>coffee(!back)),
            action('Till hemligheter',discoveries,'secondary'),action('Fortsätt utforska',close,'secondary'))
    }
    return {board,register,coffee,note}
}
