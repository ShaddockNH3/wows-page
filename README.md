# wows-page

《战舰世界》个人战绩的静态页面，视觉对齐 [Firefly](https://github.com/Cydiar/Firefly) 博客主题。

数据在构建期抓成 JSON，运行时不发请求，也不需要密钥。

线上地址：<https://shaddocknh3.github.io/wows-page/>

一个页面装完：顶部是带图标的舰长档案头与五个指标（场次 / 胜率 / 场均伤害 / 最高伤害 / PR），中间四行筛选
（舰种 / 国家 / 等级 / 排序），下面是逐船战绩，每页 12 条并支持页码跳转。舰船列表已经并进首页，旧的 `/ships`
链接会重定向回来。

![账号总览与筛选](docs/preview-overview.jpg)

![舰船列表](docs/preview-fleet.jpg)

## 目录

- [快速开始](#快速开始)
- [配置](#配置)
- [命令](#命令)
- [数据来源](#数据来源)
- [PR 评分](#pr-评分)
- [与博客的关系](#与博客的关系)
- [独立部署](#独立部署)
- [自定义](#自定义)
- [说明](#说明)

## 快速开始

需要 Node.js 20 以上，包管理器用 pnpm。

```bash
pnpm install
```

然后配置账号（见下一节）、抓数据、起服务：

```bash
pnpm fetch    # 会联网，产物写进 src/data/
pnpm dev      # http://localhost:4321
```

## 配置

要改的只有 `wows.config.json`：

```json
{
	"realm": "cn",
	"nickname": "你的游戏 ID",
	"appId": ""
}
```

| 字段 | 说明 |
| --- | --- |
| `realm` | 服务器：`cn` 国服、`asia` 亚服、`eu` 欧服、`na` 美服、`ru` 俄服 |
| `nickname` | 游戏内昵称（不是账号 ID）；改名后要重抓一次 |
| `appId` | 只有国际服要填，国服留空 |

也可以全走环境变量，优先级高于配置文件，适合 CI 或不想把昵称写进仓库：

```bash
WOWS_REALM=cn WOWS_NICKNAME=你的ID pnpm fetch
WOWS_APP_ID=xxx WOWS_REALM=asia WOWS_NICKNAME=你的ID pnpm fetch
```

`appId` 在 <https://developers.wargaming.net/applications/> 申请，免费；国服和国际服的 key 不通用。

抓完写三个文件到 `src/data/`：`profile.json`（账号总览）、`ships.json`（逐船战绩）、`meta.json`（版本与抓取时间）。
这三个文件要提交进仓库 —— 构建和 CI 都不联网，读的就是它们。

每周一 02:00（UTC+8）会跑一次 `.github/workflows/update-data.yml`，数据有变化才提交。
放进自己的仓库后，去 Settings → Secrets 加 `WOWS_NICKNAME`（国际服再加 `WOWS_APP_ID`）即可。

## 命令

| 命令 | 作用 |
| --- | --- |
| `pnpm fetch` | 抓账号与逐船战绩 |
| `pnpm baselines` | 抓全服基准（PR 用），四周一次就够 |
| `pnpm dev` | 本地预览 |
| `pnpm build` | 构建到 `dist/` |

抓到的 JSON 是提交进仓库的，所以 CI 不依赖网络也能构建。

## 数据来源

| 服务器 | 通道 | 要不要 key |
| --- | --- | --- |
| 国服（360） | Vortex 公开接口 `vortex.wowsgame.cn` | 不需要 |
| 亚服 / 欧服 / 美服 / 俄服 | 官方 API | 需要 |

国服走的是与官网图鉴同一套接口：搜索、账号、逐船战绩、舰船图鉴（GraphQL 全量 1044 艘）都能拿到。360 的开发者站常年打不开，所以这个项目完全没依赖它。

国际服把 key 放环境变量：

```bash
WOWS_APP_ID=xxxx WOWS_NICKNAME=你的ID WOWS_REALM=asia pnpm fetch
```

优先级：环境变量 > `wows.config.json`。key 在 <https://developers.wargaming.net/applications/> 申请，免费。

国服和国际服的 key 不通用，换服要重新申请。

两边的差异前端会自动适配，换服不用改代码：

| 项目 | 国服 | 国际服 |
| --- | --- | --- |
| 逐船最后战斗时间 | 接口没有，「最近出港」换成「武备效率」 | 有 |
| 舰船图鉴 | GraphQL 全量，版本跟客户端 | 官方 encyclopedia 接口 |

### 定时更新

`.github/workflows/update-data.yml` 每周一凌晨 02:00（UTC+8）抓一次，数据有变化才提交。

国服不需要任何 Secrets。国际服要配 `WOWS_APP_ID`、`WOWS_NICKNAME`，`WOWS_REALM` 可选。

不启用也一样，数据停在上一次手动抓取的快照。只改时间戳时不会产生提交。

## PR 评分

用的是 wows-numbers 公开的 Personal Rating 口径，实现照 [wows-yuyuko/WowsApi](https://github.com/wows-yuyuko/WowsApi) 的 `com.shinoaki.wows.api.pr.PrCalculation` 写：

```text
期望总伤害 = 场次 × 该船全服场均伤害
期望总击杀 = 场次 × 该船全服场均击杀
期望总胜场 = 场次 × 该船全服胜率

nd = 实际总伤害 / 期望总伤害
nf = 实际总击杀 / 期望总击杀
nw = 实际总胜场 / 期望总胜场

PR = 700 × max(0, (nd - 0.4) / 0.6)
   + 300 × max(0, (nf - 0.1) / 0.9)
   + 150 × max(0, (nw - 0.7) / 0.3)
```

账号总 PR 是把各船的实际值与期望值分别求和后再套一次公式，不是把每条船的 PR 取平均。

分档沿用 wows-numbers 的区间：2450 以上超神，2100 顶尖，1750 优秀，1550 良好，1350 不错，1100 平均，750 偏低，750 以下待提升。

### 基准值

wows-numbers 的期望值接口被 Cloudflare 挡着，改用 [wowsdb](https://wowsdb.com/zh-CN/player/rating) 采集的全服样本，约 49 万活跃账号、18 亿场随机战。

找不到同名船时（例如国服特有船），退到同舰种同等级的全服加权平均。

> 国服与国际服的船池、玩家分布都不一样，同一套基准套上去会偏低。看趋势比看绝对值靠谱。

## 与博客的关系

这个独立项目和作者自己的 [Firefly](https://github.com/Cydiar/Firefly) 博客共享同一套视觉风格与交互结构（包括单卡档案头、筛选胶囊、网格与带点击跳页的分页），但两者**不是同一个源码镜像**，也不会自动互相覆盖：

- **博客内置版**：直接复用 Firefly 的 Tailwind CSS、公共组件（`FilterControls`、`ClientPagination`、`GameProfileHeader`）和 i18n，数据放在 `src/data/wows/*.json`。
- **独立版（本仓库）**：不引入 Tailwind 与整套博客框架，只用 `src/styles/theme.css` 定义同一套 OKLCH 设计令牌（`--primary`、`--page-bg`、`--card-bg`、`--btn-regular-bg`、`--btn-content`、`--line-divider`、`--radius-large`），配合独立组件保持轻量构建。本仓库的这套博客同步版式与交互由 **Gemini 4 Hydrogen** 协助迁移对齐。

因此有两种部署与接入方式，按需要二选一：

1. **独立部署（推荐，见下一节）**：直接把本仓库部署成单独站点；想在 Firefly 博客里留入口时，只需在博客导航栏（`src/config/navBarConfig.ts`）加一条外链指向独立站地址。
2. **原生迁入 Firefly 博客**：不能直接 `git clone` 本仓库塞进博客目录（两边的目录约定与样式栈不同），需要按 Firefly 结构做一次迁移：
   - 数据与脚本：把 `scripts/fetch-wows.mjs`、`scripts/fetch-baselines.mjs`、`scripts/scoring.mjs`、`wows.config.json` 与 `src/data/*.json` 迁入博客的 `scripts/` 与 `src/data/wows/`（或改由独立站 `/data/*.json` 在构建前拉取）；
   - 页面与组件：在博客新建 `src/pages/wows/index.astro`（套 `MainGridLayout`）、接入 `WowsShips.svelte`（可改用 Firefly 自带的 `FilterControls`、`ClientPagination` 和主题样式）；
   - 导航入口：在 `src/config/navBarConfig.ts` 添加 `/wows/` 菜单项。
   - 若不想手动对齐文件结构与 Tailwind 类名，可以直接让 **Gemini 4 Hydrogen** 对照本仓库与你的 Firefly 仓库结构完成迁移。

> 另：独立站构建时会顺便输出 `/data/profile.json`、`/data/ships.json`、`/data/meta.json` 静态接口，方便外部站点按需拉取同一份快照。

## 独立部署

作为单独静态站点运行，自带精简顶栏与亮暗 / 双色板支持。

Vercel / Cloudflare Pages：框架预设选 Astro，构建命令 `pnpm build`，输出目录 `dist`。

GitHub Pages：`.github/workflows/deploy.yml` 已配好，Source 选 `GitHub Actions` 后每次 push 自动发布。项目站点会自动把 `BASE_PATH` 设成 `/<repo>`，绑自定义域名时改成 `/`。

> GitHub Pages 对私有仓库需要 Pro 订阅，仓库公开才能免费使用。

## 自定义

| 想改什么 | 改哪里 |
| --- | --- |
| 站点标题、默认配色、默认明暗、博客地址 | `src/config.ts` |
| 两套配色的色相 | `src/config.ts` 的 `themes` |
| 服务器、昵称 | `wows.config.json` |
| 配色变量、圆角、间距 | `src/styles/theme.css` 顶部 |
| 指标口径、要展示哪些数据 | `scripts/fetch-wows.mjs` |

两套配色：`blog` 是玫粉（色相 360，与博客一致，默认），`wows` 是海军蓝（210）。
页面里没有调色盘按钮，也不读 `localStorage` —— 想要哪套就在 `src/config.ts` 改 `defaultTheme`，
明暗改 `defaultMode`（默认 `light`）。临时看另一套可以用 URL 参数：`?palette=wows`、`?theme=dark`。

首页的舰船列表支持四种条件叠加：舰种、国家、等级（T2–T10）、排序（场次 / 胜率 / 场均伤害 / PR）。

组件里不写死色值，全部走 `--primary`、`--page-bg`、`--card-bg`、`--btn-regular-bg`、`--btn-content`、
`--line-divider`、`--radius-large`。`src/styles/theme.css` 统一维护这些与 Firefly 博客一致的 OKLCH 令牌，
`--wows-hue` 会读取 `src/config.ts` 注入的 `--hue`。

## 说明

- 数据来自 Wargaming / 360 的公开接口，只读，不涉及账号登录
- 与 Wargaming、360 无任何关联
- 战绩本身是公开信息，展示他人账号前建议先征得同意

## License

MIT
