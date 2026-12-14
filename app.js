/**
 * 御笔朱批 · 奇葩奏折模拟器 — 状态机、混合 AI 引擎与战报长图生成
 */
(function (global) {
  "use strict";

  var DATA = global.ZOUZHE_DATA;
  var STORAGE_KEY_API = "zouzhe_demo_api_config_v1";

  /* ==================== 1. Web Audio API 轻量音效合成 ==================== */
  var SoundFX = (function () {
    var ctx = null;
    var muted = false;

    function ensureCtx() {
      if (muted) return null;
      if (!ctx) {
        var AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (AudioCtx) {
          ctx = new AudioCtx();
        }
      }
      if (ctx && ctx.state === "suspended") {
        ctx.resume().catch(function () {});
      }
      return ctx;
    }

    function playStamp() {
      var c = ensureCtx();
      if (!c) return;
      var now = c.currentTime;
      var osc = c.createOscillator();
      var gain = c.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.11);
      gain.gain.setValueAtTime(0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    }

    function playUnfold() {
      var c = ensureCtx();
      if (!c) return;
      var now = c.currentTime;
      var osc = c.createOscillator();
      var gain = c.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.08);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    }

    function playSpyReveal() {
      var c = ensureCtx();
      if (!c) return;
      var now = c.currentTime;
      [523.25, 659.25].forEach(function (freq, idx) {
        var osc = c.createOscillator();
        var gain = c.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.07);
        gain.gain.setValueAtTime(0.11, now + idx * 0.07);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.16);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(now + idx * 0.07);
        osc.stop(now + idx * 0.07 + 0.17);
      });
    }

    function playCollapse() {
      var c = ensureCtx();
      if (!c) return;
      var now = c.currentTime;
      [240, 180, 110].forEach(function (freq, idx) {
        var osc = c.createOscillator();
        var gain = c.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq, now + idx * 0.12);
        gain.gain.setValueAtTime(0.12, now + idx * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.22);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(now + idx * 0.12);
        osc.stop(now + idx * 0.12 + 0.23);
      });
    }

    return {
      isMuted: function () { return muted; },
      toggleMute: function () {
        muted = !muted;
        return muted;
      },
      playStamp: playStamp,
      playUnfold: playUnfold,
      playSpyReveal: playSpyReveal,
      playCollapse: playCollapse
    };
  })();

  /* ==================== 2. 游戏状态管理 ==================== */
  var state = null;
  var currentMemorial = null;
  var turnResolved = false;
  var spyCheckedThisTurn = false;
  var adTimer = null;

  function shuffleArray(arr) {
    var copy = arr.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function createInitialState() {
    var middlePool = shuffleArray([
      "m03_fart",
      "m04_leave",
      "m05_wheat",
      "m06_dream",
      "m08_ox",
      "m09_rats"
    ]);
    var schedule = [
      "m01_rain",
      "m02_river",
      middlePool[0],
      middlePool[1],
      middlePool[2],
      "__DYNAMIC_M07__",
      middlePool[3],
      "__DYNAMIC_M10__"
    ];

    return {
      turnIndex: 0,
      schedule: schedule,
      stats: {
        treasury: DATA.INITIAL_STATS.treasury,
        people: DATA.INITIAL_STATS.people,
        authority: DATA.INITIAL_STATS.authority,
        order: DATA.INITIAL_STATS.order
      },
      spyTokens: DATA.INITIAL_SPY_TOKENS,
      brushTokens: DATA.INITIAL_BRUSH_TOKENS,
      flags: {},
      liesCaught: 0,
      customCount: 0,
      history: [],
      collapsedKey: null,
      economics: {
        tokenCostYuan: 0,
        adRevenueYuan: 0,
        llmCalls: 0,
        localCalls: 0,
        adsWatched: 0
      }
    };
  }

  /* ==================== 3. API 配置读取与保存 ==================== */
  function loadApiConfig() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY_API);
      if (!raw) return { baseUrl: "", apiKey: "", model: "deepseek-chat" };
      var parsed = JSON.parse(raw);
      return {
        baseUrl: (parsed.baseUrl || "").trim(),
        apiKey: (parsed.apiKey || "").trim(),
        model: (parsed.model || "deepseek-chat").trim()
      };
    } catch (e) {
      return { baseUrl: "", apiKey: "", model: "deepseek-chat" };
    }
  }

  function saveApiConfig(cfg) {
    try {
      localStorage.setItem(STORAGE_KEY_API, JSON.stringify(cfg));
    } catch (e) {
      // ignore storage errors
    }
  }

  function hasRealApiConfig() {
    var cfg = loadApiConfig();
    return Boolean(cfg.baseUrl && cfg.apiKey);
  }

  /* ==================== 4. 80/20 混合【御笔亲批】引擎 ==================== */
  function clampDelta(n) {
    var num = Number(n) || 0;
    if (num > 20) return 20;
    if (num < -20) return -20;
    return Math.round(num);
  }

  function evaluateLocalCustomDecree(memorial, decreeText, curState) {
    var text = decreeText.trim();
    var shortQuote = text.length > 16 ? text.slice(0, 16) + "…" : text;

    var isPunish = /(抄家|斩|杀|革职|罢官|板子|打|流放|下狱|锦衣卫|查|滚|扣|罚|没收|抓|审)/.test(text);
    var isApprove = /(准奏|准|拨|给钱|银子|赏|加薪|加俸|放假|休假|批了|同意|好)/.test(text);
    var isStingy = /(没钱|画饼|自己想办法|自筹|不拨|滚蛋|驳回|一分没有|退下|少废话|多事)/.test(text);
    var isWorkHumor = /(摸鱼|内卷|加班|日报|周报|996|PPT|MVP|老板|打工人|笑死|离谱|蒸了|猫|呵呵)/.test(text);
    var isVerify = /(验|核实|当堂|拆|泡|热水|对质|暗访|账本|实话)/.test(text);

    var deltas = { treasury: 0, people: 0, authority: 0, order: 0 };
    var stampText = "御笔亲批";
    var reaction = "";
    var caughtLie = false;

    if (memorial.isLying) {
      if (isPunish || isVerify) {
        caughtLie = true;
        stampText = isVerify ? "当堂拆穿" : "严惩欺君";
        deltas = { treasury: 10, people: 8, authority: 12, order: 12 };
        reaction =
          memorial.senderTitle + memorial.senderName +
          "原本以为皇上好糊弄，没想到直接收到你亲笔写的“" + shortQuote +
          "”，当场吓得腿软跪地，把私藏的账本和银子全招了出来！";
        if (memorial.id === "m02_river") {
          curState.flags.river_honest_fixed = true;
        }
      } else if (isStingy) {
        stampText = "毒舌驳回";
        deltas = { treasury: 4, people: 2, authority: 8, order: 4 };
        reaction =
          "你龙飞凤舞甩过去一句“" + shortQuote + "”。" +
          memorial.senderName + "捧着折子一脸尴尬，原本准备好的套钱话术一句没用上，灰溜溜退出了偏殿。";
        if (memorial.id === "m02_river") {
          curState.flags.river_unfunded = true;
        }
      } else if (isApprove && !isPunish) {
        stampText = "糊涂照准";
        deltas = { treasury: -12, people: -8, authority: -8, order: -10 };
        reaction =
          memorial.senderName + "看到你的圣旨“" + shortQuote +
          "”，嘴角差点咧到耳根，转身就把你的话当尚方宝剑去捞油水了！";
        if (memorial.id === "m02_river") {
          curState.flags.river_corrupt_funded = true;
        }
      } else {
        stampText = "奇葩圣旨";
        deltas = { treasury: 2, people: 4, authority: 6, order: 2 };
        reaction =
          "你的神来之笔“" + shortQuote + "”把" + memorial.senderName +
          "整不会了，大臣对着墨迹琢磨半天不敢再造次，朝堂群臣笑作一团。";
        if (memorial.id === "m02_river") {
          curState.flags.river_unfunded = true;
        }
      }
    } else {
      // 忠良/真实折子（如翰林请假、总督做梦、蝴蝶效应、终局）
      if (isApprove || isWorkHumor) {
        stampText = isWorkHumor ? "反卷明君" : "恩准特批";
        deltas = { treasury: -4, people: 14, authority: 10, order: 8 };
        reaction =
          memorial.senderName + "读到你的亲笔朱批“" + shortQuote +
          "”，瞬间破防感叹皇上居然这么懂打工人，全朝实干派士气大振！";
      } else if (isPunish) {
        stampText = "冤杀忠良";
        deltas = { treasury: 2, people: -12, authority: -6, order: -10 };
        reaction =
          memorial.senderName + "明明没撒谎，却挨了句“" + shortQuote +
          "”，老实人当场心凉半截，满朝实干官吏纷纷开始消极摸鱼。";
      } else {
        stampText = "毒舌安抚";
        deltas = { treasury: 2, people: 6, authority: 6, order: 4 };
        reaction =
          "你随手批了句“" + shortQuote + "”，既没多花银子又稳住了场面，" +
          memorial.senderName + "捧着折子连连叩首谢恩。";
      }
    }

    // 如果玩家前面已经查了锦衣卫且抓对人，额外加一点皇权
    if (spyCheckedThisTurn && caughtLie) {
      deltas.authority = clampDelta(deltas.authority + 3);
    }

    return {
      stampText: stampText,
      reaction: reaction,
      deltas: deltas,
      caughtLie: caughtLie,
      usedRealLlm: false
    };
  }

  async function evaluateCustomDecree(memorial, decreeText, curState) {
    var cfg = loadApiConfig();
    if (!cfg.baseUrl || !cfg.apiKey) {
      return evaluateLocalCustomDecree(memorial, decreeText, curState);
    }

    var endpoint = cfg.baseUrl.replace(/\/+$/, "") + "/chat/completions";
    var systemPrompt =
      "你是古代宫廷荒诞黑色幽默游戏《御笔朱批》的朝堂推演裁判。" +
      "请根据奏折信息、大臣是否欺君、以及玩家手写的自由朱批，输出严格 JSON（不要 Markdown 代码块）：" +
      '{"stampText":"4字以内朱批印章","reaction":"60字以内大臣戏剧化反应","deltas":{"treasury":整数-20到20,"people":整数-20到20,"authority":整数-20到20,"order":整数-20到20},"caughtLie":布尔值}。';

    var userPrompt =
      "奏折标题：" + memorial.title +
      "\n上奏人：" + memorial.senderTitle + " " + memorial.senderName +
      "\n奏折正文：" + memorial.body +
      "\n真实底细：" + (memorial.isLying ? "正在欺君撒谎：" : "实情忠良：") + memorial.spyReport +
      "\n皇上亲笔朱批：" + decreeText;

    try {
      var res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + cfg.apiKey
        },
        body: JSON.stringify({
          model: cfg.model || "deepseek-chat",
          temperature: 0.7,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt }
          ]
        })
      });

      if (!res.ok) {
        throw new Error("HTTP " + res.status);
      }

      var json = await res.json();
      var content = json.choices && json.choices[0] && json.choices[0].message && json.choices[0].message.content;
      if (!content) throw new Error("Empty LLM content");

      var clean = content.replace(/```json\s*/gi, "").replace(/```/g, "").trim();
      var parsed = JSON.parse(clean);
      var result = {
        stampText: String(parsed.stampText || "御笔亲批").slice(0, 6),
        reaction: String(parsed.reaction || "大臣看罢朱批，神色大变！"),
        deltas: {
          treasury: clampDelta(parsed.deltas && parsed.deltas.treasury),
          people: clampDelta(parsed.deltas && parsed.deltas.people),
          authority: clampDelta(parsed.deltas && parsed.deltas.authority),
          order: clampDelta(parsed.deltas && parsed.deltas.order)
        },
        caughtLie: Boolean(parsed.caughtLie && memorial.isLying),
        usedRealLlm: true
      };

      // 对修河蝴蝶效应设置兜底旗标
      if (memorial.id === "m02_river" && !curState.flags.river_honest_fixed && !curState.flags.river_corrupt_funded && !curState.flags.river_unfunded) {
        if (result.caughtLie) curState.flags.river_honest_fixed = true;
        else if (result.deltas.treasury <= -10) curState.flags.river_corrupt_funded = true;
        else curState.flags.river_unfunded = true;
      }

      return result;
    } catch (err) {
      showToast("真实 API 调用受限，已无缝切回本地推演引擎");
      return evaluateLocalCustomDecree(memorial, decreeText, curState);
    }
  }

  /* ==================== 5. DOM 引用与 UI 渲染 ==================== */
  var els = {
    screenTitle: document.getElementById("screen-title"),
    screenCourt: document.getElementById("screen-court"),
    screenEnding: document.getElementById("screen-ending"),

    btnStartGame: document.getElementById("btn-start-game"),
    btnTitleSettings: document.getElementById("btn-title-settings"),
    btnTitleSound: document.getElementById("btn-title-sound"),

    turnBadge: document.getElementById("turn-badge"),
    spyCount: document.getElementById("spy-count"),
    brushCount: document.getElementById("brush-count"),
    btnToggleEcon: document.getElementById("btn-toggle-econ"),
    btnCourtSound: document.getElementById("btn-court-sound"),
    btnCourtSettings: document.getElementById("btn-court-settings"),

    econDrawer: document.getElementById("econ-drawer"),
    econModeTag: document.getElementById("econ-mode-tag"),
    econCost: document.getElementById("econ-cost"),
    econRev: document.getElementById("econ-rev"),
    econNet: document.getElementById("econ-net"),
    econDetail: document.getElementById("econ-detail"),

    memorialCard: document.getElementById("memorial-card"),
    memorialDept: document.getElementById("memorial-dept"),
    btnWorkplaceToggle: document.getElementById("btn-workplace-toggle"),
    memorialTitle: document.getElementById("memorial-title"),
    memorialSender: document.getElementById("memorial-sender"),
    memorialBody: document.getElementById("memorial-body"),
    workplaceBox: document.getElementById("workplace-box"),
    workplaceText: document.getElementById("workplace-text"),

    btnSpyCheck: document.getElementById("btn-spy-check"),
    spyBtnCost: document.getElementById("spy-btn-cost"),
    spyReportBox: document.getElementById("spy-report-box"),
    spyVerdictBadge: document.getElementById("spy-verdict-badge"),
    spyReportText: document.getElementById("spy-report-text"),

    stampOverlay: document.getElementById("stamp-overlay"),
    stampSealText: document.getElementById("stamp-seal-text"),

    outcomeCard: document.getElementById("outcome-card"),
    outcomeLieTag: document.getElementById("outcome-lie-tag"),
    outcomeReaction: document.getElementById("outcome-reaction"),
    outcomeDeltas: document.getElementById("outcome-deltas"),
    outcomeHistoryFact: document.getElementById("outcome-history-fact"),
    btnNextTurn: document.getElementById("btn-next-turn"),

    actionDock: document.getElementById("action-dock"),
    deterministicOptions: document.getElementById("deterministic-options"),
    btnCustomBrush: document.getElementById("btn-custom-brush"),
    brushBtnBadge: document.getElementById("brush-btn-badge"),

    endingStatusTag: document.getElementById("ending-status-tag"),
    endingTitle: document.getElementById("ending-title"),
    endingSubtitle: document.getElementById("ending-subtitle"),
    endingStatsGrid: document.getElementById("ending-stats-grid"),
    endingLiesCaught: document.getElementById("ending-lies-caught"),
    endingCustomCount: document.getElementById("ending-custom-count"),
    endingEconNet: document.getElementById("ending-econ-net"),
    endingBestQuote: document.getElementById("ending-best-quote"),
    endingBestContext: document.getElementById("ending-best-context"),
    btnExportPoster: document.getElementById("btn-export-poster"),
    btnCopyReport: document.getElementById("btn-copy-report"),
    btnReplay: document.getElementById("btn-replay"),

    modalBrush: document.getElementById("modal-brush"),
    btnCloseBrush: document.getElementById("btn-close-brush"),
    brushInput: document.getElementById("brush-input"),
    brushEngineStatus: document.getElementById("brush-engine-status"),
    brushCharCount: document.getElementById("brush-char-count"),
    btnSubmitBrush: document.getElementById("btn-submit-brush"),

    modalAd: document.getElementById("modal-ad"),
    btnCloseAd: document.getElementById("btn-close-ad"),
    adSimStatus: document.getElementById("ad-sim-status"),
    adProgressBar: document.getElementById("ad-progress-bar"),
    btnWatchAd: document.getElementById("btn-watch-ad"),

    modalSettings: document.getElementById("modal-settings"),
    btnCloseSettings: document.getElementById("btn-close-settings"),
    inputApiBase: document.getElementById("input-api-base"),
    inputApiKey: document.getElementById("input-api-key"),
    inputApiModel: document.getElementById("input-api-model"),
    btnClearSettings: document.getElementById("btn-clear-settings"),
    btnSaveSettings: document.getElementById("btn-save-settings"),

    toast: document.getElementById("toast")
  };

  var toastTimer = null;
  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      els.toast.classList.add("hidden");
    }, 2400);
  }

  function switchScreen(name) {
    els.screenTitle.classList.remove("active");
    els.screenCourt.classList.remove("active");
    els.screenEnding.classList.remove("active");
    if (name === "title") els.screenTitle.classList.add("active");
    else if (name === "court") els.screenCourt.classList.add("active");
    else if (name === "ending") els.screenEnding.classList.add("active");
  }

  function updateSoundLabels() {
    var muted = SoundFX.isMuted();
    els.btnTitleSound.textContent = muted ? "🔇 音效：关" : "🔊 音效：开";
    els.btnCourtSound.textContent = muted ? "🔇" : "🔊";
  }

  function renderEconomics() {
    if (!state) return;
    var cost = state.economics.tokenCostYuan;
    var rev = state.economics.adRevenueYuan;
    var net = rev - cost;

    els.econCost.textContent = "¥" + cost.toFixed(4);
    els.econRev.textContent = "¥" + rev.toFixed(4);
    els.econNet.textContent = (net >= 0 ? "+¥" : "-¥") + Math.abs(net).toFixed(4);
    els.econNet.className = net >= 0 ? "text-jade" : "";
    els.econModeTag.textContent = hasRealApiConfig() ? "真实 LLM API 模式" : "本地零成本推演";
    els.econDetail.textContent =
      "本局：确定性选项 0 成本｜AI 亲批 " +
      (state.economics.llmCalls + state.economics.localCalls) +
      " 次｜模拟广告 " + state.economics.adsWatched + " 次";
  }

  function renderStats(deltas) {
    var keys = ["treasury", "people", "authority", "order"];
    keys.forEach(function (k) {
      var val = state.stats[k];
      var valEl = document.getElementById("val-" + k);
      var barEl = document.getElementById("bar-" + k);
      var anchorEl = document.getElementById("delta-" + k);

      valEl.textContent = val;
      barEl.style.width = val + "%";
      if (val <= 20) barEl.classList.add("danger");
      else barEl.classList.remove("danger");

      if (deltas && deltas[k]) {
        var badge = document.createElement("span");
        badge.className = "float-delta " + (deltas[k] > 0 ? "pos" : "neg");
        badge.textContent = (deltas[k] > 0 ? "+" : "") + deltas[k];
        anchorEl.appendChild(badge);
        setTimeout(function () {
          if (badge.parentNode) badge.parentNode.removeChild(badge);
        }, 1350);
      }
    });
  }

  function renderHeaderTokens() {
    els.turnBadge.textContent = "崇祯元年 · 第 " + (state.turnIndex + 1) + "/" + DATA.MAX_TURNS + " 折";
    els.spyCount.textContent = state.spyTokens;
    els.brushCount.textContent = state.brushTokens;
    els.brushBtnBadge.textContent = state.brushTokens > 0 ? "余 " + state.brushTokens + " 令" : "看广告+1令";
  }

  function getMemorialForTurn(idx) {
    var key = state.schedule[idx];
    if (key === "__DYNAMIC_M07__") {
      return DATA.buildRiverAftermathMemorial(state.flags);
    }
    if (key === "__DYNAMIC_M10__") {
      return DATA.buildFinaleMemorial(state);
    }
    return DATA.MEMORIALS[key];
  }

  function loadCurrentTurn() {
    turnResolved = false;
    spyCheckedThisTurn = false;
    currentMemorial = getMemorialForTurn(state.turnIndex);

    renderHeaderTokens();
    renderStats(null);
    renderEconomics();

    // 重置奏折动画与显示
    els.memorialCard.style.animation = "none";
    void els.memorialCard.offsetWidth;
    els.memorialCard.style.animation = "";

    els.memorialDept.textContent = currentMemorial.department;
    els.memorialTitle.textContent = currentMemorial.title;
    els.memorialSender.textContent = "上奏臣子：" + currentMemorial.senderTitle + " · " + currentMemorial.senderName;
    els.memorialBody.textContent = currentMemorial.body;

    // 职场黑话面板默认收起
    els.workplaceText.textContent = currentMemorial.workplaceNote;
    els.workplaceBox.classList.add("hidden");
    els.btnWorkplaceToggle.classList.remove("active");

    // 锦衣卫查账重置
    els.spyReportBox.classList.add("hidden");
    els.btnSpyCheck.classList.remove("hidden");
    if (state.spyTokens > 0) {
      els.btnSpyCheck.disabled = false;
      els.spyBtnCost.textContent = "(消耗 1 密探令 · 余 " + state.spyTokens + ")";
    } else {
      els.btnSpyCheck.disabled = true;
      els.spyBtnCost.textContent = "(密探令已用尽，靠圣上眼力！)";
    }

    // 隐藏印章与结果卡，显示操作区
    els.stampOverlay.classList.add("hidden");
    els.outcomeCard.classList.add("hidden");
    els.actionDock.classList.remove("hidden");

    // 渲染 3 个确定性选项
    els.deterministicOptions.innerHTML = "";
    currentMemorial.options.forEach(function (opt) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-btn";

      var labelSpan = document.createElement("span");
      labelSpan.textContent = opt.label;

      var stampSpan = document.createElement("span");
      stampSpan.className = "option-stamp-preview";
      stampSpan.textContent = opt.stampText;

      btn.appendChild(labelSpan);
      btn.appendChild(stampSpan);
      btn.addEventListener("click", function () {
        resolveTurn({
          stampText: opt.stampText,
          reaction: opt.reaction,
          deltas: opt.deltas,
          setFlag: opt.setFlag || null,
          caughtLie: Boolean(opt.caughtLie),
          isCustom: false,
          quoteText: opt.label,
          usedRealLlm: false
        });
      });

      els.deterministicOptions.appendChild(btn);
    });

    // 滚动回顶部
    var mainEl = els.screenCourt.querySelector(".court-main");
    if (mainEl) mainEl.scrollTop = 0;

    SoundFX.playUnfold();
  }

  /* ==================== 6. 回合结算与状态机流转 ==================== */
  function resolveTurn(outcome) {
    if (turnResolved) return;
    turnResolved = true;

    // 触发印章敲击音效与动画
    SoundFX.playStamp();
    els.stampSealText.textContent = outcome.stampText;
    els.stampOverlay.classList.remove("hidden");
    els.stampSealText.style.animation = "none";
    void els.stampSealText.offsetWidth;
    els.stampSealText.style.animation = "";

    // 禁止继续查账
    els.btnSpyCheck.disabled = true;

    // 旗标与欺君计数
    if (outcome.setFlag) {
      state.flags[outcome.setFlag] = true;
    }
    if (outcome.caughtLie) {
      state.liesCaught += 1;
    }
    if (outcome.isCustom) {
      state.customCount += 1;
      if (outcome.usedRealLlm) {
        state.economics.llmCalls += 1;
        state.economics.tokenCostYuan += 0.0018;
      } else {
        state.economics.localCalls += 1;
        state.economics.tokenCostYuan += 0.0012; // 真实 Flash 估算账本展示
      }
    }

    // 扣减/更新四维数值（0..100）
    var keys = ["treasury", "people", "authority", "order"];
    var collapsedStat = null;
    keys.forEach(function (k) {
      var d = (outcome.deltas && outcome.deltas[k]) || 0;
      var next = Math.max(0, Math.min(100, state.stats[k] + d));
      state.stats[k] = next;
      if (next <= 0 && !collapsedStat) {
        collapsedStat = k;
      }
    });
    state.collapsedKey = collapsedStat;

    // 记录历史日志
    state.history.push({
      turn: state.turnIndex + 1,
      title: currentMemorial.title,
      stampText: outcome.stampText,
      quoteText: outcome.quoteText,
      isCustom: outcome.isCustom,
      caughtLie: outcome.caughtLie
    });

    renderHeaderTokens();
    renderStats(outcome.deltas);
    renderEconomics();

    // 渲染结果卡
    els.outcomeReaction.textContent = outcome.reaction;
    if (outcome.caughtLie) {
      els.outcomeLieTag.classList.remove("hidden");
    } else {
      els.outcomeLieTag.classList.add("hidden");
    }

    els.outcomeDeltas.innerHTML = "";
    keys.forEach(function (k) {
      var d = (outcome.deltas && outcome.deltas[k]) || 0;
      if (d !== 0) {
        var pill = document.createElement("span");
        pill.className = "delta-pill " + (d > 0 ? "pos" : "neg");
        pill.textContent = DATA.STAT_META[k].icon + " " + DATA.STAT_META[k].label + " " + (d > 0 ? "+" : "") + d;
        els.outcomeDeltas.appendChild(pill);
      }
    });

    els.outcomeHistoryFact.textContent = currentMemorial.historyFact;

    if (state.collapsedKey) {
      els.btnNextTurn.textContent = "⚠️ 朝局崩盘 · 查看退朝实录 →";
      SoundFX.playCollapse();
    } else if (state.turnIndex >= DATA.MAX_TURNS - 1) {
      els.btnNextTurn.textContent = "📜 批阅圆满 · 查看圣上起居注 →";
    } else {
      els.btnNextTurn.textContent = "呈递下一道奏折 (" + (state.turnIndex + 2) + "/" + DATA.MAX_TURNS + ") →";
    }

    els.actionDock.classList.add("hidden");
    els.outcomeCard.classList.remove("hidden");

    setTimeout(function () {
      els.outcomeCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 80);
  }

  function advanceTurn() {
    if (state.collapsedKey || state.turnIndex >= DATA.MAX_TURNS - 1) {
      showEndingScreen();
      return;
    }
    state.turnIndex += 1;
    loadCurrentTurn();
  }

  /* ==================== 7. 结局战报与长图生成 ==================== */
  function pickBestQuote() {
    if (!state.history.length) {
      return { quote: "朕知道了，全部退下！", context: "早朝实录" };
    }
    // 优先挑玩家自己手写的自由御批，其次挑识破欺君的朱批
    for (var i = state.history.length - 1; i >= 0; i--) {
      if (state.history[i].isCustom) {
        return {
          quote: "「" + state.history[i].quoteText + "」",
          context: "亲笔御批于 " + state.history[i].title
        };
      }
    }
    for (var j = 0; j < state.history.length; j++) {
      if (state.history[j].caughtLie) {
        return {
          quote: "「" + state.history[j].quoteText + "」",
          context: "识破欺君于 " + state.history[j].title
        };
      }
    }
    var last = state.history[state.history.length - 1];
    return {
      quote: "「" + last.quoteText + "」",
      context: "御批于 " + last.title
    };
  }

  function showEndingScreen() {
    var titleInfo;
    if (state.collapsedKey) {
      var early = DATA.EARLY_ENDINGS[state.collapsedKey];
      els.endingStatusTag.textContent = early.statusTag;
      titleInfo = { title: early.title, subtitle: early.subtitle };
    } else {
      els.endingStatusTag.textContent = "八折圆满 · 崇祯元年大考收官";
      titleInfo = DATA.evaluateFinalTitle(state);
    }

    els.endingTitle.textContent = titleInfo.title;
    els.endingSubtitle.textContent = titleInfo.subtitle;

    els.endingStatsGrid.innerHTML = "";
    ["treasury", "people", "authority", "order"].forEach(function (k) {
      var card = document.createElement("div");
      card.className = "ending-stat-card";
      card.innerHTML =
        "<small>" + DATA.STAT_META[k].icon + " " + DATA.STAT_META[k].label + "</small>" +
        "<strong>" + state.stats[k] + "</strong>";
      els.endingStatsGrid.appendChild(card);
    });

    els.endingLiesCaught.textContent = state.liesCaught + " 次";
    els.endingCustomCount.textContent = state.customCount + " 道";
    var net = state.economics.adRevenueYuan - state.economics.tokenCostYuan;
    els.endingEconNet.textContent = (net >= 0 ? "+¥" : "-¥") + Math.abs(net).toFixed(4);

    var best = pickBestQuote();
    els.endingBestQuote.textContent = best.quote;
    els.endingBestContext.textContent = best.context;

    switchScreen("ending");
  }

  function wrapChineseText(ctx, text, maxWidth) {
    var lines = [];
    var paragraphs = String(text || "").split("\n");
    paragraphs.forEach(function (p) {
      var line = "";
      for (var i = 0; i < p.length; i++) {
        var ch = p[i];
        var test = line + ch;
        if (ctx.measureText(test).width > maxWidth && line.length > 0) {
          lines.push(line);
          line = ch;
        } else {
          line = test;
        }
      }
      if (line) lines.push(line);
    });
    return lines;
  }

  function exportPosterPng() {
    var canvas = document.createElement("canvas");
    canvas.width = 720;
    canvas.height = 1080;
    var ctx = canvas.getContext("2d");

    // 宣纸背景
    var bgGrad = ctx.createLinearGradient(0, 0, 0, 1080);
    bgGrad.addColorStop(0, "#faf3e3");
    bgGrad.addColorStop(1, "#ebd8b3");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 720, 1080);

    // 纵向朱丝栏暗纹
    ctx.strokeStyle = "rgba(184, 41, 37, 0.08)";
    ctx.lineWidth = 1;
    for (var x = 60; x < 700; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 40);
      ctx.lineTo(x, 1040);
      ctx.stroke();
    }

    // 外边框
    ctx.strokeStyle = "#b82925";
    ctx.lineWidth = 5;
    ctx.strokeRect(28, 28, 664, 1024);
    ctx.strokeStyle = "#b5842a";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(38, 38, 644, 1004);

    // 头部标签
    ctx.fillStyle = "#b5842a";
    ctx.font = "bold 22px serif";
    ctx.textAlign = "center";
    ctx.fillText("圣上起居注 · 大明朱批实录", 360, 96);

    // 印章
    ctx.save();
    ctx.translate(585, 130);
    ctx.rotate(-0.12);
    ctx.strokeStyle = "#b82925";
    ctx.lineWidth = 4;
    ctx.strokeRect(-48, -48, 96, 96);
    ctx.fillStyle = "#b82925";
    ctx.font = "bold 30px serif";
    ctx.textAlign = "center";
    ctx.fillText("御笔", 0, -4);
    ctx.fillText("朱批", 0, 32);
    ctx.restore();

    // 庙号大标题
    ctx.fillStyle = "#b82925";
    ctx.font = "bold 46px serif";
    ctx.textAlign = "center";
    ctx.fillText(els.endingTitle.textContent, 360, 196);

    // 副标题换行
    ctx.fillStyle = "#4d3e35";
    ctx.font = "24px sans-serif";
    var subLines = wrapChineseText(ctx, els.endingSubtitle.textContent, 560);
    var y = 250;
    subLines.slice(0, 4).forEach(function (line) {
      ctx.fillText(line, 360, y);
      y += 36;
    });

    // 四维框
    var keys = ["treasury", "people", "authority", "order"];
    var boxY = 415;
    keys.forEach(function (k, idx) {
      var bx = 62 + idx * 154;
      ctx.fillStyle = "#fffaf0";
      ctx.strokeStyle = "#c9aa78";
      ctx.lineWidth = 2;
      ctx.fillRect(bx, boxY, 136, 108);
      ctx.strokeRect(bx, boxY, 136, 108);

      ctx.fillStyle = "#66574c";
      ctx.font = "bold 20px sans-serif";
      ctx.fillText(DATA.STAT_META[k].label, bx + 68, boxY + 40);

      ctx.fillStyle = "#261e1a";
      ctx.font = "bold 36px sans-serif";
      ctx.fillText(String(state.stats[k]), bx + 68, boxY + 86);
    });

    // 战绩摘要
    ctx.fillStyle = "#261e1a";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText(
      "识破欺君 " + state.liesCaught + " 次   ·   自由御笔 " + state.customCount + " 道",
      360,
      585
    );

    // 金句卡片
    ctx.fillStyle = "#2b211d";
    ctx.fillRect(62, 625, 596, 250);
    ctx.fillStyle = "#d43832";
    ctx.fillRect(62, 625, 8, 250);

    ctx.textAlign = "left";
    ctx.fillStyle = "#f5d794";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText("本朝最具含金量朱批", 92, 668);

    ctx.fillStyle = "#fff8eb";
    ctx.font = "26px serif";
    var quoteLines = wrapChineseText(ctx, els.endingBestQuote.textContent, 535);
    var qy = 718;
    quoteLines.slice(0, 4).forEach(function (line) {
      ctx.fillText(line, 92, qy);
      qy += 38;
    });

    // 底部二维码占位/引导语
    ctx.textAlign = "center";
    ctx.fillStyle = "#66574c";
    ctx.font = "20px sans-serif";
    ctx.fillText("《御笔朱批 · 奇葩奏折模拟器》 · 专治职场欺君", 360, 965);
    ctx.font = "18px sans-serif";
    ctx.fillText("你也来试试批几道古代奇葩折子？", 360, 1002);

    try {
      var dataUrl = canvas.toDataURL("image/png");
      var a = document.createElement("a");
      a.href = dataUrl;
      a.download = "御笔朱批战报-" + Date.now() + ".png";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast("战报长图已生成并下载！");
    } catch (e) {
      showToast("长图生成受限，请用下方“复制战报文案”");
    }
  }

  /* ==================== 8. 事件绑定 ==================== */
  function startNewGame() {
    state = createInitialState();
    switchScreen("court");
    loadCurrentTurn();
  }

  els.btnStartGame.addEventListener("click", startNewGame);
  els.btnReplay.addEventListener("click", startNewGame);

  function handleSoundToggle() {
    SoundFX.toggleMute();
    updateSoundLabels();
  }
  els.btnTitleSound.addEventListener("click", handleSoundToggle);
  els.btnCourtSound.addEventListener("click", handleSoundToggle);

  els.btnToggleEcon.addEventListener("click", function () {
    els.econDrawer.classList.toggle("hidden");
  });

  els.btnWorkplaceToggle.addEventListener("click", function () {
    els.workplaceBox.classList.toggle("hidden");
    els.btnWorkplaceToggle.classList.toggle("active");
  });

  // 锦衣卫查底细
  els.btnSpyCheck.addEventListener("click", function () {
    if (turnResolved || spyCheckedThisTurn || state.spyTokens <= 0) return;
    state.spyTokens -= 1;
    spyCheckedThisTurn = true;
    renderHeaderTokens();

    els.spyVerdictBadge.textContent = currentMemorial.isLying ? "实锤欺君" : "忠良实情";
    els.spyVerdictBadge.className = "verdict-badge " + (currentMemorial.isLying ? "lying" : "honest");
    els.spyReportText.textContent = currentMemorial.spyReport;
    els.spyReportBox.classList.remove("hidden");
    els.btnSpyCheck.disabled = true;
    els.spyBtnCost.textContent = "(本折已查明)";
    SoundFX.playSpyReveal();
  });

  els.btnNextTurn.addEventListener("click", advanceTurn);

  // 打开自由【御笔亲批】弹窗或广告补令弹窗
  els.btnCustomBrush.addEventListener("click", function () {
    if (turnResolved) return;
    if (state.brushTokens <= 0) {
      els.adProgressBar.style.width = "0%";
      els.btnWatchAd.disabled = false;
      els.adSimStatus.textContent = "点击下方按钮模拟观看 3 秒广告：玩家获 +1 御笔令，开发者账本收入 +¥0.10";
      els.modalAd.classList.remove("hidden");
      return;
    }

    els.brushInput.value = "";
    els.brushCharCount.textContent = "0/140";
    els.brushEngineStatus.textContent = hasRealApiConfig()
      ? "当前：真实 LLM API 模式"
      : "当前：本地语义推演引擎 (零成本)";
    els.modalBrush.classList.remove("hidden");
  });

  els.btnCloseBrush.addEventListener("click", function () {
    els.modalBrush.classList.add("hidden");
  });

  els.brushInput.addEventListener("input", function () {
    els.brushCharCount.textContent = els.brushInput.value.length + "/140";
  });

  document.querySelectorAll(".chip-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      els.brushInput.value = btn.getAttribute("data-text") || "";
      els.brushCharCount.textContent = els.brushInput.value.length + "/140";
    });
  });

  els.btnSubmitBrush.addEventListener("click", async function () {
    var decree = els.brushInput.value.trim();
    if (!decree) {
      showToast("请先写一句朱批或点选快捷毒舌标签！");
      return;
    }
    if (state.brushTokens <= 0) return;

    els.btnSubmitBrush.disabled = true;
    els.btnSubmitBrush.textContent = "群臣推演反应中…";

    state.brushTokens -= 1;
    var res = await evaluateCustomDecree(currentMemorial, decree, state);

    els.btnSubmitBrush.disabled = false;
    els.btnSubmitBrush.textContent = "落笔盖印（消耗 1 御笔令）";
    els.modalBrush.classList.add("hidden");

    resolveTurn({
      stampText: res.stampText,
      reaction: res.reaction,
      deltas: res.deltas,
      caughtLie: res.caughtLie,
      isCustom: true,
      quoteText: decree,
      usedRealLlm: res.usedRealLlm
    });
  });

  // 模拟观看 3 秒激励广告
  els.btnCloseAd.addEventListener("click", function () {
    clearInterval(adTimer);
    els.modalAd.classList.add("hidden");
  });

  els.btnWatchAd.addEventListener("click", function () {
    els.btnWatchAd.disabled = true;
    var pct = 0;
    els.adSimStatus.textContent = "广告播放中… 3 秒后发放御笔令";
    clearInterval(adTimer);
    adTimer = setInterval(function () {
      pct += 10;
      els.adProgressBar.style.width = pct + "%";
      if (pct >= 100) {
        clearInterval(adTimer);
        state.brushTokens += 1;
        state.economics.adsWatched += 1;
        state.economics.adRevenueYuan += 0.10;
        renderHeaderTokens();
        renderEconomics();
        els.modalAd.classList.add("hidden");
        showToast("领到 +1 御笔令！开发者账本 +¥0.10");
        // 直接替玩家打开亲批框
        els.btnCustomBrush.click();
      }
    }, 300);
  });

  // 设置弹窗
  function openSettings() {
    var cfg = loadApiConfig();
    els.inputApiBase.value = cfg.baseUrl;
    els.inputApiKey.value = cfg.apiKey;
    els.inputApiModel.value = cfg.model || "deepseek-chat";
    els.modalSettings.classList.remove("hidden");
  }
  els.btnTitleSettings.addEventListener("click", openSettings);
  els.btnCourtSettings.addEventListener("click", openSettings);
  els.btnCloseSettings.addEventListener("click", function () {
    els.modalSettings.classList.add("hidden");
  });
  els.btnSaveSettings.addEventListener("click", function () {
    saveApiConfig({
      baseUrl: els.inputApiBase.value.trim(),
      apiKey: els.inputApiKey.value.trim(),
      model: els.inputApiModel.value.trim() || "deepseek-chat"
    });
    renderEconomics();
    els.modalSettings.classList.add("hidden");
    showToast(hasRealApiConfig() ? "已启用真实 LLM API 模式" : "已切换回本地零成本引擎");
  });
  els.btnClearSettings.addEventListener("click", function () {
    els.inputApiBase.value = "";
    els.inputApiKey.value = "";
    els.inputApiModel.value = "deepseek-chat";
    saveApiConfig({ baseUrl: "", apiKey: "", model: "deepseek-chat" });
    renderEconomics();
    els.modalSettings.classList.add("hidden");
    showToast("已恢复本地零成本语义推演引擎");
  });

  // 战报导出与复制
  els.btnExportPoster.addEventListener("click", exportPosterPng);
  els.btnCopyReport.addEventListener("click", function () {
    var best = pickBestQuote();
    var text =
      "我在《御笔朱批 · 奇葩奏折模拟器》当了一朝皇帝，获封【" +
      els.endingTitle.textContent +
      "】！\n识破欺君 " + state.liesCaught + " 次｜国库" + state.stats.treasury +
      " 民心" + state.stats.people + " 皇权" + state.stats.authority + " 朝纲" + state.stats.order +
      "\n最佳朱批：" + best.quote;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast("战报文案已复制，可直接发社交平台！");
      }).catch(function () {
        showToast("复制失败，可截图或下载长图分享");
      });
    } else {
      showToast("当前环境不支持剪贴板，请点生成战报长图");
    }
  });

  updateSoundLabels();
})(window);
