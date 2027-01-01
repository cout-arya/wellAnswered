const COLOURS = { friend: "bg-friend", interview: "bg-interview", strong: "bg-ess", ink: "bg-ink" };

/** How far something is, as a filled line. The text beside it says the same. */
export const Bar = ({ done, target, label, tone = "interview", track = "bg-line" }: {
  done: number;
  target: number;
  label: string;
  tone?: keyof typeof COLOURS;
  /** The colour behind the line. */
  track?: string;
}) => (
  <div
    role="progressbar"
    aria-label={label}
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={percent(done, target)}
    className={`h-2.5 w-full overflow-hidden rounded-full ${track}`}
  >
    <div className={`h-full rounded-full ${COLOURS[tone]}`} style={{ width: `${Math.min(100, (done / target) * 100)}%` }} />
  </div>
);

export const percent = (done: number, target: number) => Math.min(100, Math.floor((done / target) * 100));
