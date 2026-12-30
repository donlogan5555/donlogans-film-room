// Inspect the local Matroska track table only. Skip element payloads by
// their declared length, including large attachments and encoded frames.
const EBML=0x1a45dfa3,SEGMENT=0x18538067,TRACKS=0x1654ae6b;
const names={
  AAC:'AAC',AC3:'AC-3',EAC3:'E-AC-3',DTS:'DTS',TRUEHD:'TrueHD',
  OPUS:'Opus',VORBIS:'Vorbis',FLAC:'FLAC',ALAC:'ALAC',PCM:'PCM',
  'MPEG/L1':'MP1','MPEG/L2':'MP2','MPEG/L3':'MP3','MS/ACM':'MS/ACM'
};
function label(id){
  if(!/^A_[A-Z0-9][A-Z0-9_.+/-]*$/.test(id))return '';
  const key=id.slice(2);
  return names[key]||names[key.split('/')[0]]||key;
}

export async function readMkvAudio(file){
  try{
    if(!Number.isSafeInteger(file?.size)||file.size<8)return [];
    let base=0,page=new Uint8Array(),reads=0,elements=0;
    async function bytes(at,length){
      if(at<base||at+length>base+page.length){
        // Bound even pathological layouts to 32 reads of 64 KiB (2 MiB).
        if(++reads>32)throw Error('Metadata exceeds read limit');
        base=at;
        page=new Uint8Array(await file.slice(at,Math.min(file.size,at+65536)).arrayBuffer());
      }
      if(at+length>base+page.length)throw Error('Short read');
      return page.subarray(at-base,at-base+length);
    }
    async function* children(at,end){
      while(at<end){
        if(++elements>16384)throw Error('Too many metadata elements');
        const data=await bytes(at,Math.min(12,end-at));
        // EBML IDs retain the leading width bit. VINT sizes discard it,
        // and a size consisting entirely of ones denotes an open segment.
        const width=Math.clz32(data[0])-23;
        if(width>4||width>=data.length)throw Error('Invalid ID');
        let id=0;
        for(let i=0;i<width;i++)id=id*256+data[i];
        const count=Math.clz32(data[width])-23;
        if(count>8||width+count>data.length)throw Error('Invalid size');
        const mask=255>>count;
        let size=data[width]&mask,open=size===mask;
        for(let i=1;i<count;i++){
          const b=data[width+i];
          size=size*256+b;open=open&&b===255;
        }
        at+=width+count;
        if(open&&id===SEGMENT)size=end-at;
        else if(open||size>end-at)throw Error('Element outside parent');
        yield {id,at,size,end:at+size};
        at+=size;
      }
    }
    async function string(field){
      if(!field.size||field.size>128)return '';
      return String.fromCharCode(...await bytes(field.at,field.size)).replace(/\0+$/,'');
    }
    async function tracks(table){
      const result=[];
      for await(const entry of children(table.at,table.end)){
        if(entry.id!==0xae)continue;
        let audio=false,codec='';
        for await(const field of children(entry.at,entry.end)){
          if(field.id===0x83&&field.size<=8){
            let type=0;
            for(const b of await bytes(field.at,field.size))type=type*256+b;
            audio=type===2;
          }else if(field.id===0x86)codec=label(await string(field));
        }
        if(audio&&codec)result.push(codec);
      }
      return result;
    }
    let matroska=false;
    for await(const item of children(0,file.size)){
      if(!matroska){
        if(item.id!==EBML)return [];
        for await(const field of children(item.at,item.end)){
          if(field.id===0x4282)matroska=await string(field)==='matroska';
        }
        if(!matroska)return [];
      }else if(item.id===SEGMENT){
        for await(const part of children(item.at,item.end)){
          if(part.id===TRACKS)return await tracks(part);
        }
        return [];
      }
    }
  }catch{
    // Missing metadata must never prevent the native player from trying.
  }
  return [];
}
