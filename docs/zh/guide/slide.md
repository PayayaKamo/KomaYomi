---
description: 了解如何在 KomaYomi 阅读器与 Slide 之间传递工程，选择 .mnproj、.kys 或视频，并打开官方演示指南。
---

# KomaYomi Slide

**[打开 Slide 官方使用指南](https://payayakamo.github.io/KomaYomi-slide/?view=guide&lang=zh)** · [编辑器](https://payayakamo.github.io/KomaYomi-slide/?lang=zh) · [网页播放器](https://payayakamo.github.io/KomaYomi-slide/?view=player&lang=zh)

Slide 能把分格做成逐格讲解的演示或无声视频。用**编辑器**调整取景、时长和字幕。只想播放时，用**网页播放器**打开 `.kys` 或含图的 `.mnproj`。在播放器里打开文件不会影响编辑器草稿，确认转入编辑后才会替换。

## 从阅读器带入分格与译文 {#import}

1. 在桌面版或[在线版](https://payayakamo.github.io/KomaYomi-online/)保存一份含原图的[打包工程](/zh/guide/project-files)。如果手上是引用工程，先在阅读器里关联缺失的图片。
2. 在 Slide 里选**打开工程**，选择 `.mnproj`，再选**图片语言**。Slide 会跳过隐藏章节、已排除页，以及没有该语言图片的页面。
3. 如需可编辑的字幕，勾选**将翻译笔记转为文字图层**。想带入自定义笔记，可以在打包前给它加上 `translation` 标签。

每个分格按阅读顺序生成一个镜头。没有有效分格的页面会生成一个整页镜头。如果只有图片、ZIP 或 CBZ，可在编辑器里选择**新建工程** → **导入漫画**。

## 选哪种文件分享 {#share}

| 用途 | 在**导出**中选择 | 文件内容 |
| --- | --- | --- |
| 演示或继续编辑 | **演示工程** · `.kys` | 保留原图、可编辑字幕、运镜轨迹和时长。请把文件和[播放器链接](https://payayakamo.github.io/KomaYomi-slide/?view=player&lang=zh)一起发给对方，链接本身不含工程。 |
| 回到 KomaYomi 阅读 | **KomaYomi 阅读器** · `.mnproj` | 含图，只有一卷、一话和一种图片语言。镜头转为带编号的分格，字幕转为翻译笔记。要保留动画，还需另存 `.kys`。 |
| 只展示剪辑好的画面 | **视频** · MP4 或 WebM | 成片无声，格式由浏览器选择。请保持标签页可见，直到开始下载。 |

::: tip 两份源文件都留好
请保留原来的阅读器工程，其他语言的原图、手绘标注和未转换的笔记都在里面。Slide 在同一浏览器配置下只保留一份本机草稿，换工程、换设备或清除网站数据前，请先选**保存 .kys**。两种工程文件都包含画框外的原图内容。
:::

[各版本功能对照](/zh/guide/editions) · [Slide 导入限制与草稿恢复](https://payayakamo.github.io/KomaYomi-slide/?view=guide&lang=zh#format) · [源代码](https://github.com/PayayaKamo/KomaYomi-slide)
