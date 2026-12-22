"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  GALA_COLLECTION,
  START_INDEX,
  getSharedBoxAr,
  type CollectionPiece,
} from "@/lib/collection";
import { applyTheme } from "@/lib/themes";
import {
  addToCart,
  getCartCount,
  getCartSubtotal,
  getWishlist,
  setLocale,
  toggleWishlist,
} from "@/lib/cart";
import { LETTER_SIZES, NUMBER_SIZES } from "@/lib/types";
import {
  FeatureIcon,
  HexBadge,
  HexSymbolDefs,
  ShippingCubeIcon,
  TruckIcon,
} from "./HexIcon";

const FREE_SHIPPING_THRESHOLD = 500;

interface GalaHeroStageProps {
  locale: "en" | "he";
}

function getPieceAr(p: CollectionPiece): number {
  const bw = p.bbox[2] - p.bbox[0];
  const bh = p.bbox[3] - p.bbox[1];
  return (bw * p.w) / (bh * p.h);
}

function getCropImgStyle(p: CollectionPiece): React.CSSProperties {
  const [x0, y0, x1, y1] = p.bbox;
  const bw = x1 - x0;
  const bh = y1 - y0;
  return {
    width: `${100 / bw}%`,
    height: `${100 / bh}%`,
    left: `${(-x0 / bw) * 100}%`,
    top: `${(-y0 / bh) * 100}%`,
  };
}

function getStageFitStyle(p: CollectionPiece, boxAr: number): React.CSSProperties {
  const ar = getPieceAr(p);
  if (ar >= boxAr) {
    const hPct = (boxAr / ar) * 100;
    return {
      position: "absolute",
      width: "100%",
      height: `${hPct}%`,
      left: "0%",
      top: `${100 - hPct}%`,
    };
  }
  const wPct = (ar / boxAr) * 100;
  return {
    position: "absolute",
    width: `${wPct}%`,
    height: "100%",
    left: `${(100 - wPct) / 2}%`,
    top: "0%",
  };
}

function buildGiantWords(
  el: HTMLElement,
  words: [string, string],
  isHe: boolean,
  initialHidden: boolean
): HTMLElement[] {
  el.innerHTML = "";
  el.dir = isHe ? "rtl" : "ltr";
  const chars: HTMLElement[] = [];

  words.forEach((word, wIdx) => {
    const wSpan = document.createElement("span");
    wSpan.className = "w";
    if (isHe) {
      // Animate Hebrew per-word or per-letter while preserving exact RTL letter order
      const glyphs = Array.from(word);
      glyphs.forEach((g) => {
        const ch = document.createElement("span");
        ch.className = "ch";
        ch.textContent = g;
        if (initialHidden) ch.style.transform = "translateY(105%)";
        wSpan.appendChild(ch);
        chars.push(ch);
      });
    } else {
      for (const g of Array.from(word)) {
        const ch = document.createElement("span");
        ch.className = "ch";
        ch.textContent = g;
        if (initialHidden) ch.style.transform = "translateY(105%)";
        wSpan.appendChild(ch);
        chars.push(ch);
      }
    }
    el.appendChild(wSpan);
    if (wIdx === 0) {
      const sp = document.createElement("span");
      sp.className = "sp";
      el.appendChild(sp);
    }
  });

  return chars;
}

export default function GalaHeroStage({ locale }: GalaHeroStageProps) {
  const t = useTranslations("home");
  const tCommon = useTranslations("common");
  const router = useRouter();
  const isHe = locale === "he";

  const pieces = GALA_COLLECTION;
  const boxAr = useMemo(() => getSharedBoxAr(pieces), [pieces]);

  const [activeIdx, setActiveIdx] = useState(START_INDEX);
  const [selectedSize, setSelectedSize] = useState<string>("M");
  const [bagCount, setBagCount] = useState<number>(0);
  const [displaySubtotal, setDisplaySubtotal] = useState<number>(0);
  const [barPercent, setBarPercent] = useState<number>(12);
  const [shipsFree, setShipsFree] = useState<boolean>(false);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [openModal, setOpenModal] = useState<"size" | "wishlist" | null>(null);
  const [bagAddedToast, setBagAddedToast] = useState(false);

  // Refs for direct WAAPI & rAF orchestration (zero React jank during 60fps animations)
  const stageRef = useRef<HTMLDivElement>(null);
  const giantRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const pieceWrapRef = useRef<HTMLDivElement>(null);
  const pieceFloatRef = useRef<HTMLDivElement>(null);
  const layerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const railRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const pillWrapRef = useRef<HTMLDivElement>(null);
  const bagKeyRef = useRef<HTMLSpanElement>(null);
  const bagBadgeRef = useRef<HTMLSpanElement>(null);

  // Slide-mask text refs
  const numRef = useRef<HTMLSpanElement>(null);
  const nameRef = useRef<HTMLSpanElement>(null);
  const subRef = useRef<HTMLSpanElement>(null);
  const descRef = useRef<HTMLDivElement>(null);

  // Mutable animation & gesture state
  const curIdxRef = useRef<number>(START_INDEX);
  const busyRef = useRef<boolean>(false);
  const queuedRef = useRef<number | null>(null);
  const giantTokenRef = useRef<number>(0);
  const refEmRef = useRef<number>(6.2);
  const pillXRef = useRef<number>(0);
  const introDoneRef = useRef<boolean>(false);
  const floatStartRef = useRef<number>(0);
  const autoplayStoppedRef = useRef<boolean>(false);
  const autoplayTimerRef = useRef<number | null>(null);
  const openModalRef = useRef<"size" | "wishlist" | null>(null);
  const subtotalRef = useRef<number>(0);
  const selectedSizeRef = useRef<string>("M");

  useEffect(() => {
    openModalRef.current = openModal;
  }, [openModal]);

  useEffect(() => {
    selectedSizeRef.current = selectedSize;
  }, [selectedSize]);

  const activePiece = pieces[activeIdx];
  const activeSizes = activePiece.sizeType === "numbers" ? NUMBER_SIZES.slice(1, 6) : LETTER_SIZES.slice(0, 5);

  // Keep selectedSize valid when switching between letter-sized and number-sized pieces
  useEffect(() => {
    const validSizes = activePiece.variants.map((v) => v.size);
    if (!validSizes.includes(selectedSize as typeof validSizes[number])) {
      setSelectedSize(validSizes[Math.min(2, validSizes.length - 1)] || validSizes[0]);
    }
  }, [activePiece, selectedSize]);

  const isSmallViewport = useCallback(() => {
    if (typeof window === "undefined") return false;
    return window.innerWidth <= 820 || window.innerWidth / Math.max(window.innerHeight, 1) <= 1;
  }, []);

  const prefersReducedMotion = useCallback(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  const stopAutoplay = useCallback(() => {
    autoplayStoppedRef.current = true;
    if (autoplayTimerRef.current !== null) {
      window.clearInterval(autoplayTimerRef.current);
      autoplayTimerRef.current = null;
    }
  }, []);

  // Measure giant word width in em against reference ("Gala Ember" / "גאלה אמבר")
  const measureWordEm = useCallback((words: [string, string]) => {
    const m = measureRef.current;
    if (!m) return 6.2;
    m.dir = isHe ? "rtl" : "ltr";
    m.innerHTML = `<span>${words[0]}</span><span class="sp"></span><span>${words[1]}</span>`;
    const w = m.getBoundingClientRect().width;
    return w > 0 ? w / 100 : 6.2;
  }, [isHe]);

  const updateGiantScale = useCallback((idx: number) => {
    const g = giantRef.current;
    if (!g) return;
    const refEm = measureWordEm(pieces[START_INDEX].words[locale]);
    refEmRef.current = refEm;
    const curEm = measureWordEm(pieces[idx].words[locale]);
    const gk = Math.min(1, refEm / Math.max(curEm, 0.1));
    g.style.setProperty("--gk", gk.toFixed(4));
  }, [locale, measureWordEm, pieces]);

  // Slide rail & Select pill to center thumbnail i
  const syncSelector = useCallback((idx: number, animatePill: boolean) => {
    const rail = railRef.current;
    const track = trackRef.current;
    const thumb = thumbRefs.current[idx];
    const pill = pillWrapRef.current;
    if (!rail || !track || !thumb || !pill) return;

    const thumbCenter = thumb.offsetLeft + thumb.offsetWidth / 2;
    const cs = getComputedStyle(rail);
    const padL = parseFloat(cs.paddingLeft) || 0;
    const padR = parseFloat(cs.paddingRight) || 0;
    const view = rail.clientWidth - padL - padR;
    const trackW = track.scrollWidth;
    const maxOffset = Math.max(0, trackW - view);
    const offset = Math.max(0, Math.min(thumbCenter - view / 2, maxOffset));
    track.style.transform = `translateX(${-offset}px)`;

    const targetPillX = thumbCenter - pill.offsetWidth / 2;
    if (animatePill && !prefersReducedMotion()) {
      pill.getAnimations().forEach((a) => a.cancel());
      const fromX = pillXRef.current;
      pill.animate(
        [
          { transform: `translateX(${fromX}px)` },
          { transform: `translateX(${targetPillX}px)` },
        ],
        { duration: 750, easing: "cubic-bezier(.22,1,.36,1)", fill: "forwards" }
      );
      pill.style.transform = `translateX(${targetPillX}px)`;
    } else {
      pill.getAnimations().forEach((a) => a.cancel());
      pill.style.transform = `translateX(${targetPillX}px)`;
    }
    pillXRef.current = targetPillX;
  }, [prefersReducedMotion]);

  // Slide a single masked text element up-out, swap text, slide up-in
  const slideMaskText = useCallback((el: HTMLElement | null, nextHtml: string, instant: boolean) => {
    if (!el) return;
    el.getAnimations().forEach((a) => a.cancel());
    if (instant) {
      el.innerHTML = nextHtml;
      el.style.transform = "";
      el.style.opacity = "1";
      return;
    }
    const outAnim = el.animate(
      [
        { transform: "translateY(0)", opacity: 1 },
        { transform: "translateY(-100%)", opacity: 0 },
      ],
      { duration: 260, easing: "ease-in", fill: "forwards" }
    );
    outAnim.onfinish = () => {
      el.innerHTML = nextHtml;
      el.animate(
        [
          { transform: "translateY(100%)", opacity: 0 },
          { transform: "translateY(0)", opacity: 1 },
        ],
        { duration: 420, easing: "cubic-bezier(.22,1,.36,1)", fill: "forwards" }
      );
    };
  }, []);

  // Swap giant model letters with cancellation token
  const swapGiant = useCallback((idx: number, instant: boolean) => {
    const g = giantRef.current;
    if (!g) return;
    const token = ++giantTokenRef.current;
    const nextWords = pieces[idx].words[locale];

    if (instant) {
      updateGiantScale(idx);
      buildGiantWords(g, nextWords, isHe, false);
      return;
    }

    const oldChars = Array.from(g.querySelectorAll<HTMLElement>(".ch"));
    if (oldChars.length === 0) {
      updateGiantScale(idx);
      buildGiantWords(g, nextWords, isHe, false);
      return;
    }

    let lastAnim: Animation | null = null;
    oldChars.forEach((ch, k) => {
      const cs = getComputedStyle(ch).transform;
      const startTf = cs && cs !== "none" ? cs : "translateY(0)";
      ch.getAnimations().forEach((a) => a.cancel());
      lastAnim = ch.animate(
        [{ transform: startTf }, { transform: "translateY(105%)" }],
        {
          duration: 320,
          delay: k * 16,
          easing: "cubic-bezier(.5,0,.75,0)",
          fill: "forwards",
        }
      );
    });

    const onDown = () => {
      if (token !== giantTokenRef.current) return;
      updateGiantScale(idx);
      const newChars = buildGiantWords(g, nextWords, isHe, true);
      newChars.forEach((ch, k) => {
        ch.animate(
          [{ transform: "translateY(105%)" }, { transform: "translateY(0)" }],
          {
            duration: 820,
            delay: k * 34,
            easing: "cubic-bezier(.16,1,.3,1)",
            fill: "both",
          }
        );
      });
    };

    if (lastAnim) {
      (lastAnim as Animation).finished.then(onDown).catch(() => {});
    } else {
      onDown();
    }
  }, [isHe, locale, pieces, updateGiantScale]);

  // Core colourway switching engine (Section 6)
  const go = useCallback((nextIdx: number) => {
    const clamped = Math.max(0, Math.min(pieces.length - 1, nextIdx));
    const prevIdx = curIdxRef.current;
    if (clamped === prevIdx) return;

    if (busyRef.current) {
      queuedRef.current = clamped;
      return;
    }

    const dir = clamped > prevIdx ? 1 : -1;
    const reduced = prefersReducedMotion();
    const piece = pieces[clamped];

    curIdxRef.current = clamped;
    setActiveIdx(clamped);
    applyTheme(piece.theme, { instant: reduced });
    document.title = `${piece.name[locale]} — GalaBoutique`;

    // Update masked panel labels
    slideMaskText(numRef.current, piece.num, reduced);
    slideMaskText(nameRef.current, piece.name[locale], reduced);
    slideMaskText(
      subRef.current,
      `${piece.categoryLabel[locale]} · ${piece.colourway[locale].toUpperCase()}`,
      reduced
    );
    slideMaskText(
      descRef.current,
      `${piece.tagline[locale][0]}<br/>${piece.tagline[locale][1]}`,
      reduced
    );

    // Sync selector rail & pill
    syncSelector(clamped, !reduced);

    // Swap giant letters
    swapGiant(clamped, reduced);

    const oldLayer = layerRefs.current[prevIdx];
    const newLayer = layerRefs.current[clamped];

    if (reduced) {
      layerRefs.current.forEach((el, idx) => {
        if (!el) return;
        el.getAnimations().forEach((a) => a.cancel());
        el.style.opacity = idx === clamped ? "1" : "0";
        el.style.transform = "";
      });
      return;
    }

    busyRef.current = true;

    // Shadow dip to 35% and back over 1100ms
    if (shadowRef.current) {
      shadowRef.current.animate(
        [
          { opacity: 1, offset: 0 },
          { opacity: 0.35, offset: 0.42 },
          { opacity: 1, offset: 1 },
        ],
        { duration: 1100, easing: "cubic-bezier(.45,0,.25,1)" }
      );
    }

    // Old garment out: 380ms, zero overlap before new enters
    if (oldLayer) {
      oldLayer.getAnimations().forEach((a) => a.cancel());
      oldLayer.style.opacity = "1";
      const outAnim = oldLayer.animate(
        [
          { transform: "translateX(0%) rotate(0deg)", opacity: 1 },
          { transform: `translateX(${-dir * 34}%) rotate(${-dir * 7}deg)`, opacity: 0 },
        ],
        { duration: 380, easing: "cubic-bezier(.45,0,.55,1)", fill: "forwards" }
      );
      outAnim.finished
        .then(() => {
          oldLayer.style.opacity = "0";
          oldLayer.style.transform = "";
          outAnim.cancel();
        })
        .catch(() => {});
    }

    // New garment in: 820ms delayed 380ms
    if (newLayer) {
      newLayer.getAnimations().forEach((a) => a.cancel());
      newLayer.style.opacity = "0";
      const inAnim = newLayer.animate(
        [
          { transform: `translateX(${dir * 34}%) rotate(${dir * 7}deg)`, opacity: 0 },
          { transform: "translateX(0%) rotate(0deg)", opacity: 1 },
        ],
        {
          duration: 820,
          delay: 380,
          easing: "cubic-bezier(.22,1,.36,1)",
          fill: "both",
        }
      );
      inAnim.finished
        .then(() => {
          newLayer.style.opacity = "1";
          newLayer.style.transform = "";
          inAnim.cancel();
          busyRef.current = false;
          const nextQueued = queuedRef.current;
          queuedRef.current = null;
          if (nextQueued !== null && nextQueued !== curIdxRef.current) {
            go(nextQueued);
          }
        })
        .catch(() => {
          busyRef.current = false;
        });
    } else {
      busyRef.current = false;
    }
  }, [locale, pieces, prefersReducedMotion, slideMaskText, swapGiant, syncSelector]);

  // Animate shipping subtotal counter over 900ms cubic ease-out
  const animateSubtotalTo = useCallback((targetSubtotal: number) => {
    const startVal = subtotalRef.current;
    subtotalRef.current = targetSubtotal;
    const pct = targetSubtotal <= 0 ? 12 : Math.min(100, Math.max(18, (targetSubtotal / FREE_SHIPPING_THRESHOLD) * 100));
    setBarPercent(pct);

    if (prefersReducedMotion()) {
      setDisplaySubtotal(targetSubtotal);
      setShipsFree(targetSubtotal >= FREE_SHIPPING_THRESHOLD);
      return;
    }

    const t0 = performance.now();
    const dur = 900;
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      const cur = Math.round(startVal + (targetSubtotal - startVal) * eased);
      setDisplaySubtotal(cur);
      if (p < 1) {
        requestAnimationFrame(tick);
      } else {
        setDisplaySubtotal(targetSubtotal);
        if (targetSubtotal >= FREE_SHIPPING_THRESHOLD) {
          setShipsFree(true);
        }
      }
    };
    requestAnimationFrame(tick);
  }, [prefersReducedMotion]);

  // Section 9: Add to bag with 17-keyframe quadratic Bezier flyer animation
  const handleAddToBag = useCallback(() => {
    stopAutoplay();
    const piece = pieces[curIdxRef.current];
    const size = selectedSizeRef.current;
    const variant = piece.variants.find((v) => v.size === size) ?? piece.variants[0];
    const unitPrice = variant.salePrice ?? variant.price;

    const commitBagUpdate = () => {
      addToCart({
        productId: piece.id,
        nameEn: piece.name.en,
        nameHe: piece.name.he,
        size: variant.size,
        color: variant.color,
        colorHex: variant.colorHex,
        qty: 1,
        unitPrice,
        imageUrl: piece.originalImage,
      });
      window.dispatchEvent(new Event("cart-updated"));

      const newCount = getCartCount();
      const newSub = getCartSubtotal();
      setBagCount(newCount);
      setBagAddedToast(true);
      window.setTimeout(() => setBagAddedToast(false), 2600);

      animateSubtotalTo(newSub);

      if (!prefersReducedMotion()) {
        // Badge pop: 0 -> 1.35 -> 1 (480ms)
        if (bagBadgeRef.current) {
          bagBadgeRef.current.animate(
            [
              { transform: "scale(0)" },
              { transform: "scale(1.35)", offset: 0.58 },
              { transform: "scale(1)" },
            ],
            { duration: 480, easing: "cubic-bezier(.34,1.56,.64,1)" }
          );
        }
        // Key squish: 1 -> (1.28, 0.8) -> (0.9, 1.1) -> 1 (520ms ease-out)
        if (bagKeyRef.current) {
          bagKeyRef.current.animate(
            [
              { transform: "scale(1, 1)" },
              { transform: "scale(1.28, 0.8)", offset: 0.35 },
              { transform: "scale(0.9, 1.1)", offset: 0.7 },
              { transform: "scale(1, 1)" },
            ],
            { duration: 520, easing: "ease-out" }
          );
        }
      }
    };

    const wrap = pieceWrapRef.current;
    const keyEl = bagKeyRef.current;
    if (!wrap || !keyEl || prefersReducedMotion()) {
      commitBagUpdate();
      return;
    }

    const wr = wrap.getBoundingClientRect();
    const kr = keyEl.getBoundingClientRect();

    // Create fixed .gala-flyer copy matching the untilted piece box
    const flyer = document.createElement("div");
    flyer.className = "gala-flyer";
    flyer.style.left = `${wr.left}px`;
    flyer.style.top = `${wr.top}px`;
    flyer.style.width = `${wr.width}px`;
    flyer.style.height = `${wr.height}px`;

    const fitStyle = getStageFitStyle(piece, boxAr);
    const cropStyle = getCropImgStyle(piece);
    const fitDiv = document.createElement("div");
    fitDiv.className = "fit-box";
    Object.assign(fitDiv.style, fitStyle);

    const img = document.createElement("img");
    img.src = piece.image;
    img.alt = "";
    Object.assign(img.style, cropStyle);

    fitDiv.appendChild(img);
    flyer.appendChild(fitDiv);
    document.body.appendChild(flyer);

    // Quadratic Bezier path: start = top-left of piece, end = centered on B key
    const sx = wr.left;
    const sy = wr.top;
    const ex = kr.left + kr.width / 2 - wr.width / 2;
    const ey = kr.top + kr.height / 2 - wr.height / 2;
    const cx = (sx + ex) / 2 + (ex - sx) * 0.1;
    const cy = Math.min(sy, ey) - 160;

    const frames: Keyframe[] = [];
    for (let k = 0; k <= 16; k++) {
      const tt = k / 16;
      const omt = 1 - tt;
      const bx = omt * omt * sx + 2 * omt * tt * cx + tt * tt * ex;
      const by = omt * omt * sy + 2 * omt * tt * cy + tt * tt * ey;
      const dx = bx - sx;
      const dy = by - sy;
      const sc = 1 - 0.9 * tt;
      const rot = -18 * tt;
      const op = tt > 0.92 ? Math.max(0, 1 - (tt - 0.92) / 0.08) : 1;
      frames.push({
        transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${sc.toFixed(3)}) rotate(${rot.toFixed(1)}deg)`,
        opacity: op,
      });
    }

    const anim = flyer.animate(frames, {
      duration: 950,
      easing: "cubic-bezier(.45,0,.35,1)",
      fill: "forwards",
    });

    anim.finished
      .then(() => {
        flyer.remove();
        commitBagUpdate();
      })
      .catch(() => {
        flyer.remove();
        commitBagUpdate();
      });
  }, [animateSubtotalTo, boxAr, pieces, prefersReducedMotion, stopAutoplay]);

  const handleToggleWishlist = useCallback(() => {
    stopAutoplay();
    const piece = pieces[curIdxRef.current];
    const { list } = toggleWishlist(piece.id);
    setWishlistIds(list);
  }, [pieces, stopAutoplay]);

  const handleLocaleSwitch = useCallback(() => {
    const next = locale === "en" ? "he" : "en";
    setLocale(next);
    router.push(`/${next}`);
  }, [locale, router]);

  // Hydrate cart + wishlist on mount & lock body scroll on desktop
  useEffect(() => {
    document.body.classList.add("gala-stage-locked");

    const syncStores = () => {
      const c = getCartCount();
      const s = getCartSubtotal();
      setBagCount(c);
      subtotalRef.current = s;
      setDisplaySubtotal(s);
      setShipsFree(s >= FREE_SHIPPING_THRESHOLD);
      setBarPercent(s <= 0 ? 12 : Math.min(100, Math.max(18, (s / FREE_SHIPPING_THRESHOLD) * 100)));
      setWishlistIds(getWishlist());
    };
    syncStores();

    window.addEventListener("cart-updated", syncStores);
    window.addEventListener("wishlist-updated", syncStores);

    return () => {
      document.body.classList.remove("gala-stage-locked");
      window.removeEventListener("cart-updated", syncStores);
      window.removeEventListener("wishlist-updated", syncStores);
    };
  }, []);

  // Section 10: Load intro timeline + autoplay start
  useEffect(() => {
    const stage = stageRef.current;
    const giant = giantRef.current;
    if (!stage || !giant) return;

    let cancelled = false;

    // Set Ember theme immediately with .notr
    applyTheme(pieces[START_INDEX].theme, { instant: true });
    document.title = `${pieces[START_INDEX].name[locale]} — GalaBoutique`;

    // Initialize giant letters hidden below mask
    const reduced = prefersReducedMotion();
    const initialChars = buildGiantWords(
      giant,
      pieces[START_INDEX].words[locale],
      isHe,
      !reduced
    );

    const runIntro = () => {
      if (cancelled || introDoneRef.current) return;
      updateGiantScale(START_INDEX);
      syncSelector(START_INDEX, false);
      stage.classList.remove("pre");

      if (reduced) {
        introDoneRef.current = true;
        return;
      }

      const anims: Animation[] = [];
      const add = (a?: Animation) => {
        if (a) anims.push(a);
      };

      // Letters rise
      initialChars.forEach((ch, k) => {
        ch.style.transform = "";
        add(
          ch.animate(
            [{ transform: "translateY(105%)" }, { transform: "translateY(0)" }],
            {
              duration: 1000,
              delay: 120 + k * 45,
              easing: "cubic-bezier(.16,1,.3,1)",
              fill: "backwards",
            }
          )
        );
      });

      // Piece drop & settle
      if (pieceWrapRef.current) {
        add(
          pieceWrapRef.current.animate(
            [
              { opacity: 0, transform: "translate(-50%, -50%) translateY(-14%) scale(0.94) rotate(-4deg)", offset: 0 },
              { opacity: 1, offset: 0.35 },
              { opacity: 1, transform: "translate(-50%, -50%) translateY(1.2%) scale(1.005) rotate(0.4deg)", offset: 0.72 },
              { opacity: 1, transform: "translate(-50%, -50%) translateY(0%) scale(1) rotate(0deg)", offset: 1 },
            ],
            {
              duration: 1500,
              delay: 380,
              easing: "cubic-bezier(.33,1,.68,1)",
              fill: "backwards",
            }
          )
        );
      }

      // Shadow
      if (shadowRef.current) {
        add(
          shadowRef.current.animate(
            [
              { opacity: 0, transform: "translate(-50%, -50%) scale(0.5, 0.6)" },
              { opacity: 1, transform: "translate(-50%, -50%) scale(1, 1)" },
            ],
            { duration: 1300, delay: 520, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" }
          )
        );
      }

      const uPx = parseFloat(getComputedStyle(stage).getPropertyValue("--u")) || 1;
      const fadeUp = (selector: string, delay: number, distU = 14) => {
        const el = stage.querySelector<HTMLElement>(selector);
        if (!el) return;
        const base = el.classList.contains("bc") ? "translateX(-50%) " : "";
        add(
          el.animate(
            [
              { opacity: 0, transform: `${base}translateY(${distU * uPx}px)` },
              { opacity: 1, transform: `${base}translateY(0)` },
            ],
            { duration: 800, delay, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" }
          )
        );
      };

      fadeUp(".acct", 650, 14);
      fadeUp(".prod-brand", 720, 14);
      stage.querySelectorAll<HTMLElement>(".prod-row").forEach((el, k) => {
        add(
          el.animate(
            [
              { opacity: 0, transform: `translateY(${12 * uPx}px)` },
              { opacity: 1, transform: "translateY(0)" },
            ],
            { duration: 800, delay: 800 + k * 90, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" }
          )
        );
      });
      fadeUp(".desc", 1000, 14);
      fadeUp(".ship", 1080, 14);
      stage.querySelectorAll<HTMLElement>(".act").forEach((el, k) => {
        const base = el.classList.contains("bc") && !isSmallViewport() ? "translateX(-50%) " : "";
        add(
          el.animate(
            [
              { opacity: 0, transform: `${base}translateY(${10 * uPx}px)` },
              { opacity: 1, transform: `${base}translateY(0)` },
            ],
            { duration: 800, delay: 1120 + k * 70, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" }
          )
        );
      });

      // Arrows and thumbnails pop in
      const small = isSmallViewport();
      const liftY = small ? -17 * uPx : -31 * uPx;
      const popEls = Array.from(stage.querySelectorAll<HTMLElement>(".arrow-btn, .thumb"));
      popEls.forEach((el, k) => {
        const isOn = el.classList.contains("on");
        const lift = isOn ? `translateY(${liftY}px) ` : "";
        add(
          el.animate(
            [
              { opacity: 0, transform: `${lift}scale(0.55)` },
              { opacity: 1, transform: `${lift}scale(1)` },
            ],
            {
              duration: 700,
              delay: 760 + k * 55,
              easing: "cubic-bezier(.34,1.56,.64,1)",
              fill: "backwards",
            }
          )
        );
      });

      // Select pill clip-path reveal
      const pillCard = stage.querySelector<HTMLElement>(".select-pill");
      if (pillCard) {
        add(
          pillCard.animate(
            [
              { clipPath: "inset(60% 0 0 0 round 999px)", opacity: 0 },
              { clipPath: "inset(0 0 0 0 round 999px)", opacity: 1 },
            ],
            { duration: 700, delay: 980, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" }
          )
        );
      }

      Promise.allSettled(anims.map((a) => a.finished)).then(() => {
        if (cancelled) return;
        introDoneRef.current = true;
        floatStartRef.current = performance.now();

        // Start 4200ms autoplay wrapping if user hasn't interacted yet
        if (!autoplayStoppedRef.current && !prefersReducedMotion()) {
          autoplayTimerRef.current = window.setInterval(() => {
            if (autoplayStoppedRef.current || openModalRef.current) return;
            const next = (curIdxRef.current + 1) % pieces.length;
            go(next);
          }, 4200);
        }
      });
    };

    // Wait for fonts + start image decode, capped at 2.5s (4s hard failsafe)
    const decodeStartImg = new Promise<void>((resolve) => {
      const img = new Image();
      img.src = pieces[START_INDEX].image;
      if (img.complete) {
        resolve();
      } else {
        img.onload = () => resolve();
        img.onerror = () => resolve();
      }
    });

    const fontsReady = document.fonts ? document.fonts.ready.then(() => undefined) : Promise.resolve();
    const timeout2500 = new Promise<void>((r) => window.setTimeout(r, 2500));
    const failsafe = window.setTimeout(runIntro, 4000);

    Promise.race([Promise.all([fontsReady, decodeStartImg]), timeout2500]).then(() => {
      window.clearTimeout(failsafe);
      requestAnimationFrame(runIntro);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(failsafe);
      stopAutoplay();
    };
  }, [go, isHe, isSmallViewport, locale, pieces, prefersReducedMotion, stopAutoplay, syncSelector, updateGiantScale]);

  // Resize handler: recompute --gk and selector alignment
  useEffect(() => {
    const onResize = () => {
      updateGiantScale(curIdxRef.current);
      syncSelector(curIdxRef.current, false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [syncSelector, updateGiantScale]);

  // Section 7: Wheel / trackpad gesture recognizer, keyboard, and touch swipe
  useEffect(() => {
    let hist: number[] = [];
    let prevA = 0;
    let lastEvtAt = 0;
    let wDir = 0;
    let armed = true;
    let lastStepAt = 0;
    let pendingDir: number | null = null;
    let stepTimer: number | null = null;

    const executeStep = (dir: number) => {
      lastStepAt = performance.now();
      const target = Math.max(0, Math.min(pieces.length - 1, curIdxRef.current + dir));
      if (target !== curIdxRef.current) {
        go(target);
      }
    };

    const requestStep = (dir: number) => {
      stopAutoplay();
      const now = performance.now();
      const elapsed = now - lastStepAt;
      if (elapsed >= 1200) {
        if (stepTimer !== null) {
          window.clearTimeout(stepTimer);
          stepTimer = null;
        }
        pendingDir = null;
        executeStep(dir);
      } else {
        pendingDir = dir;
        if (stepTimer === null) {
          stepTimer = window.setTimeout(() => {
            stepTimer = null;
            if (pendingDir !== null) {
              const d = pendingDir;
              pendingDir = null;
              executeStep(d);
            }
          }, 1200 - elapsed);
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (isSmallViewport() || openModalRef.current) return;
      e.preventDefault();

      const now = performance.now();
      const mult = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? window.innerHeight : 1;
      const dy = e.deltaY * mult;
      const dx = e.deltaX * mult;
      const raw = Math.abs(dy) >= Math.abs(dx) ? dy : dx;
      const a = Math.abs(raw);
      if (a < 0.5) return;
      const dir = raw > 0 ? 1 : -1;

      if (now - lastEvtAt > 180 || (wDir !== 0 && dir !== wDir)) {
        hist = [];
        armed = true;
      }
      if (prevA > 0 && a < prevA * 0.97) {
        armed = true;
      }

      const slice = hist.slice(-4);
      const avg = slice.length > 0 ? slice.reduce((s, v) => s + v, 0) / slice.length : 0;

      if (armed && (hist.length === 0 || a > avg * 1.35 + 2)) {
        requestStep(dir);
        armed = false;
      } else if (hist.length >= 2 && a >= avg * 0.98 && a >= 8 && now - lastStepAt >= 1200) {
        requestStep(dir);
      }

      hist.push(a);
      if (hist.length > 6) hist.shift();
      prevA = a;
      lastEvtAt = now;
      wDir = dir;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "Escape") {
        setOpenModal(null);
        return;
      }
      if (openModalRef.current) return;

      if (e.key === "ArrowRight") {
        e.preventDefault();
        stopAutoplay();
        go(Math.min(pieces.length - 1, curIdxRef.current + 1));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        stopAutoplay();
        go(Math.max(0, curIdxRef.current - 1));
      } else if (e.key === "b" || e.key === "B") {
        e.preventDefault();
        handleAddToBag();
      } else if (e.key === "x" || e.key === "X") {
        e.preventDefault();
        stopAutoplay();
        setOpenModal("size");
      } else if (e.key === "y" || e.key === "Y") {
        e.preventDefault();
        handleToggleWishlist();
      }
    };

    let touchX = 0;
    let touchY = 0;
    const onTouchStart = (e: TouchEvent) => {
      if (openModalRef.current || e.touches.length !== 1) return;
      touchX = e.touches[0].clientX;
      touchY = e.touches[0].clientY;
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (openModalRef.current || e.changedTouches.length !== 1) return;
      const dx = e.changedTouches[0].clientX - touchX;
      const dy = e.changedTouches[0].clientY - touchY;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        stopAutoplay();
        go(curIdxRef.current + (dx < 0 ? 1 : -1));
      }
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });

    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
      if (stepTimer !== null) window.clearTimeout(stepTimer);
    };
  }, [go, handleAddToBag, handleToggleWishlist, isSmallViewport, pieces.length, stopAutoplay]);

  // Section 8: Hover parallax + idle sinusoidal float (single rAF loop)
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const stage = stageRef.current;
    if (!stage) return;

    const finePointer = window.matchMedia("(pointer: fine)").matches;
    let tx = 0;
    let ty = 0;
    let mx = 0;
    let my = 0;
    let rafId = 0;

    const onPointerMove = (e: PointerEvent) => {
      if (!finePointer || isSmallViewport()) return;
      tx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      ty = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
    };
    const onPointerLeave = () => {
      tx = 0;
      ty = 0;
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("mouseleave", onPointerLeave);

    const pxNodes = Array.from(stage.querySelectorAll<HTMLElement>(".px[data-d]"));

    const frame = (now: number) => {
      mx += (tx - mx) * 0.07;
      my += (ty - my) * 0.07;

      const small = isSmallViewport();
      const u = small
        ? Math.min(window.innerWidth / 430, window.innerHeight / 860)
        : Math.min(window.innerWidth / 1440, window.innerHeight / 900);

      if (!small) {
        for (const el of pxNodes) {
          const d = Number(el.dataset.d || "0");
          el.style.translate = `${(-mx * d * u).toFixed(2)}px ${(-my * d * 0.6 * u).toFixed(2)}px`;
        }
      } else {
        for (const el of pxNodes) {
          if (el.style.translate) el.style.translate = "";
        }
      }

      const bob = introDoneRef.current
        ? Math.sin(((now - floatStartRef.current) / 4200) * Math.PI * 2)
        : 0;

      if (pieceFloatRef.current) {
        const pxX = small ? 0 : mx * 8 * u;
        const rotY = small ? 0 : mx * 9;
        const rotX = small ? 0 : -my * 5;
        pieceFloatRef.current.style.transform = `translate3d(${pxX.toFixed(2)}px, ${(bob * -7 * u).toFixed(2)}px, 0) rotateY(${rotY.toFixed(2)}deg) rotateX(${rotX.toFixed(2)}deg)`;
      }

      if (shadowRef.current && introDoneRef.current) {
        shadowRef.current.style.scale = `${(1 + bob * 0.05).toFixed(4)} 1`;
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("mouseleave", onPointerLeave);
    };
  }, [isSmallViewport, prefersReducedMotion]);

  const activePrice = activePiece.salePrice ?? activePiece.price;
  const isCurrentWishlisted = wishlistIds.includes(activePiece.id);
  const avatarAr = getPieceAr(activePiece);

  return (
    <div
      ref={stageRef}
      className="gala-stage gala-bg pre"
      style={{ "--box-ar": boxAr } as React.CSSProperties}
    >
      <HexSymbolDefs />

      {/* Hidden giant reference width measurer */}
      <div
        ref={measureRef}
        className={`giant-measure ${isHe ? "is-he" : ""}`}
        aria-hidden="true"
      />

      {/* 1. Account Block (tl 55, 24) */}
      <div
        className="acct tl px"
        data-d="8"
        style={{ "--x": 55, "--y": 24 } as React.CSSProperties}
      >
        <HexBadge className="acct-hex">
          <div
            className="fit-box acct-avatar"
            style={{ width: `${Math.min(72, 66 * avatarAr)}%` }}
          >
            <img
              src={activePiece.image}
              alt={activePiece.name[locale]}
              style={getCropImgStyle(activePiece)}
            />
          </div>
        </HexBadge>

        <div className="acct-meta" dir={isHe ? "rtl" : "ltr"}>
          <div className="flex items-start">
            <div>
              <div className="acct-label">{t("brandSub")}</div>
              <div className="acct-pts">GalaBoutique</div>
            </div>
            <span className="gold-pill">{t("seasonBadge")}</span>
          </div>

          <div className="hud-nav" dir="ltr">
            <Link href={`/${locale}/shop`} className="hud-pill">
              <span>{t("exploreShop")}</span>
              <span aria-hidden="true">↗</span>
            </Link>
            <Link href={`/${locale}/cart`} className="hud-pill">
              <span>{t("viewBag")}</span>
              {bagCount > 0 && <span>({bagCount})</span>}
            </Link>
            <button
              type="button"
              onClick={handleLocaleSwitch}
              className="hud-pill"
              aria-label="Toggle language"
            >
              {tCommon("langToggle")}
            </button>
          </div>
        </div>
      </div>

      {/* 2. Product Panel (tr 1388, 22) */}
      <div
        className="prod tr px"
        data-d="8"
        style={{ "--x": 1388, "--y": 22 } as React.CSSProperties}
      >
        <div className="prod-brand">{t("brandTitle")}</div>

        <div className="prod-list">
          <Link
            href={`/${locale}/product/${activePiece.id}`}
            className="prod-head prod-row"
            title={t("viewDetails")}
          >
            <HexBadge className="prod-num-hex">
              <span className="slide-mask">
                <span ref={numRef} className="slide-inner prod-num-txt">
                  {activePiece.num}
                </span>
              </span>
            </HexBadge>

            <div className="prod-head-info" dir={isHe ? "rtl" : "ltr"}>
              <div className="prod-name-wrap">
                <span className="slide-mask">
                  <span ref={nameRef} className="slide-inner">
                    {activePiece.name[locale]}
                  </span>
                </span>
              </div>
              <div className="prod-sub-wrap">
                <span className="slide-mask">
                  <span ref={subRef} className="slide-inner">
                    {`${activePiece.categoryLabel[locale]} · ${activePiece.colourway[locale].toUpperCase()}`}
                  </span>
                </span>
              </div>
            </div>
          </Link>

          {activePiece.features.map((feat, idx) => (
            <div key={idx} className="prod-feat prod-row">
              <HexBadge className="feat-hex">
                <FeatureIcon type={feat.icon} />
              </HexBadge>
              <div dir={isHe ? "rtl" : "ltr"}>
                <div className="feat-title">{feat.title[locale]}</div>
                <div className="feat-sub">{feat.sub[locale]}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3, 4, 5: Hero Box (display:contents on desktop, grid row 3 on mobile) */}
      <div className="hero-box">
        {/* 3. Giant Split Model Name (c 700, 404) */}
        <div
          ref={giantRef}
          className={`giant c px ${isHe ? "is-he" : ""}`}
          data-d="14"
          style={{ "--x": 700, "--y": 404 } as React.CSSProperties}
          aria-hidden="true"
        />

        {/* 4. Ground Shadow (c 700, 548) */}
        <div
          ref={shadowRef}
          className="shadow c"
          style={{ "--x": 700, "--y": 548 } as React.CSSProperties}
        />

        {/* 5. Stacked 12 Garment Layers (c 695, 308) */}
        <div
          ref={pieceWrapRef}
          className="pieceWrap c"
          style={{ "--x": 695, "--y": 308 } as React.CSSProperties}
          onClick={() => router.push(`/${locale}/product/${activePiece.id}`)}
          role="button"
          tabIndex={0}
          aria-label={`${activePiece.name[locale]} — ${t("viewDetails")}`}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              router.push(`/${locale}/product/${activePiece.id}`);
            }
          }}
        >
          <div ref={pieceFloatRef} className="pieceFloat">
            {pieces.map((p, idx) => (
              <div
                key={p.id}
                ref={(el) => {
                  layerRefs.current[idx] = el;
                }}
                className={`piece-layer ${idx === START_INDEX ? "active" : ""}`}
              >
                <div className="fit-box" style={getStageFitStyle(p, boxAr)}>
                  <img
                    src={p.image}
                    alt={p.name[locale]}
                    style={getCropImgStyle(p)}
                    loading={idx === START_INDEX ? "eager" : "lazy"}
                    decoding="async"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 6. Selector Rail + Select Pill (c 720, 636) */}
      <div
        className="sel c px"
        data-d="5"
        style={{ "--x": 720, "--y": 636 } as React.CSSProperties}
      >
        <button
          type="button"
          className="arrow-btn"
          aria-label="Previous look"
          disabled={activeIdx === 0}
          onClick={() => {
            stopAutoplay();
            go(activeIdx - 1);
          }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>

        <div ref={railRef} className="rail">
          <div ref={trackRef} className="track">
            {/* Sliding Select Pill behind the active thumbnail */}
            <div ref={pillWrapRef} className="select-pill-wrap">
              <div className="select-pill">
                <div className="select-glyph">
                  <div className="select-ring" />
                </div>
              </div>
              <div className="select-label">{t("select")}</div>
            </div>

            {pieces.map((p, idx) => {
              const tAr = getPieceAr(p);
              const isOn = idx === activeIdx;
              return (
                <button
                  key={p.id}
                  ref={(el) => {
                    thumbRefs.current[idx] = el;
                  }}
                  type="button"
                  className={`thumb ${isOn ? "on" : ""}`}
                  aria-label={`${p.num} ${p.name[locale]}`}
                  aria-pressed={isOn}
                  onClick={() => {
                    stopAutoplay();
                    go(idx);
                  }}
                >
                  {p.isNew && <span className="new-dot" aria-hidden="true" />}
                  <span className="disc">
                    <span
                      className="fit-box"
                      style={{
                        height: "84%",
                        width: `${Math.min(84, 84 * tAr)}%`,
                        display: "block",
                      }}
                    >
                      <img
                        src={p.image}
                        alt=""
                        style={getCropImgStyle(p)}
                        loading="eager"
                      />
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          className="arrow-btn"
          aria-label="Next look"
          disabled={activeIdx === pieces.length - 1}
          onClick={() => {
            stopAutoplay();
            go(activeIdx + 1);
          }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      </div>

      {/* 7. Description (bl 56, 750) */}
      <div
        className="desc bl px"
        data-d="6"
        style={{ "--x": 56, "--y": 750 } as React.CSSProperties}
        dir={isHe ? "rtl" : "ltr"}
      >
        <span className="slide-mask" style={{ display: "block" }}>
          <span ref={descRef} className="slide-inner">
            {activePiece.tagline[locale][0]}
            <br />
            {activePiece.tagline[locale][1]}
          </span>
        </span>
      </div>

      {/* 8. Shipping Progress Bar (bc 513, 836) */}
      <div
        className="ship bc px"
        data-d="6"
        style={{ "--x": 513, "--y": 836 } as React.CSSProperties}
      >
        <div className="ship-cube">
          <ShippingCubeIcon className="w-full h-full" />
          <span className="ship-nub" aria-hidden="true" />
        </div>

        <div className="ship-bar" role="progressbar" aria-valuenow={displaySubtotal} aria-valuemin={0} aria-valuemax={FREE_SHIPPING_THRESHOLD}>
          <div className="ship-fill" style={{ width: `${barPercent}%` }}>
            <span className="ship-tip" />
          </div>
          <span dir="ltr" className={`ship-val ${barPercent < 52 ? "dark-val" : ""}`}>
            ₪{displaySubtotal} / <span className="target-num">₪{FREE_SHIPPING_THRESHOLD}</span>
          </span>
        </div>

        <div className="ship-label" dir={isHe ? "rtl" : "ltr"}>
          <TruckIcon />
          <span>{shipsFree ? t("youShipFree") : t("freeShipping")}</span>
        </div>
      </div>

      {/* 9. Bottom Commercial Actions (display:contents on desktop, row 7 on mobile) */}
      <div className="actions-row">
        {/* Size guide (bl 56, 832) */}
        <button
          type="button"
          className="act bl px"
          data-d="6"
          style={{ "--x": 56, "--y": 832 } as React.CSSProperties}
          onClick={() => {
            stopAutoplay();
            setOpenModal("size");
          }}
        >
          <span className="act-key" aria-hidden="true">
            <svg width="52%" height="52%" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z" />
              <path d="m14.5 12.5 2-2" />
              <path d="m11.5 9.5 2-2" />
              <path d="m8.5 6.5 2-2" />
              <path d="m17.5 15.5 2-2" />
            </svg>
          </span>
          <span>
            {t("sizeGuide")} · {selectedSize}
          </span>
        </button>

        {/* Wishlist (bc 1022, 832) */}
        <button
          type="button"
          className="act bc px"
          data-d="6"
          style={{ "--x": 1022, "--y": 832 } as React.CSSProperties}
          onClick={() => {
            if (isCurrentWishlisted && wishlistIds.length > 0) {
              stopAutoplay();
              setOpenModal("wishlist");
            } else {
              handleToggleWishlist();
            }
          }}
        >
          <span className="act-key">
            <svg width="52%" height="52%" viewBox="0 0 24 24" fill={isCurrentWishlisted ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
            </svg>
            <span className={`act-badge ${wishlistIds.length > 0 ? "show" : ""}`}>
              {wishlistIds.length}
            </span>
          </span>
          <span>{isCurrentWishlisted ? t("wishlisted") : t("wishlist")}</span>
        </button>

        {/* Add to bag (br 1388, 832) */}
        <button
          type="button"
          className="act br px"
          data-d="6"
          style={{ "--x": 1388, "--y": 832 } as React.CSSProperties}
          onClick={handleAddToBag}
        >
          <span ref={bagKeyRef} className="act-key">
            <svg width="50%" height="50%" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <path d="M16 10a4 4 0 0 1-8 0" />
            </svg>
            <span
              ref={bagBadgeRef}
              className={`act-badge ${bagCount > 0 ? "show" : ""}`}
            >
              {bagCount}
            </span>
          </span>
          <span dir={isHe ? "rtl" : "ltr"}>
            {t("addToBag")}
            <span className="act-price">₪{activePrice}</span>
          </span>
        </button>
      </div>

      {/* Subtle quick toast after adding to bag */}
      {bagAddedToast && (
        <div
          className="fixed top-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4 py-2 rounded-full text-sm font-bold shadow-lg"
          style={{
            background: "var(--esp)",
            color: "var(--gold)",
            boxShadow: "0 8px 24px color-mix(in srgb, var(--sh) 30%, transparent)",
          }}
          dir={isHe ? "rtl" : "ltr"}
        >
          <span>
            {activePiece.name[locale]} ({selectedSize})
          </span>
          <Link
            href={`/${locale}/cart`}
            className="underline decoration-2 underline-offset-2 text-white"
          >
            {t("viewBag")} →
          </Link>
        </div>
      )}

      {/* Interactive X: Size Guide & Quick Size Picker Modal */}
      {openModal === "size" && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: "color-mix(in srgb, var(--esp) 55%, transparent)", backdropFilter: "blur(8px)" }}
          onClick={() => setOpenModal(null)}
        >
          <div
            className="gala-surface w-full max-w-md rounded-3xl p-6 relative"
            style={{ color: "var(--ink)" }}
            dir={isHe ? "rtl" : "ltr"}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="eyebrow">{activePiece.name[locale]}</p>
                <h2 className="text-2xl font-black tracking-tight">{t("sizeGuide")}</h2>
              </div>
              <button
                type="button"
                onClick={() => setOpenModal(null)}
                className="gala-key-circle w-9 h-9 rounded-full font-extrabold text-sm flex items-center justify-center"
                aria-label={tCommon("close")}
              >
                ✕
              </button>
            </div>

            <p className="text-xs font-bold uppercase tracking-widest mb-2.5" style={{ color: "var(--sub)" }}>
              {t("chooseSize")}
            </p>
            <div className="flex flex-wrap gap-2 mb-5">
              {activeSizes.map((sz) => {
                const chosen = selectedSize === sz;
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(sz)}
                    className="h-10 min-w-[48px] px-3 rounded-xl font-extrabold text-sm transition-transform hover:scale-105"
                    style={
                      chosen
                        ? {
                            background: "var(--esp)",
                            color: "var(--gold)",
                            boxShadow: "0 3px 0 color-mix(in srgb, var(--tip) 60%, transparent)",
                          }
                        : {
                            background: "#ffffff",
                            color: "var(--keyInk)",
                            boxShadow: "0 2px 8px color-mix(in srgb, var(--sh) 14%, transparent)",
                          }
                    }
                  >
                    {sz}
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl overflow-hidden text-xs" style={{ background: "color-mix(in srgb, #ffffff 65%, transparent)", color: "var(--keyInk)" }}>
              <div className="grid grid-cols-4 font-extrabold px-3 py-2" style={{ background: "var(--esp)", color: "var(--gold)" }}>
                <span>{isHe ? "מידה" : "Size"}</span>
                <span>EU</span>
                <span>{isHe ? "חזה (ס״מ)" : "Bust cm"}</span>
                <span>{isHe ? "מותן (ס״מ)" : "Waist cm"}</span>
              </div>
              {[
                ["XS", "34", "80–84", "62–66"],
                ["S", "36", "84–88", "66–70"],
                ["M", "38", "88–92", "70–74"],
                ["L", "40–42", "92–98", "74–80"],
                ["XL", "44", "98–104", "80–86"],
              ].map((row) => (
                <div key={row[0]} className="grid grid-cols-4 px-3 py-2 border-t border-black/5 font-semibold">
                  <span className="font-extrabold">{row[0]}</span>
                  <span>{row[1]}</span>
                  <span>{row[2]}</span>
                  <span>{row[3]}</span>
                </div>
              ))}
            </div>

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setOpenModal(null);
                  handleAddToBag();
                }}
                className="gala-pill-esp flex-1 h-11 rounded-xl font-extrabold text-sm tracking-wide"
              >
                {t("addToBag")} ({selectedSize}) · ₪{activePrice}
              </button>
              <Link
                href={`/${locale}/product/${activePiece.id}`}
                className="gala-key-circle h-11 px-4 rounded-xl font-bold text-sm flex items-center justify-center"
              >
                {t("viewDetails")}
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Y: Wishlist Drawer Modal */}
      {openModal === "wishlist" && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: "color-mix(in srgb, var(--esp) 55%, transparent)", backdropFilter: "blur(8px)" }}
          onClick={() => setOpenModal(null)}
        >
          <div
            className="gala-surface w-full max-w-md rounded-3xl p-6 relative max-h-[82vh] overflow-y-auto"
            style={{ color: "var(--ink)" }}
            dir={isHe ? "rtl" : "ltr"}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="eyebrow">GalaBoutique</p>
                <h2 className="text-2xl font-black tracking-tight">{t("savedPieces")}</h2>
              </div>
              <button
                type="button"
                onClick={() => setOpenModal(null)}
                className="gala-key-circle w-9 h-9 rounded-full font-extrabold text-sm flex items-center justify-center"
                aria-label={tCommon("close")}
              >
                ✕
              </button>
            </div>

            {wishlistIds.length === 0 ? (
              <p className="text-sm py-8 text-center" style={{ color: "var(--sub)" }}>
                {t("wishlistEmpty")}
              </p>
            ) : (
              <div className="space-y-3">
                {wishlistIds.map((wid) => {
                  const pIdx = pieces.findIndex((x) => x.id === wid);
                  const p = pieces[pIdx];
                  if (!p) return null;
                  return (
                    <div
                      key={p.id}
                      className="flex items-center gap-3 p-2.5 rounded-2xl"
                      style={{ background: "color-mix(in srgb, #ffffff 78%, transparent)", color: "var(--keyInk)" }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setOpenModal(null);
                          go(pIdx);
                        }}
                        className="w-12 h-14 rounded-xl flex items-center justify-center overflow-hidden flex-shrink-0"
                        style={{ background: "var(--disc)" }}
                      >
                        <img src={p.image} alt={p.name[locale]} className="h-12 w-auto object-contain" />
                      </button>
                      <div className="flex-1 min-w-0">
                        <p className="font-extrabold text-sm truncate">{p.name[locale]}</p>
                        <p className="text-xs font-semibold opacity-70">
                          {p.colourway[locale]} · ₪{p.salePrice ?? p.price}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const { list } = toggleWishlist(p.id);
                          setWishlistIds(list);
                        }}
                        className="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-black/5 hover:bg-black/10"
                      >
                        {t("remove")}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
