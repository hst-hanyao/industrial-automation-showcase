export type Scenario = 'normal' | 'blocked'

export const traceSteps = [
  { label: '点击按钮', title: '按钮发出操作意图', text: 'WPF 从按钮读取输出点，查询当前状态，再把目标值交给 ViewModel。', source: 'manual-click' },
  { label: '转发请求', title: '界面交给通信层', text: 'ViewModel 给写入设置超时，并通过客户端发出数字输出请求。', source: 'manual-write' },
  { label: 'ADS 写入', title: '命令包写入 ADS', text: '命令包首尾写入同一序号，用于检查数据一致性。判断设备有没有动作，还要看反馈。', source: 'ads-packet' },
  { label: 'PLC 接收', title: '请求位复位，动作还没开始', text: '以开阀为例，HostCommand 捕获上升沿后复位请求位。此时只能确认 PLC 已收到请求。' },
  { label: '许可判断', title: '开阀许可成立', text: 'Interlock 检查模式、占用和前置条件。许可成立，Manual 将请求交给 Control。',
    blocked: ['开阀许可不足', 'Interlock 检查发现前置条件未满足。Manual 拒绝这次请求，流程停在许可判断。'] },
  { label: '输出映射', title: '输出已接通，等待阀门到位', text: 'Control 生成逻辑输出，OutputMapping 把它映射到通道。阀门动作需要时间。',
    blocked: ['没有新的开阀输出', 'Control 未收到开阀指令，输出保持断开。被拒的请求不会排队等待。'] },
  { label: '到位反馈', title: '传感器确认阀门已开', text: '开到位信号变为有效。StatePublish 分别发布输出状态和传感器反馈。',
    blocked: ['传感器仍未检测到开到位', '阀门保持原位。StatePublish 仍然发布状态，界面可以继续读取。'] },
  { label: '界面回读', title: '输出和到位反馈都已确认', text: '上位机周期读取状态快照。对照输出与反馈，就能区分发出命令和执行完成。', source: 'shell-read',
    blocked: ['命令已收到，许可未通过', '先核对模式、占用和联锁条件。许可恢复后，旧请求不会自动重放。'] },
] as const

export const lastStep = traceSteps.length - 1

// Discrete teaching frames. A received edge and an accepted command are distinct.
export function traceFrame(scenario: Scenario, index: number) {
  const step = traceSteps[index]
  if (!step) throw new RangeError('Unknown trace step')
  const rejected = scenario === 'blocked' && index >= 4
  const [title, text] = rejected && 'blocked' in step ? step.blocked : [step.title, step.text]
  const received = index >= 3
  const permit = index < 4 ? undefined : !rejected
  const output = permit === true && index >= 5
  const feedback = output && index >= 6
  return {
    title, text, received, permit, output, feedback,
    source: 'source' in step ? step.source : undefined,
    signals: [
      received ? '已接收' : index === 2 ? '已写入' : '待写入',
      rejected ? '未通过' : permit ? '通过' : '待判断',
      output ? '接通' : '断开',
      feedback ? '已到位' : '未到位',
    ],
  }
}
