import { Component, Input, OnChanges, SimpleChanges } from "@angular/core";
import { Router } from "@angular/router";
import { ApexOptions } from "ng-apexcharts";
import { IDashboardInsights, INamedCount } from "src/app/core/dashboard/dashboard.types";
import { formatINRCompact } from "../../shared/ui/status";

@Component({
  selector: "insights-charts",
  templateUrl: "./insights-charts.component.html",
  styleUrls: ["./insights-charts.component.scss"],
})
export class InsightsChartsComponent implements OnChanges {
  @Input() insights: IDashboardInsights | null = null;
  @Input() dark = false;

  readonly openTicketQuery = "Open,Assigned,In Progress,Hold,Vendor Dependency";

  statusChart: ApexOptions = {};
  typeChart: ApexOptions = {};
  ageChart: ApexOptions = {};
  moneyOfficeChart: ApexOptions = {};
  moneyTypeChart: ApexOptions = {};
  coverageChart: ApexOptions = {};
  ticketStatusChart: ApexOptions = {};
  agingChart: ApexOptions = {};
  categoryChart: ApexOptions = {};
  officeBacklogChart: ApexOptions = {};
  uamChart: ApexOptions = {};
  auditChart: ApexOptions = {};

  constructor(private _router: Router) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes.insights || changes.dark) this.buildCharts();
  }

  money(value?: number): string {
    return formatINRCompact(value || 0);
  }

  hasCounts(rows?: INamedCount[]): boolean {
    return !!rows?.some((row) => row.count > 0);
  }

  qualityItems(): { label: string; value: number; link?: string; query?: Record<string, string> }[] {
    const q = this.insights?.dataQuality;
    if (!q) return [];
    return [
      { label: "Assets without cost", value: q.missingCost || 0, link: "/asset" },
      { label: "Assets without purchase date", value: q.missingPurchaseDate || 0, link: "/asset" },
      { label: "Assets without warranty", value: q.missingWarranty || 0, link: "/asset" },
      { label: "Assets without serial", value: q.missingSerial || 0, link: "/asset" },
      { label: "Open tickets unassigned", value: q.ticketsUnassignedOpen || 0, link: "/ticket", query: { callStatus: this.openTicketQuery } },
      { label: "Tickets without category", value: q.ticketsMissingCategory || 0, link: "/ticket" },
      { label: "People without office", value: q.usersMissingOffice || 0, link: "/user" },
      { label: "People without department", value: q.usersMissingDepartment || 0, link: "/user" },
    ];
  }

  overdueKind(kind: string): string {
    if (kind === "temporary") return "Temporary access expired";
    if (kind === "ad-deletion") return "AD deletion overdue";
    return "AD deactivation overdue";
  }

  private buildCharts(): void {
    const insights = this.insights;
    if (!insights) return;
    const colors = this.palette();
    const status = insights.fleet?.status || {};
    this.statusChart = this.donut(
      ["In pool", "Assigned", "In repair", "Retired"],
      [status.IN_POOL || 0, status.ASSIGNED || 0, status.DOWN || 0, status.SCRAP || 0],
      [colors.pool, colors.assigned, colors.repair, colors.retired],
      (index) => {
        const keys = ["IN_POOL", "ASSIGNED", "DOWN", "SCRAP"];
        this._router.navigate(["/asset"], { queryParams: { allocationStatus: keys[index] } });
      }
    );

    const types = insights.fleet?.typeMix || [];
    this.typeChart = this.donut(
      types.map((row) => row.label),
      types.map((row) => row.count),
      this.cycle(colors.series, types.length),
      (index) => {
        const key = types[index]?.key;
        if (key) this._router.navigate(["/asset"], { queryParams: { type: key } });
      }
    );

    const ages = insights.fleet?.ageBuckets || [];
    this.ageChart = this.bar(
      ages.map((row) => row.label),
      ages.map((row) => row.count),
      colors.brand,
      "Assets"
    );

    const offices = insights.money?.byOffice || [];
    this.moneyOfficeChart = this.bar(
      offices.map((row) => row.label),
      offices.map((row) => row.bookValue),
      colors.brand,
      "Book value",
      true,
      (index) => {
        const id = offices[index]?.key;
        if (id) this._router.navigate(["/branch", id]);
      },
      true
    );

    const moneyTypes = insights.money?.byType || [];
    this.moneyTypeChart = this.bar(
      moneyTypes.map((row) => row.label),
      moneyTypes.map((row) => row.bookValue),
      colors.teal,
      "Book value",
      true,
      (index) => {
        const key = moneyTypes[index]?.key;
        if (key) this._router.navigate(["/asset"], { queryParams: { type: key } });
      },
      true
    );

    const warranty = insights.coverage?.warranty;
    const amc = insights.coverage?.amc;
    this.coverageChart = this.groupedBar(
      ["Expired", "30 days", "60 days", "90 days"],
      [
        { name: "Warranty", data: [warranty?.expired || 0, warranty?.d30 || 0, warranty?.d60 || 0, warranty?.d90 || 0] },
        { name: "AMC", data: [amc?.expired || 0, amc?.d30 || 0, amc?.d60 || 0, amc?.d90 || 0] },
      ],
      [colors.repair, colors.brand],
      (seriesIndex, dataIndex) => {
        const warrantyType = seriesIndex === 0 ? "WARRANTY" : "AMC";
        if (dataIndex === 0) {
          this._router.navigate(["/asset"], { queryParams: { expired: true, warrantyType } });
          return;
        }
        const days = dataIndex === 1 ? 30 : dataIndex === 2 ? 60 : 90;
        this._router.navigate(["/asset"], { queryParams: { expiring: true, expiringIn: days, warrantyType } });
      }
    );

    const ticketStatuses = ["Open", "Assigned", "In Progress", "Hold", "Vendor Dependency", "Closed"];
    this.ticketStatusChart = this.bar(
      ticketStatuses,
      ticketStatuses.map((status) => insights.desk?.byStatus?.[status] || 0),
      colors.brand,
      "Tickets",
      false,
      (index) => this._router.navigate(["/ticket"], { queryParams: { callStatus: ticketStatuses[index] } })
    );

    const aging = insights.desk?.aging || [];
    this.agingChart = this.bar(
      aging.map((row) => row.label),
      aging.map((row) => row.count),
      colors.orange,
      "Open tickets",
      false,
      () => this._router.navigate(["/ticket"], { queryParams: { callStatus: this.openTicketQuery } })
    );

    const categories = insights.desk?.categoryMix || [];
    this.categoryChart = this.bar(
      categories.map((row) => row.label),
      categories.map((row) => row.count),
      colors.teal,
      "Open tickets",
      false,
      (index) => {
        const key = categories[index]?.key;
        if (key && key !== "Uncategorised") {
          this._router.navigate(["/ticket"], { queryParams: { category: key, callStatus: this.openTicketQuery } });
        } else {
          this._router.navigate(["/ticket"], { queryParams: { callStatus: this.openTicketQuery } });
        }
      }
    );

    const ranking = insights.desk?.officeRanking || [];
    this.officeBacklogChart = this.bar(
      ranking.map((row) => row.name),
      ranking.map((row) => row.open),
      colors.orange,
      "Open tickets",
      false,
      (index) => {
        const id = ranking[index]?.id;
        if (id) this._router.navigate(["/ticket"], { queryParams: { branch: id, callStatus: this.openTicketQuery } });
      }
    );

    const funnel = insights.access?.funnel || [];
    this.uamChart = this.bar(
      funnel.map((row) => row.label),
      funnel.map((row) => row.count),
      colors.brand,
      "Requests",
      true,
      (index) => {
        const key = funnel[index]?.key;
        if (key) this._router.navigate(["/uam"], { queryParams: { status: key } });
      }
    );

    const auditOffices = insights.audit?.offices || [];
    this.auditChart = this.bar(
      auditOffices.map((row) => row.name),
      auditOffices.map((row) => (row.daysSinceLastAudit == null ? 0 : row.daysSinceLastAudit)),
      colors.repair,
      "Days since audit",
      false,
      (index) => {
        const id = auditOffices[index]?.id;
        if (id) this._router.navigate(["/audit"], { queryParams: { branchId: id } });
      }
    );
  }

  private palette() {
    const read = (name: string, fallback: string) =>
      getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
    return {
      brand: read("--chart-1", "#4F5BD5"),
      teal: read("--chart-2", "#0E9384"),
      repair: read("--chart-3", "#D69E2E"),
      orange: read("--chart-4", "#C2410C"),
      retired: read("--chart-5", "#9AA1AE"),
      pool: read("--status-pool", "#0E9384"),
      assigned: read("--status-assigned", "#4F5BD5"),
      grid: read("--chart-grid", "#EEF1F6"),
      text: read("--muted-foreground", "#5B6478"),
      card: read("--card", "#FFFFFF"),
      series: [
        read("--chart-1", "#4F5BD5"),
        read("--chart-2", "#0E9384"),
        read("--chart-3", "#D69E2E"),
        read("--chart-4", "#C2410C"),
        read("--chart-5", "#9AA1AE"),
      ],
    };
  }

  private cycle(colors: string[], count: number): string[] {
    return Array.from({ length: count }, (_, index) => colors[index % colors.length]);
  }

  private baseChart(type: "donut" | "bar", height: number, onSelect?: (seriesIndex: number, dataIndex: number) => void): ApexOptions {
    const colors = this.palette();
    return {
      chart: {
        type,
        height,
        fontFamily: "inherit",
        foreColor: colors.text,
        toolbar: { show: false },
        animations: { enabled: true, easing: "easeinout", speed: 650 },
        events: {
          dataPointSelection: (_event, _ctx, config) => {
            if (onSelect) onSelect(config.seriesIndex, config.dataPointIndex);
          },
        },
      },
      grid: { borderColor: colors.grid, strokeDashArray: 4 },
      tooltip: { theme: this.dark ? "dark" : "light" },
      dataLabels: { enabled: false },
      legend: { position: "bottom", labels: { colors: colors.text } },
    };
  }

  private donut(labels: string[], series: number[], colors: string[], onSelect?: (index: number) => void): ApexOptions {
    return {
      ...this.baseChart("donut", 280, onSelect ? (_s, index) => onSelect(index) : undefined),
      labels,
      series,
      colors,
      stroke: { width: 0 },
      plotOptions: {
        pie: {
          donut: {
            size: "68%",
            labels: {
              show: true,
              total: { show: true, label: "Total", color: this.palette().text },
            },
          },
        },
      },
    };
  }

  private bar(
    categories: string[],
    data: number[],
    color: string,
    name: string,
    horizontal = false,
    onSelect?: (index: number) => void,
    money = false
  ): ApexOptions {
    const palette = this.palette();
    return {
      ...this.baseChart("bar", Math.max(260, horizontal ? categories.length * 36 : 280), onSelect ? (_s, index) => onSelect(index) : undefined),
      series: [{ name, data }],
      colors: [color],
      plotOptions: {
        bar: {
          horizontal,
          borderRadius: 6,
          columnWidth: "48%",
          barHeight: "62%",
        },
      },
      xaxis: {
        categories,
        labels: {
          style: { colors: palette.text },
          formatter: money && horizontal ? (value) => formatINRCompact(Number(value) || 0) : undefined,
        },
      },
      yaxis: {
        labels: {
          style: { colors: palette.text },
          formatter: money && !horizontal ? (value) => formatINRCompact(Number(value) || 0) : undefined,
        },
      },
    };
  }

  private groupedBar(
    categories: string[],
    series: { name: string; data: number[] }[],
    colors: string[],
    onSelect?: (seriesIndex: number, dataIndex: number) => void
  ): ApexOptions {
    const palette = this.palette();
    return {
      ...this.baseChart("bar", 280, onSelect),
      series,
      colors,
      plotOptions: { bar: { borderRadius: 6, columnWidth: "52%" } },
      xaxis: { categories, labels: { style: { colors: palette.text } } },
      yaxis: { labels: { style: { colors: palette.text } } },
    };
  }
}
