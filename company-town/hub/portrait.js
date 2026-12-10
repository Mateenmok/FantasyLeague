// Both layers were rendered with the studio's model, camera and original jacket patches.
function layers(look) {
  return [
    {file:'jacket',cols:4,rows:3,index:look.outfit},
    {file:'head',cols:6,rows:6,index:look.hat*6+look.face},
  ].map(layer=>({...layer,url:'portraits/'+layer.file+'-'+look.color+'.webp'}));
}
export function portrait(node,look,label) {
  node.replaceChildren();node.className='portrait';node.setAttribute('role','img');node.setAttribute('aria-label',label);
  for(const {url,cols,rows,index} of layers(look)){
    const el=document.createElement('i');
    el.style.backgroundImage='url('+url+')';el.style.backgroundSize=cols*100+'% '+rows*100+'%';
    el.style.backgroundPosition=(index%cols)/(cols-1)*100+'% '+Math.floor(index/cols)/(rows-1)*100+'%';
    node.append(el);
  }
}
export async function downloadPortrait(look,outfit) {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=192;
  const ctx=canvas.getContext('2d');
  for(const {url,cols,index} of layers(look)){
    const image=new Image();image.src=url;await image.decode();
    ctx.drawImage(image,index%cols*192,Math.floor(index/cols)*192,192,192,0,0,192,192);
  }
  const link=document.createElement('a');link.href=canvas.toDataURL('image/png');link.download='Prospera-'+outfit+'-portrait.png';link.click();
}
