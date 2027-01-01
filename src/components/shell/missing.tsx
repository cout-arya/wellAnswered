import Link from "next/link";
import { Message } from "./message";

/** An address that does not exist, or something that was deleted. */
export const Missing = () => (
  <Message
    title="There is nothing at this table"
    actions={
      <>
        <Link href="/today" className="btn bg-ink">Go to Today</Link>
        <Link href="/" className="btn bg-white text-ink">Go to the home page</Link>
      </>
    }
  >
    This page does not exist. The address may have a mistake, or what was here is deleted.
  </Message>
);
