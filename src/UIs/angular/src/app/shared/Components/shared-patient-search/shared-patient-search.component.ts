import { Component, ElementRef, EventEmitter, Input, Output, ViewChild } from "@angular/core";
import { DatePipe, NgTemplateOutlet } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { Dialog } from "@angular/cdk/dialog";
import {
  ISearchPatientRequestModel,
  ISearchPatientResponseModel,
  PatientProfileResult,
  PatientSearchItem,
} from "../../../core/Models/common/search-patient.model";
import { LoadStatus } from "../../../utils/enum/load-status.enum";
import {
  PatientSelectionDialogComponent,
  PatientSelectionDialogData,
} from "./patient-selection-dialog/patient-selection-dialog.component";
import { CommonFacade } from "../../../Store/Common/common.facade";

@Component({
  standalone: true,
  imports: [FormsModule, DatePipe, NgTemplateOutlet],
  selector: "app-shared-patient-search",
  styleUrl: "./shared-patient-search.component.css",
  templateUrl: "./shared-patient-search.component.html",
})
export class SharedPatientSearchComponent {
  @Input() patients: ISearchPatientResponseModel[] = [];
  @Input() patientProfiles: PatientProfileResult[] = [];
  @Input() loading: LoadStatus = LoadStatus.NotLoaded;
  @Input() layout: "default" | "inline" = "default";
  @Input() title = "Select Patient Profile";

  @Output() searchRequested = new EventEmitter<ISearchPatientRequestModel>();
  @Output() clearRequested = new EventEmitter<void>();
  @Output() patientSelected = new EventEmitter<ISearchPatientResponseModel>();
  @Output() profileSelected = new EventEmitter<PatientProfileResult>();
  @Output() switchProfile = new EventEmitter<void>();

  @Input() resultLimit = 10;

  @ViewChild("lastNameInput") lastNameInput?: ElementRef<HTMLInputElement>;
  @ViewChild("mobileInput") mobileInput?: ElementRef<HTMLInputElement>;

  readonly LoadStatus = LoadStatus;

  lastName = "";
  dob = "";
  mobileNo = "";
  searchError = "";

  selectedPatient: ISearchPatientResponseModel | null = null;
  selectedProfile: PatientProfileResult | null = null;

  constructor(
    private dialog: Dialog,
    private commonFacade: CommonFacade
  ) {}

  get visiblePatients(): ISearchPatientResponseModel[] {
    return this.patients.slice(0, this.resultLimit);
  }

  // The profile search returns one empty row (profileId 0) when it can't search; don't list it
  get visibleProfiles(): PatientProfileResult[] {
    return this.patientProfiles.filter((profile) => profile?.profileId > 0);
  }

  // A mobile number takes priority when both are filled in (same rule as the static design)
  get searchPayload(): ISearchPatientRequestModel {
    const mobile = this.mobileNo.trim();

    if (mobile) {
      return { name: null, dob: null, mobileNo: mobile, fromDate: null, toDate: null };
    }

    return {
      name: this.lastName.trim() || null,
      dob: this.dob || null,
      mobileNo: "",
      fromDate: null,
      toDate: null,
    };
  }

  searchPatient(): void {
    if (this.loading === LoadStatus.Loading) return;

    const lastName = this.lastName.trim();
    const mobile = this.mobileNo.trim();

    this.searchError = "";

    if (!lastName && !mobile && !this.dob) {
      this.searchError = "Enter a last name and date of birth, or a mobile number, to search.";
      this.lastNameInput?.nativeElement.focus();
      return;
    }

    if (mobile) {
      if (mobile.replace(/\D/g, "").length !== 10) {
        this.searchError = "Enter a valid 10-digit mobile number.";
        this.mobileInput?.nativeElement.focus();
        return;
      }
    } else if (this.dob && this.dob > this.todayIso()) {
      this.searchError = "Date of birth cannot be in the future.";
      return;
    }

    // A new search starts over: drop the current pick so the new results are listed.
    this.clearSelection();

    this.searchRequested.emit(this.searchPayload);
  }

  clearSearch(): void {
    this.lastName = "";
    this.dob = "";
    this.mobileNo = "";
    this.searchError = "";
    this.clearSelection();
    this.clearRequested.emit();
  }

  /** Forgets the selected patient/profile and tells the page (switchProfile) so it clears its copy. */
  private clearSelection(): void {
    if (!this.hasSelection) return;

    this.selectedPatient = null;
    this.selectedProfile = null;
    this.switchProfile.emit();
  }

  private todayIso(): string {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  get hasSelection(): boolean {
    return !!this.selectedPatient || !!this.selectedProfile;
  }

  get selectedName(): string {
    if (this.selectedPatient) {
      const { firstName, lastName, fullName } = this.selectedPatient;
      return `${firstName ?? ""} ${lastName ?? ""}`.trim() || fullName || "";
    }
    return this.selectedProfile?.fullName ?? "";
  }

  get selectedPhone(): string {
    return this.selectedPatient?.phoneNumber ?? this.selectedProfile?.phoneNumber ?? "";
  }

  // ---------- Selection ----------

  selectPatient(patient: ISearchPatientResponseModel): void {
    this.selectedProfile = null;
    this.selectedPatient = patient;
    this.patientSelected.emit(patient);
  }

  selectProfile(profile: PatientProfileResult): void {
    this.selectedPatient = null;
    this.selectedProfile = profile;
    this.profileSelected.emit(profile);
  }

  /**
   * Opens the "Select Existing Patient" dialog over the results of the last search, keeping
   * the current selection on screen. Pages that bind [patientProfiles] get the profile list,
   * the others the appointment search list. Cancel changes nothing; a pick clears the old
   * selection (switchProfile) and is emitted like a normal selection.
   */
  onSwitchProfile(): void {
    const useProfiles = this.patientProfiles.length > 0 || this.patients.length === 0;
    const current = this.selectedProfile ?? this.selectedPatient;

    const data: PatientSelectionDialogData = {
      source: useProfiles ? "profiles" : "patients",
      selectedProfileId: current?.profileId ?? null,
    };

    this.dialog
      .open<PatientSearchItem | null>(PatientSelectionDialogComponent, {
        width: "600px",
        maxWidth: "95vw",
        height: "auto",
        maxHeight: "85vh",
        data,
      })
      .closed.subscribe((picked) => {
        if (!picked || picked.profileId === current?.profileId) return;

        this.selectedPatient = null;
        this.selectedProfile = null;
        this.switchProfile.emit();

        if (useProfiles) {
          this.selectProfile(picked as PatientProfileResult);
        } else {
          this.selectPatient(picked as ISearchPatientResponseModel);
        }
      });
  }
}
