import { useEffect, useRef } from 'react';
import {
  Chart,
  ChartConfiguration,
  registerables,
} from 'chart.js';

Chart.register(...registerables);

interface ChartCanvasProps {
  config: ChartConfiguration | null;
  themeKey: string;
}

export function ChartCanvas({ config, themeKey }: ChartCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    if (chartRef.current) {
      chartRef.current.destroy();
      chartRef.current = null;
    }

    if (!config || !canvasRef.current) {
      return;
    }

    const styles = getComputedStyle(document.documentElement);
    Chart.defaults.color = styles.getPropertyValue('--muted').trim();
    Chart.defaults.borderColor = styles.getPropertyValue('--line').trim();

    chartRef.current = new Chart(canvasRef.current, config);

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [config, themeKey]);

  return <canvas ref={canvasRef} />;
}
