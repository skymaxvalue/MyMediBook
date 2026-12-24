
import { Component, computed, inject, signal } from "@angular/core";
import { CommonModule } from "@angular/common";
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartType } from 'chart.js';
import { RouterModule } from "@angular/router";
import {
  Claim,
  ClaimsSummary
} from "src/app/core/Models/claims/claims.interface";
import { ClaimRecordsComponent } from "../claim-records/claim-records.component";
import { ClaimsFacade } from "../store/claims.facade";

@Component({
  selector: "app-claim-dashboard",
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    ClaimRecordsComponent,
    BaseChartDirective
  ],
  styleUrl: "./claim-dashboard.component.css",
  templateUrl: "./claim-dashboard.component.html",
})
export class ClaimDashboardComponent {


  private claimsFacade = inject(ClaimsFacade);

  /** False until the claims have loaded; the cards show a dash. */
  loaded = computed(() => this.claimsFacade.claims() !== null);

  // Claims Data chart line chart configuration
  lineChartType: 'line' | 'bar' = 'line';

  lineChartData: ChartConfiguration<'line'>['data'] = {
    labels: [],
    datasets: []
  };

  barChartData: ChartConfiguration<'bar'>['data'] = {
    labels: [],
    datasets: []
  };


  chartLegend = [
    { label: 'Approved', color: '#1F9D55' },
    { label: 'Pending', color: '#E8A317' },
    { label: 'Denied', color: '#DC3545' },
    { label: 'Needs Action', color: '#7C3AED' }
  ];


  trendMonths = signal<number>(6);

  updateTrendChart(claims: Claim[]): void {
    const months = this.trendMonths();
    const today = new Date();

    // Last selected months
    const monthList = Array.from({ length: months }, (_, index) => {
      const date = new Date(
        today.getFullYear(),
        today.getMonth() - (months - 1 - index),
        1
      );

      return {
        year: date.getFullYear(),
        month: date.getMonth(),
        key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
        label: date.toLocaleDateString('en-US', { month: 'short' })
      };
    });

    const statuses = [
      'Approved',
      'Pending',
      'Denied',
      'Needs Action'
    ];

    const statusColors: Record<string, string> = {
      Approved: '#1F9D55',
      Pending: '#E8A317',
      Denied: '#DC3545',
      'Needs Action': '#7C3AED'
    };


    const chartValues = statuses.map(status => {
      const values = monthList.map(monthInfo =>
        claims.filter(claim =>
          claim.status === status &&
          claim.submittedDate.startsWith(monthInfo.key)
        ).length
      );

      return { status, values };
    });

    const labels = monthList.map(month => month.label);

    // Line Chart Data
    this.lineChartData = {
      labels,
      datasets: chartValues.map(item => ({
        label: item.status,
        data: item.values,
        borderColor: statusColors[item.status],
        backgroundColor: statusColors[item.status],
        borderWidth: 3,
        fill: false,
        tension: 0.25,
        pointRadius: 4,
        pointHoverRadius: 6,
        pointBackgroundColor: statusColors[item.status],
        pointBorderColor: statusColors[item.status]
      }))
    };

    // Bar Chart Data
    this.barChartData = {
      labels,
      datasets: chartValues.map(item => ({
        label: item.status,
        data: item.values,
        backgroundColor: statusColors[item.status],
        borderColor: statusColors[item.status],
        borderWidth: 1,
        borderRadius: 4
      }))
    };
  }

  changeTrendChart(type: 'line' | 'bar'): void {
    this.lineChartType = type;
  }
  lineChartOptions: ChartConfiguration<'line'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,

    layout: {
      padding: {
        top: 10,
        bottom: 5
      }
    },

    plugins: {
      legend: {
        display: true,
        position: 'bottom',
        align: 'start',
        labels: {
          boxWidth: 8,
          boxHeight: 8,
          padding: 12,
          usePointStyle: true,
          color: '#666666',
          borderRadius: 4,
          pointStyle: 'list',

          font: {
            size: 14.5
          }
        }
      },

      tooltip: {
        enabled: true
      }
    },

    scales: {
      x: {
        grid: {
          display: true,
          color: '#E5E7EB'
        },
        ticks: {
          color: '#666666'
        }
      },

      y: {
        beginAtZero: true,
        suggestedMax: 50,
        ticks: {
          stepSize: 10,
          color: '#666666'
        },
        grid: {
          color: '#E5E7EB'
        }
      }
    }
  };

  barChartOptions: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,

    plugins: {
      legend: {
        display: true,
        position: 'bottom',
        align: 'start',
        labels: {
          boxWidth: 8,
          boxHeight: 8,
          padding: 12,
          usePointStyle: true,
          color: '#666666',
          font: {
            size: 14.5
          }
        }
      },
      tooltip: {
        enabled: true
      }
    },

    scales: {
      x: {
        grid: {
          display: true,
          color: '#E5E7EB'
        },
        ticks: {
          color: '#666666'
        }
      },
      y: {
        beginAtZero: true,
        suggestedMax: 50,
        ticks: {
          stepSize: 10,
          color: '#666666'
        },
        grid: {
          color: '#E5E7EB'
        }
      }
    }
  };


  doughnutChartType: 'doughnut' = 'doughnut';

  doughnutChartData: ChartConfiguration<'doughnut'>['data'] = {
    labels: ['Approved', 'Pending', 'Denied', 'Needs Action'],
    datasets: [
      {
        data: [0, 0, 0, 0],
        backgroundColor: [
          '#1F9D55',
          '#E8A317',
          '#DC3545',
          '#7C3AED'
        ],
        borderWidth: 0,
        hoverOffset: 6
      }
    ]
  };

  doughnutChartOptions: ChartConfiguration<'doughnut'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '68%',

    animation: {
      duration: 0
    },


    transitions: {
      active: {
        animation: {
          duration: 0
        }
      }
    },

    plugins: {
      legend: {
        display: false
      },
      tooltip: {
        enabled: true
      }
    }
  };


  onTrendRangeChange(value: string): void {
    this.trendMonths.set(Number(value));
    this.updateTrendChart(this.analyticsClaims());
  }
  // Summary Cards
  summary = signal<ClaimsSummary>({
    total: 0,
    pending: 0,
    approved: 0,
    denied: 0,
    needsAction: 0
  });

  analyticsClaims = signal<Claim[]>([]);

  // Top 5 Payers based on filtered claims
  topPayers = computed(() => {
    const claims = this.analyticsClaims();

    const payerCounts = new Map<string, number>();

    claims.forEach(claim => {
      payerCounts.set(
        claim.payer,
        (payerCounts.get(claim.payer) ?? 0) + 1
      );
    });

    const payerList = Array.from(payerCounts.entries())
      .map(([payer, count]) => ({
        payer,
        count
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const maxCount = payerList[0]?.count ?? 0;

    return payerList.map(payer => ({
      ...payer,
      percentage: maxCount
        ? (payer.count / maxCount) * 100
        : 0
    }));
  });
  onFilteredClaimsChange(filteredClaims: Claim[]): void {
    this.analyticsClaims.set(filteredClaims);

    // Update summary cards
    const summary: ClaimsSummary = {
      total: filteredClaims.length,
      pending: filteredClaims.filter(c => c.status === 'Pending').length,
      approved: filteredClaims.filter(c => c.status === 'Approved').length,
      denied: filteredClaims.filter(c => c.status === 'Denied').length,
      needsAction: filteredClaims.filter(c => c.status === 'Needs Action').length
    };

    this.summary.set(summary);

    // Update Doughnut Chart
    this.doughnutChartData = {
      labels: ['Approved', 'Pending', 'Denied', 'Needs Action'],
      datasets: [{
        data: [
          summary.approved,
          summary.pending,
          summary.denied,
          summary.needsAction
        ],
        backgroundColor: [
          '#1F9D55',
          '#E8A317',
          '#DC3545',
          '#7C3AED'
        ],
        borderWidth: 0,
        hoverOffset: 6
      }]
    };

    // Update Line Chart
    this.updateTrendChart(filteredClaims);
  }

  getClaimPercentage(count: number): number {
    const total = this.summary().total;

    if (!total) {
      return 0;
    }

    return Math.round((count / total) * 100);
  }
}
