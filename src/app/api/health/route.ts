/** Says that the app is running. It leaves the database alone, so that checks can be frequent. */
export const GET = () => Response.json({ ok: true });
