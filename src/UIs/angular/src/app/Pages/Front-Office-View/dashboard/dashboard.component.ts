import {
  Component,
  HostListener,
  OnDestroy,
  OnInit,
  ChangeDetectorRef,
  ChangeDetectionStrategy,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { HttpClient } from "@angular/common/http";
import { Router } from "@angular/router";
import { AsyncPipe } from "@angular/common";
import { DashboardFacade } from "./store/dashboard.facade";
import { DashboardSummary } from "./model/dashboard.model";

interface DashboardStat {
  title: string;
  icon: string;
  color: string;
}

interface DashboardAction {
  title: string;
  description: string;
  icon: string;
  color: string;
  route: string;
}

/** Tiles and menu cards, from assets/data-json/data.json. Numbers and patients come from the API. */
interface DashboardData {
  stats: DashboardStat[];
  quickActions: DashboardAction[];
  services: DashboardAction[];
  billingClaims: DashboardAction[];
}

@Component({
  selector: "app-dashboard",
  imports: [AsyncPipe, FormsModule],
  templateUrl: "./dashboard.component.html",
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: "./dashboard.component.css",
})
export class DashboardComponent implements OnInit, OnDestroy {
  searchValue = "";

  username = "Front Office";

  currentDate = "";

  currentTime = "";

  isProfileOpen = false;

  activePage = "dashboard";

  private timer: any;
  user: any = {};

  // ==============================
  // DASHBOARD DATA
  // ==============================

  dashboardData: DashboardData = {
    stats: [],
    quickActions: [],
    services: [],
    billingClaims: [],
  };

  private readonly avatarColors = ["blue", "green", "purple", "cyan"];
  private readonly queueColors = ["blue", "green", "purple", "orange"];

  constructor(
    private router: Router,
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    public dashboardFacade: DashboardFacade
  ) {}

  ngOnInit(): void {
    this.loadUser();

    this.updateDate();
    this.updateTime();
    this.startClock();

    this.loadDashboardData();
  }

  /** The number on a tile; a dash until the counts have loaded. */
  getStatCount(title: string, summary: DashboardSummary | null): number | string {
    if (!summary) return "—";

    switch (title) {
      case "Today's Appointments":
        return summary.totalAppointmentsCount;
      case "Walk-ins Waiting":
        return summary.totalWalkinsWaitingCount;
      case "Checked In":
        return summary.totalCheckInCount;
      case "Pending Payments":
        return summary.totalPendingPaymentsCount;
      case "Lab Results":
        return summary.totalLabResultsCount;
      default:
        return "—";
    }
  }

  fullName(p: { firstName: string | null; lastName: string | null }): string {
    return [p.firstName, p.lastName].filter(Boolean).join(" ") || "Unknown patient";
  }

  initials(p: { firstName: string | null; lastName: string | null }): string {
    return ((p.firstName?.[0] ?? "") + (p.lastName?.[0] ?? "")).toUpperCase() || "?";
  }

  avatarColor(index: number): string {
    return this.avatarColors[index % this.avatarColors.length];
  }

  queueColor(index: number): string {
    return this.queueColors[index % this.queueColors.length];
  }

  statusClass(status: string | null): string {
    switch (status) {
      case "Completed":
        return "checked-in";
      case "In Consultation":
      case "Scheduled":
        return "consultation";
      case "Next In Queue":
        return "lab-pending";
      default:
        return "waiting";
    }
  }

  timeAgo(minutes: number | null): string {
    if (minutes === null || minutes === undefined) return "—";
    if (minutes < 1) return "Just now";

    const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"} ago`;
    if (minutes < 60) return plural(minutes, "min");
    if (minutes < 1440) return plural(Math.floor(minutes / 60), "hour");
    return plural(Math.floor(minutes / 1440), "day");
  }

  loadDashboardData(): void {
    // The local calendar day; toISOString() would give yesterday's date in India until 5:30 AM.
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

    this.dashboardFacade.loadDashboard({ fromDate: today, toDate: today });

    this.http.get<DashboardData>("/assets/data-json/data.json").subscribe({
      next: (data) => {
        this.dashboardData = data;
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error("Dashboard JSON loading failed:", error);
      },
    });
  }

  // ==============================
  // DATE
  // ==============================

  updateDate(): void {
    const options: Intl.DateTimeFormatOptions = {
      weekday: "long",

      day: "numeric",

      month: "long",

      year: "numeric",
    };

    this.currentDate = new Date().toLocaleDateString("en-IN", options);
  }

  // ==============================
  // TIME
  // ==============================

  updateTime(): void {
    const options: Intl.DateTimeFormatOptions = {
      hour: "2-digit",

      minute: "2-digit",

      hour12: true,
    };

    this.currentTime = new Date().toLocaleTimeString("en-IN", options);
  }

  // ==============================
  // CLOCK
  // ==============================

  startClock(): void {
    this.timer = setInterval(() => {
      this.updateTime();
    }, 1000);
  }

  // ==============================
  // USER
  // ==============================

  loadUser(): void {
    const userData = localStorage.getItem("user");

    if (!userData) {
      console.warn("user not found in localStorage");
      this.user = {};
      return;
    }

    try {
      this.user = JSON.parse(userData);

      console.log("Logged In User:", this.user);
      console.log("Associate ID:", this.user?.refId);

      if (this.user?.username) {
        this.username = this.user.username;
      } else if (this.user?.name) {
        this.username = this.user.name;
      }
    } catch (error) {
      console.error("Invalid user data:", error);

      this.user = {};
      this.username = "Front Office";
    }
  }

  // ==============================
  // SEARCH
  // ==============================

  openSearchPage(): void {
    const value = this.searchValue.trim();

    this.router.navigate(["/front-office/search-patient"], {
      queryParams: value ? { q: value } : {},
    });
  }

  // ==============================
  // NAVIGATION
  // ==============================

  navigate(page: string): void {
    this.activePage = page;
    console.log("Navigating to:", page);

    this.router.navigate([`/front-office/${page}`]);
  }

  // ==============================
  // VIEW ALL
  // ==============================

  viewAllPatients(): void {
    this.router.navigate(["/front-office/patient-check-in"]);
  }

  viewAllQueue(): void {
    this.router.navigate(["/front-office/next-in-queue"]);
  }

  // ==============================
  // PROFILE
  // ==============================

  toggleProfile(event: Event): void {
    event.stopPropagation();

    this.isProfileOpen = !this.isProfileOpen;
  }

  @HostListener("document:click")
  closeProfile(): void {
    this.isProfileOpen = false;
  }

  openProfile(): void {
    this.isProfileOpen = false;

    this.router.navigate(["/front-office/profile"]);
  }

  // ==============================
  // LOGOUT
  // ==============================

  logout(): void {
    if (!confirm("Are you sure you want to logout?")) {
      return;
    }

    localStorage.removeItem("user");

    localStorage.removeItem("tokenKey");

    localStorage.removeItem("refreshToken");

    this.router.navigate(["/patient/login"]);
  }

  // ==============================
  // DESTROY
  // ==============================

  ngOnDestroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
    }
  }
}
