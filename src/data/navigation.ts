export const primaryPages = [
  { title: '上位机', to: '/hmi', keywords: 'WPF ADS C# 界面 架构 调用链' },
  { title: 'PLC', to: '/plc', keywords: 'TwinCAT 架构 控制' },
  { title: '机器视觉', to: '/vision', keywords: '晶圆 OpenCV HALCON ROI' },
  { title: '问题排查', to: '/cases', keywords: '故障 案例 现场' },
  { title: '电气设计', to: '/electrical', keywords: '电气图纸 脱敏 PDF 制图 电气柜 主回路 控制电源 接线 端子排 连接器' },
  { title: '学习笔记', to: '/learn', keywords: '学习记录 知识' },
  { title: '探索实验室', to: '/lab', keywords: '趣味实验 互动体验' },
] as const

export const demos = [
  { title: '晶圆电镀工艺', to: 'waferplt/', keywords: '单步工序 · 干湿片追踪' },
  { title: '三维拉弯机', to: 'stretch-bender/', keywords: '16 轴 · 正运动学' },
] as const
