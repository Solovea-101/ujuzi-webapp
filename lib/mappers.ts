import type { components } from '@/types/api';
import type { KaziJob } from '@/lib/clients/kaziClient';
import type { BookingRow, CertificateDetailRow, CourseDetailRow, EnrolmentRow, KaziApplicationRow, UserRow } from '@/lib/db/types';

// The return types come from the generated contract, so a change to openapi.yaml that these
// mappers do not follow fails `npm run typecheck`.
export type Course = components['schemas']['Course'];
export type CertificateCheck = components['schemas']['CertificateCheck'];
export type Booking = components['schemas']['Booking'];
export type User = components['schemas']['User'];
export type AuthResponse = components['schemas']['AuthResponse'];
export type Enrolment = components['schemas']['Enrolment'];
export type JobMatch = components['schemas']['JobMatch'];
export type Application = components['schemas']['Application'];

/** ISO 8601 UTC with a Z and no milliseconds: 2026-11-23T07:00:00Z. */
export function isoSeconds(date: Date): string {
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

export function toCourse(row: CourseDetailRow): Course {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    centre: { id: row.centre_id, name: row.centre_name },
    county: row.county,
    area: row.area,
    durationWeeks: row.duration_weeks,
    feeKes: row.fee_kes,
    nextStart: isoSeconds(row.next_start),
    certificateLevel: row.certificate_level,
  };
}

/** First name and the initial of the last name only: "Achieng O.". Never the full name. */
export function holderName(firstName: string, lastName: string): string {
  const initial = lastName.trim().charAt(0).toUpperCase();
  return initial ? `${firstName.trim()} ${initial}.` : firstName.trim();
}

export function toCertificateCheck(row: CertificateDetailRow): CertificateCheck {
  return {
    certificateNo: row.certificate_no,
    valid: row.revoked_at === null,
    courseTitle: row.course_title,
    level: row.level,
    issuedOn: row.issued_on,
    holder: holderName(row.holder_first_name, row.holder_last_name),
  };
}

export function toBooking(row: BookingRow): Booking {
  return {
    id: row.id,
    courseId: row.course_id,
    eventName: row.event_name,
    crewSize: row.crew_size,
    preferredStart: isoSeconds(row.preferred_start),
    status: row.status,
    createdAt: isoSeconds(row.created_at),
  };
}

export function toUser(row: UserRow): User {
  return { id: row.id, role: row.role, email: row.email, firstName: row.first_name, lastName: row.last_name, centreId: row.centre_id };
}

export function toEnrolment(row: EnrolmentRow, courseTitle: string, certificateNo: string | null): Enrolment {
  return { id: row.id, courseId: row.course_id, courseTitle, enrolledAt: isoSeconds(row.enrolled_at), certificateNo };
}

/**
 * Since Kazi Connect 1.5.0 a job opened from an event organiser's accepted offer takes one person per worker,
 * and says so with places and placesFilled. Every other Kazi job leaves both out: it takes one person. They are
 * not in our frozen copy of Kazi's contract (partner-tests/kazi_openapi.yaml, 1.2.1), so they are read here, and
 * anything that is not a sensible whole number is treated as one place.
 */
function placesOfKaziJob(job: KaziJob): { places: number; placesOpen: number } {
  const extra = job as KaziJob & { places?: unknown; placesFilled?: unknown };
  const whole = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0;
  if (!whole(extra.places) || extra.places < 1) return { places: 1, placesOpen: 1 };
  const filled = whole(extra.placesFilled) ? extra.placesFilled : 0;
  return { places: extra.places, placesOpen: Math.max(0, extra.places - filled) };
}

/** Kazi's Job as Ujuzi shows it: pay as whole shillings (the shared money rule), the job's id as jobId, and its places. */
export function toJobMatch(job: KaziJob, category: JobMatch['category']): JobMatch {
  return {
    jobId: job.id,
    title: job.title,
    category,
    county: job.county,
    area: job.area,
    duration: job.duration,
    urgent: job.urgent,
    payRange: { minKes: Math.round(job.payRange.min), maxKes: Math.round(job.payRange.max) },
    ...placesOfKaziJob(job),
  };
}

export function toApplication(row: KaziApplicationRow): Application {
  return {
    applicationId: row.application_id,
    jobId: row.job_id,
    preferredDate: isoSeconds(row.preferred_date),
    note: row.note,
    status: row.status,
    createdAt: isoSeconds(row.created_at),
  };
}
