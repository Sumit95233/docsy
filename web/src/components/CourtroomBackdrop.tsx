"use client";

export function CourtroomBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="courtroom-layer pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      <svg
        viewBox="0 0 1200 760"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        fill="none"
      >
        <defs>
          {/* Dramatic skylight beam from upper-left courtroom window */}
          <linearGradient id="court-beam" x1="280" y1="0" x2="720" y2="760" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.16" />
            <stop offset="40%" stopColor="#3B82F6" stopOpacity="0.06" />
            <stop offset="78%" stopColor="#10B981" stopOpacity="0.04" />
            <stop offset="100%" stopColor="#080A0F" stopOpacity="0" />
          </linearGradient>

          {/* Warm distant courtroom sconce whisper */}
          <radialGradient id="court-amber" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.16" />
            <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.04" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>

          {/* Fluted column shadow gradient */}
          <linearGradient id="court-col-l" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#0B111E" stopOpacity="0" />
            <stop offset="45%" stopColor="#121C30" stopOpacity="0.55" />
            <stop offset="88%" stopColor="#3B82F6" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#93C5FD" stopOpacity="0.28" />
          </linearGradient>

          <linearGradient id="court-col-r" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#6EE7B7" stopOpacity="0.20" />
            <stop offset="14%" stopColor="#10B981" stopOpacity="0.12" />
            <stop offset="55%" stopColor="#0E1726" stopOpacity="0.50" />
            <stop offset="100%" stopColor="#080A0F" stopOpacity="0" />
          </linearGradient>

          {/* Deep chiaroscuro suit gradient */}
          <linearGradient id="lawyer-suit" x1="560" y1="340" x2="730" y2="760" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#101827" stopOpacity="0.92" />
            <stop offset="45%" stopColor="#090D16" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#06090F" stopOpacity="0.98" />
          </linearGradient>

          {/* Hidden-face shadow veil — deep mystery, zero uncanny features */}
          <linearGradient id="lawyer-head" x1="565" y1="150" x2="670" y2="335" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0E1624" stopOpacity="0.95" />
            <stop offset="52%" stopColor="#070A11" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#05070C" stopOpacity="0.99" />
          </linearGradient>

          {/* Electric sapphire rim kissing left profile & lapel */}
          <linearGradient id="rim-sapphire" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#93C5FD" stopOpacity="0.72" />
            <stop offset="45%" stopColor="#3B82F6" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0" />
          </linearGradient>

          {/* Subtle emerald rim kissing right shoulder */}
          <linearGradient id="rim-emerald" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6EE7B7" stopOpacity="0.48" />
            <stop offset="55%" stopColor="#10B981" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
          </linearGradient>

          {/* Soft vignette feathering figure into deep obsidian */}
          <radialGradient id="court-halo" cx="52%" cy="44%" r="48%">
            <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.16" />
            <stop offset="42%" stopColor="#10B981" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#080A0F" stopOpacity="0" />
          </radialGradient>

          {/* Subtle advocate band sheen */}
          <linearGradient id="adv-band" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E2E8F0" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#93C5FD" stopOpacity="0.08" />
          </linearGradient>

          {/* Mask so the whole composition dissolves seamlessly around the edges */}
          <radialGradient id="court-fade-mask" cx="53%" cy="46%" r="52%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="56%" stopColor="#FFFFFF" stopOpacity="0.82" />
            <stop offset="86%" stopColor="#FFFFFF" stopOpacity="0.20" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>
          <mask id="court-edge-mask">
            <rect width="1200" height="760" fill="url(#court-fade-mask)" />
          </mask>
        </defs>

        <g mask="url(#court-edge-mask)">
          {/* Ambient courtroom glow behind the lawyer */}
          <rect width="1200" height="760" fill="url(#court-halo)" />

          {/* Faint classical courtroom archway rotunda */}
          <path
            d="M270 760V345C270 155 426 12 630 12C834 12 990 155 990 345V760"
            stroke="#3B82F6"
            strokeOpacity="0.14"
            strokeWidth="1.5"
          />
          <path
            d="M312 760V350C312 182 452 54 630 54C808 54 948 182 948 350V760"
            stroke="#94A3B8"
            strokeOpacity="0.10"
            strokeWidth="1"
          />
          <path
            d="M358 760V358C358 214 478 100 630 100C782 100 902 214 902 358V760"
            stroke="#10B981"
            strokeOpacity="0.09"
            strokeWidth="1"
            strokeDasharray="6 10"
          />

          {/* Subtle recessed courtroom fluted columns — left wing */}
          <rect x="330" y="90" width="44" height="670" fill="url(#court-col-l)" opacity="0.52" />
          <line x1="344" y1="90" x2="344" y2="760" stroke="#93C5FD" strokeOpacity="0.05" />
          <line x1="358" y1="90" x2="358" y2="760" stroke="#93C5FD" strokeOpacity="0.07" />
          <rect x="415" y="135" width="38" height="625" fill="url(#court-col-l)" opacity="0.38" />
          <line x1="428" y1="135" x2="428" y2="760" stroke="#93C5FD" strokeOpacity="0.05" />
          <line x1="440" y1="135" x2="440" y2="760" stroke="#93C5FD" strokeOpacity="0.06" />

          {/* Subtle recessed courtroom fluted columns — right wing */}
          <rect x="795" y="135" width="38" height="625" fill="url(#court-col-r)" opacity="0.36" />
          <line x1="808" y1="135" x2="808" y2="760" stroke="#6EE7B7" strokeOpacity="0.05" />
          <rect x="875" y="90" width="44" height="670" fill="url(#court-col-r)" opacity="0.48" />
          <line x1="892" y1="90" x2="892" y2="760" stroke="#6EE7B7" strokeOpacity="0.06" />

          {/* Faint distant courtroom wooden bench & molding horizon */}
          <line x1="250" y1="548" x2="1010" y2="548" stroke="#60A5FA" strokeOpacity="0.10" strokeWidth="1" />
          <line x1="250" y1="560" x2="1010" y2="560" stroke="#94A3B8" strokeOpacity="0.06" strokeWidth="1" />
          <line x1="290" y1="600" x2="970" y2="600" stroke="#10B981" strokeOpacity="0.07" strokeWidth="1" />

          {/* Distant warm amber courtroom sconce glow */}
          <circle cx="488" cy="240" r="105" fill="url(#court-amber)" />
          <circle cx="776" cy="252" r="90" fill="url(#court-amber)" opacity="0.7" />

          {/* Subtle etched Scales of Justice motif high in the courtroom arch */}
          <g transform="translate(664, 146)" opacity="0.14" stroke="#93C5FD" strokeWidth="1.2">
            <line x1="0" y1="-22" x2="0" y2="28" />
            <line x1="-38" y1="-8" x2="38" y2="-8" />
            <circle cx="0" cy="-24" r="2.8" fill="#93C5FD" fillOpacity="0.45" />
            <path d="M-38 -8L-45 12C-41 17 -35 17 -31 12Z" />
            <path d="M38 -8L31 12C35 17 41 17 45 12Z" />
            <line x1="-16" y1="28" x2="16" y2="28" />
          </g>

          {/* Diagonal volumetric skylight shaft drifting softly */}
          <polygon
            points="335,0 525,0 855,760 500,760"
            fill="url(#court-beam)"
            className="courtroom-beam"
          />

          {/* === Poised Hidden-Face Lawyer Silhouette (positioned in the dark central corridor) === */}
          <g transform="translate(36, 12)">
            {/* Broad tailored shoulders & dark court robe/blazer */}
            <path
              d="M448 760L456 545C460 478 476 428 508 408C536 391 572 378 588 358L668 358C684 378 720 391 748 408C780 428 796 478 800 545L808 760Z"
              fill="url(#lawyer-suit)"
            />

            {/* Tailored inner dark vest / shadowed chest recess */}
            <path
              d="M582 360L628 525L674 360Z"
              fill="#060910"
              opacity="0.92"
            />

            {/* Sharp peak lapels catching low courtroom light */}
            <path
              d="M580 356L545 432L575 454L626 542L596 364Z"
              fill="#0E1525"
              stroke="url(#rim-sapphire)"
              strokeWidth="1.2"
              strokeOpacity="0.65"
            />
            <path
              d="M676 356L711 432L681 454L630 542L660 364Z"
              fill="#0B121F"
              stroke="url(#rim-emerald)"
              strokeWidth="1.1"
              strokeOpacity="0.55"
            />

            {/* Crisp subtle V-shirt collar & twin iconic Advocate / Barrister bands */}
            <path
              d="M604 352L628 394L652 352"
              stroke="#CBD5E1"
              strokeOpacity="0.22"
              strokeWidth="1.6"
            />
            <path
              d="M620 388L614 452L626 446L626 388Z"
              fill="url(#adv-band)"
            />
            <path
              d="M636 388L642 452L630 446L630 388Z"
              fill="url(#adv-band)"
            />

            {/* Poised neck & deep-shadowed chin */}
            <path
              d="M598 320L594 366L662 366L658 320Z"
              fill="#070A12"
            />

            {/* Sculpted 3/4 head silhouette — face completely veiled in chiaroscuro shadow */}
            <path
              d="M578 242C574 202 596 170 630 168C666 166 690 198 686 240C684 260 680 274 676 284C670 304 656 324 636 334C626 339 616 336 606 328C592 316 584 294 580 274C578 264 579 254 578 242Z"
              fill="url(#lawyer-head)"
            />

            {/* Subtle swept-back hair volume silhouette (no facial features drawn) */}
            <path
              d="M579 234C582 192 606 166 638 166C666 166 686 186 688 220C680 202 662 192 634 194C608 196 590 212 581 240Z"
              fill="#0B1324"
              opacity="0.92"
            />

            {/* Diagonal shadow across upper face so eyes stay mysteriously hidden */}
            <path
              d="M582 216L686 202L680 272L582 260Z"
              fill="#05070C"
              opacity="0.68"
            />

            {/* Razor-thin electric sapphire rim-light tracing profile, jaw & left shoulder */}
            <path
              d="M636 169C604 170 580 198 578 238C577 254 579 266 581 278C585 298 594 318 608 330C615 336 623 338 631 335"
              stroke="url(#rim-sapphire)"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <path
              d="M588 358C568 378 534 391 508 408C476 428 460 478 456 545L448 760"
              stroke="url(#rim-sapphire)"
              strokeWidth="2.2"
              strokeLinecap="round"
            />

            {/* Subtle emerald rim-light tracing right temple & right shoulder */}
            <path
              d="M668 182C682 198 688 218 686 242"
              stroke="url(#rim-emerald)"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M668 358C688 378 722 391 748 408C780 428 796 478 800 545L808 760"
              stroke="url(#rim-emerald)"
              strokeWidth="1.8"
              strokeLinecap="round"
            />

            {/* Quiet shoulder highlight line */}
            <path
              d="M500 416C528 402 558 392 576 376"
              stroke="#60A5FA"
              strokeOpacity="0.22"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          </g>
        </g>
      </svg>
    </div>
  );
}