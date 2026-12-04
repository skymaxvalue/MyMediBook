import { Injectable } from "@angular/core";
import { select, Store } from "@ngrx/store";
import * as A from "./patient.action";
import * as S from "./patient.selectors";

@Injectable({ providedIn: "root" })
export class PatientFacade {
  selectPatientListByReceptionList$ = this.store.pipe(select(S.selectPatientListForReceptionist));

  constructor(private store: Store) {}
}
