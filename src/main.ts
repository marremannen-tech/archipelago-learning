import './style.css'
import './ui/navigation.css'
import './ui/quiz.css'
import { start } from './engine/game'
import { takeReplay } from './engine/replay'

const replay = takeReplay()

async function boot() {
    document.body.classList.add('opening')
    const world = await fetch('./worlds/archipelago.json')
    if (!world.ok) throw new Error('Världen kunde inte läsas')
    const config = await world.json()
    const adventure = await import('./adventure/adventure').then(module=>module.loadAdventure()).catch(()=>{
        const error = document.querySelector<HTMLDialogElement>('#adventure-error')!
        error.oncancel = event=>event.preventDefault()
        document.body.classList.remove('opening')
        error.showModal()
    })
    if (adventure) start(config,adventure,replay)
}

boot().catch(error=>{
    console.error(error)
    document.querySelector('#game')!.textContent =
        'Spelet kunde inte starta. Kontrollera att WebGL 2 är tillgängligt och att världen kan laddas via HTTP.'
})
