import type { Adventure, Material } from '../adventure/adventure'
import { action, node, paper } from './adventure-elements'
import './sorting.css'

type Show = (label:string,title:string,...items:HTMLElement[])=>void

export function sortingPanel(game:Adventure, show:Show, sync:(sorted:ReadonlySet<string>)=>void,
    findings:()=>void, close:()=>void) {
    const room = game.data.recycling
    const {sketch} = room
    const label = 'Ändebol · Miljörummet'
    sync(game.sorted)

    function drawing(back=false) {
        const card = node('div','','print')
        if (back) card.append(node('i',sketch.note))
        else {
            const image = node('img')
            image.src = './adventures/den-forsvunna-ritningen/skiss.svg'
            image.alt = sketch.observation
            image.onerror = ()=>image.replaceWith(node('i',sketch.observation))
            card.append(image)
        }
        show(label,sketch.title,card,node('p',sketch.observation),
            action(back ? 'Visa framsidan' : 'Vänd skissen',()=>drawing(!back),'secondary'),
            action(game.sketchFound ? 'Till fynd' : 'Lägg i loggboken',()=>{game.collectSketch();findings()}))
    }

    function table(selected?:Material,feedback='',wrong=false) {
        if (!game.unlocked) return
        game.startSorting()
        if (game.sortedAll) {
            show(label,room.title,paper('Flyttfirman · Kolli 17','Ett brunt kuvert märkt ”Originalhandlingar”.'),
                node('p','AI-BOB: '+room.reply),action('Öppna kuvertet',()=>drawing()),action('Tillbaka till rummet',close,'secondary'))
            return
        }
        const sorted = game.sorted
        const guide = node('section','','paper sort-guide')
        guide.append(node('b','Sorteringsguide · Ändebol'))
        const objects = node('div','','sort-grid')
        const bins = node('div','','sort-grid')
        for (const item of room.items) {
            const row = node('p',`${item.bin}: ${item.rule}`)
            if (wrong && item.id===selected) row.className = 'check-guide'
            guide.append(row)
            const button = action(item.name,()=>table(item.id),'secondary')
            button.setAttribute('aria-pressed',String(item.id===selected))
            if (sorted.has(item.id)) {
                button.disabled = true
                button.textContent = '✓ Sorterad'
            }
            objects.append(button)
        }
        for (const item of [...room.items].reverse()) {
            const bin = action(item.bin,()=>{
                if (!selected) return
                if (!game.sort(selected,item.bin)) return table(selected,'Prova igen. Läs den markerade raden i guiden.',true)
                sync(game.sorted)
                table(undefined,`${item.bin} stämmer med guiden. ${item.rule}`)
            })
            bin.disabled = !selected
            bins.append(bin)
        }
        const result = node('p',feedback || (sorted.has('carton') && sorted.has('plastic') ? 'Följ guiden på väggen.' : 'AI-BOB: '+room.claim),'hint')
        result.setAttribute('role','status')
        show(`${label} · ${sorted.size} av 3`,room.title,guide,result,
            node('h2','1. Välj en förpackning'),objects,node('h2','2. Välj ett kärl'),bins,
            action('Tillbaka till rummet',close,'secondary'))
        if (selected && !wrong) bins.querySelector('button')?.focus()
    }
    return {table,drawing}
}
