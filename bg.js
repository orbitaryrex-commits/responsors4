// Animated orange contour-line background (colours and canvas taken from the Responsors orange theme)
(()=>{const c=document.getElementById('bg'),x=c.getContext('2d'),P={lines:32,lw:1.2,el:1.35,tilt:32,speed:.35,glow:.8,dof:.4,fog:.35,scale:1.2,detail:.55},color='#ff8a3d',bg='#150b06';
 let W,H,D=Math.min(devicePixelRatio||1,2),mx=-9e4,my=-9e4,pu=[];const rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const rs=()=>{W=c.width=innerWidth*D;H=c.height=innerHeight*D};rs();addEventListener('resize',rs);
 addEventListener('pointermove',e=>{mx=e.clientX*D;my=e.clientY*D});addEventListener('pointerdown',e=>pu.push({x:e.clientX*D,y:e.clientY*D,t:performance.now()}));
 const nz=(a,b)=>Math.sin(a*1.3+Math.sin(b*.9))*.5+Math.sin(a*.7-b*1.1+1.7)*.35+Math.sin(a*2.9+b*.6)*.3*P.detail;
 function draw(now){const t=now/1000*P.speed*2;x.fillStyle=bg;x.fillRect(0,0,W,H);pu=pu.filter(p=>now-p.t<1600);
  const N=Math.round(70+P.detail*170),top=H*(.16+(.5-P.tilt/100)*.3);
  for(let i=0;i<P.lines;i++){const d=i/(P.lines-1),yb=top+(H*.98-top)*Math.pow(d,1.45),s=.35+.65*d,path=new Path2D();
   for(let k=0;k<=N;k++){const u=k/N,xx=u*W,wx=(u-.5)*7/P.scale;let y=yb-nz(wx*1.15,i*.42-t)*H*.1*P.el*s*(.3+.7*Math.sin(Math.PI*u));
    const dx=xx-mx,dy=yb-my;y-=70*D*Math.exp(-(dx*dx+dy*dy)/(2*(150*D)**2))*s;
    for(const p of pu){const r=(now-p.t)*.45*D,dist=Math.hypot(xx-p.x,yb-p.y);y-=26*D*Math.exp(-(((dist-r)/(45*D))**2))*(1-(now-p.t)/1600)}
    k?path.lineTo(xx,y):path.moveTo(xx,y)}
   const area=new Path2D(path);area.lineTo(W,H);area.lineTo(0,H);area.closePath();x.shadowBlur=0;x.fillStyle=bg;x.fill(area);
   x.globalAlpha=Math.max(.05,(.12+.88*Math.pow(d,1+P.fog))*(1-P.dof*(1-d)*.5));x.strokeStyle=color;x.lineWidth=P.lw*D*(.5+d*.9);x.shadowColor=color;x.shadowBlur=P.glow*16*D*d;x.stroke(path)}
  x.globalAlpha=1;x.shadowBlur=0;if(!rm)requestAnimationFrame(draw)}
 requestAnimationFrame(draw)})();
