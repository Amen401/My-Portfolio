import { useEffect, useState } from 'react';
import { getSafeAssetUrl } from '../../lib/url';

interface ProjectThumbProps {
  imageUrl?: string | null;
  title: string;
  indexLabel?: string;
  aspectClass?: string;
}

export function ProjectThumb({
  imageUrl,
  title,
  indexLabel,
  aspectClass = 'aspect-[16/10]',
}: ProjectThumbProps) {
  const safeSrc = getSafeAssetUrl(imageUrl);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [safeSrc]);

  if (safeSrc && !failed) {
    return (
      <div
        className={`relative overflow-hidden rounded-[10px] border border-[var(--border)] bg-[var(--surface-elevated)] ${aspectClass}`}
      >
        <img
          src={safeSrc}
          alt={title}
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.035]"
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`blueprint-thumb relative flex flex-col justify-between overflow-hidden rounded-[10px] border border-[var(--border)] p-5 ${aspectClass}`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[var(--border-strong)]" />
          <span className="h-2 w-2 rounded-full bg-[var(--border-strong)]" />
          <span className="h-2 w-2 rounded-full bg-[var(--border-strong)]" />
        </div>
        {indexLabel ? (
          <span className="font-mono text-[10.5px] text-[var(--subtle)]">{indexLabel}</span>
        ) : null}
      </div>

      <div className="my-auto grid grid-cols-12 gap-2.5 pt-4 transition-transform duration-500 ease-out group-hover:scale-[1.02]">
        <div className="col-span-4 rounded-[6px] border border-[var(--border-strong)] bg-[var(--accent-soft)] p-3" />
        <div className="col-span-8 flex flex-col gap-2">
          <div className="h-5 w-3/4 rounded-[5px] border border-[var(--border)] bg-[var(--surface)]/80" />
          <div className="h-14 rounded-[6px] border border-[var(--border)] bg-[var(--surface)]/55" />
        </div>
      </div>

      <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--subtle)]">
        Case Study Preview
      </div>
    </div>
  );
}
