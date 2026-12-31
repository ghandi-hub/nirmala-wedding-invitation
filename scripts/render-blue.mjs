import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { once } from 'node:events';

const dir = 'static/themes/art-sunda-blue/';
const browser = await chromium.launch({channel:'chrome'});
const page = await browser.newPage();
await page.evaluate(async url=>{
 const bg=new Image(); bg.src=url; await bg.decode();
 const canvas=document.createElement('canvas'); canvas.width=720; canvas.height=1280;
 const c=canvas.getContext('2d');
 let seed=234;
 const rand=()=> (seed=seed*16807%2147483647)/2147483647;
 const lights=Array.from({length:110},()=>[rand()*720,rand()*1280,rand()*6.28,rand()]);
 const water=Array.from({length:200},()=>[rand()*720,980+rand()*250,rand()*6.28]);
 window.frame=(i)=>{
 const t=i/30, pi=Math.PI;
 c.drawImage(bg,0,0,720,1280);
 c.globalCompositeOperation='lighter';
 function glow(x,y,r,a){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,'#fff0bc');g.addColorStop(.12,'#ffc25c99');g.addColorStop(1,'#eb880000');
 c.fillStyle=g;c.globalAlpha=a;c.fillRect(x-r,y-r,2*r,2*r);
 }
 glow(360,154,170,.13+.07*Math.sin(t*2));
 for(const [x,y,p] of water){
 const d=Math.min(Math.abs(x-350),Math.abs(x-585),Math.abs(x-476));
 c.globalAlpha=.48*Math.exp(-d/23)*(.5+.5*Math.sin(p+t*4));
 c.fillStyle='#ffd992';c.fillRect(x+6*Math.cos(p+3*t),y,5+12*Math.sin(p+t),1.6);
 }
 for(const [x,y,p,z] of lights){
 const depth=1.6-z-.049*t, u=360+(x-360+32*Math.sin(t+p))/depth,v=640+(y-640-30*t+16*Math.cos(2*t+p))/depth;
 glow(u,v,11/depth,.46+.43*Math.sin(t*2+p));
 }
 const k=Math.min(1,Math.max(0,(t-.35)/2.6));
 c.lineWidth=1.7;c.strokeStyle='#ffd999';
 for(const side of [-1,1])for(let j=0;j<4;j++){
 c.beginPath();
 for(let n=0;n<=180*k;n++){
 const a=n/180, x=360+side*(Math.sin(a*pi)*(30+j*24)+j*15*a), y=680-165*a+43*j*a+35*Math.sin(2*pi*a);
 c.lineTo(x,y);
 if(n===Math.floor(180*k))glow(x,y,23,.76);
 }
 c.globalAlpha=.83;c.stroke();
 }
 c.globalCompositeOperation='source-over';c.globalAlpha=1;
 return canvas.toDataURL('image/jpeg',.94).split(',')[1];
 };
},'data:image/webp;base64,'+readFileSync(dir+'cover.webp').toString('base64'));
const ff=spawn(process.argv[2]||'ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',dir+'opening.mp4'],{stdio:['pipe','inherit','inherit']});
const done=once(ff,'close');
for(let i=0;i<144;i++){
 const bytes=Buffer.from(await page.evaluate(n=>window.frame(n),i),'base64');
 if(!ff.stdin.write(bytes))await once(ff.stdin,'drain');
}
ff.stdin.end(); await browser.close(); process.exitCode=(await done)[0];
