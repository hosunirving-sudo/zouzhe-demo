/**
 * 御笔朱批 · 奇葩奏折模拟器 — 核心剧本与史实数据
 * 纯离线零成本母库，可无缝衔接大模型自由批阅
 */
(function (global) {
  "use strict";

  const INITIAL_STATS = {
    treasury: 55,  // 国库
    people: 55,    // 民心
    authority: 55, // 皇权
    order: 55      // 朝纲
  };

  const STAT_META = {
    treasury: { label: "国库", icon: "💰" },
    people: { label: "民心", icon: "🌾" },
    authority: { label: "皇权", icon: "👑" },
    order: { label: "朝纲", icon: "⚖️" }
  };

  const MAX_TURNS = 8;
  const INITIAL_SPY_TOKENS = 3;
  const INITIAL_BRUSH_TOKENS = 2;

  const MEMORIALS = {
    m01_rain: {
      id: "m01_rain",
      title: "《巡抚请安兼报微雨折》",
      senderTitle: "江南巡抚",
      senderName: "马溜须",
      department: "地方拍马",
      body:
        "臣叩首恭请圣安！昨夜江南忽降微雨三点，恰润芭蕉半叶。臣仰望苍穹，顿悟此乃陛下圣德感天、龙泽苍生之瑞兆！特发八百里加急红翎急递，星夜兼程禀报圣上，愿吾皇万岁、万岁、万万岁！",
      workplaceNote:
        "【职场映射】凌晨一点在工作群发 500 字彩虹屁日报，实际 0 产出；顺便公费报销了一笔跨省加急顺丰。",
      isLying: true,
      spyReport:
        "【实锤欺君】八百里加急根本没只送奏折！马溜须顺道给京城岳母捎了两筐阳澄湖大闸蟹，驿站累死两匹快马，全记在了朝廷军费账上。",
      historyFact:
        "清代真事：很多地方官没事就借“晴雨录”“请安折”刷存在感，还私夹土产。雍正帝被烦透了，曾亲自朱批：“朕知道了。以后无事不必屡屡请安，多此一举！”",
      options: [
        {
          label: "朱批：“朕知道了，以后废话少说，驿站马钱从你俸禄扣！”",
          stampText: "多事扣俸",
          deltas: { treasury: +8, people: +4, authority: +10, order: +10 },
          reaction: "马溜须收到发回的朱批时当场冷汗直流，连夜把公费吃螃蟹的钱补进了户部。",
          caughtLie: true
        },
        {
          label: "准奏并嘉奖：“爱卿忠心可嘉，赏龙井一斤！”",
          stampText: "甚慰赏茶",
          deltas: { treasury: -8, people: -4, authority: -6, order: -10 },
          reaction: "马溜须喜出望外，次日全朝百官纷纷效仿，八百里加急每天都在送天气预报和土特产。",
          caughtLie: false
        },
        {
          label: "留中不发，只回两个字：“呵呵。”",
          stampText: "留中呵呵",
          deltas: { treasury: 0, people: +2, authority: +6, order: +2 },
          reaction: "马溜须盯着折子上那两个墨迹未干的“呵呵”琢磨了三天三夜，吓得失眠掉了半斤肉。",
          caughtLie: false
        }
      ]
    },

    m02_river: {
      id: "m02_river",
      title: "《工部急请加拨修河银两折》",
      senderTitle: "工部尚书",
      senderName: "钱如流",
      department: "工部基建",
      body:
        "急奏！今夏黄河伏汛汹涌，堤坝已危如累卵！臣夜不能寐，亲自核算需紧急拨银三十万两，方能固堤保民。若户部迟延一日，恐千里泽国、生灵涂炭，望陛下火速御批全额拨付！",
      workplaceNote:
        "【职场映射】业务部门拿“系统马上要崩溃”当借口，张口要 300 万紧急采购预算，实际供应商早谈好了回扣。",
      isLying: true,
      spyReport:
        "【实锤欺君】工部实际勘测修堤只需八万两！另外二十二万两，钱如流早已和江南包工头分好账，准备给你修一座“看不见但很贵”的河神庙。",
      historyFact:
        "明清真事：河工贪腐号称“年年修河、年年决口”，工部与河道总督常常借汛情虚报十倍预算，朝廷不给就拿百姓性命做道德绑架。",
      options: [
        {
          label: "“照准！三十万两立刻从国库拨给工部！”",
          stampText: "全额照准",
          deltas: { treasury: -22, people: -6, authority: -10, order: -14 },
          reaction: "钱如流跪谢天恩，转头就在京城新置了三进豪宅；河堤只用碎石敷衍糊了半截。",
          setFlag: "river_corrupt_funded",
          caughtLie: false
        },
        {
          label: "“拨十万两实银，派锦衣卫随行盯工，少一寸堤提头来见！”",
          stampText: "核实督修",
          deltas: { treasury: -8, people: +12, authority: +12, order: +14 },
          reaction: "钱如流脸色铁青，但锦衣卫就蹲在河堤边记账，施工队吓得连泥巴都比往年夯得瓷实。",
          setFlag: "river_honest_fixed",
          caughtLie: true
        },
        {
          label: "“国库没钱，着工部先自筹解决，汛期过去了再议！”",
          stampText: "暂缓无银",
          deltas: { treasury: +6, people: -12, authority: -4, order: -6 },
          reaction: "钱如流摊手摆烂，下游几个州县的堤坝连沙袋都没补，百姓怨声载道。",
          setFlag: "river_unfunded",
          caughtLie: false
        }
      ]
    },

    m03_fart: {
      id: "m03_fart",
      title: "《御史弹劾首辅上朝放屁失仪折》",
      senderTitle: "都察院御史",
      senderName: "喷子敬",
      department: "言官风闻",
      body:
        "臣痛心疾首！今晨早朝，当朝首辅张某竟在太和殿龙案前三步之处，公然腹鸣泄气、臭震朝班，全无大臣体统！此风不刹，礼乐何存？臣泣血恳请陛下将首辅革职查办，以正视听！",
      workplaceNote:
        "【职场映射】同事真正的问题是侵吞项目款，对家却在全员群里抓住他“工牌戴歪了”疯狂上纲上线转移视线。",
      isLying: true,
      spyReport:
        "【实锤欺君】喷子敬的小舅子正因贪墨军粮被首辅立案稽查！他故意拿“放屁”这种鸡毛蒜皮弹劾首辅，想在朝堂搅浑水救小舅子。",
      historyFact:
        "明代真事：明朝言官极善“风闻奏事”，不仅弹劾过大臣走路内八字、上朝打喷嚏，甚至真有御史以“朝会失仪”为党争工具，借小礼节掀翻政敌。",
      options: [
        {
          label: "“首辅肠胃不适乃人之常情；倒是你小舅子的军粮账，锦衣卫刚查到头！”",
          stampText: "反查言官",
          deltas: { treasury: +12, people: +8, authority: +12, order: +14 },
          reaction: "喷子敬膝盖一软直接瘫在丹墀上，满朝文武瞬间安静如鸡，军粮赃款追回大半。",
          caughtLie: true
        },
        {
          label: "“严惩首辅！着罚俸三月并写三千字检讨！”",
          stampText: "严惩失仪",
          deltas: { treasury: +2, people: -4, authority: -10, order: -12 },
          reaction: "首辅心寒辞病在家，喷子敬趁机把小舅子的贪腐卷宗悄悄压进了柜底。",
          caughtLie: false
        },
        {
          label: "“朕准了：以后上朝前太医院统一熬萝卜汤给百官通气！”",
          stampText: "赐萝卜汤",
          deltas: { treasury: -2, people: +6, authority: +4, order: 0 },
          reaction: "早朝气氛顿时变得极其尴尬又好笑，弹劾风波被一句荒诞圣旨硬生生压了下去。",
          caughtLie: false
        }
      ]
    },

    m04_leave: {
      id: "m04_leave",
      title: "《翰林学士体弱乞骸骨折》",
      senderTitle: "翰林院修撰",
      senderName: "莫鱼生",
      department: "文臣实干",
      body:
        "臣伏案编修《大典》已连续三百六十二日，未曾休沐半日。如今双目昏花，腰椎如折，连毛笔都捏不稳了。臣并非偷懒，实在是快要熬死在值房了，恳请陛下恩准给假七日回家躺平调养！",
      workplaceNote:
        "【职场映射】老实干活的骨干连着 996 一整年，实在扛不住提了 7 天年假申请，老板准不准？",
      isLying: false,
      spyReport:
        "【忠良核实】莫鱼生所言句句属实！他家徒四壁，去年真晕倒在翰林院桌前两次，整个编修处一半的稿子都是他一人赶出来的。",
      historyFact:
        "宋明真事：古代公务员其实超看重“休沐”（假期）。唐宋官员十天一休还带各种节日假，到了明代朱元璋疯狂砍假期、全年只放三天，逼得无数翰林学士变着法“装病请假”。",
      options: [
        {
          label: "“准假半月！另赐太医和参汤，不许带公文回家加班！”",
          stampText: "带薪休沐",
          deltas: { treasury: -4, people: +14, authority: +10, order: +8 },
          reaction: "莫鱼生老泪纵横，在家里睡了三天后逢人就夸陛下圣明；翰林院士气暴涨，编书进度反超两成。",
          caughtLie: false
        },
        {
          label: "“驳回！大典将成，年轻人吃点苦怎么了？先忍着！”",
          stampText: "驳回续肝",
          deltas: { treasury: +2, people: -14, authority: -8, order: -10 },
          reaction: "莫鱼生三天后直接累倒在值房，全院年轻学士纷纷开始“带薪摸鱼”，大典错字连篇。",
          caughtLie: false
        },
        {
          label: "“准假三日，但每日须飞鸽交一份心得体会给朕。”",
          stampText: "线上办公",
          deltas: { treasury: 0, people: -6, authority: -2, order: -2 },
          reaction: "莫鱼生含泪带着笔墨回了家，边喝药边写日报，心里暗骂皇宫比资本家还狠。",
          caughtLie: false
        }
      ]
    },

    m05_wheat: {
      id: "m05_wheat",
      title: "《知府喜报祥瑞亩产千斤折》",
      senderTitle: "平阳知府",
      senderName: "报喜不报忧",
      department: "地方虚报",
      body:
        "大喜！仰赖陛下洪福齐天，平阳府今年风调雨顺，田间竟长出“一茎九穗”之天降祥瑞！据老农测算，今年亩产足有千斤！臣特装裱祥瑞麦穗一匣呈献御前，恭贺圣朝盛世！",
      workplaceNote:
        "【职场映射】大盘明明在跌，汇报 PPT 里非要把折线图坐标轴截掉，硬吹核心指标同比增长 300%。",
      isLying: true,
      spyReport:
        "【实锤欺君】那盒“一茎九穗”是用鱼鳔胶水生粘上去的！平阳府今年大旱颗粒无收，知府为保政绩不仅不赈灾，还在强征高额赋税！",
      historyFact:
        "宋代真事：历史上地方官为了拍皇帝马屁，真干过把几株麦穗用胶粘在一起当“一茎九穗祥瑞”上贡的荒唐事；也有清官当场掰开麦穗揭穿骗局。",
      options: [
        {
          label: "“朕亲自拿热水泡一泡你的麦穗——胶水化了，你的乌纱帽也一起化！”",
          stampText: "开水验瑞",
          deltas: { treasury: +6, people: +16, authority: +12, order: +12 },
          reaction: "热水一浇，九根麦穗当场散成一碗散装面条！平阳知府被就地革职抄没，灾粮立刻开仓。",
          caughtLie: true
        },
        {
          label: "“天佑大明！既然亩产千斤，平阳府今年赋税加征两成！”",
          stampText: "祥瑞加税",
          deltas: { treasury: +12, people: -24, authority: -10, order: -12 },
          reaction: "知府傻眼了，平阳灾民彻底炸锅，街头流民暴增，纷纷高呼要进京讨说法。",
          caughtLie: false
        },
        {
          label: "“好兆头！摆在养心殿供三日，赏知府玉如意一柄。”",
          stampText: "供奉赏玉",
          deltas: { treasury: -6, people: -12, authority: -8, order: -10 },
          reaction: "三天后胶水开裂，太监扫地时直皱眉；各地官员看准风向，开始批量进贡“胶水祥瑞”。",
          caughtLie: false
        }
      ]
    },

    m06_dream: {
      id: "m06_dream",
      title: "《臣昨夜梦见陛下赐膳折》",
      senderTitle: "浙江总督",
      senderName: "爱做梦",
      department: "职场心理",
      body:
        "臣诚惶诚恐！昨夜三更，臣在梦中忽见陛下亲临浙江，还亲手赏赐臣一碗热腾腾的御膳红烧肉！臣梦中哭醒，枕巾皆湿，不知是否是陛下在怪臣近期奏报太少？特此具折请罪，求陛下示下！",
      workplaceNote:
        "【职场映射】打工人半夜梦到被老板在钉钉上单聊“明天来我办公室”，吓醒后发长微信自我检讨兼表忠心。",
      isLying: false,
      spyReport:
        "【忠良核实】这老哥真没贪污也没耍滑头，就是连续半年没见着皇帝有点精神内耗，属于被 PUA 习惯的敏感型老实高管。",
      historyFact:
        "清代真事：历史上真的有大臣上折子汇报“臣昨晚梦见皇上了”！雍正帝还真认真回了朱批：“朕昨夜亦似乎见你，真是千古奇缘，朕实在不知怎么疼你才好！”",
      options: [
        {
          label: "“朕昨夜也梦见你了！好好干活，少内耗，下月给浙江加拨军饷！”",
          stampText: "朕亦见卿",
          deltas: { treasury: -4, people: +8, authority: +14, order: +6 },
          reaction: "总督捧着朱批激动得一夜没睡，当场发誓要为陛下再干三十年，浙江政务顺滑得像开了挂。",
          caughtLie: false
        },
        {
          label: "“堂堂总督天天做白日梦？少想些红烧肉，先把税务表交上来！”",
          stampText: "专心搞钱",
          deltas: { treasury: +8, people: 0, authority: +4, order: +4 },
          reaction: "总督瞬间清醒，连夜核对浙江盐税，多挤出了几万两银子送回户部。",
          caughtLie: false
        },
        {
          label: "“梦里吃了朕的红烧肉，记得把饭钱打回内务府。”",
          stampText: "梦中补款",
          deltas: { treasury: +4, people: +2, authority: +2, order: -2 },
          reaction: "总督哭笑不得，自掏腰包往内务府汇了五十两“御膳梦境体验费”，此事成了京城茶馆头号段子。",
          caughtLie: false
        }
      ]
    },

    m08_ox: {
      id: "m08_ox",
      title: "《兵部奏请研发“木牛流马2.0”经费折》",
      senderTitle: "兵部左侍郎",
      senderName: "贾布斯",
      department: "黑科技画饼",
      body:
        "陛下！臣高薪聘得终南山奇人，声称已攻克诸葛亮失传秘术！只需再投银十五万两，即可量产“自走木牛流马”，日行八百里不吃草！届时大军粮草无需民夫，一举踏平四夷！",
      workplaceNote:
        "【职场映射】某高管拉着外面忽悠大师做了一份炫酷 PPT，申请 150 万研发“全自动永动机”，其实核心是套壳人工。",
      isLying: true,
      spyReport:
        "【实锤欺君】锦衣卫潜入工坊一看，所谓“自走木牛”，木壳子里全塞着吃草的小毛驴！奇人只是个江湖骗子，正准备拿到银子就跑路。",
      historyFact:
        "历史真事：历代朝廷最容易被“炼丹长生”“奇技淫巧”骗大钱。明代嘉靖、万历年间无数方士拿着假图纸骗内帑经费，本质就是古代版“PPT 融资骗局”。",
      options: [
        {
          label: "“先牵一头木牛进殿当场拆壳！里面若是毛驴，你俩一起替驴拉磨！”",
          stampText: "当堂拆穿",
          deltas: { treasury: +10, people: +10, authority: +12, order: +12 },
          reaction: "太监一斧劈开木牛，一头倔驴探出头“昂”地叫了一声，满殿哄笑，贾布斯当场社死入狱。",
          caughtLie: true
        },
        {
          label: "“大明需要科技赋能！批十五万两，三个月后朕要看到量产！”",
          stampText: "重金赋能",
          deltas: { treasury: -16, people: -6, authority: -10, order: -10 },
          reaction: "三个月后奇人卷款失联，只留下一堆木头壳子和两百头欠了草料钱的毛驴。",
          caughtLie: false
        },
        {
          label: "“朕先给五百两做个最小可行样机（MVP），跑通了再谈追加！”",
          stampText: "先做原型",
          deltas: { treasury: -2, people: +4, authority: +6, order: +6 },
          reaction: "骗子一听只能拿五百两还要求当场验货，当晚就吓得连夜翻墙逃出了京城。",
          caughtLie: true
        }
      ]
    },

    m09_rats: {
      id: "m09_rats",
      title: "《户部惊报国库老鼠成精折》",
      senderTitle: "户部库官",
      senderName: "糊涂账",
      department: "年底平账",
      body:
        "十万火急！陛下，国库东侧粮仓与旧账房昨夜突遭天灾——不是火灾，是一群硕鼠成了精！它们不啃粮食专啃账本，还把三万两备荒白银咬碎叼进了地洞！请陛下恩准就地核销坏账！",
      workplaceNote:
        "【职场映射】年底大审计前三天，仓库突然“意外起火/服务器硬盘集体损坏”，领导顺理成章申请把亏空全部核销。",
      isLying: true,
      spyReport:
        "【实锤欺君】银子还能被老鼠叼进洞？！糊涂账上个月赌输了三万两，故意抓了几只野鼠扔进账房撕纸片，想演一出“火烧天下粮仓”平账。",
      historyFact:
        "清代真事：古代“临查失火/鼠咬”是标准贪腐平账套路。清代户部银库每次皇帝宣布大清查，前几天大概率会莫名其妙着火或丢账本，被称为“库丁平账术”。",
      options: [
        {
          label: "“老鼠真厉害！传刑部带猫和撬棍把墙拆了，少一两银子拿你肉补！”",
          stampText: "拆墙追赃",
          deltas: { treasury: +16, people: +6, authority: +10, order: +14 },
          reaction: "撬棍一砸，地砖底下整整齐齐码着三万两官银！糊涂账磕头如捣蒜，国库立刻回血。",
          caughtLie: true
        },
        {
          label: "“妖孽横行，真是气运不顺！准予核销，再请道士做法事驱鼠。”",
          stampText: "核销驱鼠",
          deltas: { treasury: -16, people: -8, authority: -10, order: -14 },
          reaction: "从此全朝官仓鼠患爆发，今天老鼠吃盐，明天老鼠吞军饷，国库账本越来越薄。",
          caughtLie: false
        },
        {
          label: "“不准核销！封你为‘御猫大将军’，抓不够一万只老鼠不许出库房！”",
          stampText: "亲自抓鼠",
          deltas: { treasury: +4, people: +8, authority: +6, order: +4 },
          reaction: "糊涂账被迫带着全库小吏蹲墙角抓了半个月老鼠，实在受不了终于主动坦白了亏空。",
          caughtLie: true
        }
      ]
    }
  };

  /**
   * 第 6 折（蝴蝶效应）：根据第 2 折《工部修河》的抉择动态生成后续奏折
   */
  function buildRiverAftermathMemorial(flags) {
    if (flags && flags.river_honest_fixed) {
      return {
        id: "m07_river_aftermath",
        title: "《河道急报：百年特大洪峰安然过境折》",
        senderTitle: "河南巡按",
        senderName: "铁面清",
        department: "蝴蝶效应 · 善果",
        body:
          "捷报！今年秋汛百年未遇，洪峰拍岸三丈！万幸陛下月初派锦衣卫紧盯修河，十万两银子全砸在了真石头上！新修大堤纹丝不动，沿河百万百姓家宅无恙，正沿堤焚香叩谢天恩！",
        workplaceNote:
          "【蝴蝶效应回响】当初砍掉水分、狠抓落地交付的项目，在真正的高峰大考中抗住了！",
        isLying: false,
        spyReport:
          "【忠良核实】百姓确实在自发立碑颂德！甚至还有几家本地乡绅主动凑了一万两助饷谢恩，工部那帮老油条再也不敢糊弄了。",
        historyFact:
          "历史真事：康熙朝靳辅、陈潢治河之所以能成千古名局，关键就是“核实工程款 + 严查克扣”，省下的银子比乱拨十倍都管用。",
        options: [
          {
            label: "“赏！有功民夫和巡按重赏，将工部督查制度写入大明律！”",
            stampText: "重赏立规",
            deltas: { treasury: -4, people: +18, authority: +14, order: +14 },
            reaction: "治河模式推广全国，基建偷工减料的风气彻底扭转。",
            caughtLie: false
          },
          {
            label: "“甚慰！顺便把乡绅凑的助饷收进国库，给边军买冬衣。”",
            stampText: "甚慰节流",
            deltas: { treasury: +10, people: +10, authority: +8, order: +6 },
            reaction: "既稳住了民心，又白赚一笔军费，大臣们暗赞皇上太会过日子。",
            caughtLie: false
          },
          {
            label: "“顺便再翻查工部旧账，看看前几年是谁吃空了河堤！”",
            stampText: "倒查十年",
            deltas: { treasury: +14, people: +8, authority: +10, order: +12 },
            reaction: "追回往年河工回扣一大笔，工部侍郎当晚递了病假条不敢上朝。",
            caughtLie: true
          }
        ]
      };
    }

    if (flags && flags.river_corrupt_funded) {
      return {
        id: "m07_river_aftermath",
        title: "《八百里急递：黄河决口淹没三州折》",
        senderTitle: "河南巡按",
        senderName: "铁面清",
        department: "蝴蝶效应 · 恶果",
        body:
          "陛下大事不好！昨日秋汛一来，工部号称花了三十万两修的新堤竟如纸糊般一冲即溃！查点现场才发现全是碎砖烂泥，三州十余万百姓流离失所！工部尚书钱如流却正忙着在京城办乔迁宴！",
        workplaceNote:
          "【蝴蝶效应回响】当初痛快批了水分预算却没做验收，线上出大事故后，锅全扣回老板自己头上。",
        isLying: false,
        spyReport:
          "【绝密加急】钱如流果然把修河款全分了！百姓现在指着京城方向骂，若不立刻抄家赈灾，流民随时会揭竿而起！",
        historyFact:
          "明清真事：历史上的“豆腐渣河工”往往引发连环灾难——越拨款越决口，越决口越催饷，最后把大明财政活活拖垮。",
        options: [
          {
            label: "“抄钱如流全家！家产全数充作赈灾银，十日内不到位提头来见！”",
            stampText: "抄家赈灾",
            deltas: { treasury: +14, people: +12, authority: +10, order: +12 },
            reaction: "从钱府地窖挖出二十万两现银直接拉去灾区，民怨瞬间平息大半，百官瑟瑟发抖。",
            caughtLie: true
          },
          {
            label: "“速从国库再挤十万两救灾，工部先记过留用！”",
            stampText: "赔钱息事",
            deltas: { treasury: -16, people: +4, authority: -10, order: -10 },
            reaction: "国库雪上加霜，钱如流逃过一劫，全朝贪官纷纷学会了“反正皇上不会杀头”。",
            caughtLie: false
          },
          {
            label: "“着礼部下罪己诏祈雨退水，灾民原地自救！”",
            stampText: "下诏画饼",
            deltas: { treasury: 0, people: -22, authority: -14, order: -12 },
            reaction: "一纸空文根本挡不住洪水，灾区彻底沸腾，流民队伍已开始向京畿集结！",
            caughtLie: false
          }
        ]
      };
    }

    // river_unfunded
    return {
      id: "m07_river_aftermath",
      title: "《急报：河堤失修溃决，百姓哭诉无门折》",
      senderTitle: "河南巡按",
      senderName: "铁面清",
      department: "蝴蝶效应 · 拖延代价",
      body:
        "陛下！月初工部乞银修河被朝廷搁置，如今秋汛暴涨，旧堤年久失修彻底垮塌！虽无巨额贪墨，但两岸良田被淹数万顷，乡民纷纷质疑朝廷为何见死不救！",
      workplaceNote:
        "【蝴蝶效应回响】为了省预算一刀切砍掉所有维护成本，结果小隐患拖成了大停服。",
      isLying: false,
      spyReport:
        "【忠良核实】钱如流趁机在朝堂背后甩锅：“当初我要银子皇上不给，现在淹了可别怪我。”必须速断！",
      historyFact:
        "崇祯朝真事：明末许多灾变并非最初无救，而是国库窘迫、一再拖延拨款，最后被迫掏出十倍军费去平定灾后民变。",
      options: [
        {
          label: "“朕即刻开内帑自掏腰包赈灾，同时重核工部真实造价！”",
          stampText: "内帑救民",
          deltas: { treasury: -10, people: +14, authority: +10, order: +8 },
          reaction: "皇帝带头掏私房钱救灾，百姓感念，工部也不好意思再虚报天价预算。",
          caughtLie: false
        },
        {
          label: "“命就近大户富商捐粮救灾，朝廷赐匾表彰！”",
          stampText: "富商捐输",
          deltas: { treasury: +2, people: +4, authority: -4, order: -4 },
          reaction: "富商肉痛地凑了些粮食勉强稳住局面，但皇室威信暗暗掉了几分。",
          caughtLie: false
        },
        {
          label: "“全推给钱如流！斥责工部预案不力，拖出去打三十板！”",
          stampText: "甩锅打板",
          deltas: { treasury: 0, people: -12, authority: -8, order: -8 },
          reaction: "虽然打了尚书解气，但洪水没退、粮食没到，灾民依旧在骂朝廷不干实事。",
          caughtLie: false
        }
      ]
    };
  }

  /**
   * 第 8 折（终局大戏）：根据玩家前 7 折真实作为动态生成
   */
  function buildFinaleMemorial(state) {
    const lies = state.liesCaught || 0;
    const customCount = state.customCount || 0;
    const avg = Math.round(
      (state.stats.treasury + state.stats.people + state.stats.authority + state.stats.order) / 4
    );

    const styleDesc =
      lies >= 3
        ? "皇上火眼金睛，专拆虚报假账，如今各部大臣上折子前手都在抖"
        : avg >= 60
        ? "皇上恩威并施，朝堂运转颇有气象"
        : "皇上批折子全凭心情，满朝文武每天都在猜圣意";

    const brushDesc =
      customCount > 0
        ? `更听说皇上曾亲笔写下 ${customCount} 道奇绝御批，已在京城茶馆传成段子！`
        : "百官还以为皇上只会盖几个固定印章，个个心里藏着小九九呢！";

    return {
      id: "m10_rumor",
      title: "《司礼监密奏：满朝私议圣上风评折》",
      senderTitle: "掌印太监",
      senderName: "小德子",
      department: "终局大考",
      body:
        `奴才昨晚在茶楼外听见几位大臣醉后吐真言：都说“${styleDesc}”。${brushDesc}\n如今第一年大考将尽，百官都在等陛下最后一道定调诏书：明年朝廷究竟往哪儿走？`,
      workplaceNote:
        "【职场映射】年度绩效面谈最后五分钟，老板给来年全公司定总基调的时候到了。",
      isLying: false,
      spyReport:
        "【绝密核实】小德子这次没添油加醋！这最后一道诏书将直接决定你留给后世的庙号与风评。",
      historyFact:
        "雍正真事：雍正登基第一年就是靠雷厉风行的“朱批直击要害 + 耗羡归公改革”，在短短几年内把康熙末年亏空的国库重新填满。",
      options: [
        {
          label: "“下旨：明年严查亏空、减免民赋、不准内卷虚报！”",
          stampText: "清正兴邦",
          deltas: { treasury: +6, people: +12, authority: +10, order: +12 },
          reaction: "诏书贴出宫门，百姓欢呼雀跃，清流振奋，贪官连夜收拾行李准备自首。",
          caughtLie: false
        },
        {
          label: "“下旨：朕即天意！今后大明只听朕一人，谁废话就抄谁！”",
          stampText: "铁腕独断",
          deltas: { treasury: +10, people: -4, authority: +16, order: +6 },
          reaction: "百官齐刷刷五体投地，无人敢再耍滑头，只是朝堂上下安静得有些瘆人。",
          caughtLie: false
        },
        {
          label: "“下旨：辛苦一年了，全朝连放十天大假，明年再卷！”",
          stampText: "天下同休",
          deltas: { treasury: -6, people: +16, authority: +6, order: +2 },
          reaction: "圣旨一出太和殿当场爆发出欢呼，打工人大臣们感动得直接把朝冠抛上了天！",
          caughtLie: false
        }
      ]
    };
  }

  const EARLY_ENDINGS = {
    treasury: {
      title: "穷得只剩煤山 · 破产帝",
      statusTag: "国库归零 · 提前退朝",
      subtitle: "国库银子彻底花光，连御膳房的咸菜都赊不来了，文武百官发不出工资集体请病假。"
    },
    people: {
      title: "流民围宫 · 民怨帝",
      statusTag: "民心归零 · 提前退朝",
      subtitle: "百姓彻底忍无可忍，举着扁担和空粮袋围住了午门，要求皇上出来给个说法。"
    },
    authority: {
      title: "架空傀儡 · 吉祥物帝",
      statusTag: "皇权归零 · 提前退朝",
      subtitle: "大臣们把你当成毫无存在感的盖章工具人，连太监发工资都不用问你意见了。"
    },
    order: {
      title: "满朝皆贼 · 甩锅帝",
      statusTag: "朝纲归零 · 提前退朝",
      subtitle: "公文全是胶水祥瑞和老鼠成精，整个朝廷彻底变成大型草台班子，系统原地崩溃。"
    }
  };

  function evaluateFinalTitle(state) {
    const s = state.stats;
    const avg = (s.treasury + s.people + s.authority + s.order) / 4;
    if (state.liesCaught >= 4 && avg >= 60) {
      return {
        title: "火眼金睛 · 雍正再世",
        subtitle: "所有欺君小把戏在你面前通通原形毕露，百官看到你的朱批就腿软，堪称反内卷防忽悠第一明君！"
      };
    }
    if (s.people >= 75 && avg >= 58) {
      return {
        title: "打工人福音 · 仁德圣宗",
        subtitle: "你最懂底下人的苦，既杀贪官又准带薪休假，百姓和实干派把你的画像供在了家门口！"
      };
    }
    if (s.treasury >= 75 && s.authority >= 65) {
      return {
        title: "铁血抠门 · 搞钱太祖",
        subtitle: "一分预算掰成八瓣花，谁画饼就抄谁家，硬生生把快见底的国库盘成了日不落钱庄！"
      };
    }
    if (avg >= 55) {
      return {
        title: "稳中求胜 · 端水高宗",
        subtitle: "在一群戏精大臣的夹缝里把四维平衡得稳稳当当，成功度过高压第一年！"
      };
    }
    return {
      title: "荒诞乐子 · 整活废帝",
      subtitle: "虽然朝政被你批得鸡飞狗跳，但你留下的段子够全京城茶馆讲一百年！"
    };
  }

  global.ZOUZHE_DATA = {
    INITIAL_STATS: INITIAL_STATS,
    STAT_META: STAT_META,
    MAX_TURNS: MAX_TURNS,
    INITIAL_SPY_TOKENS: INITIAL_SPY_TOKENS,
    INITIAL_BRUSH_TOKENS: INITIAL_BRUSH_TOKENS,
    MEMORIALS: MEMORIALS,
    EARLY_ENDINGS: EARLY_ENDINGS,
    buildRiverAftermathMemorial: buildRiverAftermathMemorial,
    buildFinaleMemorial: buildFinaleMemorial,
    evaluateFinalTitle: evaluateFinalTitle
  };
})(window);
