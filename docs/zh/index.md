---
layout: home
titleTemplate: false
description: KomaYomi（格读）使用指南。选择桌面版、在线版或手机阅读器，了解工程迁移、Slide 漫画演示和 Files 作品目录。
title: KomaYomi（格读）— 本地优先的漫画精读工具

hero:
  name: KomaYomi（格读）
  text: 一格一格，精读漫画
  tagline: 同一页对照日、中、英三语，把笔记和批注钉在画面上。无需注册。
  image:
    src: /assets/screenshots/hero-real-library.webp
    alt: 真实图库的三语对照阅读界面，漫画画面已模糊处理
  actions:
    - theme: brand
      text: 快速上手
      link: /zh/guide/introduction
    - theme: alt
      text: 各版本对照
      link: /zh/guide/editions
    - theme: alt
      text: Slide 使用指南
      link: https://payayakamo.github.io/KomaYomi-slide/?view=guide&lang=zh

features:
  - title: Desktop · 桌面版
    details: 从图片文件夹建立图库，自动切格、对齐译本，把笔记和原图一起打包。
    link: /zh/guide/installation
    linkText: 安装与运行
  - title: Mobile · 手机与平板
    details: 把一话带到手机上离线读。了解 Android、iOS 和鸿蒙 NEXT 的安装方式与工程要求。
    link: /zh/guide/mobile
    linkText: 安装移动端并导入工程
  - title: Online · 浏览器阅读
    details: 直接打开工程，对照阅读、写笔记，下载带有最新修改的副本。
    link: /zh/guide/online
    linkText: 用浏览器开始阅读
  - title: Slide · 漫画演示
    details: 把分格变成镜头，添加字幕和运镜。了解如何播放、继续编辑或导出视频。
    link: /zh/guide/slide
    linkText: 在阅读器与 Slide 之间传递工程
  - title: Files · 作品目录
    details: 按作品名或作者查找作品，确认工程收录了哪些章节、是否开放下载。
    link: /zh/guide/files
    linkText: 查看目录使用方法
  - title: 工程文件
    details: 换电脑或换设备前，了解什么时候要把图片一起打包，哪些数据只留在本机。
    link: /zh/guide/project-files
    linkText: 了解 .mnproj 格式
---

## 为什么做 KomaYomi

用漫画学外语，通常要开三个窗口：原版、译本、词典，再另开一个笔记软件；看到想记的那一句，位置还常常对不上。KomaYomi（格读）把同一页的日文、中文、英文放进同一个窗口，先切成格，再让你把 Markdown 笔记和批注钉在具体画面上。工作单位是「格」，不是「页」。

桌面版默认把原图放在 `raw/`，把分格、笔记、标签和标注保存为 `data/` 下的 JSON 文件。[在线版](/zh/guide/online)保存在当前浏览器中，[移动端](/zh/guide/mobile)保存在设备上。换设备前先查看[各版本能转移的数据](/zh/guide/editions)。

作者主页：[X · @payayakamo](https://x.com/payayakamo) · [note · @payayakamo](https://note.com/payayakamo)。这两个是作者个人主页，不是产品官网。

## 桌面版快速上手

1. **装好或直接跑**：在 [GitHub Releases](https://github.com/PayayaKamo/KomaYomi/releases) 下载安装包；或 `npm install && npm run dev`，打开 `http://127.0.0.1:5173`。
2. **指定页面**：把图片放成 `raw/<卷>/<语言>/<话>/001.jpg`，也可以用「文件 → 打开图库文件夹…」。
3. **打开一话**：首次打开会自动分格（先当草稿），然后到对照阅读里读、写笔记、导出。

完整的安装方式、首次目录结构与分格修正见[安装与运行](/zh/guide/installation)和[简介](/zh/guide/introduction)。

## 桌面版功能一览

KomaYomi（格读）当前版本为 **1.2.0**。开发版还支持[导出词表 CSV](/zh/guide/notes#vocabulary)。

<div class="status-list">
  <div><strong>阅读</strong> —— 图库扫描（含多作品根目录）、侧栏三种页面列表、分格检测与手动编辑、拆分与重排编号、布局模板、带按语言遮罩的对照阅读、原版阅读视图、1:1 放大看图、跨页跨话的上一格 / 下一格并自动居中、专注模式与只读模式。</div>
  <div><strong>笔记与标注</strong> —— 页面级或分格级 Markdown 笔记；类型化笔记（背景知识、生词、吐槽，每种启用语言一个类型，另可自建分类与配色）；钉在画面上的笔记与合并气泡、笔记搜索、单编辑器；带锚点引线、按语言隔离、支持右键菜单的矢量标注；与撤销栈打通的操作历史。</div>
  <div><strong>工程与输出</strong> —— `.mnproj` 保存写回已打开的文件；桌面端「另存为…」生成副本（浏览器里回退为下载）；HTML / PNG / PDF（打印）/ Word 导出，默认烘焙标注；小红书分享图；备份 ZIP 与定时备份；缓存管理；带离线写入队列的 WebDAV 源；带 schema 校验的原子写入、`.bak` 轮转与并发写锁；CLI 批处理工具。</div>
  <div><strong>内置演示</strong> —— 桌面安装包内附带一份演示工程（约占安装包 65 MB）；在欢迎页一键打开即可浏览真实的日中英三语卷，退出演示会删除它添加的页面并还原你原来的状态。</div>
  <div><strong>计划中</strong> —— 应用内的图片格式转换（重命名与拆分已在预处理中）和更广泛的集成测试。</div>
</div>

本站中标记为 <Badge type="warning" text="计划中" /> 的任何内容都**尚未实现**。如果某个页面描述了代码中并不存在的行为，请以本条说明为准，并视该功能为不可用。

## 在 GitHub 上查看项目

- 阅读器 · [桌面版](https://github.com/PayayaKamo/KomaYomi) · [Online](https://github.com/PayayaKamo/KomaYomi-online) · [Mobile](https://github.com/PayayaKamo/KomaYomi-mobile)
- 配套工具 · [Slide](https://github.com/PayayaKamo/KomaYomi-slide) · [Files](https://github.com/PayayaKamo/KomaYomi-files)
- 要改进本站，请编辑主仓库的[文档源文件](https://github.com/PayayaKamo/KomaYomi/tree/main/docs)。CI 会自动发布到[文档站仓库](https://github.com/PayayaKamo/KomaYomi-docs)。

## 接下来去哪里

- 初次使用？请先阅读[简介](/zh/guide/introduction)，再看[安装与运行](/zh/guide/installation)。
- 想了解整体思路？从[核心概念](/zh/concepts)开始。
- 要基于 JSON 写脚本或开发插件？请前往[数据格式](/zh/data-format)和[布局模板与插件](/zh/extending)。
- 卡在缺失的页面或损坏的导出上？请查看[常见问题与故障排查](/zh/faq)。

::: tip 文档语言
英文是主要语言。中文译文位于 `/zh/`，日文译文位于 `/ja/`。每个页面会分别说明自身的状态。
:::
