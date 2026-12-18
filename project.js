// Author order also controls the BibTeX entry. 1 = ECNU, 2 = Tencent Turing Lab, 3 = Southeast University, 4 = USTC.
const authors = [
  ['Jiayu Ying','1‡'], ['Xianghui Ze','2‡'], ['Shihang Zhang','1‡'],
  ['Jiajun Chen','2'], ['Yijiao Zhu','2'], ['Yujie Deng','3'], ['Shize Zhang','2'],
  ['Xin Jiang','2'], ['Hanwen Gu','2'], ['Jiayan Deng','2'],
  ['Sha Yang','4'], ['Congchi Yin','2'],
  ['Wen Gao','2*'], ['Xin Tan','1†']
];
const $ = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
for (const [name, role] of authors) {
  const label = document.createElement('span');
  label.textContent = name;
  if (role) {
    const mark = document.createElement('sup');
    mark.textContent = role;
    label.append(mark);
  }
  $('#authors').append(label);
}
const title = $('h1').textContent.trim().replace(/\s+/g,' ');
$('#bib').textContent = [
  '@misc{ying2026snrpo,',
  '  title={' + title.replace('FPS','{FPS}') + '},',
  '  author={' + authors.map(a=>a[0]).join(' and ') + '},',
  '  year={2026},',
  '  note={Manuscript}',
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
  let fullHD = false;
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
    const mseHls = window.Hls?.isSupported() && window.MediaSource?.isTypeSupported(hevc);
    fullHD = location.protocol !== 'file:' && (mseHls || (nativeHls && video.canPlayType(hevc)));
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

const settings = all('.choices button');
for (const button of settings) {
  button.onclick = () => {
    for (const option of settings) {
      const selected = option === button;
      option.setAttribute('aria-pressed', selected);
      document.getElementById(option.getAttribute('aria-controls')).hidden = !selected;
    }
  };
}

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

// Reveal each block once. Leave all content visible if observation is unavailable.
if ('IntersectionObserver' in window && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  const observer = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      target.classList.replace('await-entry', 'enter');
    }
  }, {rootMargin:'0px 0px -32px 0px'});
  const blocks = [
    '#demos article', '.legend', '.block > h2', '#abstract p', '.lead',
    '.block figure', '.steps li', '.choices', '#comparison', '.citebox'
  ];
  for (const item of all(blocks.join(','))) {
    observer.observe(item);
    item.classList.add('await-entry');
  }
}
