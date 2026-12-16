// 移植旧版 timer.js 的桌面通知逻辑
let notifyHintShown = false;

export function ensureNotificationPermission(): void {
  if (typeof Notification === 'undefined') return;
  if (Notification.permission === 'default') {
    try {
      Notification.requestPermission();
    } catch (e) {
      /* 旧版返回 Promise 之外的实现，忽略 */
    }
  }
}

export function sendNotification(title: string, body: string, onHint?: (tip: string) => void): void {
  if (typeof Notification === 'undefined') return;
  if (Notification.permission === 'granted') {
    new Notification(title, { body, tag: 'pomodoro-phase', requireInteraction: true });
    return;
  }
  if (!notifyHintShown) {
    notifyHintShown = true;
    const tip =
      Notification.permission === 'denied'
        ? '桌面通知已被浏览器拦截，点击地址栏左侧🔒→允许通知，息屏也能收到提醒。'
        : '想在息屏/切走时也收到提醒？请在浏览器允许本页面的桌面通知。';
    onHint?.('🔔 ' + tip);
  }
}
