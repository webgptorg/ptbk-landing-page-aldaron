// Canvas cannot resolve var() in a font shorthand. Use the same resolved
// next/font family as the hero, including its generated fallback face.
let family = '';

export function setPrintFont(art) {
    const style = art && typeof getComputedStyle === 'function' ? getComputedStyle(art) : null;
    family = style?.getPropertyValue('--font-promptbook-body').trim() || style?.fontFamily || '';
}

export function printFont(size, italic = false, fallback = 'Barlow, sans-serif') {
    return `${italic ? 'italic ' : ''}600 ${size}px ${family ? family + ', ' : ''}${fallback}`;
}
