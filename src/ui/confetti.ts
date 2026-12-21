const colours = ['#ffdb71','#f7edd5','#62ffe0','#fb8060','#82caff','#ff9ac1']

export function confetti(host:HTMLElement) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const layer = document.createElement('div')
    layer.className = 'jubilee-confetti'
    layer.setAttribute('aria-hidden','true')
    host.append(layer)
    const width = layer.clientWidth
    for (let i=0;i<96;i++) {
        const chip = document.createElement('i')
        const side = i%2 ? 1 : -1
        chip.style.backgroundColor = colours[i%colours.length]
        chip.style.left = side===1 ? '4%' : '96%'
        layer.append(chip)
        const dx = side*width*(.08+Math.random()*.82)
        const spin = side*(300+Math.random()*700)
        const rise = 45+Math.random()*125
        const burst = chip.animate([
            {transform:'translate(0,0) rotate(0deg)', opacity:0},
            {opacity:1,offset:.05},
            {transform:`translate(${dx*.55}px,${-rise}px) rotate(${spin*.4}deg)`,offset:.36,easing:'ease-in'},
            {transform:`translate(${dx}px,110px) rotate(${spin}deg)`,opacity:0}
        ],{duration:1550+Math.random()*950,delay:Math.floor(i/32)*410+Math.random()*180,easing:'ease-out'})
        burst.onfinish = ()=>chip.remove()
    }
}
