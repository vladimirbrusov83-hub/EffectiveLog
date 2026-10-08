/**
 * Every address that carries an id. IronLogWeb had `/log/<id>`; a static site
 * has no server to answer for ids it has never seen, so the id rides in the
 * query string instead and the page reads it on the phone.
 */
export const routes = {
  session: (sessionId: string) => `/log?s=${sessionId}`,
  lift: (sessionId: string, logId: string, from?: string) =>
    `/log/lift?s=${sessionId}&l=${logId}${from ? `&from=${from}` : ""}`,
  history: (sessionId: string) => `/history/view?s=${sessionId}`,
  program: (programId: string) => `/programs/edit?p=${programId}`,
  day: (programId: string, dayId: string) => `/programs/day?p=${programId}&d=${dayId}`,
};
