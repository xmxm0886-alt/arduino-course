import { feedbackExample } from './feedbackExamples';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CATEGORIES, feedback, type Category, type Comment, type Summary } from './feedbackApi';
import { WorkMediaDialog, type WorkMedia } from './WorkMediaDialog';

const errorMessage = (error: unknown) => error instanceof Error ? error.message : '操作暂时无法完成。';
type FeedbackExample = { likes: number; comments: Comment[] };
const commentDate = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short' });

function Icon({ name }: { name: 'like' | 'comment' }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {name === 'like' ? <path d="M7 11v9H3v-9zM7 11l4.4-7a2 2 0 0 1 2.1 2.2l-.4 4.8h5.2a2 2 0 0 1 2 2.4l-1.1 5.1a2 2 0 0 1-2 1.6H7" />
        : <path d="M20.5 11.5a7.5 7.5 0 0 1-7.5 7.5 8 8 0 0 1-3.2-.7L5 20l1.5-4.3a7.6 7.6 0 1 1 14-4.2ZM9 11.5h.01m3.49 0h.01m3.49 0h.01" />}
    </svg>
  );
}

export function WorkFeedback({ work, experienceHref, media, summary, example, onChange }: {
  work: { id: string; title: string };
  experienceHref: string;
  media: WorkMedia;
  summary?: Summary;
  example?: FeedbackExample;
  onChange(value: Summary): void;
}) {
  const demo = feedbackExample(work.id);
  const [open, setOpen] = useState(false);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const toggleLike = async () => {
    setSaving(true);
    setError('');
    try { onChange((await feedback.like(work.id, !summary?.liked)).summary); }
    catch (e) { setError(errorMessage(e)); }
    finally { setSaving(false); }
  };

  return (
    <div className="work-feedback">
      <div className="work-feedback__actions" role="group" aria-label={`${work.title}互动`}>
        {example ? (
          <span className="work-feedback__button work-feedback__example-likes">
            <Icon name="like" /> <span>点赞</span> <b>{example.likes}</b>
          </span>
        ) : (
          <button type="button" className="work-feedback__button work-feedback__like" aria-pressed={summary?.liked ?? false}
            disabled={saving} onClick={() => void toggleLike()}>
            <Icon name="like" /> <span>点赞</span> <b>{(summary?.likes ?? 0) + (demo?.likes ?? 0)}</b>
          </button>
        )}
        <button type="button" className="work-feedback__button" aria-haspopup="dialog" onClick={() => setOpen(true)}>
          <Icon name="comment" /> <span>评论</span> <b>{example?.comments.length ?? ((summary?.comments ?? 0) + (demo?.comments.length ?? 0))}</b>
        </button>
        <a className="work-feedback__button work-feedback__experience" href={experienceHref}
          target="_blank" rel="noopener" aria-label={`体验${work.title}`}><span>体验</span></a>
        <button type="button" className="work-feedback__button" aria-haspopup="dialog"
          onClick={() => setMediaOpen(true)}><span>演示视频</span></button>
      </div>
      {demo && <div style={{textAlign:'right',color:'#737c79',fontSize:12,lineHeight:1.5,marginTop:5}}>含教学演示数据</div>}
      {error && <p className="work-feedback__error" role="alert">{error}</p>}
      {open && <FeedbackDialog work={work} examples={example?.comments} onClose={() => setOpen(false)} onChange={onChange} />}
      {mediaOpen && <WorkMediaDialog title={work.title} media={media} onClose={() => setMediaOpen(false)} />}
    </div>
  );
}

function FeedbackDialog({ work, examples, onClose, onChange }: {
  work: { id: string; title: string };
  examples?: Comment[];
  onClose(): void;
  onChange(value: Summary): void;
}) {
  const samples = examples ?? feedbackExample(work.id)?.comments ?? [];
  const dialog = useRef<HTMLDialogElement>(null);
  const textBox = useRef<HTMLTextAreaElement>(null);
  const attempt = useRef<{ key: string; draft: string } | null>(null);
  const initialRequest = useRef<AbortController | null>(null);
  const [entries, setEntries] = useState<Comment[]>([]);
  const [before, setBefore] = useState<number | null>(null);
  const [loading, setLoading] = useState(!examples);
  const [loadError, setLoadError] = useState('');
  const [formError, setFormError] = useState('');
  const [message, setMessage] = useState('');
  const [category, setCategory] = useState<Category>('interaction');
  const [name, setName] = useState('');
  const [body, setBody] = useState('');
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const [posting, setPosting] = useState(false);
  const [deleting, setDeleting] = useState<number | null>(null);

  useEffect(() => { dialog.current?.showModal(); }, []);

  const loadPage = async (cursor: number | null = null, signal?: AbortSignal) => {
    setLoading(true);
    setLoadError('');
    try {
      const page = await feedback.comments(work.id, cursor, signal);
      setEntries((current) => cursor === null ? page.entries : [...current, ...page.entries]);
      setBefore(page.before);
    } catch (error) {
      if (!signal?.aborted) setLoadError(errorMessage(error));
    } finally { if (!signal?.aborted) setLoading(false); }
  };

  useEffect(() => {
    if (examples) return;
    const controller = new AbortController();
    initialRequest.current = controller;
    void loadPage(null, controller.signal);
    return () => controller.abort();
  }, [work.id, examples]); // The dialog is mounted for one work.

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage('');
    setFormError('');
    if (body.trim().length < 5) {
      setFormError('请至少写 5 个字，说明具体的观察或建议。');
      return;
    }
    const input = { category, name, body, parentId: replyTo?.id ?? null };
    const draft = JSON.stringify(input);
    if (attempt.current?.draft !== draft) attempt.current = { key: crypto.randomUUID(), draft };
    setPosting(true);
    try {
      const result = await feedback.post(work.id, { ...input, requestId: attempt.current.key });
      onChange(result.summary);
      setMessage(replyTo ? '回复已发布。' : '评论已发布。');
      setBody('');
      setReplyTo(null);
      attempt.current = null;
      initialRequest.current?.abort();
      await loadPage();
    } catch (error) { setFormError(errorMessage(error)); }
    finally { setPosting(false); }
  };

  const remove = async (entry: Comment) => {
    setDeleting(entry.id);
    setLoadError('');
    try {
      onChange((await feedback.remove(work.id, entry.id)).summary);
      setEntries((current) => current.filter((c) => c.id !== entry.id).map((c) => c.parentId === entry.id ? { ...c, parentName: null } : c));
      if (replyTo?.id === entry.id) setReplyTo(null);
      setMessage('评论已删除。');
    } catch (error) { setLoadError(errorMessage(error)); }
    finally { setDeleting(null); }
  };

  const startReply = (entry: Comment) => {
    setReplyTo(entry);
    setCategory(entry.category);
    textBox.current?.focus();
  };

  return (
    <dialog ref={dialog} className="work-feedback-dialog" aria-labelledby={`feedback-title-${work.id}`}
      onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
      <div className="work-feedback-dialog__body">
        <header className="work-feedback-dialog__head">
          <div>
            <h2 id={`feedback-title-${work.id}`}>{work.title}</h2>
            <p>{examples ? '互评示例' : '作品评论'}</p>
          </div>
          <button type="button" className="work-feedback-dialog__close" aria-label="关闭评论" onClick={() => dialog.current?.close()}>×</button>
        </header>
        {!examples && <form className="work-feedback-form" onSubmit={(e) => void submit(e)}>
          <div className="work-feedback-form__fields">
            <label>评价角度
              <select value={category} onChange={(e) => setCategory(e.target.value as Category)} disabled={posting}>
                {Object.entries(CATEGORIES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
            </label>
            <label>公开昵称（选填）
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={24} placeholder="课程访客" disabled={posting} />
            </label>
          </div>
          {replyTo && <div className="work-feedback-form__reply">回复 {replyTo.name} <button type="button" onClick={() => setReplyTo(null)} disabled={posting}>取消回复</button></div>}
          <label>{replyTo ? '回复内容' : '评论内容'}
            <textarea ref={textBox} value={body} onChange={(e) => setBody(e.target.value)} maxLength={500}
              rows={3} placeholder="我试了什么？发现了什么？建议怎样改？" required disabled={posting} />
          </label>
          <div className="work-feedback-form__foot">
            <span>{body.length}/500</span>
            <button type="submit" className="work-feedback-form__publish" disabled={posting}>{posting ? '发布中…' : replyTo ? '发布回复' : '发布评论'}</button>
          </div>
          {formError && <p role="alert" className="work-feedback__error">{formError}</p>}
          {message && <p role="status" className="work-feedback__message">{message}</p>}
        </form>}

        <section className="work-feedback-comments" aria-label="评论列表" aria-busy={loading}>
          {loading && entries.length === 0 && <p role="status">正在加载评论…</p>}
          {loadError && <p className="work-feedback__error" role="alert">{loadError} <button type="button" onClick={() => void loadPage()}>重试</button></p>}
          {!loading && !loadError && !samples.length && entries.length === 0 && <p>{examples ? '暂无互评示例。' : '还没有评论。体验作品后，欢迎留下你的观察和建议。'}</p>}
          <ul>
            {[...entries, ...samples].map((entry) => (
              <li key={entry.id} className="work-feedback-comment">
                <div className="work-feedback-comment__meta">
                  <strong>{entry.name}</strong>
                  <span className="work-feedback-comment__category">{CATEGORIES[entry.category]}</span>
                  {entry.id > 0 && <time dateTime={new Date(entry.createdAt).toISOString()}>{commentDate.format(entry.createdAt)}</time>}
                </div>
                {entry.parentId && <p className="work-feedback-comment__reply">回复 {entry.parentName ?? '已删除的评论'}</p>}
                <p className="work-feedback-comment__body">{entry.body}</p>
                <div className="work-feedback-comment__actions">
                  {entry.id > 0 && !entry.parentId && <button type="button" disabled={posting} onClick={() => startReply(entry)}>回复</button>}
                  {entry.mine && <button type="button" disabled={deleting !== null} onClick={() => void remove(entry)}>{deleting === entry.id ? '删除中…' : '删除'}</button>}
                </div>
              </li>
            ))}
          </ul>
          {before !== null && <button className="work-feedback__button" type="button" disabled={loading || posting} onClick={() => void loadPage(before)}>加载更早评论</button>}
        </section>
      </div>
    </dialog>
  );
}
