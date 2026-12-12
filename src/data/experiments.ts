export const experiments = [
  {
    to: '/lab/gesture',
    action: '进入实验',
    title: 'YOLO26s 手势识别与手指计数',
    description: '同样伸出一根手指，模型怎么区分点赞和指向？切换七种实拍手势，观察 21 个关键点，试着调高置信度门槛。',
    keywords: '手指数量 数量识别 手部关键点 骨架 握拳 食指 点赞 V 手势 张掌 置信度',
  },
  {
    to: '/lab/projects',
    action: '浏览系统界面',
    title: '工业自动化项目管理系统',
    description: '一台晶圆电镀设备，从需求确认到现场复测。通过八张软件截图，查看电气、采购和程序开发如何协作。',
    keywords: '项目管理 ProjectManage 项目台账 交期看板 采购 BOM 现场调试 研发进度 Vue FastAPI',
  },
] as const
