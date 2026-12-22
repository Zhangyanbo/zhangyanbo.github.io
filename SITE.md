# Nontrivial 站点维护

## 本地预览

使用 Node.js 24。首次运行时执行 `npm ci --ignore-scripts`，之后用 `npm run dev` 启动 [本地预览](http://127.0.0.1:1313/)。改动 `content/`、`static/` 或 `src/` 后，本地预览会在构建成功时自动刷新。

`npm test` 会重新生成 `dist/` 并检查页面链接、公式、图片、旧地址、隐私文件、河道投影、首帧和群体运动。预览使用独立的 `.preview/`，可以同时运行。两份输出都会重新生成，请在源文件中修改内容。

## 改内容

| 想改的内容 | 文件 |
| --- | --- |
| 简介、教育背景、社交链接、首页精选文章及排序 | [content/site.yaml](content/site.yaml) |
| 中英文研究介绍 | [中文](content/research.zh.md) 和 [英文](content/research.en.md) |
| 顿悟 / Insights | [content/insights.yaml](content/insights.yaml)，按列表顺序显示 |
| 论文、作者、摘要、原文与代码链接 | [content/papers.yaml](content/papers.yaml)，按列表顺序显示 |
| 论文插图与 BibTeX | [content/papers/](content/papers/)，引用文件名与论文 id 一致 |
| 照片和简历 | `static/yanbo.webp` 与 `static/cv.pdf` |
| 字体、间距、太阳位置、移动版、深浅色 | [static/style.css](static/style.css) |
| 首页、博客、顿悟、研究页的结构 | [src/templates.js](src/templates.js) |
| 鹤鱼站标、导航栏标志、浏览器标签页图标 | [src/mark.js](src/mark.js) |
| 日月、云层和文章缩略图 | [src/art.js](src/art.js) |
| 河道、地形和滚动预加载 | [static/river.js](static/river.js) 与 [static/landscape.js](static/landscape.js) |
| 飞鸟的笔触、姿态与振翅 | [static/birds.js](static/birds.js) |
| 沿河的飞行空间、鸟的透视投影、近处裁切与指针位置换算 | [static/air.js](static/air.js) |
| 三维鸟群、高度偏好、左右循环和上下避让 | [static/flock.js](static/flock.js) |
| 鱼群的三维运动、白色光晕和深度投影 | [static/school.js](static/school.js) 与 [static/fish.js](static/fish.js) |
| 构建时预先演化的群体状态 | [src/initial.js](src/initial.js) |
| 山水背景、指针和触摸交互 | [static/flight.js](static/flight.js) |
| 博客文章的竹林、小径和俯视投影 | [static/grove.js](static/grove.js) |
| 文章开篇的林中意象、竹槽与水滴 | [static/clearing.js](static/clearing.js) |
| 竹笋避障、蚁群寻路和信息素 | [static/ants.js](static/ants.js) |
| 文章滚动、局部蚁群缓存和绘制 | [static/trail.js](static/trail.js) |

### 全站背景与导航

站标有三种纯 SVG 画法。完整云纹版位于 `/mark.svg`，导航栏内嵌加粗云线的版本，标签页使用 `/favicon.svg`，只保留鹤、鱼和日月。深色模式下，鹤与鱼转为浅色。月轮和云朵始终填白，避免背景透进图形。

中英文首页、博客列表、顿悟、研究页和 404 页共用山水背景。生成器在 [src/terrain.js](src/terrain.js) 中按页面输出路径计算固定种子，根网址的英文首页保留种子 0。刷新页面、切换主题、打开目录锚点或新增文章不会改变现有页面的山水。更改文章路径会改变它的种子。没有 JavaScript 时显示用同一种子生成的静态山水。

[static/style.css](static/style.css) 中的 `--mast-height` 决定置顶导航的高度及正文锚点的滚动留白。导航的背景随滚动淡入，下缘渐隐。

[src/preferences.js](src/preferences.js) 在页面首次绘制前读取偏好。首次打开根网址时默认英文，直接访问中英文链接时使用链接指定的语言。手动切换语言后，`nontrivial_lang` Cookie 记住选择 365 天。之后访问有译文的页面时自动打开偏好语言版本，保留查询参数和锚点。两种语言的文章标题锚点按正文小节顺序对应。只有一种语言的文章保留原文。

明暗模式默认跟随系统。手动切换后，`nontrivial_theme` Cookie 记录所选外观和截止时间，24 小时后恢复跟随系统。浏览页面不会续期，切换其中一项也不会修改另一项。两个 Cookie 均只在访客手动选择后写入，作用于本站全部路径。

浅色模式中，鸟群在沿河延伸的长方体空间中飞行。左右和景深方向连续衔接，上下接近边界时转向。峰顶高度只影响飞行倾向。滚动只改变相机位置，鸟和山共用同一个坐标系、焦距与消失点。过近的鸟淡出画面，远处的鸟隐入雾中，山脊会遮住后方的鸟。

深色模式中，鱼群在有河岸和河床的水体内旋游，所有方向均不循环。两种模式共用同一条河的投影，切换时各自保留当前状态。

初始状态由构建程序生成，写入 `states.js`。页面脚本只在滚动或调整窗口时重画山地，空闲时预先计算下一段河道。开启系统的减少动态效果后，保留静态画面。

### 博客正文的竹林

进入文章后，透视相机垂直朝下，随着滚动沿小径移动。地面网格分段缓存，竹身、枝叶和引水槽按高度投影到当前视口。离镜头越近，滚动时移动得越快。竹槽的进水端始终延伸到视口外，出水端在石窝正上方。水滴沿高度方向加速落下。

每篇文章的固定种子取自中英文各自的页面路径。小径每一段都从这个种子和位置生成竹丛、竹笋、蚁巢和蚂蚁的初始状态。竹枝各自使用独立的随机序列，调整窗口大小时保持叶片的形状与朝向。各群蚂蚁在自己的区域内活动，觅食成功的路线会得到信息素强化。蚂蚁绕开竹笋，石子只装饰地面。

页面只模拟当前可见的蚁群，并预加载前方一小段。离开缓存范围后，返回该处会按原种子重新生成蚁群。开启系统的减少动态效果设置后，水滴与蚂蚁静止，林地随正文滚动。禁用 JavaScript 时，文章直接显示正文。

文章头部的 `art` 同时选择列表缩略图和正文开篇的意象。开篇只绘制一次，随林地移出画面。

| art | 开篇意象 |
| --- | --- |
| `rings` | 竹槽滴水，石窝泛起涟漪 |
| `observer` | 放大镜下的竹叶 |
| `via-negativa` | 笔锋、墨圈与留白 |
| `field` | 指南针周围的铁屑 |
| `tree` | 从一颗种子分出的根系 |
| `depth` | 穿过螺旋的红线 |
| `diffusion` | 散开的蒲公英种子 |

### 写一则顿悟

在 [content/insights.yaml](content/insights.yaml) 的 `notes` 列表中按希望展示的顺序插入一条记录。中文和英文都可以使用 Markdown，段落之间留一行空行。无需标题和日期。

```yaml
  - id: example-note
    labels: [哲学, 审美]
    zh: |
      一则短记。
    en: |
      A short note.
```

每则的 `id` 由小写英文字母、数字和连字符组成，须保持唯一。点击编号即可定位到这一则，例如 `/insights/#example-note` 和 `/en/insights/#example-note`。调整顺序时保留原来的 `id`，分享过的链接就能继续使用。

每则至少选一个标签，填写文件开头 `labels` 中的中文名称。构建时会生成两种语言的标签页。添加新标签时在文件开头填写中文名和英文译名，英文名转小写并用连字符替代空格后用作网址。

「顿悟」和标签页在窗口宽度达到 840 像素时采用双栏瀑布流，每则依序放入较短的一栏。窄屏或只有一则时保持单栏。[static/style.css](static/style.css) 控制分栏和间距，[static/site.js](static/site.js) 在字体加载完成或窗口大小变化时重新测量每则的高度。

### 发一篇文章

在 `content/posts/` 下创建一个小写英文目录，例如 `a-new-idea/`。写中文用 `zh.md`，英文用 `en.md`。可以先写一种语言，同目录增加另一种语言后就会自动关联。没有译文时，切换语言会进入对应的文章列表。

```md
---
title: 文章标题
date: 2026-12-21
authors: [Yanbo Zhang]
summary: 标题下的导语。
deck: 文章列表中的一句话。
art: field
---

正文中的公式可以写成 $x^2$。

## 小节标题

![图注](example.png)
```

插图放在文章目录中。二级标题会生成目录。行间公式用单独成行的双美元符号包围。缩略图可用 `field`、`tree`、`depth`、`diffusion`、`rings`、`observer`、`via-negativa`。在 `site.yaml` 的 `featured` 数组中填入目录名即可推荐文章，未列入的其他文章按日期排在其后。首页下方和研究页共用一份论文列表。

### 更新论文

在 `content/papers.yaml` 中把 `paper` 设为期刊或会议的论文页面。仅有预印本时使用 arXiv 摘要页。有其他版本时，可以用 `arxiv` 或 `workshop` 提供第二个入口。标题直接链接原文，站点只发布对应的 BibTeX 文件。

## 发布到 GitHub Pages

[站点仓库](https://github.com/Zhangyanbo/zhangyanbo.github.io) 的 `main` 分支用于发布。推送后，[Pages 工作流](.github/workflows/pages.yml) 用 Node.js 24 安装锁定的依赖并运行测试。全部通过后才会部署 `dist/`。也可以在 [Actions](https://github.com/Zhangyanbo/zhangyanbo.github.io/actions/workflows/pages.yml) 手动运行。

[根网址](https://zhangyanbo.github.io/) 默认显示英文首页。手动选过中文的访客会进入[中文首页](https://zhangyanbo.github.io/zh/)。原来的 `/en/` 自动跳转到根网址。中英文子页面沿用各自的网址。旧的文章地址由 [src/build.js](src/build.js) 映射到新页面，跳转保留查询参数与页面锚点。

[个人资料仓库](https://github.com/Zhangyanbo/Zhangyanbo) 的 `gh-pages` 分支只为旧站的 `/Zhangyanbo/` 路径提供静态跳转及原有的简历与引用链接。日常更新只需维护站点仓库。若要修改旧地址的映射，测试完成后将 `dist/Zhangyanbo/` 下的内容同步到该分支根目录，保留 `.nojekyll`。旧站的 `main` 分支保留个人资料和历史版本。
