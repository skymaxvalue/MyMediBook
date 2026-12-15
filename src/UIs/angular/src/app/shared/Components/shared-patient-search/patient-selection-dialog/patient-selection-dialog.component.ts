import { CommonModule } from "@angular/common";
import { Component, inject } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { DIALOG_DATA, DialogRef } from "@angular/cdk/dialog";
import { Observable, take } from "rxjs";
import { PatientSearchItem } from "../../../../core/Models/common/search-patient.model";
import { LoadStatus } from "../../../../utils/enum/load-status.enum";
import { CommonFacade } from "../../../../Store/Common/common.facade";

export interface PatientSelectionDialogData {
  /** "profiles": Patient/SearchPatientProfiles results; "patients": appointment search results. */
  source: "profiles" | "patients";
  /** The profile currently on the page; shown as selected when the dialog opens. */
  selectedProfileId?: number | null;
}

@Component({
  selector: "app-patient-selection-dialog",
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: "./patient-selection-dialog.component.html",
  styleUrl: "./patient-selection-dialog.component.css",
})
export class PatientSelectionDialogComponent {
  private readonly commonFacade = inject(CommonFacade);
  private readonly dialogRef = inject(DialogRef<PatientSearchItem | null>);
  private readonly data = inject<PatientSelectionDialogData | null>(DIALOG_DATA, { optional: true });

  readonly source = this.data?.source ?? "patients";

  patients$: Observable<PatientSearchItem[]> =
    this.source === "profiles"
      ? this.commonFacade.searchedpatientsProfiles$
      : this.commonFacade.searchedPatient$;
  loading$ = this.commonFacade.patientSearchLoadingStatus$;
  readonly LoadStatus = LoadStatus;

  searchName = "";
  searchDob = "";
  selectedPatient: PatientSearchItem | null = null;

  constructor() {
    const currentId = this.data?.selectedProfileId;
    if (currentId == null) return;

    this.patients$.pipe(take(1)).subscribe((list) => {
      this.selectedPatient = (list ?? []).find((p) => p.profileId === currentId) ?? null;
    });
  }

  isCurrent(p: PatientSearchItem): boolean {
    return p.profileId === this.data?.selectedProfileId;
  }

  filterPatients(list: PatientSearchItem[] | null | undefined): PatientSearchItem[] {
    const tokens = this.searchName.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const dob = this.searchDob; // yyyy-MM-dd from <input type="date">

    return (list ?? []).filter((p) => {
      const name = this.displayName(p).toLowerCase();
      const nameOk = tokens.every((t) => name.includes(t));
      const dobOk = !dob || this.toIsoDate(p.dateOfBirth) === dob;
      return nameOk && dobOk;
    });
  }

  displayName(p: PatientSearchItem): string {
    return p.fullName || `${p.firstName ?? ""} ${p.lastName ?? ""}`.trim();
  }

  /** dd/MM/yyyy for display, whatever format the API sent. */
  displayDob(value: string | null | undefined): string {
    const iso = this.toIsoDate(value);
    if (!iso) return "unavailable";
    const [y, m, d] = iso.split("-");
    return `${d}/${m}/${y}`;
  }

  /** Accepts "yyyy-MM-dd[...]" or the profile API's "MM/dd/yyyy HH:mm:ss". */
  private toIsoDate(value: string | null | undefined): string {
    if (!value) return "";
    const s = String(value).trim();

    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);

    const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (m) {
      const [, mm, dd, yyyy] = m;
      return `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
    }

    return "";
  }

  onFilterChange(): void {
    this.selectedPatient = null; // avoid confirming a patient that is no longer visible
  }

  selectPatient(patient: PatientSearchItem): void {
    this.selectedPatient = patient;
  }

  confirmSelection(): void {
    if (this.selectedPatient) this.dialogRef.close(this.selectedPatient);
  }

  closeDialog(): void {
    this.dialogRef.close(null);
  }
}
