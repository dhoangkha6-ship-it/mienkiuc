/**
 * Custom Art Nouveau + Vietnamese Poetic Calligraphic Wordmark & Imperial Jade UI Buttons
 * for "MIỀN KÝ ỨC".
 *
 * Every glyph (M, I, Ề, N, K, Ý, Ứ, C) is bespoke sculpted calligraphic vector art:
 * - Fluid sinuous curves & dramatic thick/thin brush contrast (Art Nouveau + Vietnamese calligraphy)
 * - Luminous pearl-ivory to refined champagne gold fill with deep moss-jade contour
 * - Delicate lotus-bud & imperial cloud-scroll flourishes (zero rigid Roman serif, zero heavy 3D)
 * - 100% exact Vietnamese spelling & diacritics: MIỀN KÝ ỨC
 */

const ART_NOUVEAU_GLYPHS_PATH = `
  <!-- M (Lyrical Art Nouveau calligraphic initial with flowing descending plume & arched shoulders) -->
  <path d="M 106 80
           C 98 112, 88 176, 78 208
           C 72 227, 57 240, 40 238
           C 32 237, 29 231, 34 227
           C 40 224, 48 228, 56 222
           C 65 214, 71 198, 76 178
           C 85 144, 92 106, 97 90
           C 91 84, 81 82, 72 86
           C 69 87, 67 84, 70 81
           C 82 74, 102 74, 117 82
           C 134 114, 152 154, 168 189
           C 184 152, 200 112, 214 80
           C 225 77, 239 78, 250 84
           C 253 86, 251 89, 247 89
           C 239 89, 234 94, 235 106
           C 238 140, 242 178, 247 204
           C 249 213, 256 215, 265 212
           C 268 211, 269 215, 266 217
           C 251 223, 229 221, 214 218
           C 210 217, 210 214, 214 213
           C 222 212, 225 208, 224 198
           C 220 169, 216 130, 212 100
           C 196 136, 179 180, 164 214
           L 160 214
           C 144 176, 124 128, 106 92 Z" />

  <!-- I (Graceful lotus-stem calligraphic pillar with gentle organic taper & petal finials) -->
  <path d="M 282 104
           C 293 99, 307 99, 319 104
           C 322 105, 321 108, 317 108
           C 310 109, 307 114, 307 125
           C 306 148, 306 174, 308 197
           C 309 208, 313 211, 321 212
           C 324 213, 323 216, 319 217
           C 307 220, 291 220, 279 216
           C 276 215, 276 212, 280 212
           C 288 211, 291 207, 291 196
           C 292 172, 292 146, 291 124
           C 290 113, 287 109, 280 108
           C 277 107, 278 105, 282 104 Z" />

  <!-- E base for Ề (Sinuous Art Nouveau arched roof-eave strokes with curling petal tips) -->
  <path d="M 343 105
           C 368 100, 405 100, 427 98
           C 435 97, 441 91, 445 85
           C 447 83, 450 85, 449 89
           C 446 101, 441 114, 434 122
           C 432 124, 429 123, 430 119
           C 431 111, 425 107, 410 107
           C 396 107, 382 108, 373 110
           C 372 126, 372 141, 372 154
           C 386 154, 398 154, 407 153
           C 416 152, 421 148, 425 142
           C 427 140, 430 142, 429 146
           C 427 154, 426 162, 428 170
           C 428 173, 425 174, 423 171
           C 420 165, 414 161, 404 161
           L 372 161
           C 372 178, 372 195, 374 208
           C 388 210, 403 210, 416 209
           C 430 208, 439 201, 446 189
           C 448 186, 452 188, 450 192
           C 445 207, 436 218, 419 219
           C 394 220, 366 218, 343 216
           C 339 215, 339 212, 343 212
           C 351 211, 355 207, 355 196
           C 356 171, 356 146, 355 123
           C 355 113, 351 109, 343 108
           C 340 108, 340 105, 343 105 Z" />

  <!-- Circumflex (ˆ) for Ề — sculpted temple-eave wave arch -->
  <path d="M 366 91
           C 376 82, 385 74, 394 68
           C 403 74, 412 82, 422 91
           C 424 93, 421 96, 418 94
           C 410 88, 401 82, 394 78
           C 387 82, 378 88, 370 94
           C 367 96, 364 93, 366 91 Z" />

  <!-- Grave accent (\`) for Ề — calligraphic brush drop poised cleanly above-right -->
  <path d="M 413 51
           C 417 48, 422 50, 425 55
           C 428 60, 432 67, 436 74
           L 433 76
           C 426 70, 419 65, 413 59
           C 410 56, 410 53, 413 51 Z" />

  <!-- N (Fluid sweeping calligraphic diagonal with graceful flared stems) -->
  <path d="M 465 104
           C 476 101, 485 101, 493 104
           C 513 134, 536 170, 554 196
           C 554 166, 554 136, 553 118
           C 552 110, 548 107, 540 107
           C 537 107, 537 104, 541 103
           C 552 100, 563 100, 574 103
           C 577 104, 577 107, 573 107
           C 566 108, 562 112, 562 121
           C 561 151, 561 186, 562 218
           L 557 219
           C 534 186, 506 144, 485 114
           C 485 144, 485 178, 486 198
           C 487 208, 491 212, 500 212
           C 503 213, 503 216, 499 217
           C 487 219, 476 219, 465 216
           C 462 215, 462 212, 466 212
           C 474 211, 477 207, 478 197
           C 479 168, 479 138, 478 119
           C 477 111, 473 108, 465 107
           C 462 107, 462 104, 465 104 Z" />

  <!-- K (Poetic centerpiece with curling cloud-scroll upper plume & sweeping floral ribbon leg) -->
  <path d="M 624 82
           C 637 78, 653 78, 667 82
           C 670 83, 669 86, 665 87
           C 657 88, 654 94, 654 106
           C 654 124, 654 140, 654 152
           C 676 132, 699 109, 715 92
           C 723 83, 732 76, 742 78
           C 749 79, 751 86, 745 90
           C 740 93, 734 89, 726 95
           C 711 107, 692 126, 675 143
           C 693 166, 714 192, 730 208
           C 741 219, 755 224, 770 220
           C 774 219, 776 223, 772 226
           C 754 234, 730 230, 713 213
           C 697 196, 678 170, 662 151
           L 654 159
           C 654 174, 654 189, 654 199
           C 654 209, 658 213, 667 214
           C 670 215, 670 218, 666 218
           C 652 220, 637 220, 624 217
           C 621 216, 621 213, 625 213
           C 633 212, 637 208, 637 197
           C 638 166, 638 133, 637 105
           C 637 94, 633 88, 624 87
           C 621 86, 621 83, 624 82 Z" />

  <!-- Y base for Ý (Sinuous lotus-petal upper curves tapering into slender calligraphic stem) -->
  <path d="M 748 104
           C 761 100, 774 100, 787 104
           C 790 105, 789 108, 785 108
           C 779 109, 778 112, 782 119
           C 789 133, 798 148, 805 160
           C 814 146, 824 128, 831 116
           C 834 110, 831 108, 824 108
           C 821 108, 821 104, 825 103
           C 836 100, 846 100, 856 103
           C 859 104, 859 107, 855 108
           C 847 109, 843 113, 838 121
           C 828 136, 817 155, 809 168
           C 809 180, 809 191, 809 199
           C 809 209, 813 212, 821 213
           C 824 214, 824 217, 820 218
           C 808 220, 793 220, 781 217
           C 778 216, 778 213, 782 213
           C 790 212, 793 209, 793 199
           C 793 189, 793 178, 793 168
           C 783 152, 770 131, 760 116
           C 756 110, 753 108, 748 107
           C 745 107, 745 105, 748 104 Z" />

  <!-- Acute accent (´) for Ý — graceful brush flick -->
  <path d="M 824 58
           C 828 60, 829 64, 825 69
           C 817 77, 807 84, 797 89
           L 794 87
           C 802 78, 809 68, 815 61
           C 818 57, 822 57, 824 58 Z" />

  <!-- U base for Ứ (Sculpted curved downstroke cradling a luminous hairline arc) -->
  <path d="M 906 104
           C 918 100, 932 100, 945 104
           C 948 105, 947 108, 943 108
           C 936 109, 933 113, 933 123
           C 933 145, 933 163, 934 176
           C 935 198, 947 211, 967 211
           C 987 211, 999 197, 1000 174
           C 1001 158, 1001 138, 1000 121
           C 1000 112, 996 109, 988 108
           C 985 108, 985 104, 989 103
           C 1000 100, 1010 100, 1020 103
           C 1023 104, 1023 107, 1019 108
           C 1012 109, 1008 112, 1008 122
           C 1007 141, 1007 159, 1006 175
           C 1005 204, 988 221, 963 221
           C 935 221, 917 204, 916 176
           C 915 159, 915 138, 916 122
           C 916 113, 913 109, 906 108
           C 903 107, 903 105, 906 104 Z" />

  <!-- Authentic Vietnamese Ư horn (móc ư) — curling Art Nouveau botanical bud -->
  <path d="M 1004 125
           C 1016 124, 1026 116, 1031 105
           C 1033 98, 1031 92, 1025 90
           C 1020 89, 1017 93, 1019 97
           C 1020 101, 1023 102, 1022 106
           C 1020 113, 1013 118, 1004 119 Z" />

  <!-- Acute accent (´) for Ứ — poised brush flick -->
  <path d="M 979 58
           C 983 60, 984 64, 980 69
           C 972 77, 962 84, 952 89
           L 949 87
           C 957 78, 964 68, 970 61
           C 973 57, 977 57, 979 58 Z" />

  <!-- C (Grand Art Nouveau crescent closing the title with a curling floral flourish) -->
  <path d="M 1122 84
           C 1139 84, 1152 90, 1160 93
           C 1164 94, 1166 90, 1168 86
           C 1169 84, 1172 85, 1171 89
           C 1168 104, 1165 119, 1162 131
           C 1161 134, 1158 134, 1158 130
           C 1155 111, 1143 93, 1120 93
           C 1090 93, 1072 116, 1072 153
           C 1072 191, 1092 213, 1122 213
           C 1142 213, 1158 203, 1170 186
           C 1172 183, 1176 185, 1174 189
           C 1164 210, 1145 224, 1118 224
           C 1078 224, 1050 196, 1050 154
           C 1050 111, 1080 84, 1122 84 Z" />
`;

export function createWordmarkMarkup(): string {
  return `
    <div class="mk-wordmark-wrap" aria-label="MIỀN KÝ ỨC">
      <h1 class="mk-sr-only">MIỀN KÝ ỨC</h1>
      <svg
        class="mk-wordmark-svg"
        viewBox="0 0 1220 282"
        role="img"
        aria-hidden="true"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <!-- Luminous pearl-ivory melting gently into soft champagne gold -->
          <linearGradient id="mk-pearl-champagne" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#FFFFFF" />
            <stop offset="32%" stop-color="#FFF9ED" />
            <stop offset="70%" stop-color="#F2DBA6" />
            <stop offset="100%" stop-color="#DCBA72" />
          </linearGradient>

          <!-- Delicate pearl rim highlight -->
          <linearGradient id="mk-rim-pearl" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.88" />
            <stop offset="40%" stop-color="#FFFDF5" stop-opacity="0.22" />
            <stop offset="100%" stop-color="#FFFDF5" stop-opacity="0" />
          </linearGradient>

          <!-- Whisper-light champagne gold gradient for Art Nouveau lotus hairlines -->
          <linearGradient id="mk-ornament-gold" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#EAD096" stop-opacity="0" />
            <stop offset="20%" stop-color="#F8E5B8" stop-opacity="0.9" />
            <stop offset="50%" stop-color="#FFFFFF" stop-opacity="1" />
            <stop offset="80%" stop-color="#F8E5B8" stop-opacity="0.9" />
            <stop offset="100%" stop-color="#EAD096" stop-opacity="0" />
          </linearGradient>

          <!-- One-time graceful diagonal morning-light sheen -->
          <linearGradient id="mk-sheen-grad" x1="0%" y1="0%" x2="100%" y2="18%">
            <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0" />
            <stop offset="42%" stop-color="#FFFFFF" stop-opacity="0" />
            <stop offset="50%" stop-color="#FFFFFF" stop-opacity="0.85" />
            <stop offset="58%" stop-color="#FFFFFF" stop-opacity="0" />
            <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0" />
          </linearGradient>

          <!-- Layered poetic moss-slate shadow + soft pearl aura for crisp legibility over Ngo Mon -->
          <filter id="mk-title-shadow" x="-12%" y="-24%" width="124%" height="158%">
            <feDropShadow dx="0" dy="3" stdDeviation="2.6" flood-color="#172A24" flood-opacity="0.78" />
            <feDropShadow dx="0" dy="10" stdDeviation="14" flood-color="#121E24" flood-opacity="0.54" />
            <feDropShadow dx="0" dy="0" stdDeviation="6" flood-color="#FFF6DC" flood-opacity="0.28" />
          </filter>

          <!-- Exact vector clipPath matching sculpted glyphs for the light sweep -->
          <clipPath id="mk-wordmark-clip">
            ${ART_NOUVEAU_GLYPHS_PATH}
          </clipPath>
        </defs>

        <!-- Delicate Art Nouveau lotus crown & imperial cloud-scroll tendrils -->
        <g class="mk-svg-ornament-top" filter="url(#mk-title-shadow)">
          <path
            d="M 418 42 C 482 42, 536 31, 578 24 C 594 22, 603 26, 606 32"
            fill="none"
            stroke="url(#mk-ornament-gold)"
            stroke-width="1.35"
            stroke-linecap="round"
          />
          <path
            d="M 802 42 C 738 42, 684 31, 642 24 C 626 22, 617 26, 614 32"
            fill="none"
            stroke="url(#mk-ornament-gold)"
            stroke-width="1.35"
            stroke-linecap="round"
          />
          <!-- Sinuous Art Nouveau cloud-scroll curls -->
          <path
            d="M 560 27 C 550 19, 540 23, 543 31 C 546 37, 556 36, 560 31"
            fill="none"
            stroke="#FFF4D8"
            stroke-width="1.2"
            stroke-linecap="round"
            opacity="0.88"
          />
          <path
            d="M 660 27 C 670 19, 680 23, 677 31 C 674 37, 664 36, 660 31"
            fill="none"
            stroke="#FFF4D8"
            stroke-width="1.2"
            stroke-linecap="round"
            opacity="0.88"
          />
          <!-- Stylized Hue lotus bud centered at crown -->
          <path
            d="M 610 8 C 616 17, 617 27, 610 35 C 603 27, 604 17, 610 8 Z"
            fill="#FFFDF5"
            stroke="#315B4D"
            stroke-width="0.95"
          />
          <path
            d="M 606 33 C 597 28, 591 21, 593 14 C 600 17, 605 23, 608 31 Z"
            fill="#F6E2B3"
            opacity="0.94"
          />
          <path
            d="M 614 33 C 623 28, 629 21, 627 14 C 620 17, 615 23, 612 31 Z"
            fill="#F6E2B3"
            opacity="0.94"
          />
        </g>

        <!-- Primary Art Nouveau Vietnamese calligraphic lettering: MIỀN KÝ ỨC -->
        <g filter="url(#mk-title-shadow)">
          <g
            fill="url(#mk-pearl-champagne)"
            stroke="#1C352D"
            stroke-width="3.0"
            stroke-linejoin="round"
            paint-order="stroke fill"
          >
            ${ART_NOUVEAU_GLYPHS_PATH}
          </g>

          <!-- Crisp pearl top-edge luminance -->
          <g fill="url(#mk-rim-pearl)" transform="translate(0, -1.3)">
            ${ART_NOUVEAU_GLYPHS_PATH}
          </g>
        </g>

        <!-- One-time graceful diagonal sunlight sweep across the letters -->
        <g clip-path="url(#mk-wordmark-clip)" class="mk-sheen-layer">
          <rect
            class="mk-sheen-bar"
            x="-360"
            y="34"
            width="310"
            height="218"
            fill="url(#mk-sheen-grad)"
            transform="skewX(-22)"
          />
        </g>

        <!-- Sweeping Art Nouveau calligraphic ribbon echoing Hue upturned roof eaves -->
        <g class="mk-svg-ornament-bottom" filter="url(#mk-title-shadow)">
          <path
            d="M 226 250 C 338 263, 498 263, 596 255"
            fill="none"
            stroke="url(#mk-ornament-gold)"
            stroke-width="1.5"
            stroke-linecap="round"
          />
          <path
            d="M 994 250 C 882 263, 722 263, 624 255"
            fill="none"
            stroke="url(#mk-ornament-gold)"
            stroke-width="1.5"
            stroke-linecap="round"
          />
          <path
            d="M 226 250 C 215 247, 206 241, 201 235"
            fill="none"
            stroke="#FFF4D8"
            stroke-width="1.25"
            stroke-linecap="round"
            opacity="0.82"
          />
          <path
            d="M 994 250 C 1005 247, 1014 241, 1019 235"
            fill="none"
            stroke="#FFF4D8"
            stroke-width="1.25"
            stroke-linecap="round"
            opacity="0.82"
          />
          <path d="M 610 248 L 617 255 L 610 262 L 603 255 Z" fill="#FFFDF5" stroke="#315B4D" stroke-width="0.95" />
          <circle cx="588" cy="255" r="1.7" fill="#F6E2B3" opacity="0.92" />
          <circle cx="632" cy="255" r="1.7" fill="#F6E2B3" opacity="0.92" />
        </g>
      </svg>
    </div>
  `;
}

export function createPrimaryButtonFrameSvg(): string {
  return `
    <svg
      class="mk-btn-frame-svg"
      viewBox="0 0 336 64"
      preserveAspectRatio="none"
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <!-- Refined Imperial Jade translucent enamel fill (replaces heavy brown box) -->
        <linearGradient id="mk-btn-jade-fill" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#3A6E5E" stop-opacity="0.90" />
          <stop offset="52%" stop-color="#295245" stop-opacity="0.92" />
          <stop offset="100%" stop-color="#1E3F35" stop-opacity="0.95" />
        </linearGradient>
        <!-- Champagne gold & pearl artistic stroke -->
        <linearGradient id="mk-btn-champagne-stroke" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#DFC086" stop-opacity="0.72" />
          <stop offset="50%" stop-color="#FFF7E2" stop-opacity="0.98" />
          <stop offset="100%" stop-color="#DFC086" stop-opacity="0.72" />
        </linearGradient>
      </defs>
      <!-- Graceful curved lotus-arch Art Nouveau cartouche silhouette -->
      <path
        class="mk-btn-body-path"
        d="M 30 6
           H 306
           C 318 6, 324 18, 330 32
           C 324 46, 318 58, 306 58
           H 30
           C 18 58, 12 46, 6 32
           C 12 18, 18 6, 30 6 Z"
        fill="url(#mk-btn-jade-fill)"
        stroke="url(#mk-btn-champagne-stroke)"
        stroke-width="1.5"
        stroke-linejoin="round"
      />
      <!-- Fine inner pearl-champagne calligraphic hairline -->
      <path
        class="mk-btn-inner-path"
        d="M 34 11
           H 302
           C 311 11, 316 20, 321 32
           C 316 44, 311 53, 302 53
           H 34
           C 25 53, 20 44, 15 32
           C 20 20, 25 11, 34 11 Z"
        fill="none"
        stroke="#FFF4D8"
        stroke-opacity="0.45"
        stroke-width="0.9"
      />
      <!-- Subtle lotus-petal accent finials at left and right tips -->
      <path d="M 22 32 C 25 29, 28 29, 31 32 C 28 35, 25 35, 22 32 Z" fill="#FFF3D4" opacity="0.92" />
      <path d="M 305 32 C 308 29, 311 29, 314 32 C 311 35, 308 35, 305 32 Z" fill="#FFF3D4" opacity="0.92" />
    </svg>
  `;
}

export function createSecondaryButtonMarkup(): string {
  return `
    <span class="mk-sec-ornament" aria-hidden="true">
      <svg viewBox="0 0 46 12" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M2 6 C14 6, 26 6, 36 6" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" opacity="0.86" />
        <path d="M38 6 C40 3.6, 43 3.6, 45 6 C43 8.4, 40 8.4, 38 6 Z" fill="currentColor" opacity="0.95" />
      </svg>
    </span>
    <span class="mk-sec-label">Hướng dẫn</span>
    <span class="mk-sec-ornament mk-sec-ornament-right" aria-hidden="true">
      <svg viewBox="0 0 46 12" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M1 6 C3 3.6, 6 3.6, 8 6 C6 8.4, 3 8.4, 1 6 Z" fill="currentColor" opacity="0.95" />
        <path d="M10 6 C20 6, 32 6, 44 6" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" opacity="0.86" />
      </svg>
    </span>
  `;
}
