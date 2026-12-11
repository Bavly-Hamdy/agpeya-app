/** سجل يوم واحد في بيانات الطقس، مضغوط بأسماء قصيرة لأنه بيتولد آليًا. */
export type ReadingKey =
  | 'Prophecies'
  | 'VPsalm'
  | 'VGospel'
  | 'MPsalm'
  | 'MGospel'
  | 'Pauline'
  | 'Catholic'
  | 'Acts'
  | 'LPsalm'
  | 'LGospel';

export interface LiturgyDay {
  /** التاريخ الميلادي بصيغة yyyy-mm-dd. */
  d: string;
  /** [اليوم، الشهر القبطي ١..١٣، السنة القبطية]. */
  c: [number, number, number];
  /** الموسم الطقسي زي ما جه من المصدر، بالإنجليزي. */
  s: string | null;
  /** وصف اليوم داخل الموسم، بالإنجليزي. */
  sd: string | null;
  /** دورة القراءات: annual / sunday / jonah / greatLent / holyWeek / holyFifty. */
  cy: string | null;
  /** اسم الصوم، أو null لو اليوم مش صوم. */
  f: string | null;
  /** الأعياد والتذكارات: [الاسم، النوع]. */
  ce: [string, string][];
  /** القراءات: [نوع القراءة، المرجع]. */
  r: Partial<Record<ReadingKey, string>>;
}
