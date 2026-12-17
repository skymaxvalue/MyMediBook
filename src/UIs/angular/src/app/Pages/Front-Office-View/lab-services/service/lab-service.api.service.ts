import { inject, Injectable } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { Observable, map } from "rxjs";

import { environment } from "src/environments/environment";
import { LabServiceEndPoints } from "src/app/utils/API/ApiEndPoints";
import {
  CreateLabOrderRequest,
  CreateLabOrderResponse,
  LabTest,
  LabTestResponse,
  SpecimenType,
  SpecimenTypeResponse,
} from "../model/lab-service.model";

/** API row -> the page's LabTest (components in display order, null text fields become ""). */
const toLabTest = (r: LabTestResponse): LabTest => ({
  id: r.testId,
  code: r.testCode ?? "",
  name: r.testName ?? "",
  components: [...(r.components ?? [])]
    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
    .map((c) => c.componentName ?? "")
    .filter(Boolean),
  selected: false,
});

@Injectable({ providedIn: "root" })
export class LabServiceApiService {
  private http = inject(HttpClient);
  private apiUrl = environment.OpenIdConnect.apiUrl;

  /** Lab tests the hospital offers, with their components. */
  getLabTests(): Observable<LabTest[]> {
    return this.http
      .get<{ data: LabTestResponse[] }>(
        `${this.apiUrl}${LabServiceEndPoints.GET_LAB_TEST_COMPONENTS}`
      )
      .pipe(
        map((res) =>
          (res?.data ?? [])
            .filter((t) => t?.testId > 0 && !!t.testName)
            .map(toLabTest)
        )
      );
  }

  /** Specimen types (SPECIMEN_TYPE); the id is saved on the lab order. */
  getSpecimenTypes(): Observable<SpecimenType[]> {
    return this.http
      .get<{ data: SpecimenTypeResponse[] }>(
        `${this.apiUrl}${LabServiceEndPoints.GET_SPECIMEN_TYPES}`
      )
      .pipe(
        map((res) =>
          (res?.data ?? [])
            .filter((t) => t?.specimenTypeId > 0 && !!t.specimenName)
            .map((t) => ({ value: t.specimenTypeId, label: t.specimenName ?? "" }))
        )
      );
  }

  /** Saves the lab order (LAB_ORDER + LAB_ORDER_TEST) and returns its new id. */
  createLabOrder(payload: CreateLabOrderRequest): Observable<number> {
    return this.http
      .post<{ data: CreateLabOrderResponse }>(
        `${this.apiUrl}${LabServiceEndPoints.CREATE_LAB_ORDER}`,
        payload
      )
      .pipe(map((res) => res?.data?.responseId ?? 0));
  }
}
