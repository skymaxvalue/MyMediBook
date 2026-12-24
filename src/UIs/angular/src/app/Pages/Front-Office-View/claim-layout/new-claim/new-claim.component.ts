import { CommonModule } from "@angular/common";
import { Component, computed, effect, inject, OnInit, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { Router } from "@angular/router";
import { ClaimableVisit } from "src/app/core/Models/claims/claims.interface";
import { ClaimsFacade } from "../store/claims.facade";

interface ClaimPatient {
  profileId: number;
  patientName: string;
  patientRefNo: string | null;
  visits: ClaimableVisit[];
}

/** Rejects text that is only spaces. */
const NOT_BLANK = Validators.pattern(/\S/);

@Component({
  imports: [CommonModule, ReactiveFormsModule],
  selector: "app-new-claim",
  styleUrl: "./new-claim.component.css",
  templateUrl: "./new-claim.component.html",
})
export class NewClaimComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private claimsFacade = inject(ClaimsFacade);

  visitsError = this.claimsFacade.visitsError;
  visitsLoading = computed(() => !this.claimsFacade.visits() && !this.visitsError());
  isSubmitting = this.claimsFacade.isCreating;

  /** Everyone with a visit to claim, with their visits. */
  private patients = computed<ClaimPatient[]>(() => {
    const byProfile = new Map<number, ClaimPatient>();

    for (const visit of this.claimsFacade.visits() ?? []) {
      const patient = byProfile.get(visit.profileId) ?? {
        profileId: visit.profileId,
        patientName: visit.patientName,
        patientRefNo: visit.patientRefNo,
        visits: [],
      };
      patient.visits.push(visit);
      byProfile.set(visit.profileId, patient);
    }

    return [...byProfile.values()].sort((a, b) => a.patientName.localeCompare(b.patientName));
  });

  private searchText = signal("");
  showPatientSuggestions = signal(false);
  filteredPatients = computed(() => {
    const search = this.searchText().trim().toLowerCase();

    return this.patients().filter(
      (patient) =>
        patient.patientName.toLowerCase().includes(search) ||
        (patient.patientRefNo ?? "").toLowerCase().includes(search)
    );
  });

  selectedPatient = signal<ClaimPatient | null>(null);
  selectedVisit = signal<ClaimableVisit | null>(null);

  /** Insurers already used on the hospital's claims, offered as suggestions. */
  payers = computed(() =>
    [...new Set((this.claimsFacade.claims() ?? []).map((claim) => claim.payer))].sort()
  );

  submitted = signal(false);
  formError = computed(() => {
    if (this.claimsFacade.createError()) return this.claimsFacade.createError();
    return this.incomplete() ? "Please complete the required fields." : "";
  });
  private incomplete = signal(false);

  claimForm = this.fb.nonNullable.group({
    patientName: ["", Validators.required],
    // These two always come from the chosen visit.
    patientId: ["", Validators.required],
    serviceDate: ["", Validators.required],
    amount: [
      null as number | null,
      [Validators.required, Validators.min(0.01), Validators.max(99999999.99)],
    ],
    payer: ["", [Validators.required, NOT_BLANK, Validators.maxLength(200)]],
    policyId: ["", [Validators.required, NOT_BLANK, Validators.maxLength(100)]],
    notes: ["", Validators.maxLength(500)],
  });

  constructor() {
    // After a failed submit, the message goes once every field is filled in.
    this.claimForm.statusChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      this.incomplete.set(this.submitted() && this.claimForm.invalid);
    });

    effect(() => {
      const claimId = this.claimsFacade.createdClaimId();
      if (claimId) {
        this.router.navigate(["/front-office/claims-dashboard/claim-details"], {
          queryParams: { id: claimId },
        });
      }
    });
  }

  ngOnInit(): void {
    this.claimsFacade.resetNewClaim();
    this.loadVisits();

    if (!this.claimsFacade.claims()) {
      this.claimsFacade.loadClaims();
    }
  }

  loadVisits(): void {
    this.claimsFacade.loadClaimableVisits();
  }

  onPatientSearch(text: string): void {
    this.searchText.set(text);
    this.showPatientSuggestions.set(!!text.trim());

    if (this.selectedPatient()) {
      this.selectedPatient.set(null);
      this.clearVisit();
      this.claimForm.patchValue({ patientId: "" });
    }
  }

  selectPatient(patient: ClaimPatient): void {
    this.selectedPatient.set(patient);
    this.showPatientSuggestions.set(false);
    this.clearVisit();
    this.claimForm.patchValue({
      patientName: patient.patientName,
      patientId: patient.patientRefNo ?? "",
    });

    if (patient.visits.length === 1) {
      this.selectVisit(patient.visits[0]);
    }
  }

  selectVisit(visit: ClaimableVisit): void {
    this.selectedVisit.set(visit);
    this.claimForm.patchValue({
      serviceDate: visit.visitDate,
      payer: visit.insuranceProvider ?? "",
      policyId: visit.policyNumber ?? "",
    });
  }

  private clearVisit(): void {
    this.selectedVisit.set(null);
    this.claimForm.patchValue({ serviceDate: "", payer: "", policyId: "" });
  }

  isInvalid(field: string): boolean {
    const control = this.claimForm.get(field);
    return !!control && control.invalid && (control.touched || this.submitted());
  }

  getError(field: string): string {
    const control = this.claimForm.get(field);

    if (field === "patientId") return "Choose a patient from the list.";
    if (field === "serviceDate") return "Choose a visit.";
    if (control?.hasError("min")) return "Enter an amount greater than 0.";
    if (control?.hasError("max")) return "The amount is too large.";
    if (control?.hasError("maxlength")) {
      return `Maximum ${control.getError("maxlength").requiredLength} characters allowed.`;
    }
    return "This field is required.";
  }

  onSubmit(): void {
    const visit = this.selectedVisit();

    this.submitted.set(true);
    this.incomplete.set(this.claimForm.invalid || !visit);
    if (this.claimForm.invalid || !visit || this.isSubmitting()) return;

    const form = this.claimForm.getRawValue();

    this.claimsFacade.createClaim({
      appointmentId: visit.appointmentId,
      patientId: visit.patientId,
      profileId: visit.profileId,
      insuranceProvider: form.payer.trim(),
      policyNumber: form.policyId.trim(),
      chargeAmount: Number(form.amount),
      notes: form.notes.trim() || null,
    });
  }

  onCancel(): void {
    this.router.navigate(["/front-office/claims-dashboard"]);
  }
}
