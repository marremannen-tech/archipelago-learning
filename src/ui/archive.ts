import type { Adventure, DocumentId } from '../adventure/adventure'
import { action, node, paper } from './adventure-elements'
import './archive.css'

type Show = (label:string,title:string,...items:HTMLElement[])=>void

export function archivePanel(game:Adventure,show:Show,findings:()=>void,close:()=>void,finalActions:()=>HTMLElement[]) {
    const data = game.data.archive
    const label = 'Robotbyn · Arkivvalvet'

    function sources() {
        const list = node('fieldset','','source-list')
        list.append(node('legend','Välj bara de källor som behövs'))
        const selected = new Set<string>()
        const feedback = node('p','','hint')
        feedback.setAttribute('role','status')
        for (const source of data.sources) {
            const row = node('label')
            const check = node('input')
            check.type = 'checkbox'
            check.onchange = ()=>{
                if (check.checked) selected.add(source.id)
                else selected.delete(source.id)
                feedback.textContent = ''
            }
            const description = node('div')
            description.append(node('b',source.title),node('p',source.description))
            row.append(check,description)
            list.append(row)
        }
        const submit = action('Använd valda källor',()=>{
            if (game.chooseSources(selected)) return instructions()
            const issues:string[] = []
            if (!selected.has('receipt')) issues.push('Vilken handling visar vilken låda ritningen packades i?')
            if (!selected.has('inventory')) issues.push('Du behöver en källa som visar var lådan ställdes.')
            if (selected.has('plan')) issues.push('En plan visar avsikten, inte vad som hände.')
            if (selected.has('summary')) issues.push('Kan registret vara en oberoende kontroll av sitt eget svar?')
            feedback.textContent = issues.join(' ')
        })
        show(label+' · 1 av 3',data.title,node('p',data.question),node('p','Ta först reda på vad som packades. Följ sedan lådan till platsen där den ställdes.'),list,feedback,submit)
    }

    function instructions() {
        const feedback = node('p','','hint')
        feedback.setAttribute('role','status')
        const choices = data.instructions.map((text,index)=>action(text,()=>{
            if (game.instruct(index)) return compare()
            feedback.textContent = 'AI-BOB: Jag kan ange vad som saknas om du ber mig redovisa underlaget.'
        },'secondary'))
        show(label+' · 2 av 3','Ge AI-BOB en instruktion',paper('Flyttkvitto + inventarielista','Var förvaras originalritningen? Be om ett svar som går att kontrollera.'),feedback,...choices)
    }

    function compare(replay=false) {
        const practice = new Set<DocumentId>()
        const marked = (id:DocumentId)=>replay ? practice.has(id) : game.marked(id)
        const pair = node('div','','pair archive-pair')
        const feedback = node('p','','hint')
        feedback.setAttribute('role','status')
        const submit = action('Kontrollera beviskedjan',()=>{
            if (replay) return inventory()
            game.compare()
            if (game.linked) inventory(true)
        })
        const refresh = ()=>{
            submit.disabled = !marked('receipt') || !marked('inventory')
            feedback.textContent = !marked('receipt') ? 'Börja med kvittot. Vilken låda innehåller originalet, inte kopiorna?'
                : !marked('inventory') ? `${data.link} innehåller ritningen. Hitta samma nummer i inventarielistan.`
                : 'Båda raderna gäller samma låda. Kontrollera nu vad de bevisar tillsammans.'
        }
        function documentRows(id:DocumentId,title:string) {
            const receipt = id==='receipt'
            const sheet = paper(title,receipt ? 'Vad packades?' : 'Var hamnade lådan?')
            const rows = receipt ? data.rows : [...data.rows.slice(1),data.rows[0]]
            for (const row of rows) {
                const detail = receipt ? row.contents : row.destination
                const mark = action('',()=>{
                    if (!receipt && !marked('receipt')) {
                        feedback.textContent = 'Hitta först originalritningen på flyttkvittot.'
                        return
                    }
                    if (marked(id)) return
                    if (replay ? row.box!==data.link : !game.mark(id,row.box)) {
                        feedback.textContent = receipt ? `${row.box} innehåller ${row.contents.toLowerCase()}. Leta efter originalritningen.`
                            : `Du valde ${row.box.toLowerCase()}. Vilket nummer markerade du på kvittot?`
                        return
                    }
                    if (replay) practice.add(id)
                    mark.setAttribute('aria-pressed','true')
                    refresh()
                },'archive-mark')
                mark.append(node('b',row.box),node('span',detail))
                mark.setAttribute('aria-label',`${title} · ${row.box} · ${detail}`)
                mark.setAttribute('aria-pressed',String(marked(id) && row.box===data.link))
                sheet.append(mark)
            }
            pair.append(sheet)
        }
        documentRows('receipt','1. Flyttkvitto')
        documentRows('inventory','2. Inventarielista')
        refresh()
        show(replay ? 'Öva igen · Inga extra poäng' : label+' · 3 av 3','Följ originalritningen',feedback,pair,submit)
    }

    function inventory(justSolved=false) {
        if (!game.linked) return
        const row = game.archiveRow
        const proof = node('section','','archive-proof')
        proof.append(node('small','BEKRÄFTAT · TVÅ KÄLLOR'),node('h2',row.destination),
            node('p',`Flyttkvittot: Originalritningen packades i ${row.box.toLowerCase()}.`),
            node('p',`Inventarielistan kopplar ${row.box.toLowerCase()} till förvaringsplatsen ovan.`))
        const items:HTMLElement[] = [proof,node('p','AI-BOB: '+data.reply),paper('Det här vet vi inte än',data.note)]
        if (game.inventoryFound) items.push(action('Jämför igen utan poäng',()=>compare(true),'secondary'),action('Till fynd',findings))
        else items.push(action('Spara inventarielistan · +50 p',()=>{
            if (game.inventoryFound) return
            game.collectInventory()
            show(label,game.mission ? 'Uppdraget är klart' : 'Fem av fem fynd!',...finalActions(),
                ...(game.islandMystery ? [paper('AI-BOB · Ett nytt spår',game.islandMystery)] : []),proof,
                node('p',`Inventarielistan är sparad. Du har ${game.evidence} av 5 fynd och ${game.points} poäng.`),
                node('p',game.mission ? 'Nästa spår finns i loggboken under Resan.' : ''),
                action('Visa mina fynd',findings),action('Tillbaka till valvet',close,'secondary'))
        }))
        show(label,justSolved ? 'Du spårade ritningen · +100 p' : 'Ritningens förvaringsplats',...items)
    }

    function desk() {
        game.startArchive()
        if (!game.archiving) return
        if (game.linked) return inventory()
        if (game.instructed) return compare()
        if (game.sourcesReady) return instructions()
        sources()
    }
    return {desk,inventory:()=>inventory()}
}
