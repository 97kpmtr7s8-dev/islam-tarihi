import React, { useState } from "react";

interface ResilientImageProps {
  src: string;
  alt: string;
  figureNumber?: string;
  caption?: string;
  aspectClass?: string;
  className?: string;
}

function ClassicalArchivalPlate({ alt }: { alt: string }) {
  const lower = alt.toLocaleLowerCase("tr-TR");
  const isAstrolabe = lower.includes("usturlap") || lower.includes("kamış");
  const isAndalus = lower.includes("endülüs") || lower.includes("kemer");

  if (isAstrolabe) {
    return (
      <svg
        viewBox="0 0 600 420"
        className="w-full h-full object-cover"
        role="img"
        aria-label={alt}
      >
        <defs>
          <radialGradient id="parchmentBg" cx="50%" cy="50%" r="70%">
            <stop offset="0%" stopColor="#F5EFE2" />
            <stop offset="100%" stopColor="#E3D7C1" />
          </radialGradient>
          <linearGradient id="brassGold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#C89D54" />
            <stop offset="50%" stopColor="#8F6526" />
            <stop offset="100%" stopColor="#B8893E" />
          </linearGradient>
        </defs>
        <rect width="600" height="420" fill="url(#parchmentBg)" />
        {/* Dış Çerçeve Tezhibi */}
        <rect x="18" y="18" width="564" height="384" fill="none" stroke="#8F6526" strokeWidth="1.5" strokeOpacity="0.45" />
        <rect x="26" y="26" width="548" height="368" fill="none" stroke="#1B3B6F" strokeWidth="0.8" strokeOpacity="0.35" />

        {/* Pirinç Usturlap Gövdesi */}
        <g transform="translate(275, 210)">
          {/* Askı Halkası (Kursî) */}
          <path d="M -26 -138 Q 0 -175 26 -138 Z" fill="url(#brassGold)" />
          <circle cx="0" cy="-168" r="14" fill="none" stroke="url(#brassGold)" strokeWidth="4" />

          {/* Dış Derece Çemberi (Hücre) */}
          <circle cx="0" cy="0" r="140" fill="none" stroke="url(#brassGold)" strokeWidth="10" />
          <circle cx="0" cy="0" r="126" fill="#FAF6EE" stroke="#1B3B6F" strokeWidth="1.2" strokeOpacity="0.6" />
          <circle cx="0" cy="0" r="95" fill="none" stroke="#8F6526" strokeWidth="1" strokeDasharray="4 4" />
          <circle cx="0" cy="0" r="62" fill="none" stroke="#1B3B6F" strokeWidth="1" strokeOpacity="0.5" />
          <circle cx="0" cy="0" r="30" fill="none" stroke="#8F6526" strokeWidth="1" />

          {/* Ekliptik ve Yıldız Ağı (Ankebût) */}
          <circle cx="0" cy="-22" r="68" fill="none" stroke="#8F6526" strokeWidth="2.5" />
          <line x1="-126" y1="0" x2="126" y2="0" stroke="#1B3B6F" strokeWidth="1" strokeOpacity="0.45" />
          <line x1="0" y1="-126" x2="0" y2="126" stroke="#1B3B6F" strokeWidth="1" strokeOpacity="0.45" />

          {/* Derece Çizgileri */}
          {Array.from({ length: 24 }).map((_, i) => {
            const angle = i * 15;
            return (
              <line
                key={i}
                x1="0"
                y1="-132"
                x2="0"
                y2="-140"
                stroke="#4A3211"
                strokeWidth="1.3"
                transform={`rotate(${angle})`}
              />
            );
          })}

          {/* İbre (İzâde) */}
          <line x1="-115" y1="42" x2="115" y2="-42" stroke="#1B3B6F" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="0" cy="0" r="7" fill="#1B3B6F" stroke="#F5EFE2" strokeWidth="2" />
        </g>

        {/* Hattat Kamış Kalemi */}
        <g transform="translate(465, 225) rotate(-28)">
          <rect x="-5" y="-120" width="10" height="210" rx="3" fill="#7A4B24" />
          <line x1="0" y1="-120" x2="0" y2="90" stroke="#5A3416" strokeWidth="1" />
          <polygon points="-5,90 5,90 1.5,118 -1.5,118" fill="#C49A6C" />
          <line x1="0" y1="102" x2="0" y2="118" stroke="#1A1918" strokeWidth="1" />
        </g>

        <text
          x="44"
          y="382"
          fill="#57534E"
          fontSize="11"
          fontFamily="monospace"
          letterSpacing="2"
        >
          MÎZÂNÜ&apos;T-TÂRÎH · RASAT VE KİTÂBET LEVHA ARŞİVİ
        </text>
      </svg>
    );
  }

  if (isAndalus) {
    return (
      <svg
        viewBox="0 0 600 420"
        className="w-full h-full object-cover"
        role="img"
        aria-label={alt}
      >
        <rect width="600" height="420" fill="#EFE9DC" />
        <rect x="18" y="18" width="564" height="384" fill="none" stroke="#8F6526" strokeWidth="1.2" strokeOpacity="0.4" />
        {/* Endülüs Çift Katlı At Nalı Kemerleri */}
        {[140, 300, 460].map((cx, idx) => (
          <g key={idx}>
            <path
              d={`M ${cx - 58} 210 A 62 62 0 1 1 ${cx + 58} 210`}
              fill="none"
              stroke="#8B261D"
              strokeWidth="14"
              strokeDasharray="16 12"
            />
            <path
              d={`M ${cx - 58} 210 A 62 62 0 1 1 ${cx + 58} 210`}
              fill="none"
              stroke="#D6C7AE"
              strokeWidth="14"
              strokeDashoffset="14"
              strokeDasharray="16 12"
            />
            <rect x={cx - 64} y="210" width="14" height="150" fill="#B5A48B" />
            <rect x={cx + 50} y="210" width="14" height="150" fill="#B5A48B" />
            <rect x={cx - 70} y="204" width="26" height="10" fill="#8F6526" />
            <rect x={cx + 44} y="204" width="26" height="10" fill="#8F6526" />
          </g>
        ))}
        <rect x="40" y="360" width="520" height="18" fill="#D5C8B2" />
        <text x="44" y="392" fill="#57534E" fontSize="11" fontFamily="monospace" letterSpacing="2">
          KURTUBA &amp; MAĞRİB MİMARİ LEVHA · H. IV / M. X
        </text>
      </svg>
    );
  }

  // Varsayılan: Klasik Medrese Avlusu ve Geometrik Yıldız Tezhibi
  return (
    <svg
      viewBox="0 0 600 420"
      className="w-full h-full object-cover"
      role="img"
      aria-label={alt}
    >
      <rect width="600" height="420" fill="#EDE7DA" />
      <rect x="18" y="18" width="564" height="384" fill="none" stroke="#1B3B6F" strokeWidth="1.2" strokeOpacity="0.35" />
      {/* Sekiz Köşeli Selçuklu / İslam Geometrik Yıldızı */}
      <g transform="translate(300, 195)">
        <rect x="-82" y="-82" width="164" height="164" fill="none" stroke="#1B3B6F" strokeWidth="2.5" />
        <rect
          x="-82"
          y="-82"
          width="164"
          height="164"
          fill="none"
          stroke="#8F6526"
          strokeWidth="2.5"
          transform="rotate(45)"
        />
        <circle cx="0" cy="0" r="54" fill="#FAF8F3" stroke="#1B3B6F" strokeWidth="1.5" />
        <circle cx="0" cy="0" r="24" fill="none" stroke="#8F6526" strokeWidth="1.5" strokeDasharray="3 3" />
      </g>
      <text x="44" y="386" fill="#57534E" fontSize="11" fontFamily="monospace" letterSpacing="2">
        MEDRESE VE VAKIF KÜTÜPHANESİ ARŞİV LEVHASI
      </text>
    </svg>
  );
}

export function ResilientImage({
  src,
  alt,
  figureNumber,
  caption,
  aspectClass = "aspect-[4/3]",
  className = "",
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  return (
    <figure className={`m-0 ${className}`}>
      <div
        className={`relative w-full ${aspectClass} overflow-hidden bg-[#ECE9E2] border border-stone-200/90`}
      >
        {!failed && src ? (
          <img
            src={src}
            alt={alt}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <ClassicalArchivalPlate alt={alt} />
        )}
      </div>

      {(figureNumber || caption) && (
        <figcaption className="mt-2.5 text-xs font-serif italic text-stone-500 leading-relaxed">
          {figureNumber && (
            <span className="not-italic font-mono text-[11px] text-stone-600 mr-1.5">
              {figureNumber}
            </span>
          )}
          {caption}
        </figcaption>
      )}
    </figure>
  );
}