export interface DoctorAppointment {
    time: string;
    name: string;
    age: number;
    gender: string;
    status: 'Waiting' | 'Checked In' | 'Completed';
    compliance: string;
    mobile?: string;
    email?: string;
    weight?: string;
    height?: string;
    bloodPressure?: string;
    bloodSugar?: string;
    purpose?: string;
}

export interface PatientTest {
    name: string;
    date: string;
    result: string;
    status: string;
    notes?: string;
}

export interface PatientHistory {
    date: string;
    doctor: string;
    purpose: string;
    weight: string;
    height: string;
    bloodPressure: string;
    bloodSugar: string;
    observation: string;
    treatment: string;
    suggestion: string;
    prescription: string;
}

export interface ReferralDoctor {
    name: string;
    specialisation: string;
    address: string;
    phone: string;
    email: string;
    hours: string;
}

export interface PatientDraft {
    observation: string;
    treatment: string;
    suggestion: string;
    prescription: string;
}

export interface DoctorReferral {
    patient: string;
    receivingDoctor?: string;
    department?: string;
    status: string;
}
export type ReferralStatus =
    | 'Draft'
    | 'Submitted'
    | 'Accepted'
    | 'Rejected'
    | 'In Progress'
    | 'Completed'
    | 'Cancelled';

export interface ReferralPatient {
    id: string;
    name: string;
    age: number | string;
    gender: string;
    contact: string;
    weight?: string;
    height?: string;
    bloodPressure?: string;
    bloodSugar?: string;
    purpose?: string;
}

export interface ReferralHospital {
    id: string;
    name: string;
    address: string;
    city: string;
    phone: string;
    email: string;
    specialisations: string[];
    source: 'demo' | 'local';
}

export interface HospitalSnapshot {
    id: string;
    name: string;
    city: string;
    source: 'demo' | 'local';
}

export interface ReferralHistory {
    status: ReferralStatus;
    at: string;
    note: string;
    simulated: boolean;
}

export interface DoctorReferral1 {
    id: string;
    status: ReferralStatus;
    createdAt: string;
    updatedAt: string;
    doctor: string;
    patient: ReferralPatient;
    hospital: HospitalSnapshot | null;
    specialisation: string;
    service: string;
    reason: string;
    summary: string;
    diagnosis: string;
    urgency: 'Routine' | 'Urgent';
    notes: string;
    history: ReferralHistory[];
}

export interface DoctorSession {
    name?: string;
    age?: string | number;
    gender?: string;
    address?: string;
    specialisation?: string;
    specialization?: string;
    phone?: string;
    mobile?: string;
}

export interface ReferralForm {
    specialisation: string;
    service: string;
    diagnosis: string;
    urgency: 'Routine' | 'Urgent';
    reason: string;
    summary: string;
    notes: string;
}
export interface InpatientPatient {
    id: string;
    name: string;
    mrn?: string;
    encounterId?: string;

    age: number;
    gender: string;
    ward: string;
    room: string;
    bed: string;
    admittedOn: string;
    diagnosis: string;
    attending: string;
    allergies: string;
    acuity: string;
    status: string;
    summary: string;
    carePlan: string[];
    keyObservations: string;

    observations: {
        bp: string;
        hr: string;
        temp: string;
        spo2: string;
        rr: string;
        recordedAt: string;
    };

    notes: ProgressNote[];
}


export interface ProgressNote {
    id?: string;
    type: string;
    text: string;
    author: string;
    createdAt: string;
}
export interface CareSummary {
    roundCounts: {
        physician: {
            count: number;
            max: number;
        };
        nursing: {
            count: number;
            max: number;
        };
    };
    reviews: number;
    openActions: number;
    assessments: number;
    discharge: string;
}

export const REFERRAL_SPECIALISATIONS: string[] = [
    'Cardiology',
    'Dermatology',
    'Endocrinology',
    'ENT',
    'General Medicine',
    'Neurology',
    'Orthopaedics',
    'Paediatrics',
    'Radiology'
];

export const REFERRAL_SERVICES: string[] = [
    'Specialist consultation',
    'Second opinion',
    'Diagnostic imaging',
    'Diagnostic procedure',
    'Surgical evaluation',
    'In-patient admission',
    'Rehabilitation',
    'Follow-up care'
];

export const DEMO_HOSPITALS: ReferralHospital[] = [
    {
        id: 'hosp-demo-001',
        name: 'Lakshmi Memorial Hospital',
        address: '45 Anna Salai, Teynampet',
        city: 'Chennai',
        phone: '+91 44 5550 0101',
        email: '',
        specialisations: [
            'Cardiology',
            'General Medicine',
            'Radiology'
        ],
        source: 'demo'
    },
    {
        id: 'hosp-demo-002',
        name: 'Kaveri Multispeciality Hospital',
        address: '27 Alwarpet Main Road, Alwarpet',
        city: 'Chennai',
        phone: '+91 44 5550 0102',
        email: '',
        specialisations: [
            'Endocrinology',
            'ENT',
            'Orthopaedics'
        ],
        source: 'demo'
    },
    {
        id: 'hosp-demo-003',
        name: 'Nalam Neuro and Spine Centre',
        address: '102 Velachery Main Road, Velachery',
        city: 'Chennai',
        phone: '+91 44 5550 0103',
        email: '',
        specialisations: [
            'Neurology',
            'Orthopaedics',
            'Radiology'
        ],
        source: 'demo'
    },
    {
        id: 'hosp-demo-004',
        name: "Greenfield Children's and Women's Hospital",
        address: '19 Cathedral Road, Gopalapuram',
        city: 'Chennai',
        phone: '+91 44 5550 0104',
        email: '',
        specialisations: [
            'Paediatrics',
            'Dermatology',
            'General Medicine'
        ],
        source: 'demo'
    },
    {
        id: 'hosp-demo-005',
        name: 'Coimbatore Advanced Medical Centre',
        address: '63 Avinashi Road, Peelamedu',
        city: 'Coimbatore',
        phone: '+91 422 555 0105',
        email: '',
        specialisations: [
            'Cardiology',
            'Neurology',
            'Endocrinology'
        ],
        source: 'demo'
    },
    {
        id: 'hosp-demo-006',
        name: 'Madurai Central Hospital',
        address: '8 West Masi Street',
        city: 'Madurai',
        phone: '+91 452 555 0106',
        email: '',
        specialisations: [
            'General Medicine',
            'ENT',
            'Dermatology'
        ],
        source: 'demo'
    }
];

export const DEMO_APPOINTMENTS: DoctorAppointment[] = [
    {
        time: '09:00 AM',
        name: 'Sundaram S',
        age: 40,
        gender: 'Male',
        status: 'Completed',
        compliance: '---',
        mobile: '98765 43210',
        email: 'sundaram.s@example.com',
        weight: '70',
        height: '175',
        bloodPressure: '120/80',
        bloodSugar: '98',
        purpose: 'Routine check-up'
    },
    {
        time: '09:30 AM',
        name: 'Balan Pradeep',
        age: 31,
        gender: 'Male',
        status: 'Checked In',
        compliance: '---'
    },
    {
        time: '10:00 AM',
        name: 'Sharath Kumar',
        age: 24,
        gender: 'Male',
        status: 'Waiting',
        compliance: '---'
    },
    {
        time: '10:30 AM',
        name: 'Prakash',
        age: 36,
        gender: 'Male',
        status: 'Waiting',
        compliance: '---'
    },
    {
        time: '11:00 AM',
        name: 'Geetham',
        age: 33,
        gender: 'Female',
        status: 'Waiting',
        compliance: '---'
    }
];



export const DEMO_REFERRALS: DoctorReferral[] = [];

export const DEMO_INPATIENTS: any[] = [];