const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

// A small Gaussian unsharp mask on luminance. Skip low-level JPEG noise,
// limit halos at sharp edges and leave the original image untouched.
async function sharpen(ctx,width,height,active){
  const pixels=ctx.getImageData(0,0,width,height), data=pixels.data;
  const light=new Uint8Array(width*height);
  for(let i=0,j=0;i<light.length;i++,j+=4){
    light[i]=(54*data[j]+183*data[j+1]+19*data[j+2]+128)>>8;
  }
  let start=performance.now();
  for(let y=1;y<height-1;y++){
    for(let i=y*width+1,end=i+width-2;i<end;i++){
      const a=i-width,b=i+width;
      const blur=(light[a-1]+2*light[a]+light[a+1]+
        2*light[i-1]+4*light[i]+2*light[i+1]+
        light[b-1]+2*light[b]+light[b+1])/16;
      const edge=light[i]-blur;
      if(Math.abs(edge)<2)continue;
      const gain=clamp(edge*1.15,-22,22),j=i*4;
      data[j]+=gain;
      data[j+1]+=gain;
      data[j+2]+=gain;
    }
    if((y&31)===0&&performance.now()-start>8){
      await new Promise(resolve=>setTimeout(resolve,0));
      if(!active())return null;
      start=performance.now();
    }
  }
  return pixels;
}

export function initReader({el,current,canvas,resetMovement}){
  const dialog=el('reader'), stage=el('readStage'), sheet=el('readCanvas');
  const open=el('readBack'), close=el('readClose'), sharp=el('readSharp');
  const less=el('readLess'), fit=el('readFit'), more=el('readMore');
  const label=el('readScale'), status=el('readStatus');
  const ctx=sheet.getContext('2d',{willReadFrequently:true});
  const pointers=new Map();
  let source=null, filtered=null, pending=null, enabled=true, canSharpen=true;
  let zoom=1, base=0, x=0, y=0, pinch=null, tap=null, previousTap=null;

  function message(text){
    status.textContent=text;
    status.hidden=!text;
  }
  function controls(){
    less.disabled=!source||zoom<=1;
    more.disabled=!source||zoom>=6;
    fit.disabled=!source;
    sharp.disabled=!source||!canSharpen;
    sharp.setAttribute('aria-pressed',String(enabled&&canSharpen));
    const scaleText=Number(zoom.toFixed(2))+'×';
    if(label.textContent!==scaleText)label.textContent=scaleText;
    stage.style.cursor=!source?'default':pointers.size?'grabbing':zoom>1?'grab':'zoom-in';
  }
  function position(){
    const w=sheet.width*base*zoom,h=sheet.height*base*zoom;
    const dx=Math.max(0,(w-stage.clientWidth)/2),dy=Math.max(0,(h-stage.clientHeight)/2);
    x=clamp(x,-dx,dx);
    y=clamp(y,-dy,dy);
    sheet.style.width=w+'px';
    sheet.style.height=h+'px';
    sheet.style.transform='translate(-50%,-50%) translate('+x+'px,'+y+'px)';
    controls();
  }
  function resize(){
    if(!source||!dialog.open||!stage.clientWidth||!stage.clientHeight)return;
    const scale=Math.min(stage.clientWidth/sheet.width,stage.clientHeight/sheet.height);
    if(base){x*=scale/base;y*=scale/base}
    base=scale;
    position();
  }
  const observer=new ResizeObserver(resize);

  // Anchor the point under the cursor or between the fingers. A moving
  // pinch midpoint pans the image even if the distance stays constant.
  function magnify(value,from,to=from,start={x,y,zoom}){
    if(!source)return;
    const next=clamp(value,1,6),ratio=next/start.zoom;
    const rect=stage.getBoundingClientRect();
    const mx=rect.left+rect.width/2,my=rect.top+rect.height/2;
    x=from?to.x-mx-(from.x-mx-start.x)*ratio:start.x*ratio;
    y=from?to.y-my-(from.y-my-start.y)*ratio:start.y*ratio;
    zoom=next;
    position();
  }
  fit.onclick=()=>magnify(1);
  less.onclick=()=>magnify(zoom/1.5);
  more.onclick=()=>magnify(zoom*1.5);
  stage.addEventListener('wheel',event=>{
    event.preventDefault();
    const unit=event.deltaMode===1?16:event.deltaMode===2?stage.clientHeight:1;
    magnify(zoom*Math.exp(-event.deltaY*unit*.0025),{x:event.clientX,y:event.clientY});
  },{passive:false});
  function gesture(){
    const [a,b]=pointers.values();
    if(!b)return a;
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  }
  stage.onpointerdown=event=>{
    if(!source||event.button!==0||pointers.size>=2)return;
    stage.setPointerCapture(event.pointerId);
    const point={x:event.clientX,y:event.clientY};
    pointers.set(event.pointerId,point);
    tap=pointers.size===1?point:null;
    if(!tap){
      previousTap=null;
      pinch={x,y,zoom,center:gesture()};
    }
    controls();
  };
  stage.onpointermove=event=>{
    if(!pointers.has(event.pointerId))return;
    const before=pointers.get(event.pointerId),point={x:event.clientX,y:event.clientY};
    pointers.set(event.pointerId,point);
    if(tap&&Math.hypot(tap.x-point.x,tap.y-point.y)>5)tap=null;
    if(pinch){
      const after=gesture();
      magnify(pinch.zoom*after.d/pinch.center.d,pinch.center,after,pinch);
    }else magnify(zoom,before,point);
  };
  stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=event=>{
    if(!pointers.delete(event.pointerId))return;
    if(tap&&event.type==='pointerup'){
      const now=performance.now();
      if(previousTap&&now-previousTap.time<350&&Math.hypot(tap.x-previousTap.x,tap.y-previousTap.y)<28){
        magnify(zoom>1?1:2.5,tap);
        previousTap=null;
      }else previousTap={...tap,time:now};
    }else previousTap=null;
    pinch=tap=null;
    controls();
  };
  dialog.addEventListener('keydown',event=>{
    if(event.metaKey||event.ctrlKey||event.altKey)return;
    const step=event.shiftKey?150:48;
    switch(event.key){
      case 'Escape':dialog.close();break;
      case '+':case '=':more.click();break;
      case '-':less.click();break;
      case '0':fit.click();break;
      case 'ArrowUp':y+=step;break;
      case 'ArrowDown':y-=step;break;
      case 'ArrowLeft':x+=step;break;
      case 'ArrowRight':x-=step;break;
      default:return;
    }
    event.preventDefault();
    event.stopPropagation();
    if(source&&dialog.open)position();
  });

  function paint(){
    if(enabled&&filtered)ctx.putImageData(filtered,0,0);
    else ctx.drawImage(source,0,0);
  }
  sharp.onclick=()=>{
    if(!source)return;
    enabled=!enabled;
    controls();
    paint();
  };
  open.onclick=async()=>{
    const entry=current();
    if(!entry?.item.back||dialog.open)return;
    const {id,title}=entry.item;
    const description=title+' · '+(id==='case118'?'Roadshow poster':'Back cover');
    el('readerTitle').textContent=description;
    sheet.setAttribute('aria-label',description);
    if(document.pointerLockElement===canvas)document.exitPointerLock();
    resetMovement();
    clear();
    message('Loading image…');
    dialog.showModal();
    close.focus({preventScroll:true});
    observer.observe(stage);
    const image=pending=new Image();
    const active=()=>dialog.open&&pending===image;
    image.src=new URL('./backs/'+id+'.jpg',import.meta.url).href;
    try{
      await image.decode();
      if(!active())return;
      source=image;
      message('');
    }catch{
      if(!active())return;
      source=entry.jackets?.find(jacket=>jacket.back)?.original.map?.image;
      message(source?'Showing the shelf image. The full-size image could not load.':'Image unavailable.');
    }
    if(!source||!ctx){source=null;message('Image unavailable.');return}
    try{
      sheet.width=source.naturalWidth||source.width;
      sheet.height=source.naturalHeight||source.height;
      paint();
      sheet.hidden=false;
      resize();
    }catch{
      clear();
      message('Image unavailable.');
      return;
    }
    try{
      const result=await sharpen(ctx,sheet.width,sheet.height,active);
      if(!active()||!result)return;
      filtered=result;
      if(enabled)paint();
    }catch{
      if(!active())return;
      canSharpen=false;
      controls();
      message('Showing the original image. Sharpening is unavailable.');
    }
  };
  function clear(){
    observer.disconnect();
    for(const id of pointers.keys())if(stage.hasPointerCapture(id))stage.releasePointerCapture(id);
    pointers.clear();
    pinch=tap=previousTap=source=filtered=pending=null;
    canSharpen=true;
    zoom=1;
    x=y=base=0;
    sheet.hidden=true;
    sheet.width=sheet.height=1;
    message('');
    controls();
  }
  close.onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{
    if(dialog.open)return;
    clear();
    resetMovement();
    if(!open.hidden)open.focus({preventScroll:true});
  });
}
