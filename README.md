# FreeZone Games

[打开游戏厅](https://rainywan.github.io/freezone-games/) · [在 FreeZone 里玩](https://rainyone.netlify.app/freezone/)

Ten touch-friendly games with Simplified Chinese controls. No build, accounts, ads or analytics. Open a game from the menu and use the browser’s Back button to return. Refresh to restart.

在仓库根目录运行 `python3 -m http.server 8000`，打开 [本地游戏厅](http://localhost:8000/)。GitHub Pages 直接发布 `main` 根目录。将整个目录放在任意静态站点的子路径下也可以运行。

## 嵌入

```html
<iframe title="推箱子" sandbox="allow-scripts" referrerpolicy="no-referrer"
  src="https://rainywan.github.io/freezone-games/games/sokoban/index.html#parent=https%3A%2F%2Frainyone.netlify.app"></iframe>
```

跨站嵌入时将 `#parent=` 后的值换成 `encodeURIComponent(location.origin)`。同站嵌入可省略。父页面按当前 iframe 的 `contentWindow` 和沙箱来源 `null` 核对消息。游戏只发送 `game-ready`、`game-result`（win、lose、draw）或 `game-error`，不发送棋盘或操作记录。

## 来源与许可

The [MIT license](LICENSE) covers the menu and original integration code. Each game retains its own MIT copyright and license below. Keep those notices when redistributing copies.

十款独立静态游戏的可读源码在 [public/games](games/)。表中链接固定到实际取用的 GitHub 提交。每款保留上游 MIT 许可原文和版权声明。所选仓库的对应版本没有另附 NOTICE。升级时核对许可和资源来源，同步更新目录，再测试触控和离线资源。

| 目录 | 游戏 | 上游源码与提交 | 许可原文 | 本地调整 |
| --- | --- | --- | --- | --- |
| `sokoban` | 推箱子 | [mashukui/web-games · b718ed3c2](https://github.com/mashukui/web-games/tree/b718ed3c2b92aea243023a7cd07668481584027f/sokoban) | [MIT](games/sokoban/LICENSE) | 保留 30 关、撤销和卡住提示。直接进第一关，区分本关重来和整局重来。 |
| `snake` | 贪吃蛇 | [patorjk/JavaScript-Snake · 3243086c0](https://github.com/patorjk/JavaScript-Snake/blob/3243086c0badb4b4c6bedfe6d95d5a52a7caaa88/src/js/snake.js) | [MIT](games/snake/LICENSE) | 保留 Snake、Food 和 Board。替换主题和入口，去除外链、速度选择和持久记录。固定 15 × 15 场地和每步 460 毫秒，增加触摸方向键、滑动和暂停。 |
| `blocks` | 方块消除 | [mashukui/web-games · b718ed3c2](https://github.com/mashukui/web-games/tree/b718ed3c2b92aea243023a7cd07668481584027f/block-drop) | [MIT](games/blocks/LICENSE) | 保留下落、预览、暂存、落点和消行。放慢下落，移除震屏，补触控暂停、后台暂停、暂存按钮和直落计分刷新，消行期间锁定移动。 |
| `match` | 宝石三消 | [mashukui/web-games · b718ed3c2](https://github.com/mashukui/web-games/tree/b718ed3c2b92aea243023a7cd07668481584027f/gem-match) | [MIT](games/match/LICENSE) | 保留宝石矢量绘制、交换、连锁和关卡。直接开局，适配可用高度。 |
| `merge` | 合成 2048 | [gabrielecirulli/2048 · 478b6ec34](https://github.com/gabrielecirulli/2048/tree/478b6ec346e3787f589e4af751378d06ded4cbbc) | [MIT](games/merge/LICENSE.txt) | 保留游戏管理、网格、方块、触摸输入、渲染和样式。使用上游内存存储。精简页面，改中文按钮，去掉外链、字体、图标和旧版浏览器补丁。 |
| `memory` | 记忆翻牌 | [taniarascia/memory · 4c991ddb6](https://github.com/taniarascia/memory/blob/4c991ddb6b7db2f72945b09d9c8e82af6356482b/js/script.original.js) | [MIT](games/memory/LICENSE) | 使用上游配对、洗牌和延迟翻回逻辑。替换卡面和牌背，仅用六对系统动物 emoji。改为按钮，增加配对计数和完成提示。 |
| `slider` | 数字华容道 | [mashukui/web-games · b718ed3c2](https://github.com/mashukui/web-games/tree/b718ed3c2b92aea243023a7cd07668481584027f/slide-puzzle) | [MIT](games/slider/LICENSE) | 保留合法打乱、计步、计时、三种难度和结算。默认 3 × 3，第一步开始计时，放大数字块。 |
| `tic` | 井字棋 | [Mostafa-Samir/Tic-Tac-Toe-AI · d8e130213](https://github.com/Mostafa-Samir/Tic-Tac-Toe-AI/tree/d8e1302137615f67f5064bddf2670b87d09ecab2/scripts) | [MIT](games/tic/LICENSE) | 使用 game.js 与 ai.js 的状态、终局判定和 novice 对手。修正启动判断，延迟电脑落子。用原生按钮绑定取代 jQuery、机器人图片和闪烁。 |
| `gomoku` | 五子棋 | [mashukui/web-games · b718ed3c2](https://github.com/mashukui/web-games/tree/b718ed3c2b92aea243023a7cd07668481584027f/gomoku) | [MIT](games/gomoku/LICENSE) | 保留 15 × 15 棋盘、电脑对手、按住瞄准和悔棋。直接开局，调整布局。 |
| `stars` | 避开星星 | [muan/emoji-minesweeper · 2187e371e](https://github.com/muan/emoji-minesweeper/blob/2187e371e9a0f87cf54a207031760fc33b858a9a/game.js) | [MIT](games/stars/LICENSE) | 保留首步保护、洗牌、邻格计数、展开和胜负判断。固定 6 × 6，用云和星替换危险图案，增加触控插旗模式，取消双击展开、外部表情库、设置和服务工作线程。 |

## 共用改动

- mashukui/web-games 的五款游戏各自从单页提取脚本到同目录的 `game.js`，保留原来的棋盘、交互与规则。中文词条摘自同一提交的 [i18n.js](https://github.com/mashukui/web-games/blob/b718ed3c2b92aea243023a7cd07668481584027f/i18n.js)。仅随游戏提供简体中文词条。省去站点导航、统计、推广、分享、测试接口及语言选择器，用本地 `web-games.js` 处理中文标签和内存分数。
- 各入口采用相对路径和内容安全策略，按 iframe 尺寸布局。`frame.css` 包含减少动效规则。`frame.js` 通知外层启动、胜负或错误，中文朗读、重来和退出由外层处理。游戏不包含远端脚本、字体、统计或广告。未引入角色贴图或外部音频。
