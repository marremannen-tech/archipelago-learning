import type { Adventure } from '../adventure/adventure'
import { action, node } from './adventure-elements'
import './collections.css'

function illustration(id:string) {
    if (id==='photo' || id==='sketch') {
        const image = node('img','','collection-art collection-'+id)
        image.src = './adventures/den-forsvunna-ritningen/'+(id==='photo' ? 'leveransen.svg' : 'skiss.svg')
        image.alt = ''
        return image
    }
    const art = node('span','','collection-art collection-'+id)
    art.setAttribute('aria-hidden','true')
    return art
}

export function collections(game:Adventure,open:(id:string)=>void,map:(id:string)=>void) {
    const {photo,recycling:{sketch},service,laundry,archive,finale} = game.data
    const year = finale.clues[3]
    const destination = archive.link+' → '+game.archiveRow.destination
    const documents = [
        {save:photo.clueId,id:'photo',title:photo.title,island:'Skärgårdsbyn',source:photo.source,
            observation:photo.observation,note:photo.note},
        {save:'white-shutters',id:'sketch',title:sketch.title,island:'Ändebol',source:sketch.source,
            observation:sketch.observation,note:sketch.note},
        {save:'service-card',id:'card',title:'Servicekortet',island:'Engelska huset',source:'Teknikskåpet vid Engelska huset',
            observation:service.back,note:service.note},
        {save:'register-04',id:'register',title:'Registerbladet',island:'Tallön',source:laundry.source,
            observation:'Byggår: '+year,note:laundry.note},
        {save:'inventory-05',id:'inventory',title:'Inventarielistan',island:'Robotbyn',source:'Digital kopia från arkivvalvet',
            observation:'Originalritningen → '+destination,note:archive.note}
    ]
    const souvenirs = [
        {save:'bottle-01',id:'bottle',title:'Flaskpost',island:'Skärgårdsbyn'},
        {save:'gold-02',id:'gold',title:'Guldroboten',island:'Ändebol'},
        {save:'key-03',id:'key',title:'Måsens nyckel',island:'Engelska huset'},
        {save:'coffee-04',id:'coffee',title:'Kaffepaus',island:'Tallön'},
        {save:'chair-05',id:'chair',title:'Utsiktsstolen',island:'Robotbyn'}
    ]

    function card({id,title,island,source,observation,note}:typeof documents[number]) {
        const sheet = node('article','','collection-sheet')
        const caption = node('div')
        caption.append(node('span',island,'collection-label'),node('h2',title),node('p',observation))
        const details = node('details')
        details.append(node('summary','Anteckningar'),node('b',source),node('p',note))
        const buttons = node('div','','collection-actions')
        const read = action('Öppna',()=>open(id))
        read.setAttribute('aria-label','Öppna · '+title)
        const locate = action('Visa på sjökortet',()=>map(id),'secondary')
        locate.setAttribute('aria-label','Visa på sjökortet · '+island)
        buttons.append(read,locate)
        sheet.append(illustration(id),caption,details,buttons)
        return sheet
    }

    function findings(finalActions:HTMLElement[]) {
        const order = game.newestFirst(documents.map(d=>d.save))
        const items:HTMLElement[] = [node('p',`${order.length} av ${documents.length} fynd${order.length>1 ? ' · Senaste först' : ''}`,'collection-count')]
        if (game.islandMystery) items.push(node('p','AI-BOB: '+game.islandMystery,'collection-tip'))
        if (game.finale.available) {
            const summary = node('section','','collection-summary')
            summary.append(node('b','AI-BOB · Alla fem fynd'),
                node('p','Fyra fynd beskriver huset. Inventarielistan behövs när du väl är där.'))
            items.push(summary,...finalActions)
        } else if (game.found && game.sketchFound) items.push(node('p','AI-BOB: '+sketch.both,'collection-tip'))
        if (!order.length) items.push(node('p','Här samlas dokumenten du hittar på öarna.'))
        for (const save of order) items.push(card(documents.find(d=>d.save===save)!))
        for (let i=order.length;i<documents.length;i++) {
            items.push(node('article','Dokument · Ej hittat','collection-missing'))
        }
        return items
    }

    function secrets() {
        const order = game.newestFirst(souvenirs.map(s=>s.save))
        const cabinet = node('div','','collection-cabinet')
        for (const save of order) {
            const {id,title,island} = souvenirs.find(s=>s.save===save)!
            const item = action('',()=>open(id),'collection-slot')
            item.append(illustration(id),node('b',title),node('span',island))
            cabinet.append(item)
        }
        for (let i=order.length;i<souvenirs.length;i++) {
            const slot = node('div','','collection-slot')
            slot.append(illustration('unknown'),node('b','Ej hittad'))
            cabinet.append(slot)
        }
        return [node('p',`Souvenirskåp · ${order.length} av ${souvenirs.length}`,'collection-count'),cabinet]
    }
    return {findings,secrets}
}
