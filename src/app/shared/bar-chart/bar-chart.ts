import { Component, DestroyRef, ElementRef, effect, inject, input, viewChild } from '@angular/core';
import { BarController, BarElement, CategoryScale, Chart, LinearScale, Tooltip } from 'chart.js';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);

const numberFormat = new Intl.NumberFormat('fr-FR');

@Component({
  selector: 'app-bar-chart',
  template: `<div class="wrap"><canvas #canvas role="img" [attr.aria-label]="ariaLabel()"></canvas></div>`,
  styles: `
    .wrap {
      position: relative;
      height: 280px;
    }
  `,
})
export class BarChart {
  readonly labels = input.required<string[]>();
  readonly values = input.required<number[]>();
  readonly datasetLabel = input('');
  readonly horizontal = input(false);
  readonly unit = input('');
  readonly integerTicks = input(false);
  readonly ariaLabel = input('Graphique');

  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
  private chart: Chart | null = null;

  constructor() {
    // Le graphique est recréé à chaque changement de données ou d'options
    effect(() => {
      const canvas = this.canvas()?.nativeElement;
      if (!canvas) return;

      const horizontal = this.horizontal();
      const unit = this.unit();
      const axis = {
        beginAtZero: true,
        ticks: { precision: this.integerTicks() ? 0 : undefined },
      };

      this.chart?.destroy();
      this.chart = new Chart(canvas, {
        type: 'bar',
        data: {
          labels: this.labels(),
          datasets: [
            {
              label: this.datasetLabel(),
              data: this.values(),
              backgroundColor: '#2b4acb',
              borderRadius: 4,
            },
          ],
        },
        options: {
          indexAxis: horizontal ? 'y' : 'x',
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            tooltip: {
              callbacks: {
                label: (context) => {
                  const value = horizontal ? context.parsed.x : context.parsed.y;
                  return `${context.dataset.label ?? ''} : ${numberFormat.format(value ?? 0)}${unit}`;
                },
              },
            },
          },
          scales: horizontal ? { x: axis } : { y: axis },
        },
      });
    });

    inject(DestroyRef).onDestroy(() => this.chart?.destroy());
  }
}