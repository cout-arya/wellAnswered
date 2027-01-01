import type { Row } from "@/lib/interview/rounds";

/** Numbers of several answers side by side. The last one counts most, so it is bold. */
export const NumbersTable = ({ columns, rows }: { columns: string[]; rows: Row[] }) => (
  <div className="overflow-x-auto">
    <table className="w-full min-w-80 text-left leading-snug">
      <thead>
        <tr className="border-b-2 border-ink align-bottom text-[0.9375rem]">
          <th className="pb-2.5 pr-3"><span className="sr-only">Measure</span></th>
          {columns.map((name) => <th key={name} className="pb-2.5 pr-3">{name}</th>)}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.name} className="border-b border-line align-top last:border-0">
            <th scope="row" className="py-3 pr-3 font-normal">{row.name}</th>
            {row.values.map((value, i) => <td key={i} className={`py-3 pr-3 ${i === row.values.length - 1 ? "font-extrabold" : ""}`}>{value}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
