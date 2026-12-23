/**
 * Kahraman (Hero) kartı için hafif, modern vektörel dil kursu illüstrasyonu.
 * Tamamen satır içi SVG olduğu için çevrimdışı tek dosya (standalone) paketinde de net görünür.
 */
export function HeroIllustration() {
  return (
    <svg
      viewBox="0 0 380 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="hero-svg-art"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="heroCardGrad" x1="40" y1="30" x2="320" y2="230" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#F6F3FF" />
        </linearGradient>
        <linearGradient id="heroPurpleGrad" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#7C56F4" />
          <stop offset="1" stopColor="#5433C9" />
        </linearGradient>
        <linearGradient id="heroMintGrad" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#26C6A6" />
          <stop offset="1" stopColor="#129E82" />
        </linearGradient>
        <filter id="softFloat" x="-15%" y="-15%" width="130%" height="140%">
          <feDropShadow dx="0" dy="10" stdDeviation="12" floodColor="#5B39C9" floodOpacity="0.14" />
        </filter>
      </defs>

      {/* Zemin gölge elipsi */}
      <ellipse cx="194" cy="238" rx="126" ry="12" fill="#6841E7" fillOpacity="0.14" />

      {/* Arka dekoratif yumuşak daire */}
      <circle cx="295" cy="64" r="38" fill="#FFFFFF" fillOpacity="0.55" />
      <circle cx="76" cy="196" r="24" fill="#FFFFFF" fillOpacity="0.48" />

      {/* Ana uygulama önizleme kartı */}
      <g filter="url(#softFloat)">
        <rect x="64" y="34" width="248" height="176" rx="22" fill="url(#heroCardGrad)" stroke="#E3DCFA" strokeWidth="1.5" />

        {/* Üst mini başlık çubuğu */}
        <circle cx="88" cy="58" r="5" fill="#DFD5FE" />
        <circle cx="104" cy="58" r="5" fill="#C9BAFC" />
        <rect x="120" y="53" width="88" height="10" rx="5" fill="#ECE7FE" />
        <rect x="252" y="48" width="42" height="20" rx="8" fill="#EFE7FF" />
        <text x="273" y="62" textAnchor="middle" fill="#6841E7" fontSize="11" fontWeight="700" fontFamily="DM Sans, sans-serif">
          B2
        </text>

        {/* 15 segmentli mini ilerleme şeridi */}
        <rect x="84" y="79" width="26" height="5" rx="2.5" fill="#6841E7" />
        <rect x="115" y="79" width="26" height="5" rx="2.5" fill="#6841E7" />
        <rect x="146" y="79" width="26" height="5" rx="2.5" fill="#8C6CF2" />
        <rect x="177" y="79" width="26" height="5" rx="2.5" fill="#A990F7" />
        <rect x="208" y="79" width="26" height="5" rx="2.5" fill="#E6E2F7" />
        <rect x="239" y="79" width="26" height="5" rx="2.5" fill="#E6E2F7" />
        <rect x="270" y="79" width="24" height="5" rx="2.5" fill="#E6E2F7" />

        {/* Soru ve şıklar kartı */}
        <rect x="84" y="96" width="210" height="32" rx="10" fill="#F8F6FF" stroke="#E8E3FA" />
        <rect x="96" y="106" width="132" height="6" rx="3" fill="#2A2654" fillOpacity="0.82" />
        <rect x="96" y="116" width="86" height="5" rx="2.5" fill="#7D839E" fillOpacity="0.6" />

        {/* Seçili şık */}
        <rect x="84" y="138" width="210" height="26" rx="10" fill="#F2EEFF" stroke="#6841E7" strokeWidth="1.5" />
        <rect x="92" y="143" width="16" height="16" rx="5" fill="#6841E7" />
        <text x="100" y="155" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="700" fontFamily="DM Sans, sans-serif">
          B
        </text>
        <rect x="116" y="148" width="108" height="6" rx="3" fill="#5433C9" />
        <circle cx="278" cy="151" r="7" fill="#16B596" />
        <path d="M275 151.2L277.2 153.4L281.4 148.8" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />

        {/* İkinci şık */}
        <rect x="84" y="172" width="210" height="24" rx="10" fill="#FFFFFF" stroke="#ECEEF6" />
        <rect x="92" y="177" width="16" height="14" rx="5" fill="#F1F2F8" />
        <rect x="116" y="181" width="92" height="6" rx="3" fill="#C4C9DC" />
      </g>

      {/* Sol üstte süzülen konuşma / dil balonu */}
      <g filter="url(#softFloat)">
        <rect x="18" y="64" width="76" height="44" rx="14" fill="url(#heroPurpleGrad)" />
        <text x="56" y="84" textAnchor="middle" fill="#FFFFFF" fontSize="11.5" fontWeight="700" fontFamily="DM Sans, sans-serif">
          A1 → C1
        </text>
        <text x="56" y="98" textAnchor="middle" fill="#E3D9FF" fontSize="9" fontWeight="600" fontFamily="DM Sans, sans-serif">
          Karar Ağacı
        </text>
      </g>

      {/* Sağ altta süzülen başarı rozeti */}
      <g filter="url(#softFloat)">
        <rect x="256" y="168" width="104" height="50" rx="15" fill="#FFFFFF" stroke="#DCF5EC" strokeWidth="1.5" />
        <rect x="266" y="179" width="28" height="28" rx="9" fill="url(#heroMintGrad)" />
        <path d="M274.5 193.5L278.5 197.5L286 189" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        <text x="302" y="191" fill="#1C203D" fontSize="12" fontWeight="800" fontFamily="DM Sans, sans-serif">
          +350 XP
        </text>
        <text x="302" y="205" fill="#666E87" fontSize="9.5" fontWeight="500" fontFamily="DM Sans, sans-serif">
          Sürpriz Sandık
        </text>
      </g>

      {/* Sağ üstte mini parıltı yıldızı */}
      <path
        d="M326 42L329 50L337 53L329 56L326 64L323 56L315 53L323 50L326 42Z"
        fill="#6841E7"
        fillOpacity="0.65"
      />
      <circle cx="42" cy="148" r="5" fill="#F89035" fillOpacity="0.72" />
    </svg>
  );
}
