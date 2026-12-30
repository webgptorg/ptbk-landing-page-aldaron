// The print on the invoice and every keystroke share the same figures.
export const items=[['Licence',48000],['Servis',36000]];
export const total=items.reduce((sum,[,amount])=>sum+amount,0);
export const amount=number=>new Intl.NumberFormat('cs-CZ').format(number);
export const formula=items.map(([,value])=>value).join('+')+'=';

// Run the addition in key order. Preserve the running subtotal between
// operands, just as a pocket calculator does.
export function keypadSteps(){
  let sum=0,entry='';
  return [...formula].map((key,i)=>{
    const add=key==='+'||key==='=';
    if(add){sum+=Number(entry);entry='';}
    else entry+=key;
    return {key,time:405+208*i,value:amount(entry?Number(entry):sum),pending:sum>0&&key!=='='};
  });
}
