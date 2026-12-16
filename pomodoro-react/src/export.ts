// 移植旧版 export.js 的 exportMarkdown（ICS/GCal 导出已放弃，只保留 Markdown）
import type { PhaseDef, PhaseKey, Session } from './state';

export function buildMarkdown(
  sessions: Session[],
  phases: Partial<Record<PhaseKey, PhaseDef>>,
  phaseOrderLength: number,
): string {
  const today = new Date().toISOString().split('T')[0];
  let md = '# 🍅 番茄钟记录 - ' + today + '\n\n';
  md += '> 自动生成于 ' + new Date().toLocaleString('zh-CN') + '\n\n';
  md += '---\n\n';

  sessions.forEach((session, index) => {
    const startTime = session.startTime ? new Date(session.startTime) : null;
    const startTimeStr = startTime
      ? startTime.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
      : '--:--';

    const lastPhase = session.phases.length > 0 ? session.phases[session.phases.length - 1] : null;
    const endTime = lastPhase && lastPhase.completedAt ? new Date(lastPhase.completedAt) : null;
    const endTimeStr = endTime
      ? endTime.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
      : '--:--';

    md += '## 轮次 ' + (index + 1) + ' - ' + startTimeStr + ' ~ ' + endTimeStr + '\n\n';
    md += '**任务：** ' + (session.taskName || '未命名任务') + '\n\n';

    if (session.linkedEvent) {
      const le = session.linkedEvent;
      md += '**📅 关联日程：** ' + le.title + (le.isAllDay ? '（全天）' : '') + '\n\n';
    }

    if (session.phases.length > 0) {
      md += '| 阶段 | 类型 | 产出 |\n';
      md += '|------|------|------|\n';
      session.phases.forEach((p) => {
        const phase = phases[p.phase];
        const icon = phase ? phase.icon : '🔹';
        const phaseName = phase ? phase.name : p.phase;
        const typeName = p.outputTypeName || p.outputType || '未分类';
        const output = (p.output || '').replace(/\n/g, ' ').replace(/\|/g, '\\|') || '（无产出）';
        md += '| ' + icon + ' ' + phaseName + ' | ' + typeName + ' | ' + output + ' |\n';
      });
      md += '\n';
    }

    const reviews = session.phases.filter((p) => p.phase.startsWith('review'));
    if (reviews.length > 0) {
      md += '**📝 复盘笔记：**\n\n';
      reviews.forEach((r) => {
        const phase = phases[r.phase];
        const reviewName = phase ? phase.name : r.phase;
        const output = r.output || '（无笔记）';
        md += '- **' + reviewName + '：** ' + output.replace(/\n/g, ' ') + '\n';
      });
      md += '\n';
    }

    const isCompleted = session.phases.length >= phaseOrderLength;
    const review2 = session.phases.find((p) => p.phase === 'review2');
    let completionStatus = '未完成';
    if (isCompleted) {
      if (review2 && review2.output) {
        const lowerOutput = review2.output.toLowerCase();
        if (lowerOutput.includes('达标') || lowerOutput.includes('完成') || lowerOutput.includes('yes')) {
          completionStatus = '✅ 达标完成';
        } else {
          completionStatus = '⚠️ 已完成但未完全达标';
        }
      } else {
        completionStatus = '✅ 已完整执行';
      }
    } else if (session.phases.length > 0) {
      completionStatus = '⏸️ 进行中（' + session.phases.length + '/' + phaseOrderLength + ' 阶段）';
    }
    md += '**完成情况：** ' + completionStatus + '\n\n';

    if (session.ideas && session.ideas.length > 0) {
      md += '**💭 延后想法：**\n\n';
      session.ideas.forEach((idea) => {
        md += '- [' + (idea.capturedAt || '--:--') + '] ' + idea.text + '\n';
      });
      md += '\n';
    }

    md += '---\n\n';
  });

  md += '\n*由决策番茄钟自动生成*\n';

  return md;
}

export function downloadMarkdown(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
