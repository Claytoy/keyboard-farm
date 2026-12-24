# 键盘农场 · Keyboard Farm

每个按键都是一块田。敲几次 H 种下一株苗，等它成熟，再敲一次就能收获。点一下键盘上的 H，就能放大这块地，看看下一茬种什么。

[下载 v2.0.0](https://github.com/Claytoy/keyboard-farm/releases/tag/v2.0.0) · [二次开发指南](./CONTRIBUTING.md) · [KuroCat 集成草稿 #344](https://github.com/qianyiai/KuroCat/pull/344)

![65% 小键盘，键位上种着蔬菜、花朵和果树，右上角可切换布局](./docs/keyboard.png)

## 从小键盘开始

独立版把小键盘本身做成了游戏入口，打开就能玩，无需安装桌宠或注册账号。

| 想做什么 | 操作 |
| --- | --- |
| 播种、浇水、收获 | 让农场窗口获得焦点，敲对应的键。长按只算一次，成熟后再按就收获。 |
| 管理一块地 | 点击小键盘上的地块。大图会自动选中该键，可以浇水、规划下一茬或建造。 |
| 查看仓库 | 打开「农场手册 → 仓库」，把同品种、同等级、同品质的收成放入木箱，碰撞合成。 |
| 更换键盘 | 点击右上角的「65%」或「108 键」。两个布局共用同一份农场存档。 |
| 调整桌面窗口 | 拖动小键盘移动位置。右键或点「…」调整大小、切换置顶、保存并退出。 |

![展开后选中 H 键，查看已成熟的草莓、保鲜时间和收获按钮](./docs/farm.png)

农场里有 24 种作物和花卉、5 种土壤、5 种可升级建筑。天气会变化，农夫白天沿路照料作物，夜里回家休息。收成可以合成到 Lv.12，也可以用来交周订单、解锁图鉴。

<details>
<summary>看看 108 键布局与仓库</summary>

![全尺寸键盘含独立数字键区和功能键](./docs/keyboard-108.png)

![仓库左侧是货架，右侧是合成木箱](./docs/warehouse.png)

</details>

## 下载与运行

- **Windows x64** · [下载便携版](https://github.com/Claytoy/keyboard-farm/releases/download/v2.0.0/KeyboardFarm-v2.0.0-windows-x64.zip)，完整解压后运行 `KeyboardFarm.exe`。程序未签名，需要 Microsoft Edge WebView2。桌面版在 Windows 上测试过。
- **浏览器** · [下载静态网页包](https://github.com/Claytoy/keyboard-farm/releases/download/v2.0.0/KeyboardFarm-v2.0.0-web.zip)，按包内说明启动本机静态服务。也可以将解压后的文件部署到 HTTPS 站点。直接打开本地 HTML 文件可能无法加载模块或保存进度。
- **文件校验** · [SHA256SUMS.txt](https://github.com/Claytoy/keyboard-farm/releases/download/v2.0.0/SHA256SUMS.txt) 包含两个下载包的 SHA-256 值。

### 输入、存档与好友

桌面版每次启动默认「仅窗口」。如果想在别的应用打字时也浇水，点击「仅窗口」并确认「本次开启」。再次点击可关闭。存档会保存各键的累计次数和地块进度。系统可能漏判自定义密码框，**输入敏感信息前请关闭后台浇水**。网页版只响应当前页面的输入。

进度保存在本机。桌面版和不同网址的网页版分别存档。换电脑、清理浏览器数据或切换版本前，请在「农场手册 → 统计」导出 JSON。此处也可以导入旧版农场存档，导入会覆盖当前进度。不要把自己的存档提交到公共仓库。

默认使用本地模拟好友，可在「好友」里输入 `FARM-DEMO` 体验拜访和浇水。希望和其他玩家联网时，开发者可以[配置自己的好友服务](./CONTRIBUTING.md#可选的联网好友)。

## 从源码运行

推荐 Node.js 24 和 npm。在项目根目录运行以下命令。

```sh
npm ci
npm run dev
```

打开 [65% 布局](http://127.0.0.1:1420/?layout=65) 或 [108 键布局](http://127.0.0.1:1420/?layout=108)。网页使用 TypeScript、Canvas 和 Vite，桌面窗口使用 Tauri 2。

```sh
npm test
npm run test:ui
npm run build
```

要改作物、键盘布局或存档规则，可以从[二次开发指南](./CONTRIBUTING.md)开始。里面也有桌面构建、素材替换和离线测试的方法。

## 和 KuroCat 的关系

我最初在 [KuroCat v4.7.0](https://github.com/qianyiai/KuroCat/tree/v4.7.0) 的基础上做了键盘农场，把种植和收获融进了小猫面前的键盘。带桌宠的实现已通过 [KuroCat 草稿 PR #344](https://github.com/qianyiai/KuroCat/pull/344) 提交给原项目。发布 v2.0.0 时，该草稿尚未合并，与上游新版存在冲突，后续升级流程也还没有适配。

这里是独立维护的键盘农场，保留小键盘和完整农场交互。感谢 KuroCat Contributors 提供的键盘布局和桌面交互基础。欢迎 Fork 和二次开发，请保留 [MIT 许可证](./LICENSE) 及原作者声明。
