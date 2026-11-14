import { fail, internalError, ok } from "@/lib/api/json-response";
import { dbErrorResponse, mapDbError } from "@/lib/api/map-db-error";
import { readJsonBody } from "@/lib/api/read-json-body";
import { readQueryParams } from "@/lib/api/read-query-params";
import { requireRole } from "@/lib/auth/require-role";
import { ACCESS } from "@/lib/auth/role-menu";
import { loadParticipantDetail } from "@/lib/participants/load-participant-detail";
import {
  CODE_TAKEN_MESSAGE,
  LIST_COLUMNS,
  PARTICIPANT_VIEW,
  type ParticipantListItem,
} from "@/lib/participants/participant-record";
import { BASIS_BY_TYPE } from "@/lib/participants/participant-rules";
import { createParticipantSchema, participantListQuerySchema } from "@/lib/validation/participant-schemas";

/**
 * F002 A1 · GET /api/participants?type=&status=&q= — ROLE-003/004/005/009.
 * Rows from participants_effective (effective status computed in SQL, B13), sorted by
 * code. `status` filters the effective status (BR-005); `q` matches part of the code or
 * name, case-insensitive, in memory (a few dozen rows, F002 §5.2; no user input is
 * spliced into a PostgREST `or=` filter). Never returns `contact` (A0 FR-602).
 */
export async function GET(request: Request) {
  const guard = await requireRole(ACCESS.participantsRead);
  if (!guard.ok) return guard.response;
  const query = readQueryParams(request, participantListQuerySchema);
  if (!query.ok) return query.response;

  try {
    let builder = guard.session.supabase.from(PARTICIPANT_VIEW).select(LIST_COLUMNS).order("code");
    if (query.data.type) builder = builder.eq("type", query.data.type);
    if (query.data.status) builder = builder.eq("effective_status", query.data.status);
    const { data, error } = await builder;
    if (error) return dbErrorResponse("participants/list", error);

    const term = query.data.q?.toLocaleLowerCase();
    const rows = data as unknown as ParticipantListItem[];
    const items = term
      ? rows.filter(
          (row) => row.code.toLocaleLowerCase().includes(term) || row.name.toLocaleLowerCase().includes(term),
        )
      : rows;
    return ok(items);
  } catch (err) {
    return internalError("participants/list", err);
  }
}

/**
 * F002 A3 · POST /api/participants — ROLE-005 only (FR-601). Body: type, code, name,
 * basis_no, valid_from, valid_to, contact. BR-001: basis is derived from type (any client
 * value is ignored); status starts at 有効. BR-002 is validated per field (422) and again by
 * the table's CHECK constraints. BR-003: duplicate code → 409 CODE_TAKEN (unique index, so
 * two quick saves cannot both succeed). RLS (participants_insert_by_role_005) is layer two.
 */
export async function POST(request: Request) {
  const guard = await requireRole(ACCESS.participantsWrite);
  if (!guard.ok) return guard.response;
  const body = await readJsonBody(request, createParticipantSchema);
  if (!body.ok) return body.response;

  const input = body.data;
  try {
    const { supabase } = guard.session;
    const { data, error } = await supabase
      .from("participants")
      .insert({
        code: input.code,
        name: input.name,
        type: input.type,
        basis: BASIS_BY_TYPE[input.type],
        basis_no: input.basis_no,
        valid_from: input.valid_from,
        valid_to: input.valid_to,
        status: "有効",
        contact: input.contact,
      })
      .select("id")
      .single();
    if (error) {
      if (mapDbError(error)?.code === "CONFLICT") return fail(409, "CODE_TAKEN", CODE_TAKEN_MESSAGE);
      return dbErrorResponse("participants/create", error);
    }

    // The writer is ROLE-005, who may see contact (DEC-001). The row exists from here on, so a
    // failed reload must not read as a failed create (a retry would only hit 409 CODE_TAKEN):
    // log it and answer 201 with the id and the inserted values.
    const created = await loadParticipantDetail(supabase, data.id, true);
    if (created.ok && created.participant) return ok(created.participant, 201);
    console.error(
      "[participants/create reload]",
      created.ok ? "row missing after insert" : created.error,
    );
    return ok(
      {
        id: data.id,
        code: input.code,
        name: input.name,
        type: input.type,
        basis: BASIS_BY_TYPE[input.type],
        basis_no: input.basis_no,
        valid_from: input.valid_from,
        valid_to: input.valid_to,
        status: "有効",
      },
      201,
    );
  } catch (err) {
    return internalError("participants/create", err);
  }
}
