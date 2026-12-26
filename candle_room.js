/* 雾糖奇遇。陪伴角色名：眠眠；小猫名：糯米。插画文件名也是足迹中的稳定编号。 */
(() => {
  'use strict';
  // 前三支以本主题为主要寓意，后五支是可以搭配的款式。
  const themes = {
    陪伴: {
      candles: ['kitten','honey','cherry','heart','cloud','night','berry','planet'],
      light: '#ffc7a6',
      hello: [
        '你来啦！我刚跟小猫打赌，猜你会坐哪边。',
        '往我这边挪一点，咱俩刚好盖一条毯子。',
        '今天换你挑座位，我负责把茶端来。'
      ],
      lines: [
        '你今天有没有，遇见特别好看的云？',
        '我有件小事想告诉你。窗台的花开了！',
        '刚才我打了个哈欠，小猫也跟着打了一个。',
        '你说半句话也行呀，另外半句我等你。',
        '要是今晚拍张合照，小猫肯定又闭眼。',
        '奶油沾到鼻尖啦。啊，我说的是我自己！',
        '两个人一起发呆，时间好像会变松软。',
        '我把耳朵借给你，一只听你，一只听雨。',
        '今天能见到你，我还挺开心的。',
        '这首歌我只记得开头，你来接下一句吗？',
        '嘘，听见了吗？它做梦都在呼噜。',
        '要是哪天一起野餐，我想带一篮小面包。',
        '我喜欢你坐在这里，连翻书声都好听。',
        '刚刚那颗星闪了两下，像在跟咱们眨眼。',
        '我也想歇一歇。幸好有你陪我。',
        '我把这一页折个角，下次接着念给你听。',
        '糯米今天又把我的发带当成玩具啦。',
        '我刚给糯米梳好毛，它转眼又睡乱了。',
        '糯米总喜欢趴在你坐过的位置，大概那里还留着一点暖意。'
      ],
      bye: [
        '谢谢你陪我呀。下次见，记得讲讲今天的云。',
        '我和小猫都挥手啦。下回还坐老地方吧！',
        '和你在一起真好。下次换我讲故事。'
      ]
    },
    守护: {
      candles: ['boat','planet','star','kitten','moon','crystal','night','shell'],
      light: '#b3caff',
      hello: [
        '门我来掩，灯我来看。你往暖和的地方坐。',
        '今晚我当小小守夜人，猫咪是我的副手。',
        '来这边吧。风吹来的那一面，留给我。'
      ],
      lines: [
        '我把窗扣扣好了，只放月光进来。',
        '毯子角压在这里，脚尖也能暖暖的。',
        '门外有动静？是花枝，我去瞧过啦。',
        '我守着这一小圈光，你尽管打个盹。',
        '要是梦里起了雾，我就在岸边举着灯。',
        '你靠着我吧。我今天的袖子特别软。',
        '那些催人的钟声，先让我替你收进抽屉。',
        '我给你的影子也留了座，谁都不用站在外面。',
        '冷的话就拉拉我的衣角，热茶在我手边。',
        '小猫把爪子搭在门边，值夜可认真啦。',
        '我把书合轻一点，免得惊动你的好梦。',
        '外面的风有点调皮，我替你按住帽檐。',
        '要是你回头找我，我就在灯下。',
        '我在星图上描了条线，一直描到家门口。',
        '帘子拉到这里好吗？刚好挡住刺眼的光。',
        '这一晚的安静，我也想替你好好守着。',
        '睡前我会检查两遍窗户，糯米总在旁边监督。',
        '我给糯米留了一盏小夜灯，它胆子其实不大。'
      ],
      bye: [
        '我送你到门口。愿你一路都有灯可循。',
        '围巾给你系好啦。愿你回去的路暖暖的。',
        '小小守夜人交班啦。愿今夜好梦轻轻落下。'
      ]
    },
    勇气: {
      candles: ['sun','crystal','plane','star','balloon','boat','rainbow','wing'],
      light: '#ffb765',
      hello: [
        '听说你想试件新鲜事？我来替你撑腰。',
        '我把朝阳剪成小旗，今天专门给你加油。',
        '来，借你我的手。想出发时，咱们数到三。'
      ],
      lines: [
        '第一次上台那天，我把蝴蝶结都系反了。',
        '手心有点汗也没关系，我牵得住。',
        '愿你想说的那句话，刚好遇见愿意听的人。',
        '哪怕声音很小，我也会坐在第一排听。',
        '想再试一次吗？我的掌声还多着呢。',
        '愿你有说好的兴致，也有说不的底气。',
        '刚才那一步，我看见啦。真想跟你击个掌！',
        '纸飞机起飞之前，也会在指尖抖两下。',
        '愿你带着一点紧张，也能推开喜欢的那扇门。',
        '要是风太大，我们就并肩走一段。',
        '今天暂时停在这里，也能攒点力气。',
        '我做了一枚太阳胸针，想别在你的衣领上。',
        '愿你心里的小火苗，经得起几阵凉风。',
        '你想走的那条小路，我很想听你讲讲。',
        '我在口袋里藏了声欢呼，等你一招手。',
        '愿你朝喜欢的方向，走得越来越有底气。',
        '其实我第一次点亮蜡烛时，也悄悄紧张了好久。',
        '糯米每次跳上窗台前，都要先认真观察一遍。'
      ],
      bye: [
        '临走前击个掌吧！愿你有勇气，也有好帮手。',
        '小旗子送给你。下次我还坐第一排。',
        '愿你迈出下一步时，脚下稳稳的，心里亮亮的。'
      ]
    },
    安宁: {
      candles: ['night','lotus','shell','moon','cloud','feather','kitten','boat'],
      light: '#bebdf5',
      hello: [
        '嘘，窗外刚下过雨。一起听一会儿吧。',
        '我把灯捻小了一点。这里可以很安静。',
        '枕头晒过太阳了。想靠一靠吗？'
      ],
      lines: [
        '茶杯上方的小白雾，慢慢散开了。',
        '雨滴从一片叶子，滚到下一片叶子。',
        '我也把声音放轻些，和你一起听风。',
        '此刻，连月亮都只露出半张脸。',
        '一呼，一吸。小猫的肚皮一起一伏。',
        '今夜的钟摆，像一只慢悠悠的小船。',
        '荷花合上了花瓣，留了一滴水在里面。',
        '手心贴着杯子，暖意一点点漫上来。',
        '风停了一小会儿。听，屋子好静。',
        '贝壳里的潮声，远了一点，又近了一点。',
        '我把那本厚厚的书，轻轻放回去了。',
        '云从月亮前飘过去，房间暗了一点点。',
        '夜色像洗过的棉布，柔柔地垂下来。',
        '什么也不用说。我们就这样坐着。',
        '最后一滴雨，落在了窗台的小水洼里。',
        '愿此刻的安静，在你心里多留一会儿。',
        '糯米睡着的时候，连呼噜声都变得轻轻的。',
        '我喜欢下雨天。这样就有理由和糯米一起窝在窗边啦。'
      ],
      bye: [
        '我轻轻地说声再见。愿你今晚睡得很香。',
        '风已经小了。愿你带着这份松快，慢慢回去。',
        '晚安呀。愿你的梦，像一片静静的湖。'
      ]
    },
    爱意: {
      candles: ['heart','bloom','moon','cherry','lotus','berry','tulip','peach'],
      light: '#ff99bf',
      hello: [
        '藏在身后的这束花？嗯，送你的呀。',
        '今天我想替春天，给你写一封情书。',
        '你一来，窗边的花就有了要送的人。'
      ],
      lines: [
        '愿有人在赶路时，看见好看的晚霞就想起你。',
        '第一朵花送给你，第二朵也想送给你。',
        '愿你喜欢的人，记得你喝茶放几颗糖。',
        '你笑的时候，我总想在画上多添一点粉色。',
        '愿你说想念的时候，恰好听见一句我也是。',
        '我把月亮描在信封上，当一枚圆圆的邮票。',
        '愿你偶尔的小脾气，也有人愿意听个明白。',
        '喜欢这件事，偷偷藏在多留的一把伞里。',
        '愿你在寻常的日子里，也常常收到花。',
        '我想把你夸得脸红，再假装是烛光照的。',
        '愿你伸出手时，碰到另一只温暖的手。',
        '有朵小花绕过了窗框，非要凑近你一点。',
        '愿你舍得给自己，也买一份最爱的甜点。',
        '我喜欢那种并肩走着，步子慢慢一样的感觉。',
        '愿你喜欢的模样，照镜子时也能看见。',
        '说起珍惜，我会想到有人替你留的那盏灯。',
        '我在花瓣背面写了字。猜猜这朵花要送给谁？',
        '今天也想把最漂亮的那朵花留给你。'
      ],
      bye: [
        '这封信就写到这里。愿你爱得自在，也被珍惜。',
        '花束给你抱好啦。愿你一路遇见温柔。',
        '送你一个隔空的拥抱。愿心意都有回音。'
      ]
    },
    丰盛: {
      candles: ['berry','clover','peach','honey','sun','cherry','bloom','shell'],
      light: '#ffcd77',
      hello: [
        '我铺好了格子桌布，想和你分一桌好东西。',
        '猜猜篮子里有什么？先给你挑最大的那颗。',
        '今天的茶会有点特别，连好运也有座位。'
      ],
      lines: [
        '愿你忙过的每一季，都能尝到甜甜的果子。',
        '我想送你一只大口袋，装得下钱，也装得下闲。',
        '愿你喜欢的工作，也能付得起喜欢的生活。',
        '有一颗草莓长成了心形，我把它放在最上面。',
        '愿你有多买一本书的余钱，也有读完它的午后。',
        '蜂蜜沿着松饼流下来，这一口可要接住啦。',
        '愿你的好点子，碰见懂它也愿意出价的人。',
        '要是快乐能装罐，今天这罐得贴两张标签。',
        '愿你收到的好消息，比信箱里的广告还多。',
        '小猫数了三遍，盘里怎么总少一颗樱桃？',
        '愿你的辛苦有人看见，也有实实在在的回报。',
        '我偏爱果子压弯树枝，伸手就能摘的季节。',
        '愿你餐桌上有爱吃的菜，身旁有想见的人。',
        '四叶草夹在菜单里，今晚的招牌菜叫惊喜。',
        '愿你遇见好机会时，刚好有余力接住它。',
        '这一篮蜜桃闻起来，像整个夏天都在这里。',
        '茶会还没开始，糯米已经来检查点心有没有它的份了。',
        '我今天买了好多草莓，准备慢慢吃掉。'
      ],
      bye: [
        '篮子装好啦。愿你手里有余，心里也有欢喜。',
        '我把甜的那半留给你。愿你这一季收获满满。',
        '下次茶会再见。愿你常有好消息，也常有空闲。'
      ]
    },
    自由: {
      candles: ['feather','cloud','balloon','plane','wing','boat','shell','planet'],
      light: '#9cddf7',
      hello: [
        '今天的风往哪儿吹？我想跟你去看看。',
        '我带了张空白地图。第一站，随你喜欢。',
        '窗子开好啦。让那片云先替我们探探路。'
      ],
      lines: [
        '愿你的行程里，总有一页可以临时改写。',
        '这根羽毛落在哪儿，哪儿就是野餐的地方。',
        '愿你有想走就走的轻快，也有想留就留的自在。',
        '我想坐一次慢车，看到喜欢的小站就下。',
        '愿你的周末，有一整个上午只属于你。',
        '我把发带解开了。风把头发吹得好乱呀！',
        '愿你有一扇窗，推开就能看见远方。',
        '如果搭上那朵云，你想先飞过山还是海？',
        '愿你能照自己的心意，给日子换个走法。',
        '我的纸飞机拐了个弯，看来它有自己的主意。',
        '愿你每次改变主意，都能轻轻松松地说出口。',
        '气球越飞越高，屋顶变成了小小的方糖。',
        '愿你去过许多地方，还会为一阵晚风停下。',
        '我想把海风寄给你，信封得留一道小缝。',
        '愿你喜欢的生活里，也有一点随性和冒险。',
        '我们可以在这里多坐一会儿，车票没有日期。',
        '我想带糯米去看海。也不知道它会不会追着浪花跑。',
        '要是有一艘小船，我想在上面住一个下午。'
      ],
      bye: [
        '地图留给你啦。愿你去哪里，都像风一样自在。',
        '下次告诉我，那片云带你去了哪儿吧。',
        '愿你的下一站，由你自己来取名字。'
      ]
    },
    成长: {
      candles: ['tulip','wing','rainbow','lotus','clover','crystal','sun','bloom'],
      light: '#b7df9c',
      hello: [
        '快来看！我们上次种下的种子，冒出小尖尖了。',
        '我在画一棵树，想请你挑一片新叶的颜色。',
        '窗台上空着一只小花盆，留给你的新念头。'
      ],
      lines: [
        '愿你学着做的事，一点一点变得顺手。',
        '新叶卷着的小边，今天终于舒展开啦。',
        '愿你在还不熟练的时候，也能享受那份新鲜。',
        '我第一次画蝴蝶，两边翅膀差了整整一倍。',
        '愿你喜欢的事，有时间长出深深的根。',
        '去年看不懂的那页书，今天忽然读懂了一行。',
        '愿你有好奇心，也有把问题问到底的兴致。',
        '小树悄悄长高了，我得踮起脚才能摸到叶尖。',
        '愿你偶尔翻看旧作，会惊喜地笑出声。',
        '郁金香还没开，我已经很喜欢它这两片叶子。',
        '愿你身边有人，乐意听你讲刚学会的小事。',
        '雨后的第一缕阳光，把嫩芽照得透亮。',
        '愿你慢慢长成，自己看着也欢喜的模样。',
        '今天我又多认出了一种花。你想看吗？',
        '愿你走过的弯路，也开出意想不到的小花。',
        '这只蝴蝶刚学会飞，就先来窗边拜访我们。',
        '我最近在学着画小猫，糯米就是我的模特。',
        '今天终于学会给花换盆啦。糯米在旁边帮倒忙，倒是很认真。'
      ],
      bye: [
        '下回再来量量小树吧。愿你按自己的时节开花。',
        '小芽交给春天。愿你享受慢慢学会的每一天。',
        '我给今天夹了片新叶。等你带着新故事回来。'
      ]
    }
  };
  const categories = ['全部', ...Object.keys(themes)];
  const primary = new Map();
  for (const [theme, group] of Object.entries(themes)) {
    for (const id of group.candles.slice(0,3)) primary.set(id,theme);
  }
  const collection = [
    ['heart','爱意之烛','flame'],
    ['night','月眠之烛','flame'],
    ['lotus','莲心之烛','petal'],
    ['kitten','陪伴之烛','purr'],
    ['feather','轻羽之烛','feather'],
    ['cloud','云朵之烛','mist'],
    ['moon','弦月之烛','moon'],
    ['star','星愿之烛','star'],
    ['crystal','棱光之烛','prism'],
    ['berry','莓果之烛','fruit'],
    ['bloom','花信之烛','petal'],
    ['shell','听海之烛','pearl'],
    ['rainbow','晴虹之烛','prism'],
    ['sun','朝阳之烛','sun'],
    ['wing','蝶舞之烛','wing'],
    ['honey','蜜糖之烛','fruit'],
    ['planet','星环之烛','star'],
    ['plane','纸翼之烛','feather'],
    ['clover','幸运之烛','leaf'],
    ['tulip','新芽之烛','petal'],
    ['peach','蜜桃之烛','fruit'],
    ['balloon','远游之烛','mist'],
    ['cherry','双樱之烛','fruit'],
    ['boat','归帆之烛','moon']
  ].map(([id,name,effect])=>({id,name,effect,theme:primary.get(id)}));
  const byId = new Map(collection.map(item=>[item.id,item]));
  const folder = '图片/雾糖奇遇/';
  const art = id => folder + id + '.webp';
  const image = id => '<img draggable="false" alt="" src="'+art(id)+'">';
  const key = 'magiccat_candle_room_v1';
  const isHere = () => document.body.dataset.theme === 'dopamine';
  const room = document.createElement('main');
  room.id = 'candleRoom';
  room.setAttribute('aria-label','烛光陪伴');
  const panel = document.createElement('dialog');
  panel.id = 'candlePanel';
  panel.setAttribute('aria-labelledby','cwTitle');
  const find = selector => room.querySelector(selector);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let state, timer, ending, target = -1;
  let quoteIndex = 0, quoteAt = 0, quoteMode = 'auto';
  let audioSessionType = null;
  let audio = null, soundState = 'off', lastRain = -1;
  const rainTracks = ['音效/rain-white-noise.mp3','音效/rain-white-noise-2.mp3'];
  const waveTrack = '音效/ocean-waves.mp3';
  const interval = 8000;
  const categoryOf = data => categories.includes(data.theme) ? data.theme : '全部';
  const quoteModeOrder = ['auto','manual','hidden'];
  const quoteModeLabel = {auto:'自动',manual:'手动',hidden:'隐藏'};
  const soundLabel = {off:'静音',rain:'雨声',waves:'海浪'};
  const nextQuoteMode = mode => quoteModeOrder[(quoteModeOrder.indexOf(mode)+1)%quoteModeOrder.length];
  function applyQuoteMode(mode) {
    quoteMode = mode;
    find('.cw-speech').hidden = mode==='hidden';
    const button = find('[data-act=quote-mode]');
    button.textContent = quoteModeLabel[mode];
    button.setAttribute('aria-label', '字的显示方式：'+quoteModeLabel[mode]+'，点击切换');
  }
  function pickRain() {
    let i = Math.floor(Math.random()*rainTracks.length);
    if (rainTracks.length>1 && i===lastRain) i=(i+1)%rainTracks.length;
    lastRain = i;
    return rainTracks[i];
  }

  function chooseTheme(theme) {
    if (theme===categoryOf(state)) return;
    target = -1;
    change(next=>{
      if (next.session) return false;
      next.drafts ||= {};
      if (next.slots.some(Boolean)) next.drafts[categoryOf(next)] = next.slots;
      // 第一次转到自由组合时，可以接着搭配桌面上的蜡烛。
      next.slots = next.drafts[theme] || (theme==='全部' ? next.slots.slice() : [null,null,null]);
      delete next.drafts[theme];
      next.theme = theme;
    },()=>{
      selection();
      find('.cw-grid').scrollTop = 0;
    });
  }

  function read() {
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    if (!saved) return {slots:[null,null,null], minutes:0, session:null, entries:[]};
    if (!Array.isArray(saved.entries) || !saved.entries.every(entry=>
        /^[a-f0-9-]+$/.test(entry.id) && entry.items.every(item=>byId.has(item.id))) ||
        saved.slots?.length !== 3 ||
        !saved.slots.every(id=>id===null || byId.has(id))) throw Error('invalid data');
    return saved;
  }

  // 同一事务写入足迹与空烛台。多窗口同时结束时只处理原来的会话。
  async function change(update, after=render) {
    function write() {
      const next = read();
      if (update(next) === false) return sync();
      localStorage.setItem(key, JSON.stringify(next));
      state = next;
      if (isHere()) after();
    }
    try {
      if (navigator.locks) await navigator.locks.request(key,write);
      else write();
    } catch {
      failure();
    }
  }

  function failure() {
    clearTimeout(timer);
    mute();
    openPanel('暂时无法保存烛光足迹','<p>请检查浏览器存储空间或权限，再试一次。</p><button data-act="retry">重试</button>');
  }

  const format = seconds => {
    const parts = [Math.floor(seconds/60)%60,seconds%60];
    if (seconds>=3600) parts.unshift(Math.floor(seconds/3600));
    return parts.map(n=>String(n).padStart(2,'0')).join(':');
  };
  function duration(seconds) {
    const hours = Math.floor(seconds/3600), minutes = Math.floor(seconds/60)%60;
    return (hours?hours+'小时':'')+(minutes?minutes+'分':'')+seconds%60+'秒';
  }
  function historyButton() {
    return '<button class="cw-history" data-act="history"><i aria-hidden="true"></i>烛光足迹</button>';
  }
  function build() {
    room.innerHTML = `
      <div class="cw-page">
        <section class="cw-window" aria-label="窗边桌面">
          <button class="cw-speech" data-act="quote" aria-label="切换陪伴语"><span></span></button>
          <div class="cw-girl">${['wait','pray','smile'].map(image).join('')}</div>
          <div class="cw-cat">${image('sleep')}</div>
          <div class="cw-table"></div>
        </section>
        <section class="cw-pick">
          <div class="cw-tabs" role="group" aria-label="选择烛光主题">${categories.map(c=>'<button data-theme-name="'+c+'">'+c+'</button>').join('')}</div>
          <div class="cw-grid" aria-label="蜡烛选择库"></div>
          <div class="cw-summary"><strong></strong>${historyButton()}</div>
          <div class="cw-tray"><div></div><button data-act="timer"></button></div>
          <button class="cw-primary" data-act="start">点亮烛光</button>
        </section>
        <section class="cw-live">
          <div class="cw-watch"><button data-act="sound" aria-label="环境音：静音，点击切换" aria-pressed="false">静音</button>
          <time>00:00</time><button data-act="quote-mode" aria-label="字的显示方式：自动，点击切换">自动</button></div>
          <button class="cw-primary" data-act="stop">结束陪伴</button>
          ${historyButton()}
        </section>
      </div>`;
    document.body.append(room,panel);
  }

  function cards() {
    const category = categoryOf(state);
    for (const tab of room.querySelectorAll('[data-theme-name]')) {
      tab.setAttribute('aria-pressed',tab.dataset.themeName===category);
    }
    const items = category==='全部' ? collection : themes[category].candles.map(id=>byId.get(id));
    const strip = find('.cw-tabs');
    const active = strip.querySelector('[aria-pressed=true]');
    if (active.offsetLeft < strip.scrollLeft || active.offsetLeft+active.offsetWidth > strip.scrollLeft+strip.clientWidth) {
      strip.scrollLeft = active.offsetLeft - (strip.clientWidth-active.offsetWidth)/2;
    }
    find('.cw-grid').innerHTML = items.map(item=>`
      <button data-item="${item.id}" aria-pressed="${state.slots.includes(item.id)}">
        ${image(item.id)}<span>${item.name}</span>
      </button>`).join('');
  }

  function arrange(slots,lit) {
    find('.cw-table').innerHTML = slots.map((id,i)=>{
      const item = byId.get(id);
      if (!item && lit) return '<span></span>';
      const label = ['左侧','中间','右侧'][i]+(item?item.name:'空位');
      return `<button class="cw-slot" data-slot="${i}" aria-label="${label}" aria-pressed="${target===i}" ${lit?'disabled':''}>
        ${item?'<span class="cw-object" data-fx="'+item.effect+'">'+image(id)+
          (lit?'<i></i><b></b><em></em><small></small>':'')+'</span>':'<span class="cw-empty">＋</span>'}
        </button>`;
    }).join('');
  }

  function selection() {
    const ids = state.slots.filter(Boolean);
    const theme = categoryOf(state);
    find('[data-act=start]').textContent = theme==='全部'?'点亮烛光':'点亮'+theme;
    arrange(state.slots,false);
    cards();
    const prompt = state.slots[target]?'请选择替换的蜡烛':'请选择蜡烛';
    find('.cw-summary strong').textContent = target<0?'已选择（'+ids.length+'/3）':prompt;
    find('.cw-tray div').innerHTML = state.slots.map((id,i)=>id?
      '<button data-remove="'+i+'" aria-label="移除'+byId.get(id).name+'">'+image(id)+'</button>':'<span></span>').join('');
    find('[data-act=timer]').textContent = (state.minutes?state.minutes+' 分钟':'不限时')+'  ﹀';
    find('[data-act=start]').disabled = !ids.length;
  }

  function select(id,index) {
    target = -1;
    change(next=>{
      if (next.session) return false;
      next.slots[index] = id;
    },selection);
  }
  function pick(id) {
    const old = state.slots.indexOf(id);
    if (old>=0) return select(null,old);
    const index = target>=0?target:[1,0,2].find(i=>!state.slots[i]);
    if (index!==undefined) return select(id,index);
    openPanel('想替换哪一支？','<div class="cw-replace">'+state.slots.map((slot,i)=>
      '<button data-replace="'+i+'" data-new="'+id+'">'+image(slot)+byId.get(slot).name+'</button>').join('')+'</div>');
  }
  function spot(i) {
    const item = byId.get(state.slots[i]);
    if (!item) {
      target = target===i?-1:i;
      return selection();
    }
    openPanel(item.name,'<div class="cw-inspect">'+image(item.id)+'<p>'+(categoryOf(state)==='全部'?item.theme:state.theme)+'</p></div>'+
      '<footer><button data-remove="'+i+'">移除</button><button data-target="'+i+'">更换</button></footer>');
  }

  function openPanel(title,html) {
    panel.innerHTML = '<header><h2 id="cwTitle"></h2><button data-act="close" aria-label="关闭">×</button></header>'+html;
    panel.querySelector('h2').textContent = title;
    if (!panel.open) panel.showModal();
  }
  function timerPanel() {
    const minutes = state.minutes;
    const options = [0,5,10,15,30,60];
    openPanel('陪伴时长','<div class="cw-options">'+options.map(n=>
      '<button data-minutes="'+n+'" aria-pressed="'+(n===minutes)+'">'+(n?n+' 分钟':'不限时')+'</button>').join('')+
      '</div><form><input aria-label="自定义分钟数" placeholder="自定义分钟数" type="number" inputmode="numeric" required min="1" max="1440" value="'+
      (options.includes(minutes)?'':minutes)+'"><button>确定</button></form>');
    panel.querySelector('form').onsubmit = e=>{
      e.preventDefault();
      setMinutes(e.target.querySelector('input').valueAsNumber);
    };
  }
  function setMinutes(minutes) {
    panel.close();
    change(next=>{
      if (next.session) return false;
      next.minutes = minutes;
    },selection);
  }
  function book() {
    const entries = state.entries.map(entry=>{
      const when = new Date(entry.started).toLocaleString('zh-CN',{
        year:'numeric',month:'long',day:'numeric',hour:'2-digit',minute:'2-digit'
      });
      return `<article>
        <strong>${when}</strong><button data-erase="${entry.id}">删除</button>
        <p>${themes[entry.theme] && categories.includes(entry.theme) ? entry.theme+' · ' : ''}相伴 ${duration(Math.floor(entry.elapsed/1000))}</p>
        <div>${entry.items.map(item=>'<figure>'+ image(item.id)+'<figcaption>'+byId.get(item.id).name+'</figcaption></figure>').join('')}</div>
      </article>`;
    });
    openPanel('烛光足迹','<section class="cw-book">'+(entries.join('')||
      '<div class="cw-inspect">'+image('sleep')+'<p>陪伴结束后，足迹会自动收藏在这里。</p></div>')+'</section>');
  }

  function start() {
    const started = Date.now();
    target = -1;
    change(next=>{
      if (next.session || !next.slots.some(Boolean)) return false;
      const id = crypto.randomUUID?.() || started.toString(16) + Math.random().toString(16).slice(2);
      const theme = categoryOf(next);
      const voices = theme==='全部'
        ? [...new Set([1,0,2].map(i=>primary.get(next.slots[i])).filter(Boolean))]
        : [theme];
      const visit = next.visits?.[voices[0]] || 0;
      next.session = {id,started,voices,visit,until:next.minutes?started+next.minutes*60000:null};
    });
  }

  function finish() {
    if (!state.session || ending) return;
    const now = Date.now();
    const {id,started,until} = state.session;
    const voices = sessionThemes();
    const lastTheme = voices[(quoteIndex+voices.length-1)%voices.length];
    const farewell = themes[lastTheme].bye[(state.session.visit || 0)%themes[lastTheme].bye.length];
    const elapsed = Math.max(0,Math.min(now,until||now)-started);
    clearTimeout(timer);
    mute();
    // 先持久化，避免淡出过程中刷新或锁屏导致丢失或多记。
    change(next=>{
      if (next.session?.id!==id) return false;
      const items = next.slots.filter(Boolean).map(key=>({id:key,name:byId.get(key).name}));
      next.entries.unshift({id,started,elapsed,items,theme:categoryOf(next)});
      next.visits ||= {};
      next.visits[voices[0]] = (next.session.visit || 0)+1;
      next.drafts = {};
      next.slots = [null,null,null];
      next.session = null;
    },()=>{
      if (panel.open) book();
      room.dataset.mode = 'ending';
      speak(farewell,lastTheme);
      ending = setTimeout(()=>{
        ending = null;
        render();
      },4200);
    });
  }

  function sessionThemes() {
    return state.session.voices || [...new Set(state.slots.filter(Boolean).map(id=>primary.get(id)))];
  }

  function speak(text,theme) {
    room.style.setProperty('--cw-glow',themes[theme].light);
    room.dataset.voice = theme;
    const line = find('.cw-speech span');
    line.getAnimations().forEach(animation=>animation.cancel());
    const phrases = text.match(/^(.{3,11}[，。！？])(.{4,11})$/u);
    line.textContent = phrases ? phrases[1]+'\n'+phrases[2] : text;
    if (!reduced.matches) line.animate([{opacity:0},{opacity:1}],{duration:820});
    quoteAt = Date.now();
  }
  // 同一轮按主题交替。每组洗牌后完整走一遍，再从新顺序开始。
  function lineOrder(theme,round) {
    const lines = themes[theme].lines.slice();
    let seed = 7;
    for (const char of state.session.id+theme+round) seed = Math.imul(seed,31)+char.charCodeAt(0);
    for (let i=lines.length-1;i>0;i--) {
      seed = (Math.imul(seed,1664525)+1013904223)>>>0;
      const j = Math.floor(seed / 4294967296 * (i+1));
      [lines[i],lines[j]] = [lines[j],lines[i]];
    }
    return lines;
  }
  function showQuote() {
    const voices = sessionThemes();
    const theme = voices[quoteIndex%voices.length];
    const group = themes[theme];
    if (quoteIndex===0) {
      speak(group.hello[(state.session.visit || 0)%group.hello.length],theme);
      return;
    }
    const index = Math.floor((quoteIndex-1)/voices.length);
    const round = Math.floor(index/group.lines.length);
    const lines = lineOrder(theme,round);
    if (round>0 && lines[0]===lineOrder(theme,round-1).at(-1)) {
      [lines[0],lines[1]] = [lines[1],lines[0]];
    }
    speak(lines[index%lines.length],theme);
  }
  function nextQuote() {
    quoteIndex++;
    showQuote();
    rememberPosition();
  }
  function rememberPosition() {
    try {
      sessionStorage.setItem(key,JSON.stringify({id:state.session.id,quoteIndex,quoteAt,quoteMode}));
    } catch { /* 隐私模式下仍能正常播放 */ }
  }
  function resumeQuotes() {
    let last;
    try { last = JSON.parse(sessionStorage.getItem(key)); } catch {}
    const same = last?.id===state.session.id;
    const time = same ? last.quoteAt : state.session.started;
    quoteMode = same && quoteModeLabel[last.quoteMode] ? last.quoteMode : same && last.hidden ? 'hidden' : 'auto';
    quoteIndex = same ? last.quoteIndex : 0;
    const elapsed = Math.max(0,Date.now()-time);
    if (quoteMode==='auto') quoteIndex += Math.floor(elapsed/interval);
    showQuote();
    if (quoteMode==='auto') quoteAt -= elapsed%interval;
    applyQuoteMode(quoteMode);
  }
  function tick() {
    clearTimeout(timer);
    const session = state.session;
    if (!session || !isHere() || document.hidden) return;
    const now = Date.now();
    if (session.until && now>=session.until) return finish();
    const remaining = session.until?Math.ceil((session.until-now)/1000):Math.floor((now-session.started)/1000);
    find('time').textContent = format(Math.max(0,remaining));
    if (quoteMode==='auto' && now-quoteAt>=interval) nextQuote();
    else if (quoteMode==='auto' && !reduced.matches && now-quoteAt>=interval-1000) {
      find('.cw-speech span').animate([{opacity:1},{opacity:0}],{duration:1000});
    }
    timer = setTimeout(tick,1000-(Math.max(0,now-session.started)%1000));
  }

  // 用户提供的两段雨声随机取一、海浪声；单按钮循环：静音 → 雨声 → 海浪 → 静音（音源见 docs）。
  function setAudioSession(type) {
    try { if (navigator.audioSession) navigator.audioSession.type = type; } catch {}
  }
  function setSoundControl(control) {
    control.textContent = soundLabel[soundState];
    control.setAttribute('aria-pressed', String(soundState !== 'off'));
    control.setAttribute('aria-label', '环境音：'+soundLabel[soundState]+'，点击切换');
  }
  function stopAudio() {
    if (audio) {
      audio.pause();
      audio = null;
    }
    if (audioSessionType !== null) {
      setAudioSession(audioSessionType);
      audioSessionType = null;
    }
  }
  function mute() {
    stopAudio();
    soundState = 'off';
    const control = find('[data-act=sound]');
    if (control) setSoundControl(control);
  }
  async function sound(control) {
    const next = soundState==='off' ? 'rain' : soundState==='rain' ? 'waves' : 'off';
    stopAudio();
    soundState = next;
    setSoundControl(control);
    if (next==='off') return;
    try {
      if (navigator.audioSession) {
        audioSessionType = navigator.audioSession.type || 'auto';
        setAudioSession('playback');
      }
      const media = new Audio(next==='rain' ? pickRain() : waveTrack);
      media.loop = true;
      audio = media;
      await media.play();
      if (audio!==media) return;
    } catch {
      mute();
      showToast('当前设备暂时无法播放声音');
    }
  }

  function render() {
    clearTimeout(timer);
    clearTimeout(ending);
    ending = null;
    mute();
    room.dataset.mode = state.session?'lit':'pick';
    applyQuoteMode('auto');
    if (!state.session) return selection();
    arrange(state.slots,true);
    resumeQuotes();
    tick();
  }

  function sync() {
    if (!isHere()) {
      clearTimeout(timer);
      clearTimeout(ending);
      ending = null;
      mute();
      panel.close();
      return;
    }
    if (!room.isConnected) build();
    try {
      state = read();
    } catch {
      return failure();
    }
    target = -1;
    render();
  }

  function handle(event) {
    const button = event.target.closest('button');
    if (!button) return;
    const data = button.dataset;
    if (data.themeName) chooseTheme(data.themeName);
    if (data.item) pick(data.item);
    if (data.slot) spot(Number(data.slot));
    if (data.remove) {
      panel.close();
      select(null,Number(data.remove));
    }
    if (data.target) {
      panel.close();
      target = Number(data.target);
      selection();
    }
    if (data.replace) {
      panel.close();
      select(data.new,Number(data.replace));
    }
    if (data.minutes) setMinutes(Number(data.minutes));
    if (data.erase) {
      openPanel('删除这条足迹？','<p>删除后无法恢复。</p><footer><button data-act="history">取消</button>'+
        '<button data-confirm="'+data.erase+'">删除</button></footer>');
    }
    if (data.confirm) {
      change(next=>{
        next.entries = next.entries.filter(entry=>entry.id!==data.confirm);
      },book);
    }
    switch (data.act) {
      case 'timer': timerPanel(); break;
      case 'history': book(); break;
      case 'close': panel.close(); break;
      case 'start': start(); break;
      case 'stop': finish(); break;
      case 'sound': sound(button); break;
      case 'quote-mode':
        applyQuoteMode(nextQuoteMode(quoteMode));
        quoteAt = Date.now();
        rememberPosition();
        break;
      case 'quote': if (state.session) nextQuote(); break;
      case 'retry': panel.close(); sync(); break;
    }
  }
  room.addEventListener('click',handle);
  panel.addEventListener('click',handle);
  function suspend() {
    clearTimeout(timer);
    mute();
  }
  window.addEventListener('pagehide',suspend);
  window.addEventListener('pageshow',e=>{if (e.persisted) sync();});
  document.addEventListener('visibilitychange',()=>{
    if (!isHere()) return;
    if (document.hidden) suspend();
    else if (!ending) sync();
  });
  window.addEventListener('storage',e=>{
    if (e.key===key && isHere()) {
      panel.close();
      sync();
    }
  });
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['data-theme']});
  sync();
})();
