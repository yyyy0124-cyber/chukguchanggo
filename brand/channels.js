(async()=>{
  'use strict'
  const $=id=>document.getElementById(id)
  const state=$('state')
  const image=async src=>{
    const im=new Image()
    im.src=src
    await im.decode()
    return im
  }
  const canvas=(w,h)=>{
    const node=document.createElement('canvas')
    node.width=w
    node.height=h
    return node
  }
  try {
    const [logo,ball]=await Promise.all([image('/logo_header.png'),image('/matchday-ball.svg'),document.fonts.ready])
    // Remove the old purple matte from the whole lockup, including the counter of 창.
    const mark=$('wordmark')
    mark.width=logo.naturalWidth
    mark.height=logo.naturalHeight
    const g=mark.getContext('2d')
    g.drawImage(logo,0,0)
    const lockup=g.getImageData(0,0,mark.width,mark.height)
    const px=lockup.data
    for(let i=0;i<px.length;i+=4){
      const red=px[i],green=px[i+1],blue=px[i+2]
      if(red>=236 && green>=148 && blue<80)continue
      const a=Math.max(0,Math.min(1,1.3*red/255-.24))
      px[i+3]*=a
      // Decontaminate the antialiased edge along the gold and white strokes.
      if(a>0 && a<1 && blue>green){
        const matte=[35,10,84]
        for(let n=0;n<3;n++)px[i+n]=(px[i+n]-(1-a)*matte[n])/a
      }
    }
    g.putImageData(lockup,0,0)
    const lime='#ccff54'
    function paint(id) {
      const node=$(id),c=node.getContext('2d'),w=node.width,h=node.height
      const tv=id==='youtube', icon=id==='avatar'
      c.imageSmoothingQuality='high'
      const bg=c.createLinearGradient(0,h*.65,w,0)
      bg.addColorStop(0,'#081b19')
      bg.addColorStop(.47,'#08392f')
      bg.addColorStop(1,'#006b52')
      c.fillStyle=bg
      c.fillRect(0,0,w,h)
      c.translate(w/2,h/2)
      if(icon){
        c.strokeStyle=lime;c.lineWidth=14
        c.beginPath();c.arc(0,0,367,0,2*Math.PI);c.stroke()
        const mw=mark.width*.30,mh=mark.height,k=504/Math.max(mw,mh)
        c.drawImage(mark,0,0,mw,mh,-mw*k/2,-mh*k/2,k*mw,k*mh)
        return
      }
      // Centre all channel information inside the phone crop.
      if(!tv)c.scale(.645,.645)
      c.save()
      c.rotate(-.79)
      for(let y=-2200;y<2200;y+=126){
        c.fillStyle='rgba(132,251,183,.028)'
        c.fillRect(-2000,y,4000,58)
      }
      for(let y of [-688,-666,-660,-630,-605,-485,310,465,527,735,810]){
        c.fillStyle='rgba(190,255,170,.13)'
        c.fillRect(-2000,y,4000,2)
      }
      c.restore()
      const panel=canvas(1210,956)
      const p=panel.getContext('2d')
      p.drawImage(ball,0,0,panel.width,panel.height)
      p.globalCompositeOperation='destination-in'
      for(const fade of [p.createLinearGradient(0,0,1210,0),p.createLinearGradient(0,0,0,956)]){
        fade.addColorStop(0,'transparent');fade.addColorStop(.16,'black');fade.addColorStop(.84,'black');fade.addColorStop(1,'transparent')
        p.fillStyle=fade;p.fillRect(0,0,1210,956)
      }
      c.drawImage(panel,182,-268,658,520)
      c.fillStyle=lime
      for(let i=0;i<3;i++){
        c.save();c.translate(-640+i*16,-155);c.transform(1,0,-.4,1,0,0)
        c.fillRect(0,0,9,20);c.restore()
      }
      c.font='bold 22px Arial,sans-serif'
      c.letterSpacing='3px'
      c.fillText('CHUKGUCHANGGO.COM',-580,-137)
      const width=698,height=width*mark.height/mark.width
      c.drawImage(mark,-648,-12-height/2,width,height)
      c.letterSpacing='-1px'
      c.font='bold 37px system-ui,"Malgun Gothic",sans-serif'
      c.fillStyle='#f4fff5'
      c.fillText('해외파 일정  ·  선수 기록  ·  경기 해설',-640,159,780)
    }
    for(const id of ['youtube','naver-blog','avatar'])paint(id)
    $('safe').getContext('2d').drawImage($('youtube'),508,509,1544,422,0,0,1544,422)
    for(const b of document.querySelectorAll('button[data-for]')){
      const id=b.dataset.for
      b.onclick=()=>$(id).toBlob(blob=>{
        if(!blob || blob.size>6000000){state.textContent='저장할 이미지 용량을 확인해 주세요.';return}
        const a=document.createElement('a')
        a.href=URL.createObjectURL(blob)
        a.download='chukguchanggo-'+id+'.png'
        a.click()
        setTimeout(()=>URL.revokeObjectURL(a.href),30000)
      },'image/png')
      b.disabled=false
    }
    state.textContent='유튜브는 모바일에서 보이는 중앙 영역을 먼저 보여줍니다. 저장하면 전체 배너가 내려받아집니다.'
  } catch {
    state.textContent='이미지를 불러오지 못했어요. 페이지를 새로고침해 주세요.'
  }
})()
