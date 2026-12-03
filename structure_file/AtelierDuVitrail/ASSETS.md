# 素材与数据

| 目录 | 职责 |
|---|---|
| `content/playground/` | 人工维护 `intro.json` 的站点简介、`travelogues.json` 的窗位关联与摘要、`tracery-palettes.json` 的装饰玻璃配色 |
| `content/travel/<tripId>/` | 游记正文和卡片资料，场景从 `card.json` 取标题与默认简介 |
| `assets-src/playground/` | 六张玻璃绘稿、图稿配准记录 `window-gallery.mjs`、开口几何 `louvre-panel.mjs`、分片识别 `pane-network.mjs` |
| `assets-src/playground/references/` | 作者确认的构图／材质参考，不加入运行图集；Taiwan 的穿插参考、整体玻璃画风、斗拱配色与细节密度分开保存 |
| `assets-src/playground/archive/` | 巴洛克浮雕样件及署名、早期石纹贴图生成器 |
| `generated/playground/` | 入库的衍生数据，`pane-networks.json` 给出分片邻接关系，`light-map.json` 给出地图轮廓和片区 |
| `public/assets/playground/glass/` | 浏览器读取的四张对齐横排图集，保存主图、光学法线和粗糙度、透光颜色、玻璃片编号 |
| `public/assets/playground/sundial/` | 浏览器按需请求的循环 MP3 |
| `public/assets/home/nav/playground.webp` | 首页 Playground 卡片的共用封面 |

## 关联与构建

`travelogues.json` 的数组顺序决定首页底部短标题和近景切换顺序。每项的 `id` 是本场景中的稳定标识，`tripId` 关联站点游记，`assetId` 关联玻璃绘稿和装饰配色，`slotId` 指窗口的空间位置。`label` 是底部短标题，双语 `summary` 可覆盖游记卡片简介。`app/playground/page.tsx` 将这些字段与游记卡片、图集索引和游记路由组合，当前从窗进入中文游记。

玻璃图集按 `window-gallery.mjs` 的顺序横排，每层为 887 × 1774。四张图集的裁切范围和 UV 必须一致。光学图为每片玻璃记录特征，编号图编码分片索引，邻接数据让闪烁沿相邻玻璃接力。PNG 编号图需要无损存储。

Egypt 使用已确认的 `egypt-nile.png`：基于 IMG_3476 的帆船、河岸与倒影构图，保留第一版分片，配色为蜂蜜金、浅杏、象牙白与青绿灰蓝。图集追加为第 5 层（索引 4），不重排原四层；场景位置为 `ring-1-02`，菜单按空间顺序排在 France 后面。装饰格配色由 `tracery-palettes.json → egypt` 维护，背光色由 `sundial-optics.ts → windowTints.egypt` 维护。当前识别为 475 个光学分片；主窗、装饰格、地面、石面倒角和空气共用分片动态与日月方向。

Taiwan 的 `taiwan-temple.png` 为作者于 2026-12-02 选定的 B 版（`exec-12fba97d-5080-4778-8fc9-49c96ad258fb.png`），887 × 1774 原图无改动保存。图样保留高耸主顶、副顶接入后方祥云立面、蓝瓦亭与前景树遮挡，玻璃语言参考 Egypt／PTES；替代此前弃用的 815 片占位图。重新测量 `templeBounds`，纵向取 20–1750 px、两侧沿绘制金属边框内侧配准；全部光学、透光、编号图及邻接资料同步重建，现为 705 个分片，不能只换主图。仍为第 6 层（索引 5），原五层顺序及其无损光学／编号像素、邻接资料不变；四张图集为 5322 × 1774。Travel 卡片继续使用原照片的 `cover.webp`。

作者已确认新增大范围照片重构后的屋顶穿插，固定参考为 `references/taiwan-roof-layout-approved.png`（原生成编号 `dec8c8ee…`）。主／后屋的蓝色祥云立面与较近的大蓝色山墙是不同平面，由中间金色斜屋面隔开；副顶高端接入后方立面，不能改成游离长脊、弯曲金槽或突出的平台。后续变体保留相交与遮挡关系；按作者追加要求，最上层主顶可加高、增强高耸感，但不得因此改变副顶的接口。建筑斗拱及配套梁板应偏冷青蓝色，实际树叶仍为绿。材质／曲线风格单独参照 `references/taiwan-glass-style-reference.png`；该旧版只供玻璃分片、细纹、透光及精细度参考，禁止把旧版错误的屋顶或亭子构图带回。两份参考不代替待选的最终运行绘稿。

斗拱配色与细节密度以作者后来提供的局部图 `references/taiwan-dougong-detail-reference.png` 为更具体的准则：斗拱用沉稳的暗青、藏蓝与少量蓝紫块面，梁板为柔和灰青；不要鲜亮电蓝、冰白发光边或翠绿高光。斗拱只以少量叠压／阶梯块面暗示结构，减少逐层叶瓣、雕刻细节和繁复祥云微纹，保持中等曲线玻璃分片与细波纹。此参考只约束材料与细节，不取代已确认的穿插几何。

台湾窗使用 `ring-1-04`，菜单位于 Iberia 和 Guatemala 之间；`06`、`08` 继续为空框。装饰玻璃从主画面取克制的金橙、青蓝和灰绿，维护入口为 `tracery-palettes.json → taiwan`；背光色在 `windowTints.taiwan`。主窗与装饰格沿用共享的物理透射、双面反射、相邻分片接力和悬停提亮；地面、树冠、石面倒角及空气共用这些动态，不单独叠加发光图片。新增窗位直接使用既有黄铜单线、扫出和收回逻辑。

`reservations` 记录尚待制作玻璃的游记与空窗位置，由页面和场景检查脚本校验。它不占用图集条目；准备好的记录移到 `travelogues` 后再参与实际渲染。

```sh
node scripts/build-playground-glass.mjs
# 只重建分片编号和邻接数据时运行下行
node scripts/build-playground-pane-paths.mjs
# 只在需要更新地区轮廓时运行下行
node scripts/build-playground-light-map.mjs path/to/ne_110m_admin_0_map_units.geojson
node scripts/check-playground-sundial.mjs
```

地点轮廓来自 Natural Earth 1:110m Admin 0 Map Units v5.1.2，片区名称取 `SUBREGION`。构建使用本地 GeoJSON，部署使用已入库结果。现役石面程序材质由 `sundial-materials.ts` 生成，早期 WebP 贴图生成脚本留在素材档案。

音乐使用 sasakure.UK 的 *uzumakinoharu*。发布 MP3 从母版导出至 183.5 秒，保留自然尾音和约 3.2 秒的留白。Web Audio 每轮从曲首播放。母版与乐谱由用户的音乐项目维护，站点保留成品和界面署名。

## 更新卡片封面

用桌面浏览器打开 `/playground/`，静音进入，等光幕退去与镜头稳定。临时隐藏 `.sundial-heading` 和 `.sundial-interface` 后截取全景，构图保留石盘边缘、樱花树和现有实窗。将图裁为约 3:2 并导出宽约 960 px 的 WebP，覆盖 `public/assets/home/nav/playground.webp`。在中英文首页悬浮卡片核对取景，页面沿用现有的懒加载与外圈揭示。
