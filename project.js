// Author order also controls the draft BibTeX entry. 1 = ECNU, 2 = Tencent Turing Lab.
const authors = [
  ['Jiayu Ying','1‡'], ['Xianghui Ze','2‡'], ['Shihang Zhang','1'],
  ['Wen Gao','2*'], ['Xin Tan','1†']
];
const $ = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
for (const [name, role] of authors) {
  const label = document.createElement('span');
  const mark = document.createElement('sup');
  mark.textContent = role;
  label.append(name, mark);
  $('#authors').append(label);
}
const title = $('h1').textContent.trim().replace(/\s+/g,' ');
$('#bib').textContent = [
  '@unpublished{ying2026snrpo,',
  '  title  = {' + title.replace('FPS','{FPS}') + '},',
  '  author = {' + authors.map(a=>a[0]).join(' and ') + '},',
  '  year   = {2026},',
  '  note   = {Manuscript in preparation}',
  '}'
].join('\n');

let resetCopy;
$('#copyBtn').onclick = async () => {
  const label = $('#copyBtn span');
  try {
    await navigator.clipboard.writeText($('#bib').textContent);
    label.textContent = 'Copied';
  } catch {
    window.getSelection().selectAllChildren($('#bib'));
    label.textContent = 'Selected · Copy manually';
  }
  clearTimeout(resetCopy);
  resetCopy = setTimeout(()=>label.textContent='Copy',2500);
};

// Load each complete recording only when requested.
for (const video of all('video')) {
  const cover = video.nextElementSibling;
  const mp4 = video.src;
  const playlist = mp4.replace(/\.mp4$/, '/full.m3u8');
  const nativeHls = !!video.canPlayType('application/vnd.apple.mpegurl');
  const hevc = 'video/mp4; codecs="hvc1.1.6.L120.B0"';
  const mseHls = window.Hls?.isSupported() && window.MediaSource?.isTypeSupported(hevc);
  let fullHD = location.protocol !== 'file:' && (mseHls || (nativeHls && video.canPlayType(hevc)));
  let hls;
  video.controls = false;
  video.tabIndex = -1;
  function play() {
    video.play().catch(error => {
      if (error.name === 'NotSupportedError') recover();
    });
  }
  function recover() {
    if (fullHD) {
      const time = video.currentTime;
      fullHD = false;
      hls?.destroy();
      video.src = mp4;
      if (time > 0) video.currentTime = time;
      play();
    } else if (video.error && cover.isConnected) {
      const link = document.createElement('a');
      link.href = mp4;
      link.className = 'cover';
      link.textContent = 'Open MP4 directly ↗';
      cover.replaceWith(link);
    }
  }
  cover.onclick = () => {
    cover.hidden = true;
    video.controls = true;
    video.tabIndex = 0;
    video.focus({preventScroll:true});
    video.onerror = recover;
    if (fullHD && nativeHls && video.canPlayType(hevc)) {
      video.src = playlist;
    } else if (fullHD && mseHls) {
      hls = new Hls({maxBufferLength:20, maxMaxBufferLength:32, backBufferLength:30});
      hls.on(Hls.Events.ERROR, (_,data) => { if (fullHD && data.fatal) recover(); });
      hls.loadSource(playlist);
      hls.attachMedia(video);
    }
    play();
  };
  video.onplay = () => all('video').filter(v => v!==video).forEach(v=>v.pause());
}

const settings = [
  {
    name:'CrossFire · Easy',
    summary:'SNRPO reached 40 kills in 37.3% less time than the base policy.',
    rows:[['Pretrained + RTC',389,'2.03'],['Base + GRPO',358,'1.95'],['SNRPO',244,'2.65']]
  },
  {
    name:'CrossFire · Beginner',
    summary:'On Beginner Recommended, SNRPO cut the average match by a full minute.',
    rows:[['Pretrained + RTC',326,'5.33'],['Base + GRPO',319,'6.78'],['SNRPO',266,'7.84']]
  },
  {
    name:'Desert-1',
    summary:'On an unseen map, the best 40-kill run fell from 886 to 544 seconds.',
    rows:[['Pretrained + RTC',886,'1.54'],['SNRPO',544,'2.25']],
    note:'Four Easy 1 vs. 8 matches per policy. Time is the fastest run to 40 kills. The agent never saw Desert-1 during supervised fine-tuning or reinforcement learning.'
  },
  {
    name:'ViZDoom',
    summary:'Starting from Qwen3.5-4B, SNRPO more than doubled the kill/death ratio.',
    rows:[['Qwen3.5-4B',125.6,'2.94'],['Base + GRPO',109.5,'3.77'],['SNRPO',97.8,'5.97']],
    note:'Ten episodes per policy in a respawn-enabled scenario. All three policies reached 40 kills in every episode. Time is measured on the game clock.'
  }
];
function compare(setting) {
  const best = setting.name === 'Desert-1';
  all('.choices button').forEach((b,i)=>b.setAttribute('aria-pressed',settings[i]===setting));
  $('#comparison .lead').textContent = setting.summary;
  $('thead').innerHTML = '<tr><th scope="col">Policy</th><th scope="col">'+(best?'Best':'Mean')+' time ↓</th><th scope="col">K/D ↑</th></tr>';
  $('tbody').innerHTML = setting.rows.map(([policy,time,kd]) =>
    '<tr><th scope="row">'+policy+'</th><td>'+time+' s</td><td>'+kd+'</td></tr>').join('');
  $('.note').textContent = (setting.note || 'Ten 1 vs. 8 matches per policy on New Transport Ship. All three policies reached 40 kills in every match. Time is measured in real seconds.') + ' K/D is total kills divided by total deaths.';
}
for (const s of settings) {
  const b=document.createElement('button');
  b.textContent = s.name;
  b.onclick = ()=>compare(s);
  $('.choices').append(b);
}
compare(settings[0]);

function menu(open) {
  $('#links').classList.toggle('open',open);
  $('#toggle').setAttribute('aria-expanded',open);
}
$('#toggle').onclick=()=>menu(!$('#links').classList.contains('open'));
document.addEventListener('click',e=>{ if (!e.target.closest('#toggle')) menu(false); });
document.addEventListener('keydown',e=>{ if(e.key==='Escape')menu(false); });
const links=all('#links a');
function syncNav() {
  const bottom=scrollY+innerHeight>=document.documentElement.scrollHeight-2;
  const active=bottom?links.at(-1):links.filter(a=>$(a.hash).getBoundingClientRect().top<=120).at(-1)||links[0];
  for(const a of links) {
    if(a===active) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll',syncNav,{passive:true});
syncNav();

// Decorative ring segments echo the radial benchmark plots in Figure 1.
const canvas=$('canvas');
function draw() {
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w) return;
  const ratio=Math.min(devicePixelRatio,2);
  canvas.width=w*ratio; canvas.height=h*ratio;
  const ctx=canvas.getContext('2d');
  ctx.scale(ratio,ratio);
  const palette=['#db8171','#429c87','#6375aa','#83a9bc','#cadcd8','#bbcae9','#fbe5a9','#c8ad95'];
  const radius=Math.min(290,w*.19);
  for(const side of [0,1]){
    ctx.save();
    ctx.translate(side?w+radius*.29:-radius*.29,h*.54);
    ctx.rotate(side?Math.PI+.23:-.28);
    for(const r of [.38,.6,.82,1.04]){
      ctx.strokeStyle='#83a9bc66';
      ctx.beginPath();ctx.arc(0,0,r*radius,0,2*Math.PI);ctx.stroke();
    }
    const step=Math.PI/27;
    for(let j=-18;j<18;j++){
      const i=(j+24+side*5)%8;
      const outer=radius*(i===0?1:.52+((j+19)*17%29)/70);
      const a=j*step+.009,b=(j+1)*step-.009;
      ctx.beginPath();
      ctx.arc(0,0,radius*.38,a,b);
      ctx.arc(0,0,outer,b,a,true);
      ctx.closePath();
      ctx.fillStyle=palette[i];
      ctx.globalAlpha=i===0?.72:.49;
      ctx.fill();
    }
    ctx.restore();
  }
}
function theme(dark) {
  document.documentElement.classList.toggle('dark',dark);
  $('#theme use').setAttribute('href',dark?'#sun':'#moon');
  $('#theme').setAttribute('aria-label',dark?'Switch to light theme':'Switch to dark theme');
}
$('#theme').onclick=()=>{
  const dark=!document.documentElement.classList.contains('dark');
  theme(dark);
  try { localStorage.setItem('snrpoThemeV2',dark?'dark':'light'); } catch {}
};
let dark=false;
try { dark=localStorage.getItem('snrpoThemeV2')==='dark'; } catch {}
theme(dark);
draw();
window.addEventListener('resize',draw);
