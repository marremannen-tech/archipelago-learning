export function node<K extends keyof HTMLElementTagNameMap>(tag:K,text='',style='') {
    const el = document.createElement(tag)
    el.className = style
    el.textContent = text
    return el
}

export function action(text:string,run:()=>void,style='') {
    const button = node('button',text,style)
    button.onclick = run
    return button
}

export function paper(label:string,text:string) {
    const sheet = node('section','','paper')
    sheet.append(node('b',label),node('p',text))
    return sheet
}
