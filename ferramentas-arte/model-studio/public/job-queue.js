// Job queue for the library sidebar. Server jobs (/api/generate, /api/views, /api/outfits) are polled at
// /api/jobs/<id>; synchronous Blender calls run as local tasks so every long operation shows up in one place.
import { $, el, icon, api, formatDuration } from './dom.js';

const POLL_MS = 1500;
const STORAGE_KEY = 'modelStudio.runningJobs';
const FINISHED_KEEP = 8;

const STATUS_ICONS = { running: 'clock', done: 'check', error: 'alert', lost: 'alert' };

export class JobQueue {
  constructor({ onServerJobFinished } = {}) {
    this.jobs = new Map(); // id -> job
    this.listeners = new Set();
    this.onServerJobFinished = onServerJobFinished;
    this.sequence = 0;
    $('clearFinishedJobs').addEventListener('click', () => this.clearFinished());
    setInterval(() => this.refreshElapsed(), 1000);
  }

  onChange(listener) {
    this.listeners.add(listener);
  }

  /** Jobs of one kind that are still running or failed and not dismissed, newest first. */
  visibleJobs(kind) {
    return [...this.jobs.values()].filter((job) => (!kind || job.kind === kind)).reverse();
  }

  /** Follows a server job until it ends. Resolves with the server's job object; rejects with its error. */
  trackServerJob(serverJobId, { title, kind = 'generate', detail = '' }) {
    const job = this.add({ title, kind, detail, serverJobId, progress: 0.02, message: 'Na fila…' });
    this.persist();
    return this.poll(job);
  }

  /** Runs a promise-returning task as an indeterminate job (synchronous Blender calls). */
  async trackLocalTask(title, task, { kind = 'blender', detail = '' } = {}) {
    const job = this.add({ title, kind, detail, progress: null, message: detail || 'Processando…' });
    try {
      const result = await task((message) => this.update(job, { message }));
      this.update(job, { status: 'done', progress: 1, message: 'Pronto', finishedAt: Date.now() });
      return result;
    } catch (error) {
      this.update(job, { status: 'error', message: error.message, finishedAt: Date.now() });
      throw error;
    }
  }

  /** Re-attaches to server jobs that were running before a page reload (the server keeps them in memory). */
  restore() {
    let saved = [];
    try {
      saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    } catch {
      saved = [];
    }
    for (const entry of saved) {
      const job = this.add({ ...entry, progress: 0.02, message: 'Reconectando…' });
      this.poll(job).then(
        (result) => this.onServerJobFinished?.(job, result),
        () => this.onServerJobFinished?.(job, null),
      );
    }
  }

  add(fields) {
    this.sequence += 1;
    const job = { id: `job-${Date.now()}-${this.sequence}`, status: 'running', startedAt: Date.now(), ...fields };
    this.jobs.set(job.id, job);
    this.render();
    return job;
  }

  update(job, fields) {
    Object.assign(job, fields);
    if (job.status !== 'running') this.persist();
    this.render();
  }

  async poll(job) {
    for (;;) {
      await new Promise((resolve) => setTimeout(resolve, POLL_MS));
      let serverJob;
      try {
        serverJob = await api(`/api/jobs/${job.serverJobId}`);
      } catch (error) {
        // 404: the server restarted and forgot the job; anything else is a transient network error.
        if (/404|não encontrad/i.test(error.message)) {
          this.update(job, { status: 'lost', message: 'O servidor reiniciou e perdeu este job.', finishedAt: Date.now() });
          throw new Error('O servidor reiniciou e perdeu este job.');
        }
        continue;
      }
      if (serverJob.status === 'error') {
        this.update(job, { status: 'error', message: serverJob.message, finishedAt: Date.now() });
        throw new Error(serverJob.message);
      }
      if (serverJob.status === 'done') {
        this.update(job, { status: 'done', progress: 1, message: serverJob.message || 'Pronto', finishedAt: Date.now(), result: serverJob.model });
        return serverJob;
      }
      this.update(job, { progress: serverJob.progress, message: serverJob.message });
    }
  }

  dismiss(id) {
    this.jobs.delete(id);
    this.render();
  }

  clearFinished() {
    for (const [id, job] of this.jobs) if (job.status !== 'running') this.jobs.delete(id);
    this.render();
  }

  persist() {
    const running = [...this.jobs.values()]
      .filter((job) => job.status === 'running' && job.serverJobId)
      .map(({ serverJobId, title, kind, detail, startedAt }) => ({ serverJobId, title, kind, detail, startedAt }));
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(running));
    } catch {
      // Storage full or blocked: losing reload recovery is acceptable.
    }
  }

  trimFinished() {
    const finished = [...this.jobs.values()].filter((job) => job.status !== 'running');
    for (const job of finished.slice(0, Math.max(0, finished.length - FINISHED_KEEP))) this.jobs.delete(job.id);
  }

  render() {
    this.trimFinished();
    const jobs = this.visibleJobs();
    const running = jobs.filter((job) => job.status === 'running').length;
    $('queueCount').textContent = String(running);
    $('queueCount').className = `pill${running ? ' warn' : ''}`;
    $('jobEmpty').hidden = jobs.length > 0;
    $('clearFinishedJobs').hidden = jobs.every((job) => job.status === 'running');
    const list = $('jobList');
    const existing = new Map([...list.children].map((item) => [item.dataset.jobId, item]));
    const ordered = jobs.map((job) => {
      const item = existing.get(job.id) ?? this.createItem(job);
      this.fillItem(item, job);
      existing.delete(job.id);
      return item;
    });
    for (const stale of existing.values()) stale.remove();
    ordered.forEach((item, index) => {
      if (list.children[index] !== item) list.insertBefore(item, list.children[index] ?? null);
    });
    for (const listener of this.listeners) listener(this);
  }

  createItem(job) {
    const dismiss = el('button', { className: 'job-dismiss', type: 'button', title: 'Remover da fila', attributes: { 'aria-label': 'Remover da fila' } }, icon('close'));
    dismiss.addEventListener('click', () => this.dismiss(job.id));
    return el('li', { className: 'job', dataset: { jobId: job.id } },
      icon('clock'),
      el('span', { className: 'job-title' }),
      el('span', { className: 'job-time' }),
      dismiss,
      el('span', { className: 'job-message' }),
      el('span', { className: 'job-bar' }, el('i')));
  }

  fillItem(item, job) {
    item.dataset.status = job.status;
    item.toggleAttribute('data-indeterminate', job.status === 'running' && job.progress === null);
    item.querySelector('.icon use').setAttribute('href', `#i-${STATUS_ICONS[job.status]}`);
    item.querySelector('.job-title').textContent = job.title;
    item.querySelector('.job-title').title = job.detail || job.title;
    const percent = job.progress === null ? '' : ` · ${Math.round(job.progress * 100)}%`;
    item.querySelector('.job-message').textContent = job.status === 'running' ? `${job.message ?? ''}${percent}` : job.message ?? '';
    item.querySelector('.job-message').title = job.message ?? '';
    item.querySelector('.job-time').textContent = formatDuration(Date.now() - job.startedAt);
    item.querySelector('.job-bar i').style.transform = job.progress === null ? '' : `scaleX(${Math.min(Math.max(job.progress, 0), 1)})`;
  }

  refreshElapsed() {
    for (const item of $('jobList').children) {
      const job = this.jobs.get(item.dataset.jobId);
      if (job?.status === 'running') item.querySelector('.job-time').textContent = formatDuration(Date.now() - job.startedAt);
    }
  }
}
