import * as T from 'three'

// One surface for the frame and lettering, so they never compete for depth.
export function placeSign(text:string, width:number) {
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(width*448)
    canvas.height = 256
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#60432d'
    ctx.fillRect(0,0,canvas.width,256)
    ctx.fillStyle = '#fff6db'
    ctx.fillRect(18,16,canvas.width-36,224)
    ctx.fillStyle = '#183648'
    ctx.font = 'bold 153px Arial'
    ctx.textAlign = 'center'
    ctx.fillText(text,canvas.width/2,187,canvas.width-90)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    const board = new T.BoxGeometry(width,.57,.1)
    const { normal, uv } = board.attributes
    // Sample only the wooden border on the sides and back.
    for (let i=0;i<uv.count;i++) {
        if (normal.getZ(i) !== 1) uv.setXY(i,0,0)
    }
    return new T.Mesh(board,new T.MeshBasicMaterial({map}))
}
