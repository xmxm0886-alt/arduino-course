import { useEffect, useId, useRef } from 'react';

export type WorkMedia = {
  video: string;
  poster?: string;
  board?: string;
  preview?: string;
  recording?: boolean;
};

export function WorkMediaDialog({ title, media, onClose }: {
  title: string;
  media: WorkMedia;
  onClose(): void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const image = media.board ?? media.preview;
  const imageLabel = media.board ? '作品展板' : '作品预览';
  const videoLabel = media.recording ? '网页操作录屏' : '演示视频';

  useEffect(() => { dialog.current?.showModal(); }, []);

  return (
    <dialog ref={dialog} className="work-feedback-dialog work-media-dialog" aria-labelledby={titleId} onClose={onClose}>
      <div className="work-feedback-dialog__body">
        <header className="work-feedback-dialog__head">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="work-feedback-dialog__close" aria-label="关闭演示视频"
            onClick={() => dialog.current?.close()}>×</button>
        </header>
        <section className="work-media-dialog__section" aria-label={videoLabel}>
          <h3>{videoLabel}</h3>
          <video src={media.video} poster={media.poster} controls playsInline preload="metadata" aria-label={`${title} ${videoLabel}`} />
        </section>
        {image && <section className="work-media-dialog__section" aria-label={imageLabel}>
          <h3>{imageLabel}</h3>
          <a href={image} target="_blank" rel="noopener" aria-label={`查看${title}${imageLabel}大图`}>
            <img src={image} alt={`${title} · ${imageLabel}`} loading="lazy" />
          </a>
        </section>}
      </div>
    </dialog>
  );
}
