import type { Adventure } from '../adventure/adventure'
import { action, node, paper } from './adventure-elements'

type Show = (label:string,title:string,...items:HTMLElement[])=>void

export function lookoutPanel(game:Adventure,show:Show,close:()=>void) {
    const image = node('canvas')
    image.width = 900
    image.height = 600
    image.setAttribute('role','img')
    let redraw:()=>void
    let vintage = false

    function open(old=false) {
        game.discoverChair()
        vintage = old
        const caption = old ? 'Ur förvaltarens album · En sommar i Robotbyn' : 'Utsikten från förvaltarens stol'
        const frame = node('figure','',old ? 'lookout old' : 'lookout')
        frame.append(image,node('figcaption',caption))
        image.setAttribute('aria-label',caption+' över vattnet')
        show('Robotbyn · Hemlighet','En stund vid sundet',frame,old ? paper('På baksidan av fotot',game.data.archive.photoHint) : node('p',game.data.archive.chair),
            action(old ? 'Se dagens utsikt' : 'Visa sommarfotot och förvaltarens tips',()=>open(!old),'secondary'),action('Tillbaka till spelet',close))
        redraw()
    }
    return {
        open,
        connect(invalidate:()=>void) { redraw = invalidate },
        get visible() { return image.isConnected && !!image.closest('dialog[open]') },
        get vintage() { return vintage },
        capture(canvas:HTMLCanvasElement) {
            if (!canvas.width || !canvas.height) return
            const ctx = image.getContext('2d')!
            ctx.drawImage(canvas,0,0,image.width,image.height)
            if (!vintage) return
            const shade = ctx.createRadialGradient(450,300,175,450,300,550)
            shade.addColorStop(0,'#ffe4b21a')
            shade.addColorStop(1,'#301a0ba6')
            ctx.fillStyle = shade
            ctx.fillRect(0,0,900,600)
            ctx.fillStyle = '#fff9db44'
            for (let i=1;i<750;i++) ctx.fillRect(i*487%899,i*i*283%599,1,1)
        }
    }
}
