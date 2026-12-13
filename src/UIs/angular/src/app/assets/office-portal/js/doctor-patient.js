const PATIENT_DEMO_FALLBACK = {
    name: "Sundaram S",
    age: 40,
    gender: "Male",
    dob: "01-10-1986",
    mobile: "5291710387",
    email: "sundaram01@gmail.com",
    weight: "68",
    height: "172",
    bloodPressure: "120/80",
    bloodSugar: "98",
    purpose: "General consultation"
};

const PATIENT_DEMO_REFERRALS = [
    { patient: "Sundaram S", receivingDoctor: "Dr. Morgan Maxwell", department: "Cardiology", status: "Pending" }
];

const PATIENT_DEMO_TESTS = [
    { name: "Complete Blood Count (CBC)", date: "03-11-2026", result: "Awaiting result", status: "Requested" },
    { name: "Fasting Blood Sugar", date: "03-11-2026", result: "98 mg/dL", status: "Completed" }
];

const PATIENT_DEMO_HISTORY = [
    {
        date: "20-02-2025 11:00 AM",
        doctor: "Dr. Kumaravel",
        purpose: "Routine follow-up",
        weight: "68 kg",
        height: "172 cm",
        bloodPressure: "120/80 mmHg",
        bloodSugar: "98 mg/dL",
        observation: "No new complaints reported. Vitals are stable and within the normal range.",
        treatment: "Continue the current management plan.",
        suggestion: "Maintain regular exercise and a balanced diet. Review in six months.",
        prescription: "Vitamin D3 60,000 IU once weekly for 8 weeks."
    },
    {
        date: "29-11-2024 09:30 AM",
        doctor: "Dr. Morgan Maxwell",
        purpose: "General consultation",
        weight: "69 kg",
        height: "172 cm",
        bloodPressure: "126/82 mmHg",
        bloodSugar: "104 mg/dL",
        observation: "Mild fatigue and occasional headaches for two weeks. No fever or chest pain.",
        treatment: "Rest, adequate hydration and a regular sleep schedule.",
        suggestion: "Monitor blood pressure at home and return if symptoms persist.",
        prescription: "Paracetamol 500 mg as needed, up to three times daily for 3 days."
    },
    {
        date: "12-09-2024 10:00 AM",
        doctor: "Dr. Kumaravel",
        purpose: "Initial consultation",
        weight: "70 kg",
        height: "172 cm",
        bloodPressure: "122/80 mmHg",
        bloodSugar: "96 mg/dL",
        observation: "First visit. General examination normal. Baseline vitals recorded.",
        treatment: "No active treatment required.",
        suggestion: "Routine blood tests and a follow-up visit in three months.",
        prescription: "None prescribed."
    }
];

const PATIENT_DEMO_DOCTORS = [
    ["Dr. Morgan Maxwell", "Cardiology"],
    ["Dr. Anitha Raman", "Cardiology"],
    ["Dr. Rohan Mehta", "Cardiology"],
    ["Dr. Priya Nair", "Dermatology"],
    ["Dr. Karthik Subramanian", "Dermatology"],
    ["Dr. Lakshmi Venkat", "Endocrinology"],
    ["Dr. Imran Qureshi", "Endocrinology"],
    ["Dr. Suresh Iyer", "ENT"],
    ["Dr. Neha Kapoor", "ENT"],
    ["Dr. Kumaravel", "General Medicine"],
    ["Dr. Deepa Krishnan", "General Medicine"],
    ["Dr. Arvind Pillai", "Neurology"],
    ["Dr. Sunita Rao", "Neurology"],
    ["Dr. Vikram Shetty", "Orthopaedics"],
    ["Dr. Meera Joshi", "Orthopaedics"]
].map(([name, specialisation], index) => ({
    name,
    specialisation,
    address: "Health Haven Medical Center, " + specialisation + " Wing, Floor " + (index % 4 + 1),
    phone: "+91 98400 11" + String(index + 1).padStart(3, "0") + ", +91 44 2000 " + (1100 + index),
    email: name.replace(/^Dr\. /, "").toLowerCase().replace(/\s+/g, ".") + "@healthhaven.example",
    hours: "Mon–Fri, 9:00 AM – 1:00 PM"
}));

let selectedPatient = null;
let selectedDoctorIndex = -1;
let detailDoctorIndex = -1;
let patientTests = [];
let patientReferrals = [];
let referralFiles = [];
let activeModal = null;
let modalOpener = null;

function initializeDoctorPatient() {
    const session = window.HHAuth && HHAuth.requireRole ? HHAuth.requireRole("doctor") : null;
    if (window.HHAuth && !session) return;

    document.body.classList.remove("auth-pending");
    if (session && typeof fillUser === "function") fillUser(session);
    if (typeof startClock === "function") startClock();
    setupNavigation();
    resolveSelectedPatient();
    loadPatientRecords();
    renderPatientScreen();
    setupPatientTabs();
    setupPatientActions();
    setupPatientExtras();
    if (typeof setupProfileMenu === "function") setupProfileMenu();
    if (typeof setupModals === "function") setupModals();
}

document.addEventListener("DOMContentLoaded", () => {
    if (!document.getElementById("dcTabs")) {
        document.addEventListener("doctorNavbarReady", initializeDoctorPatient, { once: true });
        return;
    }
    initializeDoctorPatient();
});

function setupNavigation() {
    document.querySelectorAll("#dcTabs .nav-item").forEach(tab => {
        tab.classList.toggle("active", tab.dataset.tab === "patients");
        tab.addEventListener("click", () => {
            if (tab.dataset.tab === "inpatient") return;
            if (tab.dataset.tab === "referrals") window.location.href = "doctor-referals.html";
            else if (tab.dataset.tab !== "patients") window.location.href = "doctor-dashboard.html?tab=" + encodeURIComponent(tab.dataset.tab);
        });
    });
}

function getAppointmentData() {
    return Array.isArray(window.DEMO_APPOINTMENTS) ? window.DEMO_APPOINTMENTS : [];
}

function resolveSelectedPatient() {
    const records = getAppointmentData();
    const requested = new URLSearchParams(window.location.search).get("patient");
    selectedPatient = requested ? records.find(item => item.name === requested) : records[0];
    selectedPatient = selectedPatient || PATIENT_DEMO_FALLBACK;
}

function loadPatientRecords() {
    patientTests = PATIENT_DEMO_TESTS.map(item => ({ ...item }));
    const referrals = Array.isArray(window.DEMO_REFERRALS) ? window.DEMO_REFERRALS : [];
    let items = referrals.filter(item => !item.patient || item.patient === selectedPatient.name).map(item => ({ ...item }));
    if (!items.length) items = [{ ...PATIENT_DEMO_REFERRALS[0], patient: selectedPatient.name }];
    patientReferrals = items;
}

function setFieldValue(id, value) {
    const field = document.getElementById(id);
    if (!field) return;
    const displayValue = value === undefined || value === null || value === "" ? "Not provided" : value;
    if ("value" in field) field.value = displayValue;
    else field.textContent = displayValue;
}

function renderPatientScreen() {
    const patient = { ...PATIENT_DEMO_FALLBACK, ...(selectedPatient || {}) };
    setEditableValue("ptWeight", patient.weight);
    setEditableValue("ptHeight", patient.height);
    setEditableValue("ptBloodPressure", patient.bloodPressure);
    setEditableValue("ptBloodSugar", patient.bloodSugar);
    setEditableValue("ptPurpose", patient.purpose);
    const summary = {
        name: patient.name,
        age: patient.age ? patient.age + " years" : "Not provided",
        dob: formatPatientDob(patient),
        gender: patient.gender || "Other",
        mobile: patient.mobile,
        email: patient.email,
        date: new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
    };
    document.querySelectorAll("[data-pt-bind]").forEach(element => {
        const value = summary[element.dataset.ptBind];
        const display = value === undefined || value === null || value === "" ? "Not provided" : value;
        if (element.classList.contains("dc-pi-input")) {
            element.value = display;
            element.style.width = `calc(${String(display).length + 1}ch + 52px)`;
            const prefix = element.parentElement.querySelector(".dc-pi-prefix");
            if (prefix) {
                prefix.hidden = !/^\d{10}$/.test(String(display));
                if (!prefix.hidden) element.style.width = `calc(${String(display).length + 1}ch + 82px)`;
            }
        }
        else element.textContent = display;
    });
    lockPatientInformation();
    renderDoctorList();
    renderPatientReferrals();
    renderPatientTests();
    renderPatientHistory();
}

function formatPatientDob(patient) {
    let dob = patient.dob || patient.dateOfBirth || (patient.name === PATIENT_DEMO_FALLBACK.name ? PATIENT_DEMO_FALLBACK.dob : "");
    if (!dob) return "";
    const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(dob);
    return iso ? iso[3] + "-" + iso[2] + "-" + iso[1] : dob;
}

/* Patient Information is read-only in every workflow tab. The readonly attribute is
   re-asserted and edit/selection events are blocked so the values cannot be changed. */
function lockPatientInformation() {
    document.querySelectorAll(".dc-pi-input").forEach(input => {
        input.readOnly = true;
        input.setAttribute("aria-readonly", "true");
        if (input.dataset.piLocked) return;
        input.dataset.piLocked = "true";
        ["beforeinput", "paste", "cut", "drop", "dragstart", "selectstart", "mousedown", "dblclick", "contextmenu"].forEach(type => {
            input.addEventListener(type, event => event.preventDefault());
        });
        input.addEventListener("keydown", event => {
            if (event.key !== "Tab") event.preventDefault();
        });
        input.addEventListener("focus", () => input.blur());
        new MutationObserver(() => {
            if (!input.readOnly) input.readOnly = true;
        }).observe(input, { attributes: true, attributeFilter: ["readonly"] });
    });
}

function setEditableValue(id, value) {
    const field = document.getElementById(id);
    if (field) field.value = value === undefined || value === null ? "" : value;
}

function createCell(value) {
    const cell = document.createElement("td");
    cell.textContent = value || "—";
    return cell;
}

function createStatusCell(status) {
    const cell = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = "badge " + (status === "Completed" ? "completed" : "waiting");
    badge.textContent = status || "Pending";
    cell.appendChild(badge);
    return cell;
}

function labelCells(body) {
    const table = body.closest("table");
    if (!table) return;
    const labels = Array.from(table.querySelectorAll("thead th")).map(item => item.textContent.trim());
    body.querySelectorAll("tr").forEach(row => {
        Array.from(row.children).forEach((cell, index) => {
            if (!cell.classList.contains("dc-empty") && labels[index]) cell.dataset.label = labels[index];
        });
    });
}

function fillRows(id, records, columns, emptyMessage) {
    const body = document.getElementById(id);
    if (!body) return;
    body.replaceChildren();
    if (!records.length) {
        const row = document.createElement("tr");
        const cell = createCell(emptyMessage);
        cell.colSpan = columns;
        cell.className = "dc-empty";
        row.appendChild(cell);
        body.appendChild(row);
        return;
    }
    records.forEach(record => {
        const row = document.createElement("tr");
        if (id === "dcPatientReferralRows") {
            [record.receivingDoctor, record.department, record.date].forEach(value => row.appendChild(createCell(value)));
            row.appendChild(createStatusCell(record.status));
        }
        if (id === "dcPatientTestRows") {
            [record.name, record.date, record.result].forEach(value => row.appendChild(createCell(value)));
            row.appendChild(createStatusCell(record.status));
        }
        if (id === "dcPatientHistoryRows") {
            [record.date, record.doctor, record.purpose].forEach(value => row.appendChild(createCell(value)));
            const action = document.createElement("td");
            const button = document.createElement("button");
            button.type = "button";
            button.className = "dc-pt-link-button";
            button.textContent = "View Details";
            action.className = "dc-col-action";
            button.addEventListener("click", () => openHistoryDetails(record));
            action.appendChild(button);
            row.appendChild(action);
        }
        body.appendChild(row);
    });
    labelCells(body);
}

function renderPatientReferrals() {
    fillRows("dcPatientReferralRows", patientReferrals, 4, "No referrals recorded for this patient.");
}

function renderPatientTests() {
    fillRows("dcPatientTestRows", patientTests, 4, "No tests or scans recorded.");
}

function renderPatientHistory() {
    fillRows("dcPatientHistoryRows", PATIENT_DEMO_HISTORY, 4, "No previous consultations recorded.");
}

function activatePatientTab(key) {
    document.querySelectorAll(".dc-pt-tab").forEach(tab => {
        const active = tab.dataset.pt === key;
        tab.classList.toggle("active", active);
        tab.setAttribute("aria-selected", String(active));
    });
    document.querySelectorAll(".dc-pt-panel").forEach(panel => panel.hidden = panel.id !== "ptPanel-" + key);
    updatePatientButtons();
}

function setupPatientTabs() {
    document.querySelectorAll(".dc-pt-tab").forEach(tab => tab.addEventListener("click", () => activatePatientTab(tab.dataset.pt)));
}

function updatePatientButtons() {
    const order = ["info", "observation", "tests", "history", "referrals"];
    const active = document.querySelector(".dc-pt-tab.active");
    const index = Math.max(0, order.indexOf(active ? active.dataset.pt : "info"));
    const back = document.getElementById("ptBackBtn");
    const next = document.getElementById("ptNextBtn");
    const isLast = index === order.length - 1;
    back.disabled = index === 0;
    next.disabled = false;
    if (isLast) next.textContent = "Complete Consultation";
    else next.innerHTML = 'Continue <span aria-hidden="true">→</span>';
}

function setupPatientActions() {
    const order = ["info", "observation", "tests", "history", "referrals"];
    document.getElementById("ptBackBtn").addEventListener("click", () => {
        const active = document.querySelector(".dc-pt-tab.active");
        const index = order.indexOf(active ? active.dataset.pt : "info");
        if (index > 0) activatePatientTab(order[index - 1]);
    });
    document.getElementById("ptNextBtn").addEventListener("click", () => {
        const active = document.querySelector(".dc-pt-tab.active");
        const index = order.indexOf(active ? active.dataset.pt : "info");
        if (index < order.length - 1) activatePatientTab(order[index + 1]);
        else completeConsultation();
    });
    document.getElementById("ptSaveBtn").addEventListener("click", () => {
        saveDraft();
        showNotice("Draft saved in this browser session.");
    });
    updatePatientButtons();
}

function collectMedicationDrafts() {
    return Array.from(document.querySelectorAll(".dc-medication-card")).map(card => {
        const item = {};
        card.querySelectorAll("[data-med-field]").forEach(field => item[field.dataset.medField] = field.value.trim());
        return item;
    });
}

function saveDraft() {
    const draft = {};
    ["ptWeight", "ptHeight", "ptBloodPressure", "ptBloodSugar", "ptPurpose", "ptChiefComplaint", "ptObservation", "ptExamination", "ptAssessment", "ptTreatment", "ptAllergyStatus", "ptMedicationReconciliation", "ptAllergyDetails", "ptSuggestion", "ptFollowUpDate", "ptFollowUpType", "ptReferProcedure", "ptReferQuestion"].forEach(id => draft[id] = document.getElementById(id)?.value || "");
    const urgency = document.querySelector('input[name="ptReferUrgency"]:checked');
    draft.ptReferUrgency = urgency ? urgency.value : "Routine";
    draft.ptReviewSystems = Array.from(document.querySelectorAll('input[name="ptReviewSystems"]:checked')).map(field => field.value);
    ["ptMedicationCounselling", "ptReturnPrecautions", "ptPatientQuestions"].forEach(id => draft[id] = Boolean(document.getElementById(id)?.checked));
    draft.medications = collectMedicationDrafts();
    try { sessionStorage.setItem("doctorPatientDraft_" + selectedPatient.name, JSON.stringify(draft)); } catch (error) {}
}

function createMedicationField(label, field, type, options, wide) {
    const wrapper = document.createElement("div");
    wrapper.className = "dc-medication-field" + (wide ? " wide" : "");
    const id = "ptMed" + field + Math.random().toString(36).slice(2, 8);
    const caption = document.createElement("label");
    caption.htmlFor = id;
    caption.textContent = label;
    let control;
    if (type === "select") {
        control = document.createElement("select");
        const blank = document.createElement("option");
        blank.value = "";
        blank.textContent = "Select";
        control.appendChild(blank);
        options.forEach(value => {
            const option = document.createElement("option");
            option.value = value;
            option.textContent = value;
            control.appendChild(option);
        });
    } else if (type === "textarea") {
        control = document.createElement("textarea");
        control.rows = 2;
    } else {
        control = document.createElement("input");
        control.type = type || "text";
    }
    control.id = id;
    control.dataset.medField = field;
    control.autocomplete = "off";
    wrapper.append(caption, control);
    return wrapper;
}

function addMedicationCard(values = {}) {
    const list = document.getElementById("ptMedicationList");
    if (!list) return;
    const card = document.createElement("article");
    card.className = "dc-medication-card";
    const head = document.createElement("div");
    head.className = "dc-medication-card-head";
    const title = document.createElement("strong");
    title.textContent = "Medication " + (list.children.length + 1);
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "dc-medication-remove";
    remove.textContent = "Remove";
    remove.addEventListener("click", () => {
        card.remove();
        updateMedicationCards();
    });
    head.append(title, remove);
    const grid = document.createElement("div");
    grid.className = "dc-medication-grid";
    const fields = [
        ["Medication Name", "name", "text", null, true],
        ["Strength / Dose", "dose", "text", null, false],
        ["Dosage Form", "form", "select", ["Tablet", "Capsule", "Syrup", "Solution", "Injection", "Cream", "Ointment", "Drops", "Inhaler", "Other"], false],
        ["Route", "route", "select", ["Oral", "Intravenous (IV)", "Intramuscular (IM)", "Subcutaneous (SC)", "Topical", "Inhalation", "Ophthalmic", "Otic", "Other"], false],
        ["Frequency", "frequency", "select", ["Once daily", "Twice daily", "Three times daily", "Four times daily", "Every 4 hours", "Every 6 hours", "Every 8 hours", "Every 12 hours", "As needed (PRN)", "Once", "Other"], false],
        ["Duration", "duration", "text", null, false],
        ["Quantity", "quantity", "number", null, false],
        ["Refills", "refills", "number", null, false],
        ["Additional Instructions", "instructions", "textarea", null, true]
    ];
    fields.forEach(([label, field, type, options, wide]) => {
        const element = createMedicationField(label, field, type, options || [], wide);
        const input = element.querySelector("[data-med-field]");
        input.value = values[field] || "";
        if (type === "number") {
            input.min = "0";
            input.step = "1";
        }
        grid.appendChild(element);
    });
    card.append(head, grid);
    list.appendChild(card);
    updateMedicationCards();
}

function updateMedicationCards() {
    const list = document.getElementById("ptMedicationList");
    const empty = document.getElementById("ptMedicationEmpty");
    if (!list || !empty) return;
    empty.hidden = list.children.length > 0;
    Array.from(list.children).forEach((card, index) => {
        const title = card.querySelector(".dc-medication-card-head strong");
        if (title) title.textContent = "Medication " + (index + 1);
    });
}

function completeConsultation() {
    if (activeModal) return;
    saveDraft();
    document.getElementById("ptCompleteText").textContent = "The consultation for " + selectedPatient.name + " has been completed and saved.";
    openPatientModal("ptCompleteModal", "ptCompleteBack");
}

function goToAppointments() {
    window.location.href = "doctor-dashboard.html?tab=appointments";
}

function setupPatientExtras() {
    document.getElementById("ptAddTest")?.addEventListener("click", openAddTest);
    document.getElementById("ptAddMedication")?.addEventListener("click", () => addMedicationCard());
    setupSpecialisationOptions();
    document.getElementById("ptSpecialisation")?.addEventListener("change", renderDoctorList);
    document.getElementById("ptReferBtn")?.addEventListener("click", createReferral);
    document.getElementById("ptReferUpload")?.addEventListener("click", () => document.getElementById("ptReferFiles").click());
    document.getElementById("ptReferFiles")?.addEventListener("change", addReferralFiles);
    ["ptReferProcedure", "ptReferQuestion"].forEach(id => document.getElementById(id)?.addEventListener("input", () => clearFieldError(id)));
    document.getElementById("ptDocSelect")?.addEventListener("click", () => {
        if (detailDoctorIndex >= 0) selectDoctor(detailDoctorIndex);
        closePatientModal();
    });
    document.getElementById("ptTestForm")?.addEventListener("submit", submitTest);
    ["ptTestName", "ptTestDate"].forEach(id => {
        const field = document.getElementById(id);
        if (!field) return;
        field.addEventListener("input", () => clearFieldError(id));
        field.addEventListener("change", () => clearFieldError(id));
    });
    setupPatientModals();
    document.getElementById("ptCompleteBack")?.addEventListener("click", goToAppointments);
    try {
        const saved = JSON.parse(sessionStorage.getItem("doctorPatientDraft_" + selectedPatient.name) || "{}");
        Object.entries(saved).forEach(([id, value]) => {
            if (["medications", "ptReviewSystems"].includes(id) || value === null || typeof value === "object") return;
            const field = document.getElementById(id);
            if (field && field.type === "checkbox") field.checked = Boolean(value);
            else if (field) field.value = value;
        });
        document.querySelectorAll('input[name="ptReferUrgency"]').forEach(field => field.checked = field.value === (saved.ptReferUrgency || "Routine"));
        if (Array.isArray(saved.ptReviewSystems)) document.querySelectorAll('input[name="ptReviewSystems"]').forEach(field => field.checked = saved.ptReviewSystems.includes(field.value));
        if (Array.isArray(saved.medications)) saved.medications.forEach(item => addMedicationCard(item));
    } catch (error) {}
}

function showNotice(message) {
    const notice = document.getElementById("dcNotice");
    notice.textContent = message;
    notice.hidden = false;
    notice.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function setupPatientModals() {
    document.querySelectorAll(".dc-pt-modal").forEach(modal => {
        modal.addEventListener("click", event => {
            if (modal.id === "ptCompleteModal") return;
            if (event.target === modal || event.target.closest("[data-pt-close]")) closePatientModal();
        });
    });
    document.addEventListener("keydown", event => {
        if (!activeModal) return;
        if (event.key === "Escape") {
            event.preventDefault();
            if (activeModal.id === "ptCompleteModal") goToAppointments();
            else closePatientModal();
            return;
        }
        if (event.key !== "Tab") return;
        const focusable = Array.from(activeModal.querySelectorAll("button, input, select, textarea")).filter(item => !item.disabled && item.offsetParent !== null);
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    });
}

function openPatientModal(id, focusId) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modalOpener = document.activeElement;
    modal.hidden = false;
    activeModal = modal;
    document.body.classList.add("dc-pt-modal-open");
    const target = document.getElementById(focusId) || modal.querySelector("button");
    if (target) target.focus();
}

function closePatientModal() {
    if (!activeModal) return;
    activeModal.hidden = true;
    activeModal = null;
    document.body.classList.remove("dc-pt-modal-open");
    if (modalOpener && typeof modalOpener.focus === "function") modalOpener.focus();
    modalOpener = null;
}

function setFieldError(id, message) {
    const field = document.getElementById(id);
    const error = document.getElementById(id + "Error");
    if (field) field.setAttribute("aria-invalid", "true");
    if (error) {
        error.textContent = message;
        error.hidden = false;
    }
}

function clearFieldError(id) {
    const field = document.getElementById(id);
    const error = document.getElementById(id + "Error");
    if (field) field.removeAttribute("aria-invalid");
    if (error) {
        error.textContent = "";
        error.hidden = true;
    }
}

function getTodayIso() {
    const now = new Date();
    return now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
}

function formatDisplayDate(iso) {
    const parts = iso.split("-");
    return parts[2] + "-" + parts[1] + "-" + parts[0];
}

function openAddTest() {
    document.getElementById("ptTestForm").reset();
    document.getElementById("ptTestDate").value = getTodayIso();
    ["ptTestName", "ptTestDate"].forEach(clearFieldError);
    openPatientModal("ptTestModal", "ptTestName");
}

function submitTest(event) {
    event.preventDefault();
    const name = document.getElementById("ptTestName").value.trim();
    const date = document.getElementById("ptTestDate").value;
    const notes = document.getElementById("ptTestNotes").value.trim();
    ["ptTestName", "ptTestDate"].forEach(clearFieldError);
    let valid = true;
    if (!name) {
        setFieldError("ptTestName", "Enter or select a test name.");
        valid = false;
    }
    if (!date) {
        setFieldError("ptTestDate", "Select the requested date.");
        valid = false;
    }
    if (!valid) {
        const firstInvalid = document.querySelector("#ptTestForm [aria-invalid='true']");
        if (firstInvalid) firstInvalid.focus();
        return;
    }
    patientTests.push({ name, date: formatDisplayDate(date), result: "Awaiting result", status: "Requested", notes });
    renderPatientTests();
    closePatientModal();
    showNotice(name + " added to Tests and Scans.");
}

function setupSpecialisationOptions() {
    const select = document.getElementById("ptSpecialisation");
    if (!select) return;
    Array.from(new Set(PATIENT_DEMO_DOCTORS.map(doctor => doctor.specialisation))).sort().forEach(name => {
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        select.appendChild(option);
    });
}

function renderSelectedDoctor() {
    const name = document.getElementById("ptSelectedDoctorName");
    const meta = document.getElementById("ptSelectedDoctorMeta");
    const box = document.getElementById("ptSelectedDoctor");
    if (!name || !meta || !box) return;
    const doctor = PATIENT_DEMO_DOCTORS[selectedDoctorIndex];
    box.classList.toggle("is-empty", !doctor);
    name.textContent = doctor ? doctor.name : "None selected";
    meta.textContent = doctor ? [doctor.specialisation, doctor.phone].filter(Boolean).join(" · ") : "";
}

function renderDoctorList() {
    const body = document.getElementById("dcReferralDoctorRows");
    const filter = document.getElementById("ptSpecialisation");
    if (!body || !filter) return;
    const visible = PATIENT_DEMO_DOCTORS.map((doctor, index) => ({ doctor, index })).filter(item => !filter.value || item.doctor.specialisation === filter.value);
    if (!visible.some(item => item.index === selectedDoctorIndex)) selectedDoctorIndex = -1;
    body.replaceChildren();
    visible.forEach(({ doctor, index }) => {
        const row = document.createElement("tr");
        row.className = "dc-pt-doctor-row";
        row.classList.toggle("dc-pt-selected", index === selectedDoctorIndex);
        const pickCell = document.createElement("td");
        const label = document.createElement("label");
        label.className = "dc-pt-doctor-pick";
        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = "ptDoctorPick";
        radio.value = String(index);
        radio.checked = index === selectedDoctorIndex;
        radio.addEventListener("change", () => selectDoctor(index));
        label.appendChild(radio);
        label.appendChild(document.createTextNode(doctor.name));
        pickCell.appendChild(label);
        row.appendChild(pickCell);
        row.appendChild(createCell(doctor.specialisation));
        row.appendChild(createCell(doctor.address));
        row.appendChild(createCell(doctor.phone));
        const action = document.createElement("td");
        const button = document.createElement("button");
        button.type = "button";
        button.className = "dc-pt-link-button";
        button.textContent = "Detail";
        action.className = "dc-col-action";
        button.addEventListener("click", () => openDoctorDetails(index));
        action.appendChild(button);
        row.appendChild(action);
        row.addEventListener("click", event => {
            if (!event.target.closest("button, label")) selectDoctor(index);
        });
        body.appendChild(row);
    });
    if (!visible.length) {
        const row = document.createElement("tr");
        const cell = createCell("No doctors available for this specialisation.");
        cell.colSpan = 5;
        cell.className = "dc-empty";
        row.appendChild(cell);
        body.appendChild(row);
    }
    labelCells(body);
    renderSelectedDoctor();
}

function selectDoctor(index) {
    selectedDoctorIndex = index;
    document.querySelectorAll("#dcReferralDoctorRows tr").forEach(row => {
        const radio = row.querySelector("input[type='radio']");
        const active = radio && Number(radio.value) === index;
        row.classList.toggle("dc-pt-selected", active);
        if (radio) radio.checked = active;
    });
    clearFieldError("ptReferral");
    renderSelectedDoctor();
}

function openDoctorDetails(index) {
    const doctor = PATIENT_DEMO_DOCTORS[index];
    if (!doctor) return;
    detailDoctorIndex = index;
    const text = {
        ptDocName: doctor.name,
        ptDocSpec: doctor.specialisation,
        ptDocAddress: doctor.address,
        ptDocPhone: doctor.phone,
        ptDocEmail: doctor.email,
        ptDocHours: doctor.hours
    };
    Object.entries(text).forEach(([id, value]) => {
        document.getElementById(id).textContent = value || "—";
    });
    openPatientModal("ptDoctorModal", "ptDocSelect");
}

function formatFileSize(bytes) {
    return bytes < 1048576 ? Math.max(1, Math.round(bytes / 1024)) + " KB" : (bytes / 1048576).toFixed(1) + " MB";
}

function renderReferralFiles() {
    const list = document.getElementById("ptReferFileList");
    if (!list) return;
    list.replaceChildren();
    referralFiles.forEach((file, index) => {
        const item = document.createElement("li");
        const name = document.createElement("span");
        name.className = "dc-upload-name";
        name.textContent = file.name;
        const size = document.createElement("span");
        size.className = "dc-upload-size";
        size.textContent = formatFileSize(file.size);
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "dc-upload-remove";
        remove.setAttribute("aria-label", "Remove " + file.name);
        remove.textContent = "×";
        remove.addEventListener("click", () => {
            referralFiles.splice(index, 1);
            renderReferralFiles();
        });
        item.append(name, size, remove);
        list.appendChild(item);
    });
}

function addReferralFiles(event) {
    clearFieldError("ptReferFiles");
    const allowed = ["application/pdf", "image/jpeg", "image/png"];
    const rejected = [];
    Array.from(event.target.files).forEach(file => {
        const typeOk = allowed.includes(file.type) || /\.(pdf|jpe?g|png)$/i.test(file.name);
        const duplicate = referralFiles.some(item => item.name === file.name && item.size === file.size);
        if (!typeOk || file.size > 10485760) rejected.push(file.name);
        else if (!duplicate) referralFiles.push(file);
    });
    event.target.value = "";
    renderReferralFiles();
    if (rejected.length) setFieldError("ptReferFiles", rejected.join(", ") + " could not be attached. Use PDF, JPG or PNG files up to 10 MB.");
}

function createReferral() {
    ["ptReferral", "ptReferProcedure", "ptReferQuestion"].forEach(clearFieldError);
    const doctor = PATIENT_DEMO_DOCTORS[selectedDoctorIndex];
    const procedure = document.getElementById("ptReferProcedure").value.trim();
    const question = document.getElementById("ptReferQuestion").value.trim();
    if (!doctor) {
        setFieldError("ptReferral", "Select a doctor to refer this patient.");
        return;
    }
    let valid = true;
    if (!procedure) {
        setFieldError("ptReferProcedure", "Enter the reason for referral.");
        valid = false;
    }
    if (!question) {
        setFieldError("ptReferQuestion", "Enter the clinical question or requested action.");
        valid = false;
    }
    if (!valid) {
        const firstInvalid = document.querySelector("#ptPanel-referrals [aria-invalid='true']");
        if (firstInvalid) firstInvalid.focus();
        return;
    }
    const urgencyField = document.querySelector('input[name="ptReferUrgency"]:checked');
    const now = new Date();
    const date = now.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) + ", " + now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: true });
    patientReferrals.push({
        patient: selectedPatient.name,
        receivingDoctor: doctor.name,
        department: doctor.specialisation,
        status: "Pending",
        procedure,
        question,
        urgency: urgencyField ? urgencyField.value : "Routine",
        documents: referralFiles.map(file => file.name),
        date
    });
    renderPatientReferrals();
    selectedDoctorIndex = -1;
    referralFiles = [];
    renderReferralFiles();
    document.getElementById("ptReferProcedure").value = "";
    document.getElementById("ptReferQuestion").value = "";
    const routine = document.querySelector('input[name="ptReferUrgency"][value="Routine"]');
    if (routine) routine.checked = true;
    renderDoctorList();
    showNotice("Referral to " + doctor.name + " (" + doctor.specialisation + ") created with status Pending.");
}

function openHistoryDetails(record) {
    const text = {
        ptHistDate: record.date,
        ptHistDoctor: record.doctor,
        ptHistPurpose: record.purpose,
        ptHistWeight: record.weight,
        ptHistHeight: record.height,
        ptHistBloodPressure: record.bloodPressure,
        ptHistBloodSugar: record.bloodSugar,
        ptHistObservation: record.observation,
        ptHistTreatment: record.treatment,
        ptHistSuggestion: record.suggestion,
        ptHistPrescription: record.prescription
    };
    Object.entries(text).forEach(([id, value]) => {
        document.getElementById(id).textContent = value || "—";
    });
    openPatientModal("ptHistoryModal");
}
