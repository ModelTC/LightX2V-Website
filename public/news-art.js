/* Lightweight art direction for README entries. Local images and vector ink only. */
;(function (root) {
  'use strict'
  // Most specific tasks first. Numbers address the 36 pre-drawn print plates.
  const topics = [
    [/swiftvr|relayvsr|upscal|super[- ]?resolution|超分|高清放大/i, 'UPSCALE', [0,6,7]],
    [/restore|restoration|repair|deblur|修复|去噪|去模糊/i, 'RESTORE', [7,0,6]],
    [/comfyui|plug[- ]?in|workflow|接入节点|插件|工作流/i, 'PLUGIN', [35,32,27]],
    [/dubb|lightdubber|lip[- ]?sync|配音|口型|对口型/i, 'DUBBING', [15,12,13]],
    [/distill|蒸馏/i, 'DISTILL', [24,21,22]],
    [/t2av|ref2av|fl2av|audio.{0,14}video|video.{0,28}audio|[音声]画|音视频|视听|音频同步/i, 'SYNC', [11,15,12]],
    [/music|singing|song|音乐|翻唱|人声伴奏/i, 'MUSIC', [14,12,15]],
    [/talking|talker|realita|avatar|speech[- ]?driven|数字人|人物说话|人像驱动|声音驱动/i, 'SPEAK', [13,15,12]],
    [/audio|sound|voice|tts\b|speech|音频|语音|声音/i, 'AUDIO', [12,14,15]],
    [/macos|mac[- ]app|windows|desktop|本地应用|桌面|客户端/i, 'LOCAL', [27,28,34]],
    [/iphone|android|mobile|ios\b|移动端|手机/i, 'MOBILE', [28,27,34]],
    [/robot|action[- ]generat|\bros\b|机器人|具身/i, 'ROBOT', [29,30,19]],
    [/worldmirror|world model|3d\b|reconstruction|空间重建|三维|世界模型/i, 'WORLD', [30,29,23]],
    [/edenlive|interactive|joystick|game[- ]play|交互|摇杆|游戏/i, 'CONTROL', [16,10,17]],
    [/parallel|multi[- ]?(gpu|card)|多卡|并行|distribut|分布式/i, 'PARALLEL', [25,20,18]],
    [/offload|low[- ]?vram|memory|显存|内存|卸载/i, 'MEMORY', [26,18,23]],
    [/quantiz|weigh[t]s?[- ]only|nvfp|mxfp|[bf]?fp[48]|int[48]|量化/i, 'QUANT', [23,19,26]],
    [/fine[- ]?tun|train(?:ing)?\b|微调|训练|lora\b/i, 'TRAIN', [19,29,24]],
    [/turbo|speed|accelerat|faster|lightning|latency|极速|加速|提速|延迟|吞吐/i, 'TURBO', [22,21,18]],
    [/gpu|cuda|rocm|nvidia|显卡|英伟达/i, 'POWER', [18,25,19]],
    [/\b(ppu|npu|tpu)\b|accelerator|iluvatar|hardware|芯片|硬件|适配/i, 'CHIP', [19,18,20]],
    [/server|deploy|docker|serving|container|服务化|部署|容器/i, 'DEPLOY', [20,27,34]],
    [/vae\b|compress|codec|encod|decod|编解码|压缩|解码/i, 'CODEC', [23,26,19]],
    [/edit|i2i|inpaint|mask|多图参考|编辑|图生图|重绘|抠图/i, 'EDIT', [3,1,4,5]],
    [/keyframe|first.{1,10}last|interpolat|首尾帧|插帧|续帧/i, 'FRAMES', [10,17,9]],
    [/i2v|t2v|video|motion|wan[\d.]+|视频|动效|运镜/i, 'VIDEO', [9,17,10,11]],
    [/text[- ]to[- ]image|t2i|文生图|文字生成图/i, 'PROMPT', [8,4,2,5]],
    [/image|photo|picture|图像|图片|绘图|生图|摄影/i, 'IMAGE', [2,5,4,8]],
    [/paper|arxiv|research|technical report|论文|技术报告|研究/i, 'PAPER', [32,31,30]],
    [/documentation|tutorial|guide|quick start|文档|教程|指南/i, 'GUIDE', [31,32,27]],
    [/benchmark|fps\b|评测|性能测试|基准/i, 'SPEED', [21,22,19]],
    [/model|weights|checkpoint|模型|权重/i, 'MODEL', [34,35,29]],
    [/release|version|发布|版本|开源/i, 'RELEASE', [33,34,31]]
  ]
  const generic = [/./, 'UPDATE', [33,31,34,32,35,27]]
  function hash(str) {
    let x=2166136261
    for (let i=0;i<str.length;i++) x=Math.imul(x^str.charCodeAt(i),16777619)
    return x>>>0
  }
  function plain(body) {
    return String(body || '').slice(0,5000)
      .replace(/<[^>]*>/g,' ').replace(/!?\[([^\]\n]+)\]\([^)\n]*\)/g,' $1 ')
      .replace(/https?:\/\/\S+/g,' ').replace(/[\x60*_]/g,' ').replace(/\s+/g,' ').trim()
  }
  function modelName(body) {
    const name=body.match(/\b(?:MiniMax[- ]?H3(?:[- ]Image)?|Qwen[- ]?Image(?:[- ]?[\d.]+)?|MOSS[- ]?Image|SenseNova[- ]?Realita|(?:Wan|Hunyuan|Flux|LTX)[- ]?[\d.]*(?:Video)?|EdenLive|TaoMate[- ]?H3|SwiftVR|RelayVSR|ComfyUI|WorldMirror|LightDubber|LightVAE|LightLingBot|LightX2V[- ]?ROS|CUDA|MacOS|Windows|T-head|Iluvatar|PyTorch|NVIDIA|AMD)\b/i)
    if (name) return name[0].toUpperCase().replace(/[. -]+$/,'').replace('SENSENOVA-REALITA','REALITA')
    const token = body.match(/\b(?!(?:lightx2v|day[- ]?0|fp[48]|bf16|int[48])\b)[a-z][a-z0-9]{1,13}(?:[-.][a-z0-9]{1,7})*\b/gi)
    return (token?.find(v=>/\d|[a-z][A-Z]/.test(v)) || '').toUpperCase()
  }
  function plan(row,used=new Set()) {
    const text=plain(row.artText || row.body)
    const [,title,candidates]=topics.find(([re])=>re.test(text)) || generic
    const model=modelName(text).slice(0,17).replace(/[. -]+$/,'')
    const steps=text.match(/(\d{1,3})[- ]?(?:steps?\b|步)/i)
    const version=text.match(/\bv\d+(?:\.\d+){1,3}\b/i)
    const tag=steps ? steps[1]+'-STEP' : model || version?.[0].toUpperCase() || 'LIGHTX2V'
    const seed=hash([row.date,title,tag,text].join('|'))
    const accents=[
      [/portrait|人像|肖像|面部/i,1], [/sketch|line art|线稿|素描|草图/i,4],
      [/\bcat\b|猫咪/i,5], [/zoom|微距|变焦/i,6], [/flight|鸟类|飞行/i,17],
      [/\b(?:fps|latency)\b|延迟|耗时/i,21], [/infographic|说明书|图解/i,32]
    ]
    const hint=accents.find(([re,tile])=>candidates.includes(tile)&&re.test(text))?.[1]
    const variant=/^(?:VIDEO|IMAGE|PROMPT|TURBO|RELEASE|UPDATE)$/.test(title)
    const first=hint??(variant?candidates[seed%Math.min(candidates.length,3)]:candidates[0])
    const free=candidates.filter(v=>!used.has(v))
    const tile=used.has(first)&&free.length?free[seed%free.length]:first
    used.add(tile)
    return {title,tag,seed,tile,asset:'assets/covers/prints/print-'+tile+'.webp'}
  }
  // Outlines keep the poster heading consistent on phones without a condensed display font.
  const ink={
    A:'M0 100 15 0H47L62 100H39L37 83H24L22 100ZM26 64H35L31 23Z',
    B:'M1 0H34Q58 0 58 23V31Q58 45 47 48Q60 52 60 67V77Q60 100 35 100H1ZM24 18V39H28Q35 39 35 31V26Q35 18 28 18ZM24 57V82H29Q36 82 36 74V65Q36 57 29 57Z',
    C:'M59 41H35V27Q35 18 30 18Q24 18 24 27V73Q24 82 30 82Q35 82 35 73V58H59V72Q59 101 30 101Q0 101 0 72V28Q0 -1 30 -1Q59 -1 59 28Z',
    D:'M1 0H31Q60 0 60 28V72Q60 100 31 100H1ZM25 19V81H28Q36 81 36 72V28Q36 19 28 19Z',
    E:'M1 0H56V20H25V39H51V58H25V80H56V100H1Z',
    F:'M1 0H56V20H25V41H50V61H25V100H1Z',
    G:'M60 38H36V27Q36 18 30 18Q24 18 24 27V73Q24 82 30 82Q37 82 37 73V63H30V46H60V100H45L42 93Q36 101 24 101Q0 101 0 73V28Q0 -1 30 -1Q60 -1 60 28Z',
    H:'M1 0H25V38H36V0H60V100H36V59H25V100H1Z',
    I:'M1 0H27V100H1Z',
    J:'M28 0H52V73Q52 100 25 100H0V79H19Q28 79 28 70Z',
    K:'M1 0H24V38L37 0H62L43 46L63 100H37L24 59V100H1Z',
    L:'M1 0H25V79H54V100H1Z',
    M:'M1 0H31L39 46L47 0H77V100H56V48L47 100H31L22 48V100H1Z',
    N:'M1 0H24L40 50V0H61V100H39L22 49V100H1Z',
    O:'M0 28Q0 -1 30 -1Q60 -1 60 28V72Q60 101 30 101Q0 101 0 72ZM24 27V73Q24 82 30 82Q36 82 36 73V27Q36 18 30 18Q24 18 24 27Z',
    P:'M1 0H31Q59 0 59 26V40Q59 66 31 66H25V100H1ZM25 19V47H29Q36 47 36 38V28Q36 19 29 19Z',
    Q:'M0 28Q0 -1 30 -1Q60 -1 60 28V72Q60 81 56 87L63 94L51 106L43 99Q37 101 30 101Q0 101 0 72ZM24 27V73Q24 82 30 82Q36 82 36 73V27Q36 18 30 18Q24 18 24 27Z',
    R:'M1 0H34Q59 0 59 25V35Q59 51 47 56Q58 60 58 76V86L60 100H36L35 88V74Q35 65 28 65H25V100H1ZM25 19V46H29Q36 46 36 36V28Q36 19 29 19Z',
    S:'M58 32H35V26Q35 17 29 17Q23 17 23 24Q23 32 36 41Q59 55 59 73Q59 101 29 101Q0 101 0 75V67H23V75Q23 83 29 83Q36 83 36 76Q36 68 23 59Q0 44 0 27Q0 -1 29 -1Q58 -1 58 25Z',
    T:'M0 0H60V21H42V100H18V21H0Z',
    U:'M1 0H25V74Q25 82 31 82Q37 82 37 74V0H61V73Q61 101 31 101Q1 101 1 73Z',
    V:'M0 0H24L31 66L38 0H62L48 100H14Z',
    W:'M0 0H22L26 60L34 0H52L60 60L64 0H86L74 100H49L43 55L37 100H12Z',
    X:'M0 0H25L32 29L40 0H64L46 49L65 100H40L32 68L24 100H0L18 49Z',
    Y:'M0 0H25L32 35L39 0H64L44 63V100H20V63Z',
    Z:'M0 0H57V19L25 80H57V100H0V80L31 20H0Z'
  }
  const widths={A:62,E:56,F:56,I:28,J:52,K:63,L:54,M:78,N:62,Q:63,V:62,W:86,X:65,Y:64,Z:57}
  const paper='#f8eedf'
  function layer(doc,art) {
    const svg=(tag,attrs,parent)=>{
      const el=doc.createElementNS('http://www.w3.org/2000/svg',tag)
      for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v)
      if(parent)parent.append(el)
      return el
    }
    const canvas=svg('svg',{viewBox:'0 0 416 416',width:416,height:416,'aria-hidden':'true',focusable:'false'})
    let seed=art.seed
    const random=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
    const torn=(x,y,w,h)=>{
      let d='M'+x+' '+y
      for(let a=6;a<w;a+=6)d+='L'+(x+a)+' '+(y+Math.floor(random()*5-2))
      d+='L'+(x+w)+' '+y+'l-3 7 2 5 -3 5 2 3 -1 6 2 3 -1 7'
      for(let a=w-5;a>0;a-=6)d+='L'+(x+a)+' '+(y+h+Math.floor(random()*5-2))
      return d+'L'+x+' '+(y+h)+'l3 -7 -2 -3 2 -7 -3 -5 2 -7Z'
    }
    const shear=[-.165,-.116,-.055,-.142][art.seed%4]
    const letterWidth=letter=>widths[letter]||60
    const width=Array.from(art.title).reduce((v,c)=>v+letterWidth(c)+4,-4)
    const scale=(379+shear*102)/width
    const text=svg('g',{fill:'#0e0d0c','fill-rule':'evenodd',transform:'rotate(-.85 208 54) matrix('+scale+' 0 '+shear+' 1.01 '+(18-shear*102)+' 12)'},canvas)
    let cursor=0
    for(const letter of art.title){
      svg('path',{transform:'translate('+cursor+' 0)',d:ink[letter]},text)
      cursor+=letterWidth(letter)+4
    }
    const labelWidth=Math.min(202,Math.max(94,art.tag.length*12+22))
    const left=[1,3,5,9,12,13,15,20,23,28,32].includes(art.tile)
    const x=left?18:398-labelWidth
    const label=svg('g',{transform:'translate('+x+' 350) rotate('+(left?-4:4)+' '+labelWidth/2+' 19)'},canvas)
    svg('path',{d:torn(0,0,labelWidth,38),fill:'#ffe905'},label)
    const caption=svg('text',{x:labelWidth/2,y:27,'text-anchor':'middle','font-family':'Arial Black,Helvetica Neue,Arial,sans-serif','font-weight':'900','font-size':21,'letter-spacing':'-.5',textLength:labelWidth-22,lengthAdjust:'spacingAndGlyphs',fill:'#111'},label)
    caption.textContent=art.tag
    const grain='paper-'+art.seed+'-'+art.tile
    const filter=svg('filter',{id:grain,x:0,y:0,width:'100%',height:'100%'},svg('defs',{},canvas))
    svg('feTurbulence',{type:'fractalNoise',baseFrequency:'.66',numOctaves:3,stitchTiles:'stitch',seed:art.seed%100},filter)
    svg('feColorMatrix',{type:'saturate',values:0},filter)
    svg('rect',{width:416,height:121,filter:'url(#'+grain+')',opacity:'.13'},canvas)
    svg('path',{d:'M6 16V6H16 M400 6H410V16 M6 400V410H16 M400 410H410V400 M202 5H214 M208 0V10',stroke:'#151513','stroke-width':1.6,opacity:'.82',fill:'none'},canvas)
    return canvas
  }
  function make(doc,row,used,resolve) {
    const art=plan(row,used)
    const card=doc.createElement('span')
    card.className='news-print'
    card.setAttribute('aria-hidden','true')
    card.style.backgroundColor=paper
    const thumbnail=doc.createElement('img')
    thumbnail.alt=''
    thumbnail.dataset.generated=art.title
    thumbnail.width=416
    thumbnail.height=312
    thumbnail.loading='lazy'
    thumbnail.decoding='async'
    thumbnail.src=resolve?resolve(art.asset):art.asset
    card.append(thumbnail,layer(doc,art))
    return card
  }
  const api={plan,make,layer,plain,paper}
  if(typeof module!=='undefined' && module.exports)module.exports=api
  else root.LightNewsArt=api
})(typeof window==='undefined'?globalThis:window)
