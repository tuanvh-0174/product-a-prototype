-- supabase/seed.sql · LAB-2 mock business data (Phase 2)
--
-- RUN ONCE, on empty business tables, after:
--   1. migrations   npm run db:push
--   2. demo users   npm run seed:users   (this file finds users by profiles.email)
-- Apply:  npx supabase db query --remote -f supabase/seed.sql   (or paste into the SQL editor)
-- NOT re-runnable: it stops when business tables already hold data. To reseed (demo
-- users and audit_logs are kept), run this first, then this file again:
--   truncate table public.reconciliations, public.delivery_records, public.deliveries,
--     public.trades, public.appraisals, public.lots, public.participants,
--     public.business_days, public.items, public.package_types, public.units,
--     public.record_candidates restart identity cascade;
--   (dates move to the new seed day)
--
-- Dates are relative to the seed day D = today in Asia/Tokyo:
--   D-2 締め済み  locked day, holds the one reconciliation sheet
--   D-1 未締め    spare open day (P6 lock test locks this one)
--   D   未締め    current business day = latest 未締め (B1)
-- Fictional names only. Rows seeded here are audited with actor null (BR-003).
-- available_qty, lot status and delivery status are derived from the trade and
-- piece rows below; the check block at the end rolls everything back on any mismatch.
--
-- P7 test fixtures (look up by code; do not use them for manual demos):
--   LOT-FIX-01  D-2  下見済 case, available 60                   trade on locked day → 409 DAY_LOCKED
--   TRD-FIX-01  D-2  LOT-FIX-01 → PFIXOK 40 case, delivery 待機中, remaining 40
--                                                                piece on locked day → 409 DAY_LOCKED
--   LOT-FIX-02  D    下見済 case, available 50                   qty 51 → 422 QTY_EXCEEDS_AVAILABLE
--   LOT-FIX-03  D    確定 (sold out by TRD-FIX-02)
--   TRD-FIX-02  D    LOT-FIX-03 → PFIXOK 30 case, delivery 引渡し中, delivered 10, remaining 20
--                                                                piece of 21 → 422 OVER_REMAINING
--   PFIXOK      仲卸 有効          eligible buyer
--   PFIXEXP     売買参加者 失効     → 422 BUYER_NOT_ELIGIBLE
--   PFIXSUS     仲卸 一時停止       → 422 BUYER_NOT_ELIGIBLE

begin;

-- 0. Preconditions --------------------------------------------------------------
do $$
declare
  v_missing text;
begin
  if exists (select 1 from public.business_days) or exists (select 1 from public.participants)
     or exists (select 1 from public.items) or exists (select 1 from public.lots) then
    raise exception 'seed.sql: business tables already contain data. To reseed, run the TRUNCATE from the header of this file first.';
  end if;

  select string_agg(e, ', ' order by e) into v_missing
  from unnest(array[
    'role001@demo.local', 'role002@demo.local', 'role003@demo.local', 'role004@demo.local',
    'role005@demo.local', 'role007@demo.local', 'role008@demo.local', 'role009@demo.local']) as e
  where not exists (select 1 from public.profiles p where p.email = e);
  if v_missing is not null then
    raise exception 'seed.sql: demo users missing (%). Run "npm run seed:users" first.', v_missing;
  end if;
end;
$$;

-- 1. Seed context: seed day D (JST) and the demo users who "did" the work -----------
create temp table seed_ctx on commit drop as
select
  (now() at time zone 'Asia/Tokyo')::date                               as d0,
  (select id from public.profiles where email = 'role001@demo.local')  as u001, -- lot intake
  (select id from public.profiles where email = 'role002@demo.local')  as u002, -- appraisal
  (select id from public.profiles where email = 'role003@demo.local')  as u003, -- trades
  (select id from public.profiles where email = 'role004@demo.local')  as u004, -- deliveries
  (select id from public.profiles where email = 'role005@demo.local')  as u005; -- reconciliation, lock

-- 2. Masters (FR-001, B22) -------------------------------------------------------
insert into public.units (code, name, decimal_places) values
  ('case', 'ケース', 0),
  ('kg',   'kg',     1);

insert into public.items (code, name) values
  ('I01', 'まぐろ'), ('I02', 'ぶり'), ('I03', 'さば'), ('I04', 'あじ'),
  ('I05', 'いわし'), ('I06', 'さけ'), ('I07', 'たい'), ('I08', 'いか');

insert into public.package_types (code, name) values
  ('P01', '発泡スチロール箱'), ('P02', '段ボール箱'), ('P03', 'かご'), ('P04', '一本物');

insert into public.record_candidates (code, label, sort_order) values
  ('JO', '上', 1), ('RYO', '良', 2), ('NAMI', '並', 3), ('YOCHUI', '要注意', 4), ('FUTEKI', '不適', 5);

-- 3. Business days ----------------------------------------------------------------
insert into public.business_days (date, status, locked_by, locked_at)
select c.d0 - 2, '締め済み', c.u005, ((c.d0 - 2) + time '15:00') at time zone 'Asia/Tokyo' from seed_ctx c
union all
select c.d0 - 1, '未締め', null, null from seed_ctx c
union all
select c.d0,     '未締め', null, null from seed_ctx c;

-- 4. Participants: 4 types × 有効/一時停止/失効, 3 expiring within 30 days of D,
--    B0203 expires on D itself (valid_to = D → 失効 from D, B5), plus P7 fixtures.
insert into public.participants (code, name, type, basis, basis_no, valid_from, valid_to, status, contact, last_reason)
select v.code, v.name, v.type, v.basis, v.basis_no, c.d0 + v.from_days, c.d0 + v.to_days, v.status, v.contact, v.last_reason
from seed_ctx c
cross join (values
  ('W001', 'みなと中央水産',   '卸売業者',   '市場登録', 'MR-0001', -1000, null, '有効',     '03-0000-0001', null),
  ('W002', '東海みらい魚類',   '卸売業者',   '市場登録', 'MR-0002',  -900, null, '有効',     '03-0000-0002', null),
  ('W003', '北洋あおば水産',   '卸売業者',   '市場登録', null,       -800, null, '一時停止', null, 'Tạm đình chỉ: chờ bổ sung hồ sơ đăng ký'),
  ('N0101', '丸山鮮魚店',      '仲卸',       '許可',     'KY-0101',  -400,  365, '有効',     '03-0000-0101', null),
  ('N0102', '海鮮やまだ',      '仲卸',       '許可',     'KY-0102',  -340,   20, '有効',     null, null),
  ('N0103', '魚河岸たなか',    '仲卸',       '許可',     'KY-0103',  -300,  200, '一時停止', null, 'Tạm đình chỉ do chậm thanh toán'),
  ('N0104', 'さくら水産商会',  '仲卸',       '許可',     'KY-0104',  -500,  -60, '失効',     null, 'Chấm dứt: giấy phép hết hạn, không gia hạn'),
  ('B0201', 'みなと食品',      '売買参加者', '承認',     'SH-0201',  -300,  300, '有効',     '045-000-0201', null),
  ('B0202', 'ひかりフーズ',    '売買参加者', '承認',     'SH-0202',  -355,   10, '有効',     null, null),
  ('B0203', 'しおかぜ商事',    '売買参加者', '承認',     'SH-0203',  -365,    0, '有効',     null, null),
  ('K0301', '青葉食堂',        '買出人',     '登録',     null,       -200, null, '有効',     null, null),
  ('K0302', 'あおい寿司',      '買出人',     '登録',     'TR-0302',  -340,   25, '有効',     null, null),
  ('K0303', 'はまべ料理店',    '買出人',     '登録',     null,       -400,  -40, '失効',     null, 'Chấm dứt theo đề nghị của người tham gia'),
  ('PFIXOK',  'テスト用 有効買受人 (P7)', '仲卸',       '許可', 'KY-9001', -30, 365, '有効',     null, null),
  ('PFIXEXP', 'テスト用 失効買受人 (P7)', '売買参加者', '承認', 'SH-9002', -60, 200, '失効',     null, 'Dữ liệu kiểm thử P7: chấm dứt tư cách'),
  ('PFIXSUS', 'テスト用 停止買受人 (P7)', '仲卸',       '許可', 'KY-9003', -60, 200, '一時停止', null, 'Dữ liệu kiểm thử P7: tạm đình chỉ')
) as v(code, name, type, basis, basis_no, from_days, to_days, status, contact, last_reason);

-- 5. Lots (30) and the trades closed on them (19) ---------------------------------
-- Lot status is derived: no appraisal → 受付, appraised → 下見済, sold out → 確定 (SM-001).
-- Normal codes follow LOT_CODE_FORMAT L{YYMMDD}-{seq4}; trades use T{YYMMDD}-{seq4}.
create temp table seed_lot on commit drop as
select
  v.ref,
  case when v.ref like 'LOT-FIX-%' then v.ref
       else format('L%s-%s', to_char(c.d0 + v.day_offset, 'YYMMDD'), lpad(substr(v.ref, 2), 4, '0'))
  end                                                             as lot_code,
  c.d0 + v.day_offset                                             as business_date,
  v.wholesaler, v.shipper, v.item, v.pkg, v.unit,
  v.initial_qty::numeric(12, 1)                                   as initial_qty,
  v.appraisals::text[]                                            as appraisals,
  ((c.d0 + v.day_offset) + v.intake::time) at time zone 'Asia/Tokyo' as intake_at
from seed_ctx c
cross join (values
  -- ref,      day_offset, wholesaler, shipper,      item,  pkg,   unit,   qty,   appraisals,    intake
  ('L01',         -2, 'W001', '第三海風丸', 'I03', 'P01', 'case', 120,   '{RYO}',       '01:10'),
  ('L02',         -2, 'W001', '若潮丸',     'I04', 'P01', 'case',  80,   '{JO}',        '01:20'),
  ('L03',         -2, 'W002', '北斗丸',     'I01', 'P04', 'kg',   152.4, '{JO}',        '01:30'),
  ('L04',         -2, 'W002', '大漁丸',     'I06', 'P02', 'kg',    85.0, '{NAMI}',      '01:40'),
  ('L05',         -2, 'W001', '浜風丸',     'I05', 'P03', 'case',  60,   '{RYO}',       '01:50'),
  ('L06',         -2, 'W002', '第三海風丸', 'I07', 'P01', 'kg',    40.5, '{NAMI,RYO}',  '02:00'),
  ('L07',         -2, 'W001', '若潮丸',     'I08', 'P01', 'case',  45,   '{YOCHUI}',    '02:10'),
  ('L08',         -2, 'W002', '北斗丸',     'I02', 'P01', 'case',  30,   '{RYO}',       '02:20'),
  ('L09',         -2, 'W001', '大漁丸',     'I03', 'P02', 'case',  50,   '{NAMI}',      '02:30'),
  ('L10',         -2, 'W002', '浜風丸',     'I04', 'P01', 'case',  25,   '{}',          '02:40'),
  ('LOT-FIX-01',  -2, 'W001', '試験丸',     'I03', 'P01', 'case', 100,   '{RYO}',       '02:50'),
  ('L11',         -1, 'W001', '第三海風丸', 'I03', 'P01', 'case',  90,   '{RYO}',       '01:15'),
  ('L12',         -1, 'W002', '若潮丸',     'I05', 'P03', 'case',  70,   '{NAMI}',      '01:25'),
  ('L13',         -1, 'W001', '北斗丸',     'I01', 'P04', 'kg',    98.6, '{JO}',        '01:35'),
  ('L14',         -1, 'W002', '大漁丸',     'I08', 'P01', 'case',  40,   '{RYO}',       '01:45'),
  ('L15',         -1, 'W001', '浜風丸',     'I06', 'P02', 'kg',    60.0, '{NAMI}',      '01:55'),
  ('L16',         -1, 'W002', '第三海風丸', 'I07', 'P01', 'kg',    32.5, '{FUTEKI}',    '02:05'),
  ('L17',         -1, 'W001', '若潮丸',     'I04', 'P01', 'case',  55,   '{}',          '02:15'),
  ('L18',         -1, 'W002', '北斗丸',     'I02', 'P01', 'case',  24,   '{RYO}',       '02:25'),
  ('L19',          0, 'W001', '第三海風丸', 'I03', 'P01', 'case', 110,   '{RYO}',       '01:05'),
  ('L20',          0, 'W002', '若潮丸',     'I04', 'P01', 'case',  75,   '{JO}',        '01:15'),
  ('L21',          0, 'W001', '北斗丸',     'I01', 'P04', 'kg',   120.8, '{JO}',        '01:25'),
  ('L22',          0, 'W002', '大漁丸',     'I06', 'P02', 'kg',    70.0, '{}',          '01:35'),
  ('L23',          0, 'W001', '浜風丸',     'I05', 'P03', 'case',  65,   '{}',          '01:45'),
  ('L24',          0, 'W002', '第三海風丸', 'I08', 'P01', 'case',  35,   '{NAMI}',      '01:55'),
  ('L25',          0, 'W001', '若潮丸',     'I07', 'P01', 'kg',    28.5, '{}',          '02:05'),
  ('L26',          0, 'W002', '北斗丸',     'I02', 'P01', 'case',  20,   '{RYO}',       '02:15'),
  ('L27',          0, 'W001', '大漁丸',     'I03', 'P02', 'case',  45,   '{}',          '02:25'),
  ('LOT-FIX-02',   0, 'W001', '試験丸',     'I04', 'P01', 'case',  50,   '{RYO}',       '02:35'),
  ('LOT-FIX-03',   0, 'W002', '試験丸',     'I05', 'P03', 'case',  30,   '{RYO}',       '02:45')
) as v(ref, day_offset, wholesaler, shipper, item, pkg, unit, initial_qty, appraisals, intake);

-- pieces = delivery records in order; started = 引渡し開始 pressed with nothing delivered yet.
create temp table seed_trade on commit drop as
select
  v.ref,
  case when v.ref like 'TRD-FIX-%' then v.ref
       else format('T%s-%s', to_char(l.business_date, 'YYMMDD'), lpad(substr(v.ref, 2), 4, '0'))
  end                                                             as trade_code,
  v.lot_ref, v.kind, v.buyer,
  v.qty::numeric(12, 1)                                           as qty,
  v.unit_price,
  (l.business_date + v.at_time::time) at time zone 'Asia/Tokyo'   as result_at,
  v.pieces::numeric(12, 1)[]                                      as pieces,
  v.started
from (values
  -- ref,          lot,          kind,   buyer,    qty,   ¥/unit, time,    pieces,        started
  ('T01',         'L01',        '相対', 'N0101',   120,   1800,  '04:10', '{60,60}',     false),
  ('T02',         'L02',        'せり', 'B0201',    80,   2500,  '04:20', '{80}',        false),
  ('T03',         'L03',        'せり', 'N0102',   100.0, 3200,  '04:30', '{100.0}',     false),
  ('T04',         'L03',        '相対', 'K0301',    52.4, 3000,  '04:40', '{52.4}',      false),
  ('T05',         'L04',        '相対', 'B0202',    85.0, 1200,  '04:50', '{50.0,35.0}', false),
  ('T06',         'L05',        'せり', 'K0302',    40,    900,  '05:00', '{40}',        false),
  ('T07',         'L06',        '相対', 'N0101',    40.5, 2800,  '05:10', '{40.5}',      false),
  ('T08',         'L08',        'せり', 'B0203',    30,   2100,  '05:20', '{30}',        false),
  ('T09',         'L09',        '相対', 'N0102',    20,   1500,  '05:30', '{20}',        false),
  ('TRD-FIX-01',  'LOT-FIX-01', '相対', 'PFIXOK',   40,   1600,  '05:40', '{}',          false),
  ('T10',         'L11',        'せり', 'N0101',    90,   1700,  '04:15', '{50,40}',     false),
  ('T11',         'L13',        '相対', 'B0201',    98.6, 3100,  '04:25', '{50.0}',      false),
  ('T12',         'L14',        'せり', 'K0301',    20,   1300,  '04:35', '{}',          false),
  ('T13',         'L18',        '相対', 'B0203',    24,   2000,  '04:45', '{24}',        false),
  ('T14',         'L19',        '相対', 'N0101',    60,   1750,  '04:05', '{}',          false),
  ('T15',         'L20',        'せり', 'B0201',    75,   2400,  '04:15', '{75}',        false),
  ('T16',         'L21',        'せり', 'N0102',   120.8, 3300,  '04:25', '{60.0}',      false),
  ('T17',         'L26',        '相対', 'K0302',    10,   2200,  '04:35', '{}',          true),
  ('TRD-FIX-02',  'LOT-FIX-03', '相対', 'PFIXOK',   30,    900,  '04:45', '{10}',        false)
) as v(ref, lot_ref, kind, buyer, qty, unit_price, at_time, pieces, started)
join seed_lot l on l.ref = v.lot_ref;

-- Timestamps on D are capped at now(), so today's rows stay in the past whatever the seed time.
insert into public.lots
  (lot_code, business_date, wholesaler_id, shipper, item_id, package_type_id, unit,
   initial_qty, available_qty, status, created_by, created_at)
select
  l.lot_code, l.business_date, w.id, l.shipper, i.id, pt.id, l.unit,
  l.initial_qty,
  l.initial_qty - coalesce(t.traded_qty, 0),
  case when l.initial_qty - coalesce(t.traded_qty, 0) = 0 then '確定'
       when cardinality(l.appraisals) > 0 then '下見済'
       else '受付' end,
  c.u001,
  least(l.intake_at, now())
from seed_lot l
cross join seed_ctx c
join public.participants w on w.code = l.wholesaler
join public.items i on i.code = l.item
join public.package_types pt on pt.code = l.pkg
left join (select lot_ref, sum(qty) as traded_qty from seed_trade group by lot_ref) t on t.lot_ref = l.ref
order by l.intake_at;

-- Appraisal history: one row per listed result, 30 minutes apart (L06 was re-appraised).
insert into public.appraisals (lot_id, result_code, note, appraised_by, appraised_at)
select
  lo.id,
  a.code,
  case a.code
    when 'YOCHUI' then 'Độ tươi hơi kém, cần kiểm tra lại trước khi bán'
    when 'FUTEKI' then 'Không đạt quy cách, không đưa ra bán'
  end,
  c.u002,
  least(l.intake_at + make_interval(mins => 30 * a.ord::int), now())
from seed_lot l
join public.lots lo on lo.lot_code = l.lot_code
cross join seed_ctx c
cross join lateral unnest(l.appraisals) with ordinality as a(code, ord)
order by l.intake_at, a.ord;

insert into public.trades
  (trade_code, business_date, lot_id, kind, buyer_participant_id, qty, unit_price, result_time, status, closed_by)
select
  t.trade_code, lo.business_date, lo.id, t.kind, b.id, t.qty, t.unit_price,
  least(t.result_at, now()), '確定', c.u003
from seed_trade t
join seed_lot l on l.ref = t.lot_ref
join public.lots lo on lo.lot_code = l.lot_code
join public.participants b on b.code = t.buyer
cross join seed_ctx c
order by t.result_at;

-- 6. Deliveries (one per trade, INT-001) and their pieces ---------------------------
insert into public.deliveries (trade_id, status, delivered_qty)
select
  tr.id,
  case when p.delivered = t.qty then '完了'
       when p.delivered > 0 or t.started then '引渡し中'
       else '待機中' end,
  p.delivered
from seed_trade t
join public.trades tr on tr.trade_code = t.trade_code
cross join lateral (select coalesce(sum(x), 0) as delivered from unnest(t.pieces) as x) p;

insert into public.delivery_records (delivery_id, qty, recorded_at, recorded_by)
select d.id, x.qty, least(t.result_at + make_interval(mins => 30 * x.ord::int), now()), c.u004
from seed_trade t
join public.trades tr on tr.trade_code = t.trade_code
join public.deliveries d on d.trade_id = tr.id
cross join seed_ctx c
cross join lateral unnest(t.pieces) with ordinality as x(qty, ord)
order by t.result_at, x.ord;

-- 7. Confirmed reconciliation sheet of the locked day (version 1, 暫定) ---------------
-- lines: one element per (buyer, unit), ordered by buyer_code, unit (F006 ALG-001 shape).
insert into public.reconciliations
  (business_date, version, status, diff_count, lines, checked_by, checked_at, note, created_by, created_at)
select
  c.d0 - 2, 1, '暫定',
  coalesce(sum(g.diff_count), 0),
  coalesce(jsonb_agg(jsonb_build_object(
    'buyer_participant_id', g.buyer_participant_id, 'buyer_code', g.buyer_code,
    'buyer_name', g.buyer_name, 'unit', g.unit, 'trade_count', g.trade_count,
    'trade_qty', g.trade_qty, 'delivered_qty', g.delivered_qty, 'amount', g.amount,
    'diff_count', g.diff_count) order by g.buyer_code, g.unit) filter (where g.buyer_code is not null),
    '[]'::jsonb),
  c.u005, ((c.d0 - 2) + time '14:30') at time zone 'Asia/Tokyo',
  'Còn TRD-FIX-01 chưa giao (dữ liệu kiểm thử P7); các giao dịch khác đã giao đủ.',
  c.u005, ((c.d0 - 2) + time '14:00') at time zone 'Asia/Tokyo'
from seed_ctx c
left join (
  select
    p.id as buyer_participant_id, p.code as buyer_code, p.name as buyer_name, l.unit,
    count(*)                                          as trade_count,
    sum(t.qty)                                        as trade_qty,
    sum(d.delivered_qty)                              as delivered_qty,
    sum(t.qty * t.unit_price)                         as amount,
    count(*) filter (where d.delivered_qty < t.qty)   as diff_count
  from public.trades t
  join public.lots l on l.id = t.lot_id
  join public.deliveries d on d.trade_id = t.id
  join public.participants p on p.id = t.buyer_participant_id
  where t.business_date = (select d0 - 2 from seed_ctx) and t.status = '確定'
  group by p.id, p.code, p.name, l.unit
) g on true
group by c.d0, c.u005;

-- 8. Code sequences continue after the seeded numbers ----------------------------------
select setval('public.lot_code_seq', (select max(substr(ref, 2)::int) from seed_lot where ref ~ '^L[0-9]+$'));
select setval('public.trade_code_seq', (select max(substr(ref, 2)::int) from seed_trade where ref ~ '^T[0-9]+$'));

-- 9. Self-check: any broken rule aborts the transaction (nothing is kept) ---------------
do $$
declare
  v_d0  date := (select d0 from seed_ctx);
  v_bad integer;
begin
  -- Exact volumes (update together with the data above): catches rows dropped by a typo'd code.
  if (select count(*) from public.participants) <> 16 or (select count(*) from public.lots) <> 30
     or (select count(*) from public.trades) <> 19 or (select count(*) from public.deliveries) <> 19
     or (select count(*) from public.appraisals) <> (select sum(cardinality(appraisals)) from seed_lot) then
    raise exception 'seed check: unexpected row counts (participants 16, lots 30, trades 19, deliveries 19)';
  end if;

  -- BR-004 / SM-001: available = initial - traded; 確定 ⇔ sold out; 受付 ⇔ never appraised.
  select count(*) into v_bad
  from public.lots l
  left join (select lot_id, sum(qty) as q from public.trades group by lot_id) t on t.lot_id = l.id
  where l.available_qty <> l.initial_qty - coalesce(t.q, 0)
     or (l.status = '確定') <> (l.available_qty = 0)
     or (l.status = '受付') = exists (select 1 from public.appraisals a where a.lot_id = l.id);
  if v_bad > 0 then raise exception 'seed check: % lots break available_qty/status rules', v_bad; end if;

  -- A1, B4, B5, B13: trades only on appraised lots of the same day, buyer eligible that day.
  select count(*) into v_bad
  from public.trades t
  join public.lots l on l.id = t.lot_id
  join public.participants p on p.id = t.buyer_participant_id
  where t.business_date <> l.business_date
     or l.status = '受付'
     or p.type = '卸売業者'
     or p.valid_from > t.business_date
     or public.participant_effective_status(p, t.business_date) <> '有効';
  if v_bad > 0 then raise exception 'seed check: % trades break lot-state/eligibility rules', v_bad; end if;

  -- F005 BR-001/BR-002: delivered = sum(pieces) <= trade qty; 完了 ⇔ fully delivered.
  select count(*) into v_bad
  from public.trades t
  left join public.deliveries d on d.trade_id = t.id
  left join (select delivery_id, sum(qty) as q from public.delivery_records group by delivery_id) r
    on r.delivery_id = d.id
  where d.id is null
     or d.delivered_qty <> coalesce(r.q, 0)
     or d.delivered_qty > t.qty
     or (d.status = '完了') <> (d.delivered_qty = t.qty)
     or (d.status = '待機中' and d.delivered_qty <> 0);
  if v_bad > 0 then raise exception 'seed check: % deliveries break cap/status rules', v_bad; end if;

  -- B1/B2: >=1 locked day, >=2 open days, current business day (latest 未締め) = D.
  if (select count(*) from public.business_days where status = '締め済み') < 1
     or (select count(*) from public.business_days where status = '未締め') < 2
     or (select max(date) from public.business_days where status = '未締め') <> v_d0 then
    raise exception 'seed check: business_days do not match the B1/B2 layout';
  end if;

  -- P7 fixtures hold exactly the documented values.
  select count(*) into v_bad from (
    select 1 from public.lots where lot_code = 'LOT-FIX-01' and business_date = v_d0 - 2 and status = '下見済' and available_qty = 60
    union all
    select 1 from public.lots where lot_code = 'LOT-FIX-02' and business_date = v_d0 and status = '下見済' and available_qty = 50
    union all
    select 1 from public.trades t join public.deliveries d on d.trade_id = t.id
      where t.trade_code = 'TRD-FIX-01' and t.business_date = v_d0 - 2 and d.status = '待機中' and t.qty - d.delivered_qty = 40
    union all
    select 1 from public.trades t join public.deliveries d on d.trade_id = t.id
      where t.trade_code = 'TRD-FIX-02' and t.business_date = v_d0 and d.status = '引渡し中' and t.qty - d.delivered_qty = 20
    union all
    select 1 from public.participants p where p.code = 'PFIXOK' and public.participant_effective_status(p, v_d0) = '有効'
    union all
    select 1 from public.participants p where p.code = 'PFIXEXP' and public.participant_effective_status(p, v_d0) = '失効'
    union all
    select 1 from public.participants p where p.code = 'PFIXSUS' and public.participant_effective_status(p, v_d0) = '一時停止'
  ) f;
  if v_bad <> 7 then raise exception 'seed check: only % of 7 P7 fixtures match the header', v_bad; end if;

  -- F006: the locked day has one confirmed sheet whose diff_count matches its open deliveries.
  if not exists (
    select 1 from public.reconciliations r
    where r.business_date = v_d0 - 2 and r.version = 1 and r.checked_by is not null and r.note is not null
      and r.diff_count = (select count(*) from public.trades t join public.deliveries d on d.trade_id = t.id
                          where t.business_date = v_d0 - 2 and d.delivered_qty < t.qty)) then
    raise exception 'seed check: reconciliation of the locked day is missing or inconsistent';
  end if;

  raise notice 'seed.sql OK: D = %, 16 participants, 30 lots, 19 trades, 19 deliveries', v_d0;
end;
$$;

commit;
