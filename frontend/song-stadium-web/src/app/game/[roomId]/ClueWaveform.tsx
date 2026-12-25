"use client";

import { useId } from "react";
import type { ClueWaveformData } from "@/lib/clue-waveform";

export default function ClueWaveform({ data, progress, loading }: {
    data: ClueWaveformData | null;
    progress: number;
    loading: boolean;
}) {
    const clipId = useId();
    if (!data) return <div className="lr-waveform-placeholder" data-loading={loading || undefined}>
        {loading && <span className="sr-only" role="status">Loading audio</span>}
    </div>;
    const width = 768;
    const step = width / data.peaks.length;
    const position = Math.max(0, Math.min(1, progress)) * width;
    // Quiet clips fill the height too; only the shape matters here. Silence stays flat.
    const loudest = Math.max(...data.peaks.map(({ min, max }) => Math.max(-min, max))) || 1;
    const bars = data.peaks.map(({ min, max }, index) => <rect key={index}
        x={index * step} y={50 - max / loudest * 48} width={Math.max(1, step - 2)} height={Math.max(2, (max - min) / loudest * 48)} />);
    return <svg className="lr-waveform" viewBox={`0 0 ${width} 100`} preserveAspectRatio="none"
        role="img" aria-label={`Waveform of your ${data.duration}-second clue`}>
        <defs><clipPath id={clipId}><rect x="0" y="0" width={position} height="100" /></clipPath></defs>
        <g className="lr-waveform-unplayed">{bars}</g>
        <g className="lr-waveform-played" clipPath={`url(#${clipId})`}>{bars}</g>
        {progress > 0 && <line className="lr-waveform-playhead" x1={position} x2={position} y1="0" y2="100" />}
    </svg>;
}
