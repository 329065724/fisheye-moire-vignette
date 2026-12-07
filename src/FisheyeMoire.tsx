import React, {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {
  AbsoluteFill,
  continueRender,
  delayRender,
  Easing,
  interpolate,
  interpolateColors,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {buildWarpIndex} from './fisheye';

export type FisheyeMoireProps = {
  phoneNumber: string;
  metaTitle: string;
  metaTime: string;
  line1Prefix: string;
  date1: string;
  date2: string;
  line2Suffix: string;
  line3Prefix: string;
  highlightWord: string;
  line3Suffix: string;
  line4: string;
  highlightColor: string;
  accentBlue: string;
};

export const fisheyeMoireDefaultProps: FisheyeMoireProps = {
  phoneNumber: '10688037970779',
  metaTitle: '信息 · 短信',
  metaTime: '前天 21:07',
  line1Prefix: '【浙江大学】欢迎您在 ',
  date1: '2026年09月04',
  date2: '2026年09月04',
  line2Suffix: '日访问紫金港校区。',
  line3Prefix: '支付宝“',
  highlightWord: '浙大通',
  line3Suffix: '”小程序通行码或本人',
  line4: '身份证进入校园。',
  highlightColor: '#e5c62a',
  accentBlue: '#0b84ff',
};

const FONT_STACK =
  '"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans SC","Noto Sans CJK SC",sans-serif';

const PAD = 200;
const LENS_STRENGTH = 0.42;

const smooth = Easing.bezier(0.42, 0, 0.58, 1);

const roundedRectPath = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
};

const Grain: React.FC = () => {
  const noise = encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='220' height='220' filter='url(#n)' opacity='0.55'/></svg>`,
  );
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundImage: `url("data:image/svg+xml,${noise}")`,
        opacity: 0.05,
        mixBlendMode: 'overlay',
        pointerEvents: 'none',
      }}
    />
  );
};

export const FisheyeMoire: React.FC<FisheyeMoireProps> = (props) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [canvasHandle] = useState(() => delayRender('Draw fisheye frame'));

  const surfaces = useMemo(() => {
    const warp = buildWarpIndex({
      outWidth: width,
      outHeight: height,
      pad: PAD,
      centerX: PAD + width / 2,
      centerY: PAD + height * 0.5,
      strength: LENS_STRENGTH,
      bend: 42,
    });
    const source = document.createElement('canvas');
    source.width = warp.srcWidth;
    source.height = warp.srcHeight;
    const sourceCtx = source.getContext('2d');
    const output = document.createElement('canvas');
    output.width = width;
    output.height = height;
    const outputCtx = output.getContext('2d');
    if (!sourceCtx || !outputCtx) {
      throw new Error('Canvas 2D context is not available');
    }
    const outImage = outputCtx.createImageData(width, height);
    return {warp, sourceCtx, outputCanvas: output, outputCtx, outImage};
  }, [width, height]);

  const progress = interpolate(frame, [0, 60], [0, 1], {
    easing: smooth,
    extrapolateRight: 'clamp',
  });

  const topShift = progress * 52;
  const topDrift = progress * 48;
  const metaShift = progress * -14;

  const wipeRaw = spring({
    frame: frame - 22,
    fps,
    config: {damping: 16, mass: 0.6, stiffness: 140},
  });
  const wipe = Math.min(1, Math.max(0, wipeRaw));
  const wordColor = interpolateColors(frame, [23, 28], ['#f1f1f3', '#171204']);

  useLayoutEffect(() => {
    const {warp, sourceCtx, outputCtx, outImage} = surfaces;
    const {srcWidth, srcHeight} = warp;
    const P = PAD;

    sourceCtx.save();
    sourceCtx.fillStyle = '#050506';
    sourceCtx.fillRect(0, 0, srcWidth, srcHeight);

    /* top panel */
    const panelTop = P - 90;
    const panelBottom = P + 370;
    sourceCtx.save();
    roundedRectPath(sourceCtx, -260 + P, panelTop, width + 520, panelBottom - panelTop, 72);
    const panelGradient = sourceCtx.createLinearGradient(0, panelTop, 0, panelBottom);
    panelGradient.addColorStop(0, '#232328');
    panelGradient.addColorStop(0.42, '#19191d');
    panelGradient.addColorStop(0.78, '#101013');
    panelGradient.addColorStop(1, '#0a0a0c');
    sourceCtx.fillStyle = panelGradient;
    sourceCtx.fill();
    sourceCtx.clip();
    const glow = sourceCtx.createRadialGradient(
      P + width * 0.56,
      P + 120,
      0,
      P + width * 0.56,
      P + 120,
      620,
    );
    glow.addColorStop(0, 'rgba(255,255,255,0.07)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    sourceCtx.fillStyle = glow;
    sourceCtx.fillRect(-260 + P, panelTop, width + 520, panelBottom - panelTop);
    sourceCtx.restore();

    /* status icons */
    sourceCtx.save();
    sourceCtx.translate(topDrift * 0.5, -46 + topShift);
    const iconRight = P + width - 42;
    const iconTop = P + 30;
    sourceCtx.fillStyle = 'rgba(255,255,255,0.88)';
    const bars = [8, 12, 16, 20];
    bars.forEach((barHeight, i) => {
      sourceCtx.fillStyle = i === 3 ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.88)';
      sourceCtx.fillRect(iconRight - 178 + i * 8, iconTop + (20 - barHeight), 5, barHeight);
    });
    sourceCtx.strokeStyle = 'rgba(255,255,255,0.9)';
    sourceCtx.lineWidth = 2.6;
    sourceCtx.lineCap = 'round';
    const wifiX = iconRight - 108;
    const wifiY = iconTop + 22;
    [11.5, 17.5, 23.5].forEach((arcRadius) => {
      sourceCtx.beginPath();
      sourceCtx.arc(wifiX, wifiY, arcRadius, -Math.PI * 0.78, -Math.PI * 0.22);
      sourceCtx.stroke();
    });
    sourceCtx.fillStyle = 'rgba(255,255,255,0.9)';
    sourceCtx.beginPath();
    sourceCtx.arc(wifiX, wifiY + 1, 2.8, 0, Math.PI * 2);
    sourceCtx.fill();
    const batteryX = iconRight - 52;
    const batteryY = iconTop + 2;
    sourceCtx.strokeStyle = 'rgba(255,255,255,0.55)';
    sourceCtx.lineWidth = 2;
    roundedRectPath(sourceCtx, batteryX, batteryY, 44, 28, 7);
    sourceCtx.stroke();
    sourceCtx.fillStyle = 'rgba(255,255,255,0.9)';
    sourceCtx.font = `600 22px ${FONT_STACK}`;
    sourceCtx.textBaseline = 'alphabetic';
    sourceCtx.textAlign = 'left';
    sourceCtx.fillText('34', batteryX + 9, batteryY + 21);
    sourceCtx.restore();

    /* blue badge */
    sourceCtx.save();
    sourceCtx.translate(14 + P + topDrift * 0.3, 168 + P - progress * 58);
    sourceCtx.fillStyle = props.accentBlue;
    roundedRectPath(sourceCtx, 0, 0, 74, 46, 23);
    sourceCtx.fill();
    sourceCtx.fillStyle = '#ffffff';
    sourceCtx.font = `700 30px ${FONT_STACK}`;
    sourceCtx.textAlign = 'center';
    sourceCtx.textBaseline = 'middle';
    sourceCtx.fillText('52', 37, 24);
    sourceCtx.restore();

    /* avatar + number */
    const avatarCX = P + width / 2 + topDrift;
    const avatarTop = P - 42 + progress * 62;
    const avatarR = 98;
    sourceCtx.save();
    sourceCtx.beginPath();
    sourceCtx.arc(avatarCX, avatarTop + avatarR, avatarR, 0, Math.PI * 2);
    sourceCtx.clip();
    const avatarGradient = sourceCtx.createLinearGradient(
      avatarCX - 70,
      avatarTop + 20,
      avatarCX + 80,
      avatarTop + 190,
    );
    avatarGradient.addColorStop(0, '#8e8e95');
    avatarGradient.addColorStop(0.45, '#6f6f76');
    avatarGradient.addColorStop(1, '#45454a');
    sourceCtx.fillStyle = avatarGradient;
    sourceCtx.fillRect(avatarCX - avatarR, avatarTop, avatarR * 2, avatarR * 2);
    sourceCtx.fillStyle = 'rgba(225,225,232,0.92)';
    sourceCtx.beginPath();
    sourceCtx.arc(avatarCX, avatarTop + 72, 26, 0, Math.PI * 2);
    sourceCtx.fill();
    sourceCtx.beginPath();
    sourceCtx.ellipse(avatarCX, avatarTop + 152, 48, 31, 0, 0, Math.PI * 2);
    sourceCtx.fill();
    sourceCtx.restore();

    const numberBaseline = P - 42 + progress * 12 + 196 + 22 + 44;
    sourceCtx.font = `400 46px ${FONT_STACK}`;
    sourceCtx.letterSpacing = '1px';
    sourceCtx.textAlign = 'center';
    sourceCtx.textBaseline = 'alphabetic';
    sourceCtx.fillStyle = '#b9b9bf';
    sourceCtx.fillText(props.phoneNumber, avatarCX, numberBaseline);
    const numberWidth = sourceCtx.measureText(props.phoneNumber).width;
    sourceCtx.font = `400 34px ${FONT_STACK}`;
    sourceCtx.fillStyle = '#74747a';
    sourceCtx.textAlign = 'left';
    sourceCtx.fillText('›', avatarCX + numberWidth / 2 + 12, numberBaseline - 2);

    /* meta */
    const metaX = P + width / 2 + 60;
    sourceCtx.textAlign = 'center';
    sourceCtx.fillStyle = '#8b8b92';
    sourceCtx.font = `400 42px ${FONT_STACK}`;
    sourceCtx.letterSpacing = '3px';
    sourceCtx.fillText(props.metaTitle, metaX, 340 + P + metaShift);
    sourceCtx.letterSpacing = '0px';
    sourceCtx.fillStyle = '#7c7c83';
    sourceCtx.font = `400 40px ${FONT_STACK}`;
    sourceCtx.fillText(props.metaTime, metaX, 390 + P + metaShift);

    /* bubble */
    const bubbleTop = 466 + P;
    const bubbleHeight = 486;
    sourceCtx.save();
    roundedRectPath(sourceCtx, -240 + P, bubbleTop, 1540, bubbleHeight, 72);
    const bubbleGradient = sourceCtx.createLinearGradient(0, bubbleTop, 0, bubbleTop + bubbleHeight);
    bubbleGradient.addColorStop(0, '#26262a');
    bubbleGradient.addColorStop(0.46, '#1e1e22');
    bubbleGradient.addColorStop(1, '#18181c');
    sourceCtx.fillStyle = bubbleGradient;
    sourceCtx.fill();
    sourceCtx.restore();

    /* message text */
    const textX = P - 36;
    const lineHeight = 88;
    const firstBaseline = bubbleTop + 56 + 66;
    sourceCtx.font = `400 60px ${FONT_STACK}`;
    sourceCtx.letterSpacing = '0.8px';
    sourceCtx.textAlign = 'left';
    sourceCtx.textBaseline = 'alphabetic';

    const drawRun = (text: string, x: number, baseline: number, color: string) => {
      sourceCtx.fillStyle = color;
      sourceCtx.fillText(text, x, baseline);
      return sourceCtx.measureText(text).width;
    };

    const underline = (x: number, baseline: number, w: number) => {
      sourceCtx.fillStyle = 'rgba(240,240,244,0.72)';
      sourceCtx.fillRect(x, baseline + 11, w, 2);
    };

    const wPrefix1 = drawRun(props.line1Prefix, textX, firstBaseline, '#f1f1f3');
    const wDate1 = drawRun(props.date1, textX + wPrefix1, firstBaseline, '#f1f1f3');
    underline(textX + wPrefix1, firstBaseline, wDate1);

    const wTilde = drawRun('~', textX, firstBaseline + lineHeight, '#f1f1f3');
    const wDate2 = drawRun(props.date2, textX + wTilde, firstBaseline + lineHeight, '#f1f1f3');
    underline(textX + wTilde, firstBaseline + lineHeight, wDate2);
    drawRun(
      props.line2Suffix,
      textX + wTilde + wDate2,
      firstBaseline + lineHeight,
      '#f1f1f3',
    );

    const thirdBaseline = firstBaseline + lineHeight * 2;
    const wPrefix3 = drawRun(props.line3Prefix, textX, thirdBaseline, '#f1f1f3');
    const wordX = textX + wPrefix3 + 6;
    const wordWidth = sourceCtx.measureText(props.highlightWord).width;

    if (wipe > 0.02) {
      sourceCtx.save();
      sourceCtx.translate(wordX - 4, thirdBaseline - 84);
      sourceCtx.rotate((-1.5 * Math.PI) / 180);
      sourceCtx.scale(wipe, 1);
      const highlightGradient = sourceCtx.createLinearGradient(0, 0, 0, 104);
      highlightGradient.addColorStop(0, props.highlightColor);
      highlightGradient.addColorStop(1, '#c9a913');
      sourceCtx.fillStyle = highlightGradient;
      roundedRectPath(sourceCtx, 0, 0, wordWidth + 8, 104, 6);
      sourceCtx.fill();
      sourceCtx.restore();
    }

    const wWord = drawRun(props.highlightWord, wordX, thirdBaseline, wordColor);
    drawRun(props.line3Suffix, wordX + wWord + 6, thirdBaseline, '#f1f1f3');
    drawRun(props.line4, textX, firstBaseline + lineHeight * 3, '#f1f1f3');
    sourceCtx.letterSpacing = '0px';

    /* moire */
    const cx = P + width / 2;
    const cy = P + height / 2;
    const len = Math.hypot(srcWidth, srcHeight);
    const drawMoire = (angleDeg: number, spacing: number, phase: number, style: string) => {
      sourceCtx.save();
      sourceCtx.translate(cx, cy);
      sourceCtx.rotate((angleDeg * Math.PI) / 180);
      sourceCtx.strokeStyle = style;
      sourceCtx.lineWidth = 1;
      sourceCtx.beginPath();
      for (let y = -len + (phase % spacing); y <= len; y += spacing) {
        sourceCtx.moveTo(-len, y);
        sourceCtx.lineTo(len, y);
      }
      sourceCtx.stroke();
      sourceCtx.restore();
    };
    drawMoire(3.6, 5, frame * 0.55, 'rgba(255,255,255,0.055)');
    drawMoire(-1.6, 7, frame * -0.8, 'rgba(0,0,0,0.4)');
    drawMoire(4.4, 6, frame * -0.5, 'rgba(255,255,255,0.032)');

    /* warp */
    const srcData = sourceCtx.getImageData(0, 0, srcWidth, srcHeight).data;
    const outData = outImage.data;
    const index = warp.index;
    const total = width * height;
    for (let i = 0; i < total; i++) {
      const s = index[i] << 2;
      const d = i << 2;
      outData[d] = srcData[s];
      outData[d + 1] = srcData[s + 1];
      outData[d + 2] = srcData[s + 2];
      outData[d + 3] = 255;
    }
    outputCtx.putImageData(outImage, 0, 0);
    const visible = canvasRef.current;
    const visibleCtx = visible?.getContext('2d');
    if (visibleCtx) {
      visibleCtx.drawImage(surfaces.outputCanvas, 0, 0);
    }
    sourceCtx.restore();
  }, [frame, progress, surfaces, topShift, topDrift, metaShift, wipe, wordColor, props, width, height]);

  useEffect(() => {
    continueRender(canvasHandle);
  }, [canvasHandle]);

  return (
    <AbsoluteFill style={{background: '#000'}}>
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          transform: `translateY(${progress * -8}px) scale(${1 + progress * 0.06})`,
          transformOrigin: '50% 52%',
        }}
      />
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          background: 'rgba(0,0,0,0.16)',
        }}
      />
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          background:
            'radial-gradient(ellipse 58% 52% at 50% 42%, rgba(0,0,0,0) 34%, rgba(0,0,0,0.38) 64%, rgba(0,0,0,0.9) 100%)',
        }}
      />
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          background:
            'linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 12%, rgba(0,0,0,0) 72%, rgba(0,0,0,0.55) 100%)',
        }}
      />
      <Grain />
    </AbsoluteFill>
  );
};
