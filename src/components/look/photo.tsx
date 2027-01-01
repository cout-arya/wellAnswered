/** The still picture of an interviewer. All three faces were made by a computer. */
export const Photo = ({ who, alt = "", className = "" }: { who: string; alt?: string; className?: string }) => (
  // A small ready picture. The image service of Next.js would only add a wait.
  // eslint-disable-next-line @next/next/no-img-element
  <img src={`/interviewers/${who}/closed.webp`} alt={alt} width={1152} height={864} className={`block shrink-0 object-cover object-[50%_22%] ${className}`} />
);
