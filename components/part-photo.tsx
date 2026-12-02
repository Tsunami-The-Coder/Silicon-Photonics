'use client';

import { useRef, useState, type RefObject } from 'react';
import { X } from 'lucide-react';
import type { PartPhoto } from '@/lib/part-photos';

export function PartPhotoCallout({ overlay, photo, title }: {
  overlay: RefObject<HTMLDivElement | null>;
  photo: PartPhoto;
  title: string;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [loadFullImage, setLoadFullImage] = useState(false);

  return (
    <div className="part-photo-callout" ref={overlay}>
      <svg className="part-photo-leader" width="100%" height="100%" aria-hidden="true">
        <line />
        <circle r="4" />
      </svg>
      <button
        ref={trigger}
        className="part-photo-button"
        type="button"
        aria-label={`Open real-world photo of ${title}`}
        aria-haspopup="dialog"
        onClick={() => {
          setLoadFullImage(true);
          dialog.current?.showModal();
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- vetted local photo */}
        <img src={photo.thumbnail} alt="" draggable={false} width={240} height={240} />
      </button>
      <dialog
        ref={dialog}
        className="part-photo-dialog"
        aria-label={`Real-world photo of ${title}`}
        onClose={() => trigger.current?.focus()}
      >
        <form method="dialog">
          <button type="submit" className="icon-button" aria-label="Close photo"><X size={18} /></button>
        </form>
        <h2>{title}</h2>
        <figure>
          {/* eslint-disable-next-line @next/next/no-img-element -- show the full image */}
          {loadFullImage && <img src={photo.src} alt={photo.alt} />}
          <figcaption>
            {photo.caption}
            <small>
              Image credit <a href={photo.sourceUrl} target="_blank" rel="noreferrer">{photo.credit}</a>
              {photo.licenseUrl && <> · <a href={photo.licenseUrl} target="_blank" rel="noreferrer">CC BY 4.0</a> · Preview cropped, figure resized</>}
            </small>
          </figcaption>
        </figure>
      </dialog>
    </div>
  );
}
