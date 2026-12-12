export const stations = [
  {
    id: 'hmi', name: '上位机', category: '上位机与运动控制', color: '#64eaff',
    title: '一次点击，命令发往哪里？',
    summary: '从 WPF 按钮追到 ADS 命令包，再沿状态读取链回到界面。切换画面，查看程序与设备的对应关系。',
    views: [
      { label: '设备地图', file: 'hmi-device-map.png' },
      { label: '数据总览', file: 'hmi-dashboard.png' },
      { label: '工作台概念', scene: 'workstation' },
    ],
    links: [['查看写入链', '/hmi?chain=manual'], ['运动控制', '/hmi?section=motion-call-chain']],
  },
  {
    id: 'plc', name: 'PLC 控制', category: 'PLC 逻辑', color: '#ad9aff',
    title: '按下开阀，为什么还没动作？',
  },
  {
    id: 'twin', name: '三维仿真', category: '设备仿真', color: '#ff9ed9',
    title: '跟着晶圆走过每个工位',
    summary: '进入教学工作台，单步查看晶圆搬运与工艺顺序。也可以切换到拉弯机，观察多轴运动和机构联动。',
    views: [
      { label: '晶圆电镀', scene: 'waferplt', simulation: true },
      { label: '拉弯机', scene: 'stretch-bender', simulation: true },
      { label: '整机概念', scene: 'cleanroom' },
    ],
    links: [['晶圆电镀 3D', 'waferplt/'], ['拉弯机 3D', 'stretch-bender/']],
  },
  {
    id: 'vision', name: '机器视觉', category: '视觉检测', color: '#87ffe1',
    title: '如何看清晶圆边缘的偏差？',
    summary: '先提取轮廓，再配准参考边缘。沿法向计算距离，观察镀层连续性和偏移。',
    views: [
      { label: '视觉工作台', file: 'vision-workbench.png' },
      { label: '离线 ROI 示教', file: 'halcon-offline-roi.png' },
      {
        label: 'YOLO26s 手势识别', file: 'gesture-three.webp', gesture: true,
        title: '伸出了几根手指，做的是什么手势？',
        summary: '切换七种手势的实拍，对照 21 个关键点，看看同样伸出一根手指，如何区分食指指向和点赞。',
      },
    ],
    links: [['查看双引擎工作台', '/vision'], ['手势与计数', '/vision/gesture'], ['视觉笔记', '/learn/vision']],
  },
  {
    id: 'electrical', name: '电气设计', category: '接线追溯', color: '#ffbb79',
    title: '一根导线，能追到哪里？',
    summary: '从 PLC 输入点反查端子和连接器，逐段核对导线两端。图纸已脱敏，线号与功能采用示例标注。',
    views: [{ label: 'PLC 输入', drawing: 'plc-input' }, { label: '端子排', drawing: 'terminal' }, { label: '连接器', drawing: 'connector' }],
    links: [['查阅电气图纸', '/electrical'], ['逐线追溯', '/electrical?section=wiring-trace']],
  },
] as const

export type Station = Exclude<typeof stations[number], { id: 'plc' }>
export type StationView = Station['views'][number]
