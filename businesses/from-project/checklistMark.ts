/** Matching stationery on screen and paper. Vary the pen stroke, never the printed box. */
export const BOX = {x:2, y:6, size:18, radius:3.6, stroke:'#91a3bb'};
export const INK = '#08765C';
const TICKS = [
    'M3.3 13.2 Q5 11.6 6.8 13.8 L10.1 18.1 C13.3 12.2 19.8 5.2 26 1.4 C21 7 15.8 13.1 11.8 21.3 Q10.6 23.2 9.1 21.5 Q6.2 16.3 3.3 13.2Z',
    'M3 14.3 Q4.7 12.5 6.1 14.1 L9.8 18.2 Q16.8 7.3 25.8 2.4 Q17 11.2 11.5 21.3 Q10.4 23.2 9 21.7Z',
    'M3 12.1 Q4 10.9 6.3 13.4 L10.7 18 Q17 7.6 25.2 1.1 Q16.1 12.7 12 21 Q10.8 23.3 9.1 21.2Z',
];
export function tickPath(index:number) {return TICKS[index%TICKS.length];}
