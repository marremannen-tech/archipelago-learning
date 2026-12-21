import archive from './album.json' with { type: 'json' }
import './album.css'

interface AlbumActions {
  title: () => void
  page: (index: number) => void
  fly: () => void
  skip: () => void
  resume: () => void
  mute: () => boolean
}

export function album(returning: boolean, actions: AlbumActions) {
  const root = document.createElement('section')
  root.className = 'album'
  root.setAttribute('aria-label', archive.subtitle)
  root.innerHTML = `
    <div class="album-title">
      <div class="album-credit">${archive.publisher}<i>presenterar</i></div>
      <h1>Archipelago <em>Learning</em></h1>
      <div class="album-compass" aria-hidden="true">✦</div>
      <div class="album-subtitle">${archive.subtitle}</div>
      <button class="album-start">${returning ? 'Fortsätt äventyret' : 'Börja äventyret'}</button>
      <button class="album-play">♫ Spela musik</button>
      <button class="album-reread" ${returning ? '' : 'hidden'}>Läs introduktionen igen</button>
    </div>
    <div class="album-book" hidden>
      <div class="album-heading">
        <div>${archive.archiveName}</div>
        <div>Arkiv nr. 001</div>
      </div>
      <div class="album-leaf" aria-live="polite" aria-atomic="true">
        <figure>
          <canvas role="img"></canvas>
          <img class="album-trace" hidden alt="">
          <figcaption></figcaption>
          <div class="album-stamp"></div>
          <div class="album-tag"></div>
        </figure>
        <div class="album-story">
          <h2></h2>
          <div class="album-copy"></div>
          <div class="album-slip"></div>
          <div class="album-note"></div>
        </div>
      </div>
      <div class="album-nav">
        <button class="album-back">Tillbaka</button>
        <div class="album-number"></div>
        <button class="album-next"></button>
      </div>
    </div>
    <div class="album-tools">
      <button class="album-sound" aria-label="Växla ljud">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="M16 9q3 3 0 6m3-9q6 6 0 12"/><path d="M16 9l6 6m0-6-6 6"/></svg>
      </button>
      <button class="album-skip">Hoppa över introduktionen</button>
    </div>`
  const get = (name: string) => root.querySelector<HTMLElement>(`.album-${name}`)!
  const title = get('title'), book = get('book'), leaf = get('leaf')
  const start = get('start'), back = get('back'), next = get('next'), sound = get('sound')
  const photo = root.querySelector('canvas')!
  const trace = root.querySelector<HTMLImageElement>('.album-trace')!
  const play = root.querySelector<HTMLButtonElement>('.album-play')!
  let index = -1
  let turn: Animation | undefined

  function show(target: number) {
    const page = archive.pages[target]
    const forward = target > index
    index = target
    title.hidden = true
    book.hidden = false
    root.classList.add('reading')
    leaf.querySelector('h2')!.textContent = page.title
    photo.hidden = !!page.illustration
    trace.hidden = !page.illustration
    if (page.illustration) {
      trace.onerror = () => { trace.removeAttribute('src'); trace.onerror = null }
      trace.alt = page.caption
      trace.src = `./adventures/den-forsvunna-ritningen/${page.illustration}`
    }
    photo.setAttribute('aria-label', page.caption)
    leaf.querySelector('figcaption')!.textContent = page.caption
    get('copy').replaceChildren(...page.text.map(text => {
      const p = document.createElement('p')
      p.textContent = text
      return p
    }))
    get('stamp').textContent = page.stamp ?? ''
    get('tag').textContent = page.tag ?? ''
    get('slip').textContent = page.print ? `AI-BOB\n${page.print}` : ''
    get('note').textContent = page.note ?? ''
    get('number').textContent = `${index + 1} av ${archive.pages.length}`
    next.textContent = index === archive.pages.length - 1 ? 'Ta dig till båten' : 'Nästa'
    back.textContent = index === 0 ? 'Titel' : 'Tillbaka'
    leaf.dataset.page = String(index)
    turn?.cancel()
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      leaf.style.transformOrigin = forward ? 'left' : 'right'
      turn = leaf.animate([
        { transform: `perspective(1400px) rotateY(${forward ? -24 : 24}deg)`, opacity: 0 },
        { transform: 'perspective(1400px) rotateY(0)', opacity: 1 },
      ], { duration: 420, easing: 'ease-out' })
    }
    const active = forward ? next : back
    active.focus({ preventScroll: true })
    root.scrollTop = 0
    actions.page(index)
  }

  start.onclick = () => returning ? actions.resume() : show(0)
  get('reread').onclick = () => show(0)
  get('skip').onclick = () => actions.skip()
  sound.onclick = () => updateSound(actions.mute())
  updateSound(!document.querySelector<HTMLInputElement>('#sound-enabled')!.checked)
  function updateSound(muted:boolean) {
    sound.classList.toggle('muted', muted)
    sound.setAttribute('aria-label', muted ? 'Slå på ljudet' : 'Stäng av ljudet')
  }
  back.onclick = () => {
    if (index > 0) return show(index - 1)
    index = -1
    turn?.cancel()
    root.classList.remove('reading')
    book.hidden = true
    title.hidden = false
    start.focus()
    actions.title()
  }
  next.onclick = () => {
    if (index < archive.pages.length - 1) return show(index + 1)
    turn?.finish()
    actions.fly()
  }
  document.body.append(root)
  return { root, photo, play }
}
