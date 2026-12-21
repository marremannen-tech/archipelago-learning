import type { Island } from '../world/island'
import { limit, type CollisionMap } from '../world/collision'
import type { Point } from '../world/route'
import type { Station } from '../education/buoy'
import type { Progress } from '../education/progress'


const offsets:Record<string,[number,number]> = {
    'Tallön':[-54,30], 'Skärgårdsbyn':[22,-60], 'Ändebol':[62,14],
    'Robotbyn':[-42,42], 'Engelska huset':[-53,34], 'Sundsvik':[-52,26]
}

// Sample the collision grid once. The same background is used at both scales.
function coastline(map: CollisionMap, islands: Island[]) {
    const extent = limit+15+map.north/2
    const northEdge = extent+map.north/2
    const pixels = extent*2
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = pixels
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#0c4357'
    ctx.fillRect(0,0,pixels,pixels)
    ctx.fillStyle = '#205a6b'
    for (let i=extent%40; i<pixels; i+=40) {
        ctx.fillRect(i,0,1,pixels)
        ctx.fillRect(0,i,pixels,1)
    }
    for (let x=-extent; x<extent; x++) {
        for (let z=-northEdge; z<pixels-northEdge; z++) {
            if (!map.land(x,z,.72)) continue
            ctx.fillStyle = map.outside(x,z,0) ? '#082c40' : '#dbcd9d'
            ctx.fillRect(x+extent,z+northEdge,1,1)
        }
    }
    // The collision grid omits high ground. Fill the plateaus on the chart.
    for (const island of islands) {
        const [x,z] = island.position
        ctx.beginPath()
        ctx.ellipse(x+extent,z+northEdge,island.radius*.9,island.radius*.77,-island.angle*Math.PI/180,0,Math.PI*2)
        ctx.fillStyle = '#85ae7c'
        ctx.fill()
        if (island.dock?.name==='Sundsvik') {
            ctx.fillStyle = '#fff6df'
            ctx.fillRect(x+extent-4,z+northEdge-1,8,6)
            ctx.fillStyle = '#c84029'
            ctx.beginPath()
            ctx.moveTo(x+extent-6,z+northEdge-1)
            ctx.lineTo(x+extent,z+northEdge-6)
            ctx.lineTo(x+extent+6,z+northEdge-1)
            ctx.fill()
        }
        if (island.kind === 'light') {
            ctx.fillStyle = '#fff6db'
            ctx.fillRect(x+extent-3,z+northEdge-6,6,12)
            ctx.fillStyle = '#ce432f'
            ctx.fillRect(x+extent-3,z+northEdge-2,6,4)
        }
    }
    return canvas
}

export function chart(map: CollisionMap, islands: Island[], stations: Station[], progress: Pick<Progress,'started'|'completed'>) {
    const background = coastline(map,islands)
    const pixels = background.width, extent = pixels/2, centerZ = -map.north/2
    const berths = islands.flatMap(island=>{
        if (!island.dock) return []
        const [u,v] = island.dock.berth
        const a = (island.frontAngle ?? island.angle)*Math.PI/180
        const x = island.position[0]+u*Math.cos(a)+v*Math.sin(a)
        const z = island.position[1]+v*Math.cos(a)-u*Math.sin(a)
        const name = island.dock.name
        // Separate the anchor hit areas from nearby buoys on the 880 px overview.
        const [dx,dy] = offsets[name] ?? [0,25]
        return [{name,x,z,dx,dy}]
    })
    const mini = document.querySelector<HTMLCanvasElement>('#mini')!
    const large = document.querySelector<HTMLCanvasElement>('#overview')!

    function draw(boat: Point, heading: number, course: Point[], expanded=false, destination?:string, sideBuoy?:number,sidePosition?:[number,number]) {
        const canvas = expanded ? large : mini
        const ctx = canvas.getContext('2d')!
        const size = canvas.width
        const scale = size / (expanded ? pixels : 200)
        const cx = expanded ? 0 : boat.x, cz = expanded ? centerZ : boat.z
        const px = (x:number) => size/2+(x-cx)*scale
        const py = (z:number) => size/2+(z-cz)*scale
        ctx.fillStyle = '#082c40'
        ctx.fillRect(0,0,size,size)
        ctx.drawImage(background,px(-extent),py(centerZ-extent),pixels*scale,pixels*scale)
        if (course.length) {
            ctx.beginPath()
            for (const p of course) ctx.lineTo(px(p.x),py(p.z))
            ctx.lineWidth = 5
            ctx.strokeStyle = '#ffdb71'
            ctx.setLineDash([9,7])
            ctx.stroke()
            ctx.setLineDash([])
        }
        for (const p of berths) {
            ctx.save()
            ctx.translate(px(p.x),py(p.z))
            if (expanded) {
                ctx.strokeStyle = '#63ebd5'
                ctx.lineWidth = 3
                ctx.beginPath()
                ctx.moveTo(0,0)
                ctx.lineTo(p.dx,p.dy)
                ctx.stroke()
                ctx.translate(p.dx,p.dy)
            }
            if (p.name===destination) {
                ctx.strokeStyle = '#ffdb71'
                ctx.lineWidth = 5
                ctx.beginPath()
                ctx.arc(0,0,22,0,Math.PI*2)
                ctx.stroke()
            }
            ctx.fillStyle = '#04283b'
            ctx.beginPath()
            ctx.arc(0,0,17,0,Math.PI*2)
            ctx.fill()
            ctx.strokeStyle = '#63ebd5'
            ctx.lineWidth = 3
            ctx.beginPath()
            ctx.arc(0,-8,3,0,Math.PI*2)
            ctx.moveTo(0,-5)
            ctx.lineTo(0,10)
            ctx.moveTo(-6,-2)
            ctx.lineTo(6,-2)
            ctx.moveTo(-10,2)
            ctx.quadraticCurveTo(0,18,10,2)
            ctx.stroke()
            if (expanded) {
                ctx.font = 'bold 22px Segoe UI, sans-serif'
                ctx.textAlign = 'center'
                ctx.textBaseline = 'middle'
                ctx.lineJoin = 'round'
                ctx.lineWidth = 6
                ctx.strokeStyle = '#04283b'
                ctx.fillStyle = '#b7fff1'
                const y = Math.sign(p.dy)*36
                const labelX = p.name==='Tallön' ? -36 : p.name==='Engelska huset' ? 52 : 0
                ctx.strokeText(p.name,labelX,y)
                ctx.fillText(p.name,labelX,y)
            }
            ctx.restore()
        }
        if (sideBuoy && sideBuoy<0 && sidePosition) {
            ctx.strokeStyle = '#ffdb71'
            ctx.lineWidth = 5
            ctx.beginPath()
            ctx.arc(px(sidePosition[0]),py(sidePosition[1]),20,0,Math.PI*2)
            ctx.stroke()
        }
        for (const {id,position:[x,z]} of stations) {
            const active = sideBuoy===id
            const done = progress.completed.has(id)
            const partial = !done && progress.started.has(id)
            if (active) {
                ctx.beginPath()
                ctx.arc(px(x),py(z),31,0,Math.PI*2)
                ctx.strokeStyle = '#ffdb71'
                ctx.lineWidth = 5
                ctx.stroke()
            }
            ctx.beginPath()
            ctx.arc(px(x),py(z),active ? 25 : 21,0,Math.PI*2)
            ctx.fillStyle = id>5 ? '#d4a5ff' : done ? '#66e8ab' : partial ? '#78c6ff' : '#f6faff'
            ctx.fill()
            ctx.lineWidth = 4
            ctx.strokeStyle = '#062b40'
            ctx.stroke()
            ctx.fillStyle = '#062b40'
            ctx.font = 'bold 27px Segoe UI, sans-serif'
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.fillText(String(id),px(x),py(z))
            if (done || partial) {
                ctx.fillStyle = '#062b40'
                ctx.beginPath()
                ctx.arc(px(x)+18,py(z)-18,14,0,Math.PI*2)
                ctx.fill()
                ctx.fillStyle = '#fff'
                ctx.font = 'bold 22px Segoe UI, sans-serif'
                ctx.fillText(done ? '✓' : '…',px(x)+18,py(z)-18)
            }
        }
        ctx.save()
        ctx.translate(px(boat.x),py(boat.z))
        ctx.rotate(-heading)
        ctx.beginPath()
        ctx.moveTo(0,-23)
        ctx.lineTo(15,17)
        ctx.lineTo(0,10)
        ctx.lineTo(-15,17)
        ctx.closePath()
        ctx.strokeStyle = '#032238'
        ctx.lineWidth = 7
        ctx.stroke()
        ctx.fillStyle = '#ff7047'
        ctx.fill()
        ctx.restore()
    }
    function marker(id:number|string,x:number,z:number,dx=0,dy=0) {
        return {id,left:50+100*(x/pixels+dx/large.width),top:50+100*((z-centerZ)/pixels+dy/large.height)}
    }
    const markers = [
        ...stations.map(s=>marker(s.id,...s.position)),
        ...berths.map(p=>marker(p.name,p.x,p.z,p.dx,p.dy))
    ]
    return {draw,markers}
}
