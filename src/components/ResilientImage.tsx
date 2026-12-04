import { useState } from "react";
import { BookOpen } from "lucide-react";

interface ResilientImageProps {
  src: string;
  alt: string;
  caption?: string;
  figureNumber?: string;
  aspectClass?: string;
  className?: string;
}

export function ResilientImage({
  src,
  alt,
  caption,
  figureNumber,
  aspectClass = "aspect-[4/3]",
  className = "",
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  return (
    <figure className={`w-full ${className}`}>
      <div
        className={`relative w-full overflow-hidden bg-[#ECE9E2] border border-stone-200/90 ${aspectClass}`}
      >
        {!failed ? (
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="w-full h-full object-cover transition-transform duration-500 ease-out"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#EFECE5] to-[#E4DFD4] text-stone-600">
            <BookOpen className="w-7 h-7 text-[#1B3B6F]/70 mb-2" aria-hidden="true" />
            <p className="font-serif text-base text-stone-800">{alt}</p>
          </div>
        )}
      </div>
      {(caption || figureNumber) && (
        <figcaption className="mt-2.5 text-xs text-stone-500 font-serif italic leading-relaxed">
          {figureNumber && (
            <span className="not-italic font-mono text-[11px] uppercase tracking-wider text-stone-600 mr-2">
              {figureNumber}
            </span>
          )}
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
