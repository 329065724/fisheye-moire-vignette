# Fisheye Moire · 鱼眼畸变短信动效（Remotion 复刻）

Motion Face 动效片段 `7f6a33d3-83e5-4c41-89fe-0910881e46c6`（「鱼眼畸变效果（Fisheye + 摩尔纹 + 暗角）」）的 Remotion 代码复刻。全部画面由 React 逐帧绘制到 Canvas，可改参数、可重新渲染。

- 画幅：1080 × 1102 · 30fps · 60 帧（2 秒）
- 内容：iPhone 风格短信界面 + 鱼眼桶形畸变 + 横向凸屏弯曲 + 漂移摩尔纹 + 暗角 + 缓慢推镜；约 0.75 秒时「浙大通」出现黄色马克笔高亮并压暗文字
- 音频：参考片段为静音，本复刻无音轨

## 运行

```bash
npm install
npm run studio    # 本地预览
npm run render    # 渲染 out/FisheyeMoire.mp4
npm run still     # 渲染单帧 out/frame.png
```

单独渲染任意帧：

```bash
npx remotion still src/index.ts FisheyeMoire out/preview.png --frame=30
```

## 可调参数

文案与配色在 `src/Root.tsx` 的 `defaultProps`（类型见 `src/FisheyeMoire.tsx`）：

| 参数 | 说明 |
| --- | --- |
| `phoneNumber` | 顶部号码 |
| `metaTitle` / `metaTime` | 「信息 · 短信」与时间 |
| `line1Prefix` / `date1` | 气泡第一行前缀与下划线日期 |
| `date2` / `line2Suffix` | 第二行日期与后缀 |
| `line3Prefix` / `highlightWord` / `line3Suffix` | 第三行：高亮词前后文案 |
| `line4` | 第四行 |
| `highlightColor` | 马克笔高亮色 |
| `accentBlue` | 左上角徽标蓝色 |

鱼眼强度与弯曲幅度见 `src/FisheyeMoire.tsx` 的 `LENS_STRENGTH` / `bend`，映射计算在 `src/fisheye.ts`。

## 实现要点

- 场景按 1480 × 1502（四周 200px 出血）绘制到离屏 Canvas，再按预计算的桶形映射逐像素采样到 1080 × 1102，叠加横向抛物线弯曲形成凸屏弧线；无浏览器 SVG 滤镜依赖，渲染确定。
- 摩尔纹：三层不同角度/周期的细纹随帧号漂移。
- 全部动画由 `useCurrentFrame` / `spring` / `interpolate` 驱动，无 CSS animation / 真实时间。
- 字体使用系统字体栈（PingFang SC → 微软雅黑 → Noto Sans SC），仓库不包含任何第三方字体、图片或素材文件。
- 参考视频未包含在本仓库中。

## 许可

代码以 MIT 许可发布。视频渲染使用 [Remotion](https://remotion.dev)，其许可条款独立于本仓库。
