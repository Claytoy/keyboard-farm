# 二次开发指南

建议先让小键盘动起来，再改一条游戏规则。日常开发只需要 Node.js 和 npm。桌面窗口、后台浇水和联网好友都可以单独调试。

## 第一次运行

使用 Node.js 24，在自己的 Fork 或下载的源码目录中运行以下命令。

```sh
npm ci
npm run dev
```

打开 [http://127.0.0.1:1420/](http://127.0.0.1:1420/)。在页面里敲几次 H，再点缩略键盘上的 H，展开后应选中同一地块。关闭大图，试试右上角的布局切换。也可以用 `?layout=108` 直接打开全尺寸键盘。

开发地址、浏览器和桌面程序分别保存进度。测试迁移时建议使用临时浏览器资料目录或 `scripts/farm-v5.fixture.json` 中的示例数据。

## 从一次敲键读懂代码

1. `src/main.ts` 从窗口接收输入，过滤按住不放产生的重复事件、输入法组合过程和表单编辑。`webKeyMap.ts` 与 `keyboardLayout.ts` 把物理键映射成稳定的地块 ID。
2. `src/farm.ts` 的 `FarmGame.onKeyPress` 处理种植、浇水和收获。小键盘与放大视图共用这个实例，切换布局时不需要复制数据。
3. `src/miniKeyboard.ts` 中的 `keyboardGeometry` 同时用于 Canvas 绘制与点击定位。`MiniKeyboard.at` 把指针位置换算到键盘坐标，`FarmZoomView.open` 接收选中的地块 ID。
4. `src/farmZoom.ts` 和 `src/farmZoomUi.ts` 管理大图。`src/farmPanel.ts` 管理农场手册。界面样式位于 `launcher.css`、`farmZoom.css`、`farm.css` 和 `farmLedger.css`。

## 试着改一项玩法

| 想修改的内容 | 从这里开始 | 验证重点 |
| --- | --- | --- |
| 作物、土壤、天气收益和建筑 | `src/farmCatalog.ts`、`src/farm.ts` | 售价、解锁条件、商店与图鉴是否一致 |
| 键盘形状、键位和数字区 | `src/keyboardLayout.ts`、`src/webKeyMap.ts`、`src/miniKeyboard.ts` | 小键盘点击、实体按键和大图指向同一地块 |
| 农夫移动、道路和建筑入口 | `src/farmWorkers.ts`、`src/farmNavigation.ts`、`src/farmLanes.ts` | 两种布局下的寻路、夜间休息、拆除建筑后的任务取消 |
| 仓库合成 | `src/farmWarehouse.ts`、`src/farmCrateArt.ts`、`src/farmCatalog.ts` | 碰撞、品质、等级上限和保存后重开 |
| 画面和素材 | `src/farmAssets.ts`、`src/farmArt.ts`、`src/assets/farm/` | 地块尺寸、夜景、缩略键盘可读性、资源加载失败时的绘制 |
| 桌面窗口和后台输入 | `src/window.ts`、`src-tauri/src/` | 缩放、跨屏边界、退出保存、输入授权和密码保护 |

例如，想让胡萝卜更快成熟，可以在 `CROPS` 里找到 `id: 'carrot'`，把 `water: 18` 调低，在新的测试存档中连续按同一个键。已有作物的 ID 会写入存档，请保留它。增加新作物时，在 `src/assets/farm/crops/` 放入与 ID 同名的 WebP，并检查图鉴、定价和存档校验。农夫默认由 Canvas 绘制，运行时不需要额外角色图集。

## 保存与兼容

当前使用 `localStorage` 的 `keyboard-farm-v6`，通过 Web Locks 限制同一来源同时写入的页面数量。另一个标签页占用存档或浏览器缺少写入锁时，界面会提示只读。请用本机开发地址或 HTTPS，关闭已有的写入页面后再试。

「农场手册 → 统计」支持导入 v1 至 v6 格式的农场 JSON。数据结构变化时，同步更新 `parseFarmSave`、`migrateSave` 和快照生成逻辑，并添加迁移测试。测试至少应覆盖正常存档、损坏存档以及导入失败时保留原进度。请使用虚构数据，避免把实际敲键统计、个人昵称或环境配置放进示例和截图。

## 构建与测试

| 命令 | 作用 |
| --- | --- |
| `npm test` | 使用 Node 测试运行器。包含内存 PostgreSQL 测试，无需联网或配置数据库。 |
| `npm run test:ui` | 构建网页，验证缩略图定位、按键、存档、布局和本地好友。运行前留空两项好友服务配置。 |
| `npm run build` | TypeScript 类型检查与生产构建，结果在 `dist/`。 |
| `npm run preview` | 本机预览生产构建。 |
| `npm run tauri:dev` | 桌面调试。Tauri 会启动 Vite，先关闭占用 1420 端口的服务。 |
| `npm run tauri:build -- --no-bundle` | 构建桌面可执行文件，跳过安装包。 |
| `npm run tauri:build` | 用当前系统的打包工具构建安装包。 |

浏览器测试默认在 Windows 使用 Edge，在其他系统使用 Chrome。也可通过 `BROWSER_PATH` 指定本机 Chromium 可执行文件。若只想验证键盘逻辑，运行 `node --test scripts/farm-keyboard.test.mjs`。

桌面开发需要 Rust 和对应平台的 Tauri 2 构建工具。Windows 使用 MSVC、Windows SDK 和 WebView2。`src-tauri` 目录中的 `cargo test --locked` 可验证原生输入与隐私保护逻辑。本次发布只提供 Windows x64 桌面包，其他平台需要自行验证。修改输入逻辑时请保持默认仅窗口、每次主动开启后台输入、退出后清除授权的行为。

## 可选的联网好友

默认使用 `LocalMockSocialProvider`。不填写配置就能体验好友玩法。`npm test` 使用 PGlite 在内存中执行真实的迁移文件和 `supabase/tests/farm_social_smoke.sql`，仅模拟 Supabase 用户和身份函数，并检查测试数据是否全部回滚。

要联调自己的在线服务，可以按以下步骤进行。

1. 新建独立的 Supabase 测试项目，启用匿名登录。脚本使用 `kuro_` 前缀的表和函数，请勿直接覆盖已有的游戏数据库。
2. 在 SQL 编辑器运行 [数据库初始化脚本](./supabase/migrations/20261203000000_farm_friends.sql)。需要验证时，在测试库运行 [好友流程测试](./supabase/tests/farm_social_smoke.sql)。
3. 复制 `.env.example` 到 `.env.local`，设置 `VITE_FARM_SUPABASE_URL` 和 `VITE_FARM_SUPABASE_PUBLISHABLE_KEY`。两项同时存在才会启用联网。`VITE_` 变量在构建时写入客户端，只能填写可发布密钥。不要放入管理员密钥或提交本地环境文件。
4. 重启开发服务或重新构建，用两个独立浏览器资料目录互加好友。检查昵称、拜访、浇水、收取奖励和重新登录。联网时会同步昵称、布局、地块和建筑等游戏数据，清除本机数据可能导致匿名账号无法找回。

## 分享改动

提交前运行相关测试，在 PR 中写明修改的玩法、复现路径和测试平台。修改界面时，尽量附上两种键盘布局的截图。二次分发请保留 [MIT 许可证](./LICENSE) 和已有版权声明，新增素材请写清来源和使用条件。
