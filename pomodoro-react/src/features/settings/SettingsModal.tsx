import { useState } from 'react';
import type { Profile } from '../../storage';
import {
  loadProfiles,
  saveProfiles,
  getActiveProfileName,
  setActiveProfileName,
  getActiveProfile,
  MAX_PROFILES,
} from '../../storage';

interface Props {
  soundMuted: boolean;
  volume: number;
  onToggleSound: () => void;
  onVolumeChange: (v: number) => void;
  timingLocked: boolean;
  onApply: (profile: { split: number; exec: number; review: number; rounds: number }) => void;
  onStatus: (msg: string, type: 'info' | 'warning' | 'danger' | 'success') => void;
  onClose: () => void;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function SettingsModal({ soundMuted, volume, onToggleSound, onVolumeChange, timingLocked, onApply, onStatus, onClose }: Props) {
  const [split, setSplit] = useState<string>(() => String(getActiveProfile().split));
  const [exec, setExec] = useState<string>(() => String(getActiveProfile().exec));
  const [review, setReview] = useState<string>(() => String(getActiveProfile().review));
  const [profiles, setProfiles] = useState<Profile[]>(() => loadProfiles());

  const activeName = getActiveProfileName();
  const rounds = getActiveProfile().rounds || 1;

  const ps = clamp(parseInt(split) || 5, 1, 30);
  const pe = clamp(parseInt(exec) || 25, 5, 90);
  const pr = clamp(parseInt(review) || 5, 1, 30);
  const total = ps + pe * rounds + pr * rounds;

  const apply = () => {
    onApply({ split: ps, exec: pe, review: pr, rounds });
    onStatus(`设置已保存，总时长 ${total} 分钟`, 'success');
    onClose();
  };

  const saveAsNew = () => {
    if (profiles.length >= MAX_PROFILES) {
      onStatus(`最多保存 ${MAX_PROFILES} 个配置，请先删除一个`, 'warning');
      return;
    }
    const name = window.prompt('请输入配置名称（如：专注写作、快速决策）：');
    if (!name || !name.trim()) return;
    const trimName = name.trim();
    if (profiles.find((p) => p.name === trimName)) {
      onStatus(`名称 "${trimName}" 已存在，请更换`, 'warning');
      return;
    }
    const list = [...profiles, { name: trimName, split: ps, exec: pe, review: pr, rounds }];
    saveProfiles(list);
    setActiveProfileName(trimName);
    setProfiles(list);
    onStatus(`配置 "${trimName}" 已保存`, 'success');
  };

  const updateCurrent = () => {
    const idx = profiles.findIndex((p) => p.name === activeName);
    if (idx === -1) {
      onStatus('请先选择一个配置', 'warning');
      return;
    }
    const list = [...profiles];
    list[idx] = { name: activeName, split: ps, exec: pe, review: pr, rounds };
    saveProfiles(list);
    setProfiles(list);
    onStatus(`配置 "${activeName}" 已更新`, 'success');
  };

  const removeProfile = (name: string) => {
    if (profiles.length <= 1) {
      onStatus('至少保留一个配置', 'warning');
      return;
    }
    if (!window.confirm(`确定删除配置 "${name}" 吗？`)) return;
    const list = profiles.filter((p) => p.name !== name);
    saveProfiles(list);
    if (getActiveProfileName() === name) setActiveProfileName(list[0].name);
    setProfiles(list);
    onStatus(`配置 "${name}" 已删除`, 'info');
  };

  const loadProfile = (name: string) => {
    const p = profiles.find((item) => item.name === name);
    if (!p) return;
    setSplit(String(p.split));
    setExec(String(p.exec));
    setReview(String(p.review));
    setActiveProfileName(name);
  };

  return (
    <div className="modal-overlay show">
      <div className="modal settings">
        <div className="modal-title">设置</div>

        <div className="settings-sound">
          <div className="settings-sound-row">
            <span>音效</span>
            <button type="button" className="btn timer-secondary" aria-label="音效静音" aria-pressed={soundMuted} onClick={onToggleSound}>
              {soundMuted ? '已静音' : '已开启'}
            </button>
          </div>
          <label className="settings-sound-row">
            <span>音量</span>
            <input type="range" min={0} max={100} value={volume} onChange={(e) => onVolumeChange(Number(e.target.value))} />
            <span>{volume}%</span>
          </label>
          <p>声音设置即时生效</p>
        </div>

        {timingLocked && <p className="settings-lock-note">计时进行中，暂停后可修改时间设置。</p>}
        <fieldset className="settings-timing" disabled={timingLocked}>

          <div className="settings-group">
            <label className="settings-section-title">已保存的配置</label>
            <div className="scroll-list-sm">
              {profiles.length === 0 ? (
                <div style={{ color: '#94a8be', padding: '8px' }}>暂无保存的配置</div>
              ) : (
                profiles.map((p) => {
                  const isActive = p.name === activeName;
                  const r = p.rounds || 1;
                  const pt = p.split + p.exec * r + p.review * r;
                  return (
                    <div
                      className="export-session-item"
                      key={p.name}
                      style={isActive ? { border: '2px solid #667eea', background: '#f0f4ff' } : undefined}
                    >
                      <div style={{ flex: 1 }}>
                        <strong>
                          {isActive ? '● ' : ''}
                          {p.name}
                        </strong>
                        <small style={{ color: '#5c7a9a', marginLeft: '8px' }}>
                          ({p.split}/{p.exec}/{p.review} · {r}轮 · {pt}min)
                        </small>
                      </div>
                      <button
                        className="btn btn-secondary"
                        style={{ flex: 'none', minWidth: 'auto', padding: '4px 10px' }}
                        onClick={() => loadProfile(p.name)}
                      >
                        加载
                      </button>
                      <button
                        className="btn btn-danger"
                        style={{ flex: 'none', minWidth: 'auto', padding: '4px 10px', marginLeft: '4px' }}
                        onClick={() => removeProfile(p.name)}
                      >
                        删除
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="settings-divider">
            <div className="settings-row">
              <div className="settings-group settings-col">
                <label>🧩 拆分 (分钟)</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  className="settings-input"
                  value={split}
                  onChange={(e) => setSplit(e.target.value)}
                />
              </div>
              <div className="settings-group settings-col">
                <label>🎯 执行 (分钟)</label>
                <input
                  type="number"
                  min={5}
                  max={90}
                  className="settings-input"
                  value={exec}
                  onChange={(e) => setExec(e.target.value)}
                />
              </div>
              <div className="settings-group settings-col">
                <label>📝 复盘 (分钟)</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  className="settings-input"
                  value={review}
                  onChange={(e) => setReview(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="settings-preview">
            总时长: {total} 分钟（{rounds}轮: {ps} + {pe} + {pr}
            {rounds >= 2 ? ` + ${pe} + ${pr}` : ''}）
          </div>

          <div className="settings-btn-row">
            <button className="btn btn-secondary" onClick={saveAsNew}>
              💾 另存为新配置
            </button>
            <button className="btn btn-secondary" onClick={updateCurrent}>
              🔄 更新当前配置
            </button>
          </div>

        </fieldset>

        <div className="modal-buttons">
          <button className="btn btn-primary" onClick={apply} disabled={timingLocked}>
            保存设置并关闭
          </button>
          <button className="modal-btn center" onClick={onClose}>
            {timingLocked ? '关闭' : '取消'}
          </button>
        </div>
      </div>
    </div>
  );
}
