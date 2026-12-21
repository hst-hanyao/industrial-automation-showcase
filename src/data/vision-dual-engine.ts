import type { MediaAsset } from './capabilities'

export interface VisionPillar {
  readonly title: string
  readonly desc: string
  readonly tags: readonly string[]
}

export interface VisionPanelDetail {
  readonly note: string
  readonly checkPoints: readonly string[]
  readonly screenshotHint: string
  readonly inScreenshot: boolean
}

export interface VisionOperatorCategory {
  readonly category: string
  readonly count: string
  readonly examples: readonly string[]
}

export interface VisionVerification {
  readonly title: string
  readonly metric: string
  readonly desc: string
}

export interface VisionEngine {
  readonly id: 'opencv' | 'halcon'
  readonly name: string
  readonly shortName: string
  readonly badge: string
  readonly version: string
  readonly tagline: string
  readonly summary: string
  readonly panels: readonly string[]
  readonly defaultPanelIndex: number
  readonly previewMedia: MediaAsset
  readonly panelDetails: readonly VisionPanelDetail[]
  readonly pillars: readonly VisionPillar[]
  readonly operatorCategories: readonly VisionOperatorCategory[]
  readonly verifications: readonly VisionVerification[]
}

export const visionEngines: readonly VisionEngine[] = [
  {
    id: 'opencv',
    name: 'OpenCvSharp 4.13 工业视觉工作台',
    shortName: 'OpenCvSharp 工作台',
    badge: 'OPENCVSHARP 4.13 / WPF',
    version: '.NET Framework 4.8 · OpenCvSharp4 4.13.0 · Microsoft.Data.Sqlite 10.0.11',
    tagline: '76 项原子算子库 · 纯算法内核解耦 · 海康威视 MVS SDK 原生直驱',
    summary: '面向晶圆边缘检测和工业测量。采集接口支持请求 Bayer12 原始帧，算法可脱离 WPF 界面和数据库独立测试。',
    panels: [
      '相机采集',
      '视觉调试',
      '流程设置',
      '方法库（76 项）',
      '全局标定',
    ],
    defaultPanelIndex: 2,
    previewMedia: {
      file: 'vision-workbench.png',
      alt: 'OpenCvSharp 视觉流程设置页面，展示步骤列表、方法库、当前步骤参数与配方库',
      caption: 'OpenCvSharp 工作台 · 流程设置页总览',
      width: 1588,
      height: 894,
    },
    panelDetails: [
      {
        note: '先检查曝光与图像格式，保留原始帧，便于用同一张图复查算法。',
        checkPoints: ['Bayer12 原始帧', '曝光与丢帧检查', '句柄安全释放'],
        screenshotHint: '左侧为「流程设置」代表截图；相机采集页未单独截屏',
        inScreenshot: false,
      },
      {
        note: '将参考边缘和实际轮廓叠加，逐段检查偏差是否来自定位。',
        checkPoints: ['参考轮廓叠加', '当前步骤参数核对', '逐段偏差复查'],
        screenshotHint: '对应左侧底部「当前步骤参数」区；实时叠图画面未单独截屏',
        inScreenshot: true,
      },
      {
        note: '把标定、轮廓提取、配准和距离计算按顺序连接，再核对每一步的输出。',
        checkPoints: ['步骤顺序与启停', 'SQLite 配方库', 'PASS / NG 判断节点'],
        screenshotHint: '左侧当前展示即「流程设置」主界面（步骤列表 + 参数 + 配方库）',
        inScreenshot: true,
      },
      {
        note: '单独运行一个算法，固定输入图像与参数，比较输出轮廓和距离。',
        checkPoints: ['67 项基础原子算子', '9 项组合算子', '纯算法内核独立测试'],
        screenshotHint: '对应左侧右上方「方法库」目录及顶部「方法库」页签',
        inScreenshot: true,
      },
      {
        note: '核对标定参数是否匹配当前相机和分辨率，再将像素距离换算成实际尺寸。',
        checkPoints: ['Cv2.Undistort 畸变矫正', '相机分辨率匹配', '像素转物理尺寸'],
        screenshotHint: '对应左侧顶部「标定」页签入口；标定页未单独截屏',
        inScreenshot: false,
      },
    ],
    pillars: [
      {
        title: '纯算法边界隔离设计（VisionAtomic）',
        desc: '67 个基础原子算法的 ExecuteCore 均不超过 10 条有效语句，严禁跨层访问 WPF 控件、SQLite 或相机。算法实现只接收入参、校验边界并直接调用 Cv2 API，数据通过无状态管道流转。',
        tags: ['纯算法内核', '无状态管道', '高内聚边界'],
      },
      {
        title: '9 大特色组合原子算子体系',
        desc: '内置晶圆去边与精密测量关键算子：circle_roi（圆形掩模）、fit_circle（圆拟合）、subpixel_peak_refine（亚像素寻峰）、polar_profile_resample（极坐标重采样展开）及法向距离测量。',
        tags: ['亚像素拟合', '极坐标展开', '带符号法向测距'],
      },
      {
        title: '海康威视 MVS SDK 硬件级生命周期管理',
        desc: '使用 MvCameraControl.Net 4.8.0.3 管理原生句柄，支持请求未压缩 Bayer12 原始帧；相机采集效果和丢帧情况需在设备上验证。关闭流程按 Cancel → StopGrabbing → Close 组织。',
        tags: ['MVS SDK 4.8', 'Bayer12 无损采集', '句柄防泄漏'],
      },
      {
        title: '全局畸变矫正与 SQLite 配方管道',
        desc: '在配方执行前统一由 GlobalCalibrationPreprocessor 调用 Cv2.Undistort，按标定参数校正畸变，残余误差需用样件验证；配方通过 SQLite 事务持久化，输出由冻结 BitmapSource 异步呈现。',
        tags: ['Cv2.Undistort', 'SQLite 事务持久化', 'UI 冻结渲染'],
      },
    ],
    operatorCategories: [
      { category: '图像预处理与滤波', count: '18 算子', examples: ['高斯/双边滤波', '形态学开闭运算', '自适应二值化'] },
      { category: '边缘与亚像素拟合', count: '16 算子', examples: ['Canny 边缘', 'Sobel 梯度', '亚像素寻峰核'] },
      { category: '几何变换与极坐标', count: '14 算子', examples: ['极坐标展开', '透视变换', '仿射配准'] },
      { category: '特征提取与距离统计', count: '19 算子', examples: ['带符号法向求交', '轮廓曲率', '离散点滤波'] },
      { category: '专用组合原子算子', count: '9 组合', examples: ['circle_roi', 'polar_profile_resample', 'fit_circle'] },
    ],
    verifications: [
      { title: '算法独立性', metric: '独立内核', desc: '算法内核零依赖 WPF UI 与数据库，支持独立单元测试。' },
      { title: '图像采集格式', metric: '12 位原始帧', desc: '支持 Bayer12 原始帧的采集接口；真实相机效果和测量精度需现场验证。' },
      { title: '距离计算', metric: '亚像素采样', desc: '基于法向距离采样的晶圆去边检测，实际重复性需用样件验证。' },
    ],
  },
  {
    id: 'halcon',
    name: 'HALCON 24.11 工业配方工作台',
    shortName: 'HALCON 配方工作台',
    badge: 'HALCON 24.11 / C# 7.3',
    version: '.NET Framework 4.8 · HALCON 24.11.1 Steady · x64 WPF',
    tagline: '282 项算子目录 · 条件跳转与循环配方引擎 · 114 项离线回归测试',
    summary: '将 249 个二维算子和 33 个组合方法编排成配方，支持条件分支和循环。可用离线样图反复核对结果。',
    panels: [
      '相机接口（实机待验证）',
      '视觉调试控制台',
      '配方流程编排 (分支/循环)',
      'HALCON 算子库 (282项)',
      '物理标定板映射',
    ],
    defaultPanelIndex: 1,
    previewMedia: {
      file: 'halcon-offline-roi.png',
      alt: 'HALCON 离线示例中的圆形 ROI 示教界面，画布为离线合成几何测试图',
      caption: 'HALCON 离线示教 · 合成图圆形 ROI（单位 px）',
      width: 1224,
      height: 761,
    },
    panelDetails: [
      {
        note: '先用离线图像检查配方。相机触发与采集时序仍需连接实机验证。',
        checkPoints: ['离线样图先行', '采集接口已预留', '实机触发待验证'],
        screenshotHint: '左侧为「离线 ROI 示教」代表截图；实机相机页待联调',
        inScreenshot: false,
      },
      {
        note: '在样图上框选感兴趣区域，确认目标边缘位于区域内。',
        checkPoints: ['定位模板（矩形）', '圆形测量 ROI', '直径上下限与最低分数'],
        screenshotHint: '左侧当前展示即「离线 ROI 示教」画面（合成图 + 圆形 ROI 数值）',
        inScreenshot: true,
      },
      {
        note: '逐步执行配方，查看分支条件与循环结束时的中间结果。',
        checkPoints: ['条件分支与循环', '多帧综合策略', '生成新配方草稿'],
        screenshotHint: '对应左侧右下角「生成新配方草稿」入口；流程编排页未单独截屏',
        inScreenshot: true,
      },
      {
        note: '从原生算子和组合方法中选择步骤，分别核对图像、区域与数值输出。',
        checkPoints: ['249 项原生二维算子', '33 项内置组合方法', '114 项离线冒烟回归'],
        screenshotHint: '左侧为离线示教代表截图；算子目录页未单独截屏',
        inScreenshot: false,
      },
      {
        note: '检查标定板特征点与图像坐标的对应关系。离线示教图中的距离单位仍为像素。',
        checkPoints: ['标定板模型', '畸变参数求解', '离线示教单位仍为 px'],
        screenshotHint: '左侧可见测量单位标注 px；物理标定页需结合设备实测',
        inScreenshot: true,
      },
    ],
    pillars: [
      {
        title: '282 算子传统二维视觉目录架构',
        desc: '包含 249 个原生二维算子与 33 个内置组合方法。涵盖亚像素边缘提取、形状匹配、测量拟合、区域形态学与色彩空间变换，结构化分类清晰。',
        tags: ['249 原生算子', '33 组合方法', '形状匹配与测量'],
      },
      {
        title: '工业配方流程编排引擎',
        desc: '打破单一顺序流，支持数值/逻辑判定分支、循环迭代、多帧综合策略及样本可行性校验；使用 schema 8 配置库管理工程配置。',
        tags: ['条件分支', '循环调度', '多帧策略', '配置库 Schema 8'],
      },
      {
        title: '离线回归验证体系（SmokeTests）',
        desc: '搭建独立的自动回归测试套件 HalconVision.SmokeTests，覆盖算子注册、参数校验、异常拦截与多线程内存释放，测试结果仅适用于记录的离线范围，不代表现场长期运行验收。',
        tags: ['114 项离线回归', '自动回归测试', '工程鲁棒性'],
      },
      {
        title: '标定板与相机接口',
        desc: '支持标定板模型和畸变参数处理；实际物理坐标映射与精度需结合设备标定及现场验证。',
        tags: ['标定板模型', '物理尺寸映射', '畸变参数求解'],
      },
    ],
    operatorCategories: [
      { category: '图像、通道与域', count: '27 算子', examples: ['copy_image', 'count_channels'] },
      { category: '滤波、增强与缺陷', count: '51 算子', examples: ['mean_image', 'gauss_filter'] },
      { category: '分割', count: '16 算子', examples: ['threshold', 'dyn_threshold'] },
      { category: '区域与形态学', count: '62 算子', examples: ['connection', 'select_shape'] },
      { category: 'XLD、边缘与轮廓', count: '54 算子', examples: ['edges_sub_pix', 'fit_circle_contour_xld'] },
      { category: '变换与二维几何', count: '39 算子', examples: ['affine_trans_image'] },
      { category: '内置工程组合方法', count: '33 组合', examples: ['单圆测量'] },
    ],
    verifications: [
      { title: '冒烟测试覆盖', metric: '114 项通过', desc: '全自动控制台冒烟测试，2026 年 10 月离线交付记录，不代表现场长期运行验收。' },
      { title: '算子目录', metric: '282 项算子', desc: '包含 249 个原生算子和 33 个组合方法。' },
      { title: '流程灵活性', metric: '逻辑闭环', desc: '通过条件跳转与循环组合不同的检测步骤。' },
    ],
  },
] as const
