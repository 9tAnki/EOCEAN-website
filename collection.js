// The first release is featured. Unreleased builds never get a play link.
function playUrl(release) {
  if (release.stage !== "live" || !release.address) return null;
  try {
    const url = new URL(release.address);
    return url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

const platforms = {
  tap: ["TapTap Play", "TapTap Play"],
  wx: ["微信小游戏", "WeChat Mini Games"],
  android: ["Google Play", "Google Play"],
  douyin: ["抖音小游戏", "Douyin Mini Games"],
};
const stages = {
  live: ["已上线", "Live"],
  submitted: ["已提审", "Submitted"],
  preview: ["体验版", "Private preview"],
  preparing: ["筹备中", "Preparing"],
  developing: ["开发中", "In development"],
};
const wechatBuild = { wx: { stage: "developing" } };
const games = {
  orange: {
    title: ["小橘烤串", "Ginger’s Skewer Shop"],
    releases: {
      tap: {
        stage: "live",
        details: [
          "社区版共 30 关，打开浏览器就能玩。",
          "Play all 30 levels of the community edition in your browser.",
        ],
        address: "https://play.taptap.com/p/5apcj5-ginger-s-skewer-shop",
      },
      wx: {
        stage: "submitted",
        details: [
          "微信版已提交审核，正式开放时间待定。",
          "Submitted for review. No public release date yet.",
        ],
      },
      android: {
        stage: "preparing",
        details: [
          "安卓版正在测试，准备上架 Google Play。",
          "The Android edition is in testing ahead of its Google Play release.",
        ],
      },
      douyin: {
        stage: "preparing",
        details: ["正在准备抖音小游戏版的上架资料。", "Preparing the store submission for Douyin."],
      },
    },
    shot: {
      src: "art/orange-scene.webp",
      width: 390,
      height: 844,
      caption: ["第 19 关 · 七行七列的烤架", "Level 19 · The 7 × 7 grill"],
      notes: [
        {
          x: 85,
          y: 18,
          label: ["先看订单", "Read the order"],
          tip: [
            "小橘点了四块青椒。先看看哪根签子上的青椒最容易拿到。",
            "Ginger wants four pieces of pepper. Which skewer has one within reach?",
          ],
        },
        {
          x: 50,
          y: 22,
          label: ["从签尖取料", "Pick the top piece"],
          tip: [
            "每次只能拿走签尖的一块。想吃下面的香肠？先把上面的香菇挪开。",
            "Only the top piece comes off. Move the mushroom to reach the sausage underneath.",
          ],
        },
        {
          x: 65,
          y: 79,
          label: ["给盘子留空", "Make some room"],
          tip: [
            "盘子只有七格。订单外的同种食材凑齐三块就能打包，腾出位置。",
            "The tray has seven slots. Pack three matching extras to make room for the next order.",
          ],
        },
      ],
    },
    reactions: [
      ["开摊啦！", "Open for business!"],
      ["我想吃玉米～", "Corn, please!"],
      ["这串给你！", "This one’s yours!"],
    ],
  },
  rock: {
    title: ["深岩守望", "Deep Rock Watch"],
    releases: {
      wx: {
        stage: "preview",
        details: [
          "目前仅限体验成员，普通玩家开放时间待定。",
          "Limited to invited testers. No public date yet.",
        ],
      },
    },
    shot: {
      src: "art/rock-scene.webp",
      width: 720,
      height: 1408,
      caption: ["赤金山谷 · 第一夜", "Gold Valley · Night 1"],
      notes: [
        {
          x: 13,
          y: 26,
          label: ["矿道来敌", "The horde arrives"],
          tip: [
            "白天挖出的矿道，到了晚上就是怪物进攻的路线。多拐一个弯，能让它们多走几步。",
            "At night, your tunnels become enemy paths. Each bend buys time for your defenses.",
          ],
        },
        {
          x: 58,
          y: 37,
          label: ["弯道布防", "Cover the bends"],
          tip: [
            "把炮塔放在回弯中间，让怪物在射程里多绕一圈。",
            "A turret inside a bend can fire on the same wave as it passes both sides.",
          ],
        },
        {
          x: 79,
          y: 69,
          label: ["守护核心", "Guard the core"],
          tip: [
            "发光的核心就在矿道尽头。挡住最后一波怪物，天亮后继续开矿。",
            "The core glows at the end of the path. Hold out until dawn to start drilling again.",
          ],
        },
      ],
    },
    reactions: [
      ["头灯亮了！", "Lights on!"],
      ["挖到水晶了！", "Found a crystal!"],
      ["守好核心！", "Guard the core!"],
    ],
  },
  pot: {
    title: ["小橘弹弹锅", "Ginger’s Hot Pot Bounce"],
    releases: {
      tap: {
        stage: "developing",
        details: [
          "TapTap Play 版正在制作，开放时间待定。",
          "In development for TapTap Play. No release date yet.",
        ],
      },
    },
  },
  pets: { title: ["星阵萌宠", "Star Pets"], releases: wechatBuild },
  sword: { title: ["剑斩九霄", "Sword of the Nine Skies"], releases: wechatBuild },
  farm: { title: ["一起农场", "Farm Together Mini"], releases: wechatBuild },
  gomoku: { title: ["小橘五子烧", "Orange’s Five in a Row"], releases: wechatBuild },
  army: { title: ["人多不一定好", "Less Is More"], releases: wechatBuild },
  tank: { title: ["百变战车", "Battle Rigs"], releases: {} },
  jelly: { title: ["怪物都是我的子弹", "Monster Ammo"], releases: wechatBuild },
};
